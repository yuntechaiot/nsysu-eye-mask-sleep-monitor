/* Same-session bridge replaces the retired browser-token handoff. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function bridge(){
 const messages=[],childMessages=[],parent={},child={},frame={style:{},contentWindow:child};
 child.postMessage=(message,origin)=>childMessages.push({message,origin});
 parent.postMessage=(message,origin)=>messages.push({message,origin});
 let receive;
 const context=vm.createContext({document:{getElementById:()=>frame},parent,location:{origin:'http://127.0.0.1:64711'},Number,addEventListener:(type,fn)=>{receive=fn;}});
 const html=fs.readFileSync('frontend/streamlit_shell/index.html','utf8');
 vm.runInContext(html.split('<script>')[1].split('</script>')[0],context);
 const render=args=>receive({source:parent,origin:'http://127.0.0.1:64711',data:{type:'streamlit:render',args}});
 return {messages,childMessages,parent,child,frame,render,receive};
}
test('same-session bridge rejects foreign origins/windows before accepting a diary route',()=>{
 const f=bridge(),data={type:'nsysu:route',query:'view=dashboard',id:'event-1'};
 for(const [source,origin] of [[{},'http://127.0.0.1:64711'],[f.child,'https://foreign.invalid']])f.receive({source,origin,data});
 assert.equal(f.messages.filter(m=>m.message.type==='streamlit:setComponentValue').length,0);
 f.receive({source:f.child,origin:'http://127.0.0.1:64711',data});
 const value=f.messages.find(m=>m.message.type==='streamlit:setComponentValue').message.value;
 assert.equal(value.query,'view=dashboard');assert.equal(value.id,'event-1');
});
test('route updates preserve the form and browser Back supplies the actual query',()=>{
 const f=bridge();f.render({document:'INITIAL',revision:'build1',query:'member=ycc00000001'});
 f.receive({source:f.child,origin:'http://127.0.0.1:64711',data:{type:'nsysu:route',query:'view=diary&member=ycc00000001',id:'event-1'}});
 f.render({document:'DIFFERENT',revision:'build1',query:'view=diary&member=ycc00000001'});
 assert.equal(f.frame.srcdoc,'INITIAL');assert.equal(f.childMessages.length,0);
 f.render({document:'ACK',revision:'build1',query:'view=diary&member=ycc00000001',handled_event:'event-1'});
 f.render({document:'BACK',revision:'build1',query:'member=ycc00000001',handled_event:'event-1'});
 const query=f.childMessages.find(m=>m.message.type==='nsysu:query');
 assert.equal(query.message.query,'member=ycc00000001');
 assert.equal(query.origin,'http://127.0.0.1:64711');
});
test('old Streamlit render before route acknowledgement cannot replace a submission receipt',()=>{
 const f=bridge();f.render({document:'FORM',revision:'build1',query:'view=diary&member=ycc00000050'});
 f.receive({source:f.child,origin:'http://127.0.0.1:64711',data:{type:'nsysu:route',query:'view=submitted&member=ycc00000050',id:'saved'}});
 f.render({document:'STALE',revision:'build1',query:'view=diary&member=ycc00000050'});
 assert.equal(f.childMessages.length,0);
 f.render({document:'ACK',revision:'build1',query:'view=submitted&member=ycc00000050',handled_event:'saved'});
 assert.equal(f.childMessages.filter(m=>m.message.type==='nsysu:query').length,0);
 assert.equal(f.childMessages.filter(m=>m.message.type==='nsysu:navigation-complete').length,1);assert.equal(f.frame.srcdoc,'FORM');
});
test('content height grows and shrinks without a fixed inner scroll viewport',()=>{
 const f=bridge();for(const height of [2100,630])f.receive({source:f.child,origin:'http://127.0.0.1:64711',data:{type:'nsysu:height',height}});
 assert.equal(f.frame.style.height,'630px');
 assert.deepEqual(f.messages.filter(m=>m.message.type==='streamlit:setFrameHeight').map(m=>m.message.height),[400,2100,630]);
});
