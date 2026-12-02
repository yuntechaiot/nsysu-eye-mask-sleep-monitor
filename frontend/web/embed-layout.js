/* The Streamlit parent owns scrolling and URL history; the diary owns content. */
(function(){
 if(!window.NSYSU_EMBED)return;
 let lastHeight=0;
 function measure(){const height=Math.ceil(document.body.getBoundingClientRect().height)+2;if(height!==lastHeight){lastHeight=height;parent.postMessage({type:'nsysu:height',height},new URL(document.baseURI).origin);}}
 new ResizeObserver(measure).observe(document.body);
 addEventListener('load',measure);document.fonts?.ready.then(measure);
 addEventListener('message',event=>{if(event.source!==parent||event.origin!==new URL(document.baseURI).origin)return;if(event.data?.type==='nsysu:navigation-complete')window.NSYSUFeedback?.finish('navigation');if(event.data?.type==='nsysu:query'){window.NSYSU_EMBED.initial_query=event.data.query;route();}});
 measure();
})();
