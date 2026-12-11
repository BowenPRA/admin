-- PRA Admin: the photos login for the Claude photo routine (1 December 2026).
-- Run by Bowen in Supabase > SQL Editor on 2 December 2026 ("Success. No rows returned").
-- Safe to run again.
--
-- Staff press "Ask Claude to choose and write" on an event in the Photos tab. That sets
-- the event's status to 'requested'. A Claude Code cloud routine (repository BowenPRA/photos,
-- the same way the inbox triage runs) signs in as photos@pra.edu.vn, made by
-- scripts/create-photos-account.mjs with app_metadata.role = 'photos'. It:
--   - reads the event, its photos and the newsletters around its date;
--   - chooses and orders the photos, writes titles, captions, tags, privacy flags, the
--     description, notes and a draft post, and delists the photos it leaves out;
--   - adds the edited looks (A, B, C) to the private photo bucket;
--   - sets the event back to 'ready'.
--
-- What the photos login may do, and nothing else:
--   adm_photo_events      read, update
--   adm_event_photos      read, add, update (never the sign-off or the website choice)
--   adm_event_posts       read, add, update drafts only
--   adm_newsletters,
--   adm_newsletter_parts  read
--   bucket adm-event-photos  read, add, replace
-- It can delete nothing. No child's name is stored by any of this.

-- 1. The photo tables.
drop policy if exists photos_read on adm_photo_events;
create policy photos_read on adm_photo_events for select to authenticated using (adm_role() = 'photos');
drop policy if exists photos_change on adm_photo_events;
create policy photos_change on adm_photo_events for update to authenticated
  using (adm_role() = 'photos') with check (adm_role() = 'photos');

drop policy if exists photos_read on adm_event_photos;
create policy photos_read on adm_event_photos for select to authenticated using (adm_role() = 'photos');
drop policy if exists photos_add on adm_event_photos;
create policy photos_add on adm_event_photos for insert to authenticated with check (adm_role() = 'photos');
drop policy if exists photos_change on adm_event_photos;
create policy photos_change on adm_event_photos for update to authenticated
  using (adm_role() = 'photos') with check (adm_role() = 'photos');

drop policy if exists photos_read on adm_event_posts;
create policy photos_read on adm_event_posts for select to authenticated using (adm_role() = 'photos');
drop policy if exists photos_add on adm_event_posts;
create policy photos_add on adm_event_posts for insert to authenticated
  with check (adm_role() = 'photos' and status = 'draft');
drop policy if exists photos_change on adm_event_posts;
create policy photos_change on adm_event_posts for update to authenticated
  using (adm_role() = 'photos' and status = 'draft') with check (adm_role() = 'photos' and status = 'draft');

-- 2. Only a person signs a photo off against the no-photo list, and only the office chooses
--    photos for the website. The photos login can never set either, whatever it sends.
create or replace function adm_photos_login_guard() returns trigger
language plpgsql as $$
begin
  if adm_role() <> 'photos' then return new; end if;
  if tg_op = 'INSERT' then
    new.cleared := false; new.cleared_by := null; new.cleared_on := null; new.website := null;
    return new;
  end if;
  if new.cleared is distinct from old.cleared or new.cleared_by is distinct from old.cleared_by
     or new.cleared_on is distinct from old.cleared_on or new.website is distinct from old.website then
    raise exception 'The photos login cannot change a sign-off or the website choice.';
  end if;
  return new;
end $$;
drop trigger if exists adm_photos_login_guard on adm_event_photos;
create trigger adm_photos_login_guard before insert or update on adm_event_photos
  for each row execute function adm_photos_login_guard();

-- 3. The newsletters, read only: the routine takes the facts about an event from them.
drop policy if exists photos_read on adm_newsletters;
create policy photos_read on adm_newsletters for select to authenticated using (adm_role() = 'photos');
drop policy if exists photos_read on adm_newsletter_parts;
create policy photos_read on adm_newsletter_parts for select to authenticated using (adm_role() = 'photos');

-- 4. The private photo bucket: read, add and replace pictures. No delete.
drop policy if exists adm_event_photos_login_read on storage.objects;
create policy adm_event_photos_login_read on storage.objects for select to authenticated
  using (bucket_id = 'adm-event-photos' and adm_role() = 'photos');
drop policy if exists adm_event_photos_login_add on storage.objects;
create policy adm_event_photos_login_add on storage.objects for insert to authenticated
  with check (bucket_id = 'adm-event-photos' and adm_role() = 'photos');
drop policy if exists adm_event_photos_login_replace on storage.objects;
create policy adm_event_photos_login_replace on storage.objects for update to authenticated
  using (bucket_id = 'adm-event-photos' and adm_role() = 'photos')
  with check (bucket_id = 'adm-event-photos' and adm_role() = 'photos');
