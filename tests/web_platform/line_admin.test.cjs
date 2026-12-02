const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const actor='11111111-1111-4111-8111-111111111111',sid='22222222-2222-4222-8222-222222222222';
const identity='U'+'1'.repeat(32),other='U'+'2'.repeat(32),member='ycc00000001';
const jwt=()=> 'synthetic.'+Buffer.from(JSON.stringify({sub:actor,session_id:sid,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.TEST';

test('staff LINE directory and atomic forced unbinding use isolated Postgres only',async t=>{
 const [{PGlite},{CloudStore},{createGateway,LineTransport},{digest}]=await Promise.all([import('@electric-sql/pglite'),import('../../supabase/functions/nsysu-line/store.mjs'),import('../../supabase/functions/nsysu-line/gateway.mjs'),import('../../supabase/functions/nsysu-line/protocol.mjs')]);
 const db=new PGlite();t.after(()=>db.close());
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema nsysu_private;create schema vault;
 create table auth.users(id uuid primary key,email text,raw_app_meta_data jsonb,deleted_at timestamptz,banned_until timestamptz);
 create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
 create function auth.jwt() returns jsonb language sql as $$select '{}'::jsonb$$;
 create function auth.uid() returns uuid language sql as $$select null::uuid$$;
 create table public.research_participants(member_id text primary key,archived_at timestamptz);
 create table public.sleep_logs(member_id text,date text,date_definition text);
 create table vault.decrypted_secrets(id uuid primary key,decrypted_secret text);
 create table nsysu_private.diary_invitations(member_id text primary key,fixed_secret_id uuid,revoked_at timestamptz);
 create function nsysu_private.check_diary_invitation(m text,t text) returns boolean language sql as $$select true$$;`);
 for(const suffix of ['_cloud_line_gateway.sql','_unified_docter_staff_auth.sql','_line_staff_management.sql']){
  const name=(await fs.readdir('supabase/migrations')).find(n=>n.endsWith(suffix));await db.exec(await fs.readFile('supabase/migrations/'+name,'utf8'));
 }
 await db.query('insert into auth.users(id,email,raw_app_meta_data) values($1,$2,$3)',[actor,'synthetic@diary.nsysu.invalid',JSON.stringify({diary_staff:true})]);
 await db.query('insert into auth.sessions values($1,$2,null)',[sid,actor]);
 await db.query("insert into nsysu_staff.sessions(session_id,user_id,token_cipher,account_hash) values($1,$2,'SYNTHETIC','SYNTHETIC')",[sid,actor]);
 const hash=await digest(member),bound='2026-11-19T08:00:00Z';
 await db.query("insert into nsysu_line.accounts(account_hash,password_hash,study,member) values($1,'NOT_A_PASSWORD','SYNTHETIC',$2)",[hash,member]);
 await db.query('insert into nsysu_line.friends values($1,true,1),($2,true,1)',[identity,other]);
 await db.query("insert into nsysu_line.bindings values($1,$2,$3,'2026-11-20',true)",[identity,hash,bound]);
 await db.query("insert into public.sleep_logs values($1,'2026-11-19','wake_date')",[member]);
 const calls=[],store=new CloudStore({transaction:work=>db.transaction(work)});
 const line={profile:async id=>{calls.push(['profile',id]);return id===identity?'SYNTHETIC Alice':null;},push:async()=>{calls.push(['push']);return {status:'accepted'};}};
 const staffAuth={user:async token=>{if(token!==jwt())throw Error('bad token');return {id:actor,app_metadata:{diary_staff:true}};}};
 const gateway=createGateway({store,line,staffAuth,secret:'SYNTHETIC',bindingURL:'https://research.example/?view=line'});
 const request=(route,body={},token=jwt(),origin)=>gateway(new Request('https://cloud.example/'+route,{method:'POST',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(origin?{Origin:origin}:{})},body:JSON.stringify(body)}));
 const input={line_user:identity,member,bound_at:bound,confirm:true};
 await t.test('unauthenticated, ordinary users, foreign origin and forged JWT cannot read or modify',async()=>{
  for(const route of ['admin-members','admin-unbind']){
   assert.equal((await request(route,input,null)).status,401);
   assert.equal((await request(route,input,jwt(),'https://foreign.invalid')).status,403);
   assert.equal((await request(route,input,'synthetic.invalid.signature')).status,503);
  }
  staffAuth.user=async()=>({id:actor,app_metadata:{diary_staff:false}});
  assert.equal((await request('admin-members')).status,403);
  staffAuth.user=async()=>({id:actor,app_metadata:{diary_staff:true}});
  assert.equal(calls.length,0);
 });
 await t.test('list includes bound/unbound and unavailable nicknames without credentials or diary links',async()=>{
  const response=await request('admin-members');assert.equal(response.status,200);
  const data=await response.json();assert.equal(data.members.length,2);
  assert.equal(data.members[0].nickname,'SYNTHETIC Alice');assert.equal(data.members[0].member,member);
  assert.equal(data.members[1].nickname,null);assert.equal(data.members[1].member,null);
  assert(!/password_hash|token_cipher|account_hash|invite/.test(JSON.stringify(data)));
 });
 await t.test('expired provider sessions and revoked admin rights deny both operations',async()=>{
  await db.exec("update nsysu_staff.sessions set provider_expires=now()-interval '1 minute'");
  for(const route of ['admin-members','admin-unbind'])assert.equal((await request(route,input)).status,403);
  await db.exec('update nsysu_staff.sessions set provider_expires=null');
  await db.exec("update auth.sessions set not_after=now()-interval '1 minute'");
  assert.equal((await request('admin-unbind',input)).status,403);
  await db.exec('update auth.sessions set not_after=null');
  await db.query("update auth.users set raw_app_meta_data='{}' where id=$1",[actor]);
  assert.equal((await request('admin-unbind',input)).status,403);
  await db.query('update auth.users set raw_app_meta_data=$1 where id=$2',[JSON.stringify({diary_staff:true}),actor]);
 });
 await t.test('confirmation and the exact binding version are required',async()=>{
  assert.equal((await request('admin-unbind',{...input,confirm:false})).status,400);
  assert.equal((await request('admin-unbind',{...input,member:'ycc00000002'})).status,409);
  assert.equal((await request('admin-unbind',{...input,bound_at:'2026-11-18T08:00:00Z'})).status,409);
  assert.equal((await db.query('select count(*)::int n from nsysu_line.bindings')).rows[0].n,1);
 });
 await t.test('an audit failure rolls back binding history, proof invalidation and release together',async()=>{
  await db.exec("create function nsysu_line.test_fail_audit() returns trigger language plpgsql as $$begin raise exception 'SYNTHETIC failure';end$$; create trigger test_fail_audit before insert on nsysu_line.admin_unbindings for each row execute function nsysu_line.test_fail_audit()");
  assert.equal((await request('admin-unbind',input)).status,503);
  assert.equal((await db.query('select count(*)::int n from nsysu_line.bindings')).rows[0].n,1);
  assert.equal((await db.query('select count(*)::int n from nsysu_line.binding_history')).rows[0].n,0);
  await db.exec('drop trigger test_fail_audit on nsysu_line.admin_unbindings;drop function nsysu_line.test_fail_audit()');
 });
 await t.test('forced release cancels queued/retry/uncertain work and proofs, audits actor, preserves diaries',async()=>{
  const now=new Date().toISOString();
  await db.query("insert into nsysu_line.link_requests values('SYNTHETIC_LINK',$1,now()+interval '10 minutes')",[identity]);
  await db.query("insert into nsysu_line.link_proofs values('SYNTHETIC_PROOF','SYNTHETIC_LINK',$1,now()+interval '10 minutes',null)",[hash]);
  for(const status of ['pending','retry','uncertain','accepted'])await db.query("insert into nsysu_line.outbox(job_key,kind,line_user,due_at,payload,status) values($1,'diary',$2,$3,$4,$5)",[status,identity,now,JSON.stringify({to:identity,messages:[]}),status]);
  const response=await request('admin-unbind',input);assert.equal(response.status,200);
  assert.equal((await response.json()).status,'unbound');
  assert.equal((await db.query('select count(*)::int n from nsysu_line.bindings')).rows[0].n,0);
  assert.deepEqual((await db.query('select status from nsysu_line.outbox order by job_key')).rows.map(r=>r.status),['accepted','cancelled','cancelled','cancelled']);
  assert.equal((await db.query('select actor::text,member from nsysu_line.admin_unbindings')).rows[0].actor,actor);
  assert.equal((await db.query('select count(*)::int n from nsysu_line.binding_history')).rows[0].n,1);
  assert.equal((await db.query('select count(*)::int n from public.sleep_logs')).rows[0].n,1);
  assert((await db.query('select used_at from nsysu_line.link_proofs')).rows[0].used_at);
  await store.dispatch('pending',line);assert.equal(calls.filter(c=>c[0]==='push').length,0);
 });
 await t.test('released account can bind to another LINE; stale admin confirmation cannot remove it',async()=>{
  await db.query("insert into nsysu_line.bindings values($1,$2,$3,'2026-11-21',true)",[other,hash,new Date().toISOString()]);
  assert.equal((await request('admin-unbind',input)).status,409);
  assert.equal((await db.query('select line_user from nsysu_line.bindings')).rows[0].line_user,other);
  await assert.rejects(db.query("insert into nsysu_line.bindings values($1,$2,now(),'2026-11-21',true)",[identity,hash]));
 });
 await t.test('public roles cannot read private memberships or invoke the authorization bridge',async()=>{
  for(const role of ['anon','authenticated']){
   await db.exec('set role '+role);
   await assert.rejects(db.query('select * from nsysu_line.bindings'));
   await assert.rejects(db.query('select nsysu_line.staff_allowed($1,$2)',[actor,sid]));
   await db.exec('reset role');
  }
 });
 await t.test('LINE profile requests are read-only, use private headers and handle failure',async()=>{
  const requests=[];const transport=new LineTransport('SYNTHETIC_CHANNEL_TOKEN',async(url,options)=>{requests.push({url,options});return new Response(JSON.stringify({displayName:'SYNTHETIC Name'}));});
  assert.equal(await transport.profile(identity),'SYNTHETIC Name');assert.equal(requests[0].options.method,'GET');
  transport.request=async()=>new Response('{}',{status:404});assert.equal(await transport.profile(identity),null);
 });
});
