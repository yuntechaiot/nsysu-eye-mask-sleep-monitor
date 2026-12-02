const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function fixture(native=false){
 const events=new Map(),windowEvents=new Map(),timers=new Map(),microtasks=[],markers=[],frames=[];let observer,id=0,dialog;
 function element(tag){return {tag,open:false,isConnected:true,attrs:new Map(),hidden:true,
  setAttribute(k,v){this.attrs.set(k,v);},getAttribute(k){return this.attrs.get(k);},addEventListener(){},
  append(){},querySelector(){return {hidden:true};},contains(target){return target===this;},
  showModal(){this.open=true;},close(){this.open=false;}};}
 const doc={head:element('head'),body:element('body'),baseURI:'https://research.example.org/',
  createElement(tag){const node=element(tag);if(tag==='dialog')dialog=node;return node;},
  addEventListener(type,callback){if(!events.has(type))events.set(type,[]);events.get(type).push(callback);},
  querySelector(){return null;},
  querySelectorAll(selector){return selector==='iframe'?frames:markers;}};
 const root={document:doc,NSYSUNativeFeedback:native,location:{origin:'https://research.example.org'},
  setTimeout(callback,delay){timers.set(++id,{callback,delay});return id;},clearTimeout(key){timers.delete(key);},queueMicrotask(callback){microtasks.push(callback);},
  addEventListener(type,callback){windowEvents.set(type,callback);}};
 root.parent=root;
 class Observer{constructor(callback){observer=callback;}observe(target,options){assert.equal(target,doc.body);assert.equal(options.attributes,true);assert.deepEqual(Array.from(options.attributeFilter),['data-nsysu-feedback-stamp','data-nsysu-feedback-active']);}}
 root.MutationObserver=Observer;
 // The helper iframe's realm may be destroyed by a rerun; never own the
 // persistent observer there.
 vm.runInNewContext(fs.readFileSync('frontend/web/page-feedback.js','utf8'),{window:root,MutationObserver:class {constructor(){throw new Error('Observer belongs to the helper iframe');}},URL});
 function dispatch(type,target,action=()=>{}){
  const event={target,prevented:false,stopped:false,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;}};
  for(const callback of events.get(type)||[]){callback(event);if(event.stopped)break;}
  if(!event.prevented)action();while(microtasks.length)microtasks.shift()();return event;
 }
 function marker(stamp,active){markers.push({getAttribute(name){return name==='data-nsysu-feedback-stamp'?String(stamp):active?'1':'0';}});observer();}
 return {root,get dialog(){return dialog;},dispatch,marker,frames,windowEvents,observe:()=>observer()};
}

test('the wait dialog prevents a second submit/click and restores interaction after the final request',()=>{
 const f=fixture();let submits=0;
 f.root.NSYSUFeedback.start('first');f.root.NSYSUFeedback.start('second');
 assert.equal(f.dialog.open,true);
 assert.equal(f.dispatch('submit',{},()=>submits++).prevented,true);
 f.dispatch('click',{},()=>submits++);assert.equal(submits,0);
 f.root.NSYSUFeedback.finish('first');assert.equal(f.dialog.open,true);
 f.root.NSYSUFeedback.finish('second');assert.equal(f.dialog.open,false);
 f.dispatch('submit',{},()=>submits++);assert.equal(submits,1);
});

test('native Streamlit submit is locked immediately; server completion releases it without changing widget permissions',()=>{
 const f=fixture(true);let submits=0;
 const button={disabled:false,closest:()=>({})},target={closest:()=>button};
 f.dispatch('click',target,()=>submits++);assert.equal(f.dialog.open,true);
 f.dispatch('click',target,()=>submits++);assert.equal(submits,1);
 f.marker(1,true);f.marker(2,false);assert.equal(f.dialog.open,false);
 assert.equal(button.disabled,false);
 f.dispatch('click',target,()=>submits++);assert.equal(submits,2);
 f.marker(3,true);f.marker(4,false);
});

test('only an actual same-origin child frame may control the parent wait state; removing it releases the lock',()=>{
 const f=fixture(),source={},frame={contentWindow:source,isConnected:true};f.frames.push(frame);
 const message=f.windowEvents.get('message');
 message({origin:'https://untrusted.invalid',source,data:{type:'nsysu:busy',active:true}});
 message({origin:f.root.location.origin,source:{},data:{type:'nsysu:busy',active:true}});
 assert.equal(f.dialog.open,false);
 message({origin:f.root.location.origin,source,data:{type:'nsysu:busy',active:true}});assert.equal(f.dialog.open,true);
 frame.isConnected=false;f.observe();assert.equal(f.dialog.open,false);
});

test('a late completion from a previous iframe document cannot unlock the new document request',()=>{
 const f=fixture(),source={},frame={contentWindow:source,isConnected:true};f.frames.push(frame);
 const message=f.windowEvents.get('message'),send=(active,scope)=>message({origin:f.root.location.origin,source,data:{type:'nsysu:busy',active,scope}});
 send(true,'old');send(true,'new');send(false,'old');assert.equal(f.dialog.open,true);
 send(false,'new');assert.equal(f.dialog.open,false);
});
