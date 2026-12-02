import {lineText} from './messages.mjs';
import {claims,StaffError} from '../nsysu-staff-auth/gateway.mjs';
import {FlowError,buttons,cancelAction,digest,normalizeEvent,randomToken,validAccount,verifyPassword,verifySignature} from './protocol.mjs';

const jsonResponse=(value,status=200,origin=null)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(origin?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{})}});
async function parallel(items,work,width=4){
 let next=0;
 await Promise.all(Array.from({length:Math.min(width,items.length)},async()=>{while(next<items.length){const item=items[next++];await work(item);}}));
}
export class LineTransport {
 constructor(token,request=fetch){this.token=token;this.request=request;}
 async profile(identity){
  try{
   const response=await this.request('https://api.line.me/v2/bot/profile/'+encodeURIComponent(identity),
    {method:'GET',headers:{Authorization:'Bearer '+this.token},signal:AbortSignal.timeout(10000),redirect:'error'});
   if(!response.ok)return null;
   const name=(await response.json()).displayName;
   return typeof name==='string'&&name.trim()?name.slice(0,200):null;
  }catch{return null;}
 }
 async call(path,payload,headers={}){
  return this.request('https://api.line.me/v2/bot/'+path,{method:'POST',headers:{Authorization:'Bearer '+this.token,'Content-Type':'application/json',...headers},body:JSON.stringify(payload),signal:AbortSignal.timeout(10000),redirect:'error'});
 }
 async linkToken(identity){
  const result=await this.call('user/'+encodeURIComponent(identity)+'/linkToken',{});
  if(!result.ok)throw new Error('LINE link unavailable');
  const data=await result.json();
  if(typeof data.linkToken!=='string'||!data.linkToken||data.linkToken.length>1000)throw new Error('Invalid LINE link');
  return data.linkToken;
 }
 async syncRichMenu(identity){
  try{
   const options={headers:{Authorization:'Bearer '+this.token},signal:AbortSignal.timeout(10000),redirect:'error'};
   const response=await this.request('https://api.line.me/v2/bot/user/all/richmenu',{...options,method:'GET'});
   if(!response.ok)return false;
   const menu=(await response.json()).richMenuId;
   if(typeof menu!=='string'||!/^richmenu-[a-f0-9]{32}$/.test(menu))return false;
   const linked=await this.request('https://api.line.me/v2/bot/user/'+encodeURIComponent(identity)+'/richmenu/'+menu,
    {...options,method:'POST',signal:AbortSignal.timeout(10000)});
   return linked.ok;
  }catch{return false;}
 }
 async push(payload,retry){
  try{
   const result=await this.call('message/push',payload,{'X-Line-Retry-Key':retry});
   const accepted=result.headers.get('x-line-accepted-request-id');
   if(result.ok||result.status===409&&accepted)return {status:'accepted',requestId:accepted||result.headers.get('x-line-request-id')};
   if(result.status>=500)return {status:'retry',error:'upstream_5xx'};
   return {status:'failed',error:result.status===429?'rate_or_quota':'http_'+result.status};
  }catch{return {status:'uncertain',error:'network'};}
 }
}

export function createGateway({store,line,secret,bindingURL,staffAuth,waitUntil=promise=>promise.catch(()=>{})}){
 const allowedOrigin=new URL(bindingURL).origin;
 async function finish(record){
  const result=record.result;
  let body=result.message,token;
  if(result.kind==='entry'){
   token=await line.linkToken(record.line_user);
   const url=new URL(bindingURL);
   if(url.protocol!=='https:')throw new Error('HTTPS required');
   url.searchParams.set('link_token',token);
   body=buttons(result.text,[{type:'uri',label:result.label||'開始綁定',uri:url.href},cancelAction]);
  }
  if(!body)return;
  const key=await store.finishEvent(record,body,token);
  if(key)await store.dispatch(key,line);
 }
 async function tick(){
  await parallel(await store.unfinished(),record=>finish(record));
  await store.plan();
  const results=[];
  await parallel(await store.pending(),async({job_key:key})=>{const result=await store.dispatch(key,line);if(result)results.push(result);});
  return results;
 }
 return async request=>{
  const route=new URL(request.url).pathname.split('/').filter(Boolean).at(-1),origin=request.headers.get('origin');
  const publicOrigin=route==='diary-access'&&origin===allowedOrigin?origin:null;
  const response=(value,status=200)=>jsonResponse(value,status,publicOrigin);
  try{
   if(route==='diary-access'&&origin&&origin!==allowedOrigin)return response({error:'Invalid origin'},403);
   if(route==='diary-access'&&request.method==='OPTIONS')return new Response(null,{status:204,headers:{...(publicOrigin?{'Access-Control-Allow-Origin':publicOrigin,'Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'}:{})}});
   if(request.method==='GET'&&route==='health')return response({service:'nsysu-line-cloud',local_backend:false});
   if(request.method!=='POST')return response({error:'POST required'},405);
   if(Number(request.headers.get('content-length')||0)>65536)return response({error:'Request too large'},413);
   const rawBytes=new Uint8Array(await request.arrayBuffer());
   if(rawBytes.length>65536)return response({error:'Request too large'},413);
   if(route==='admin-members'||route==='admin-unbind'){
    if(origin&&origin!==allowedOrigin)return response({error:'Invalid origin'},403);
    const authorization=request.headers.get('authorization')||'';
    if(!/^Bearer \S+$/.test(authorization)||authorization.length>16384)throw new FlowError('請先以管理者帳號登入。',401);
    if(!staffAuth)throw new FlowError('管理服務暫時無法使用。',503);
    const token=authorization.slice(7),user=await staffAuth.user(token),data=claims(token);
    if(user.id!==data.sub||user.app_metadata?.diary_staff!==true)throw new FlowError('此帳號沒有管理權限。',403);
    const actor={user:data.sub,session:data.session_id};
    if(route==='admin-unbind')return response(await store.adminUnbind(actor,JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(rawBytes))));
    const members=await store.adminMembers(actor);
    await parallel(members,async row=>{
     row.nickname=await line.profile(row.line_user);
     row.line_reference=row.line_user.slice(0,5)+'…'+row.line_user.slice(-4);
    });
    return response({members,checked_at:new Date().toISOString()});
   }
   if(route==='webhook'){
    if(!await verifySignature(rawBytes,request.headers.get('x-line-signature'),secret))return response({error:'Invalid signature'},401);
    const raw=new TextDecoder('utf-8',{fatal:true}).decode(rawBytes);
    const data=JSON.parse(raw);
    if(!Array.isArray(data.events)||data.events.length>100)throw new FlowError('Invalid events');
    let processed=0;
    for(const value of data.events){
     const event=normalizeEvent(value);
     if(!event)continue;
     const record=await store.applyEvent(event);
     if(record){
      processed++;waitUntil(finish(record).catch(()=>{/* durable event/outbox recovers via Cron */}));
      // Per-user association takes effect immediately; message delivery stays independent.
      if(typeof line.syncRichMenu==='function')waitUntil(line.syncRichMenu(record.line_user).catch(()=>{}));
     }
    }
    return response({processed});
   }
   if(route==='tick'){
    if(!await store.consumeCronTicket(request.headers.get('authorization')))return response({error:'Unauthorized'},401);
    return response({jobs:await tick()});
   }
   if(route==='prepare-link'){
    const input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(rawBytes));
    if(!input||Array.isArray(input)||typeof input!=='object')throw new FlowError('請提供研究帳號與密碼。');
    if(typeof input.link_token!=='string'||!input.link_token||input.link_token.length>1000)throw new FlowError(lineText('link_expired'),401);
    const hash=await digest(String(input.account));
    const account=await store.credentials(await digest(input.link_token),hash,await digest(input.link_token));
    if(!validAccount(input.account)||!account||!await verifyPassword(input.password,account.password_hash))throw new FlowError(lineText('bad_credentials'),401);
    const nonce=randomToken();
    await store.prepareProof(await digest(input.link_token),hash,await digest(nonce));
    const url=new URL('https://access.line.me/dialog/bot/accountLink');
    url.searchParams.set('linkToken',input.link_token);url.searchParams.set('nonce',nonce);
    return response({status:'pending_line_confirmation',link_url:url.href});
   }
   if(route==='diary-access'){
    const input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(rawBytes));
    if(!input||!validAccount(input.account))throw new FlowError(lineText('bad_credentials'),401);
    const accountHash=await digest(input.account),registered=await store.qrCredentials(accountHash);
    if(!registered||!await verifyPassword(input.password,registered.password_hash))throw new FlowError(lineText('bad_credentials'),401);
    return response({status:'verified_research_account',...await store.qrLink(accountHash)});
   }
   return response({error:'Not found'},404);
  }catch(error){
   if(error instanceof FlowError||error instanceof StaffError)return response({error:error.message},error.status);
   if(error instanceof SyntaxError)return response({error:'Invalid JSON'},400);
   return response({error:lineText('unavailable')},503);
  }
 };
}
