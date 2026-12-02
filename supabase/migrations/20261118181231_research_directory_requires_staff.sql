-- Local release candidate only. Apply to the cloud only after user acceptance.
-- The personal invitation RPCs retain their existing capability authorization.
revoke all on table public.participant_invites from anon;
revoke select(member_id) on public.participant_invites from anon;
drop policy if exists published_invite_codes on public.participant_invites;
create policy staff_invite_codes on public.participant_invites for select to authenticated
using (
  (select public.diary_staff_status())
  and exists (select 1 from public.research_participants p where p.member_id = participant_invites.member_id)
);
comment on table public.participant_invites is 'Research invitation codes; directory requires current staff authorization. Personal capability RPCs do not enumerate participants.';
