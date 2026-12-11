-- PRA Admin: Facebook posts that belong to no one event (8 December 2026).
-- Run on 8 December 2026 in Supabase > SQL Editor, on Bowen's word ("Success. No rows returned";
-- the header comments were left out of that run). Safe to run again.
--
-- The Photos page's "New Facebook post…" button makes a post whose photos can come from
-- any album. Such a post has no event_id, and its photo_codes hold the photos' ids
-- (adm_event_photos.id) instead of their codes, which are only unique inside one album.
-- A post of an event is unchanged: event_id set, photo_codes holding codes.
-- The facebook-post function reads both (supabase/functions/facebook-post/index.ts);
-- deploy it again after running this.
--
-- The row rules need nothing new: office accounts may already do anything with
-- adm_event_posts (staff_all), and the photo routine only reads and writes the posts of
-- the events it works on.

alter table adm_event_posts alter column event_id drop not null;

comment on column adm_event_posts.event_id is
  'The event the post is about; empty for a post made with New Facebook post… on the Photos page.';
comment on column adm_event_posts.photo_codes is
  'The photos, in posting order (the first leads): their codes in an event''s post, their ids (adm_event_photos.id) in a post with no event.';
