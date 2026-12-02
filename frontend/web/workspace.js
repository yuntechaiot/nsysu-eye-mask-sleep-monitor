/* Management navigation stays in the same server-held Streamlit session. */
'use strict';
function notifyResearchLogout(){}
function notifyResearchSession(){}
async function workspaceAuth(){
 if(session){try{if(await diaryRPC('diary_staff_status',{})===true)return true;}catch(error){showToast(error.message,'error');return false;}}
 await goWorkspace();return false;
}
async function goWorkspace(event){event?.preventDefault();if(window.NSYSU_EMBED){setRoute('dashboard');return;}window.NSYSUFeedback?.start('navigation');location.assign(config.dashboard_url);}
async function goQR(event){
 event?.preventDefault();if(!await workspaceAuth())return;
 const prior=currentMember||sessionStorage.getItem('nsysu-selected-member');
 showMemberEntry('diary');setRoute('qr',prior);
 if(await loadParticipants()&&prior&&participants.some(p=>p.member_id===prior))await selectParticipant(prior,false);
}
async function openResearch(event){return goWorkspace(event);}
function lineNotice(){if(config.simulated&&!el('test-mode-notice')){const notice=document.createElement('p');notice.id='test-mode-notice';notice.className='info-box';notice.textContent='隔離驗收：合成資料，不發送 LINE。';document.getElementById('main').prepend(notice);}}
