/* Keep feedback until response bodies finish, including errors and chained calls. */
(function(root){
 'use strict';
 const doc=root.document,status=doc.getElementById('request-status');
 if(!status)return;
 const message=status.querySelector('[data-request-message]'),network=root.fetch.bind(root);
 let pending=0,slowTimer=null,finishTimer=null,lastControl=null;
 doc.addEventListener('pointerdown',event=>{lastControl=event.target.closest?.('button,a,[role="button"]')||null;},true);
 function place(){
  const control=lastControl?.isConnected&&lastControl.getClientRects().length?lastControl:doc.activeElement;
  if(control?.matches('button,a,input,select,textarea')&&control.getClientRects().length){
   const anchor=control.closest('.step-actions,.form-row')||control;
   anchor.insertAdjacentElement('beforebegin',status);
  }else (doc.querySelector('dialog[open] form,.page.active')||doc.getElementById('main'))?.prepend(status);
 }
 function begin(){
  root.clearTimeout(finishTimer);
  if(pending++===0){
   root.NSYSUFeedback?.start('fetch');place();
   message.textContent='正在處理，請稍候…請勿重複點擊或送出。';
   status.hidden=!!root.NSYSUFeedback&&!root.NSYSU_EMBED;
   root.clearTimeout(slowTimer);
   slowTimer=root.setTimeout(()=>{message.textContent='連線較慢，仍在等待網頁回應，請勿重複送出。';},8000);
  }
  let finished=false;
  return ()=>{
   if(finished)return;finished=true;
   if(--pending===0)finishTimer=root.setTimeout(()=>{
    root.clearTimeout(slowTimer);status.hidden=true;root.NSYSUFeedback?.finish('fetch');
   },0);
  };
 }
 root.fetch=async function(...args){
  const done=begin();
  try{
   const response=await network(...args);
   const unused=root.setTimeout(done,0);
   for(const name of ['json','text','blob','arrayBuffer','formData']){
    const consume=response[name];if(typeof consume!=='function')continue;
    try{Object.defineProperty(response,name,{configurable:true,value:async(...parameters)=>{
     root.clearTimeout(unused);
     try{return await consume.apply(response,parameters);}finally{done();}
    }});}catch{/* Frozen responses retain their original methods and release above. */}
   }
   return response;
  }catch(error){done();throw error;}
 };
})(window);
