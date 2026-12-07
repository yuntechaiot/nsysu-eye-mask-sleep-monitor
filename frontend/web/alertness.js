'use strict';

async function openAlertness(member, requestedDay) {
  // The participant capability is required even in a browser with a staff session.
  if (invitationMember !== member || !invitationToken || !await ensureDiaryAccess(member)) {
    if (invitationMember !== member || !invitationToken) showLinkState();
    return;
  }
  const form = el('alertness-form');
  form.reset();
  const day = el('alertness-date');
  day.max = today();
  day.value = requestedDay || day.max;
  el('alertness-error').textContent = '';
  el('alertness-receipt').hidden = true;
  form.hidden = false;
  showPage('alertness-page');
}

async function submitAlertness(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = el('alertness-submit');
  if (button.disabled) return;
  const issue = el('alertness-error');
  issue.textContent = '';
  const details = new FormData(form);
  const date = details.get('assessment-date');
  button.disabled = true;
  button.textContent = '正在送出…';
  try {
    const result = await diaryRPC('submit_invited_alertness', {
      p_member_id: invitationMember, p_invite: invitationToken,
      p_assessment_date: date, p_score: Number(details.get('alertness')),
    });
    if (result.status !== 'success') throw Error('評估尚未儲存，請重試。');
    const receipt = el('alertness-receipt');
    receipt.textContent = date + (result.already_recorded ? ' 的警覺程度已填寫。需要更正時，請聯繫研究團隊。' : ' 的警覺程度已送出。');
    form.hidden = true;
    receipt.hidden = false;
    receipt.focus();
  } catch (error) {
    issue.textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = '送出評估';
  }
}
