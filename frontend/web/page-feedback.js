/* Shared, non-credential busy UI for standalone pages and the Streamlit host. */
(function(root){
 'use strict';
 if(root.NSYSUFeedback)return;
 const doc=root.document,embedded=!!root.NSYSU_EMBED&&root.parent!==root;
 const scope=embedded?root.crypto.randomUUID():null;
 const tasks=new Set(),frames=new Map();let nativeBusy=false,transient=false,ackTimer=null,slowTimer=null,lastStamp=0n;
 const style=doc.createElement('style');
 style.textContent=`
 .nsysu-wait-dialog{box-sizing:border-box;width:min(28rem,calc(100% - 2rem));max-width:calc(100% - 2rem);max-height:calc(100dvh - 2rem);overflow:auto;border:1px solid #cbdbe9;border-radius:1rem;padding:1.5rem;background:#fff;color:#213e53;box-shadow:0 1rem 4rem #18394b33;font:1rem/1.7 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;text-align:center;overflow-wrap:anywhere}
 .nsysu-wait-dialog::backdrop{background:#172c4566}
 .nsysu-wait-dialog:not([open]){display:none}
 .nsysu-wait-dialog h2{margin:.75rem 0;font-size:1.25rem;line-height:1.5;color:#213e53}
 .nsysu-wait-dialog p{margin:.5rem 0;color:#526578;font-size:1rem}
 .nsysu-wait-spinner{display:inline-block;width:1.75rem;height:1.75rem;border:3px solid #d9e7f4;border-top-color:#0066cc;border-radius:50%;animation:nsysu-wait-spin .8s linear infinite}
 @keyframes nsysu-wait-spin{to{transform:rotate(360deg)}}
 @media(prefers-reduced-motion:reduce){.nsysu-wait-spinner{animation:none}}
 `;
 doc.head.append(style);
 const dialog=doc.createElement('dialog');dialog.className='nsysu-wait-dialog';dialog.setAttribute('aria-labelledby','nsysu-wait-title');
 dialog.innerHTML='<span class="nsysu-wait-spinner" aria-hidden="true"></span><h2 id="nsysu-wait-title">正在處理，請稍候…</h2><p>請勿重複點擊或送出，完成後會自動恢復操作。</p><p data-slow-message role="status" aria-live="polite" hidden>回應時間較長，仍在等待網頁回應，請稍候。</p>';
 doc.body.append(dialog);
 const slow=dialog.querySelector('[data-slow-message]');
 const busy=()=>tasks.size>0||frames.size>0||nativeBusy||transient;
 function render(){
  const active=busy();
  doc.querySelector('main,[data-testid="stMain"]')?.setAttribute('aria-busy',String(active));
  if(embedded){root.parent.postMessage({type:'nsysu:busy',active,scope},new URL(doc.baseURI).origin);return;}
  if(active&&!dialog.open){
   slow.hidden=true;
   if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
   slowTimer=root.setTimeout(()=>{slow.hidden=false;},8000);
  }else if(!active&&dialog.open){
   root.clearTimeout(slowTimer);slowTimer=null;dialog.close();
  }
 }
 function guard(event){
  if(busy()&&!dialog.contains(event.target)){
   event.preventDefault();event.stopImmediatePropagation();
  }
 }
 dialog.addEventListener('cancel',event=>event.preventDefault());
 doc.addEventListener('click',event=>{
  if(busy()){guard(event);return;}
  // Native Streamlit submit/button events are sent over its WebSocket, not fetch.
  // Mark the action now, then show the dialog after React has handled this click.
  const button=event.target.closest?.('button');
  if(root.NSYSUNativeFeedback&&button&&!button.disabled&&button.closest('[data-testid="stButton"],[data-testid="stFormSubmitButton"]')){
   transient=true;root.queueMicrotask(render);
   ackTimer=root.setTimeout(()=>{if(transient){transient=false;render();}},15000);
  }
 },true);
 doc.addEventListener('submit',guard,true);
 doc.addEventListener('keydown',event=>{if(['Enter',' '].includes(event.key))guard(event);},true);
 root.addEventListener('message',event=>{
  if(event.origin!==root.location.origin||event.data?.type!=='nsysu:busy'||typeof event.data.active!=='boolean')return;
  const frame=Array.from(doc.querySelectorAll('iframe')).find(item=>item.contentWindow===event.source);
  if(!frame)return;
  if(event.data.active)frames.set(event.source,{frame,scope:event.data.scope});
  else if(event.data.scope===undefined||frames.get(event.source)?.scope===event.data.scope)frames.delete(event.source);
  render();
 });
 function observe(){
  let newest=null;
  for(const marker of doc.querySelectorAll('[data-nsysu-feedback-stamp]')){
   const stamp=BigInt(marker.getAttribute('data-nsysu-feedback-stamp'));
   if(stamp>lastStamp&&(!newest||stamp>newest.stamp))newest={stamp,active:marker.getAttribute('data-nsysu-feedback-active')==='1'};
  }
  if(newest){lastStamp=newest.stamp;nativeBusy=newest.active;transient=false;root.clearTimeout(ackTimer);}
  for(const [source,entry] of frames)if(!entry.frame.isConnected)frames.delete(source);
  render();
 }
 // Streamlit can replace the helper iframe on every rerun. The observer must
 // belong to the persistent host document, and also notice in-place markers.
 new root.MutationObserver(observe).observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-nsysu-feedback-stamp','data-nsysu-feedback-active']});
 root.addEventListener('pagehide',()=>{if(embedded)root.parent.postMessage({type:'nsysu:busy',active:false,scope},new URL(doc.baseURI).origin);});
 root.addEventListener('pageshow',()=>{tasks.delete('navigation');render();});
 root.NSYSUFeedback={start(key){tasks.add(key);render();},finish(key){tasks.delete(key);render();},isBusy:busy};
 observe();
})(window);
