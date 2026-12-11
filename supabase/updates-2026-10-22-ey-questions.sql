-- PRA Admin: the Early Years weekly questions (22 October 2026). Run once in
-- Supabase > SQL Editor, after the earlier update files. Safe to run again.
--
-- Each week the Nursery and Kindergarten teachers answer a short form about their
-- class (Newsletter > Early Years questions). The questions are in the app
-- (src/lib/newsletter/eyQuestions.js); this table holds the answers, one row per
-- question, per class, per week, so two teachers answering different questions of
-- one form never overwrite each other. Seth writes the Early Years newsletter from
-- them, and they help with the progress reports at the end of the quarter.

-- 1. The answers.
create table if not exists adm_ey_answers (
  id uuid primary key default gen_random_uuid(),
  school_year text not null,               -- '2026-2027'
  quarter int not null,                    -- 2
  week int not null,                       -- 1, 2, ... as the newsletter counts them
  class_key text not null,                 -- 'nursery' or 'kindergarten'
  question text not null,                  -- 'communication.1' (section.question in eyQuestions.js)
  answer text not null default '',
  updated_by text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (school_year, quarter, week, class_key, question)
);
alter table adm_ey_answers drop constraint if exists adm_ey_answers_class_check;
alter table adm_ey_answers add constraint adm_ey_answers_class_check check (class_key in ('nursery', 'kindergarten'));
create index if not exists adm_ey_answers_quarter on adm_ey_answers (school_year, quarter);

-- 2. Who saved an answer last, and when, comes from the signed-in account.
create or replace function adm_ey_answers_stamp() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(nullif(adm_email(), ''), new.updated_by);
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  return new;
end $$;

drop trigger if exists adm_ey_answers_stamp on adm_ey_answers;
create trigger adm_ey_answers_stamp before insert or update on adm_ey_answers
  for each row execute function adm_ey_answers_stamp();

-- 3. Every member of staff can read and answer, as in the Google Doc before.
alter table adm_ey_answers enable row level security;
revoke all on adm_ey_answers from anon;
grant select, insert, update, delete on adm_ey_answers to authenticated;

drop policy if exists ey_answers_read on adm_ey_answers;
create policy ey_answers_read on adm_ey_answers for select to authenticated using (adm_is_report_staff());
drop policy if exists ey_answers_add on adm_ey_answers;
create policy ey_answers_add on adm_ey_answers for insert to authenticated with check (adm_is_report_staff());
drop policy if exists ey_answers_change on adm_ey_answers;
create policy ey_answers_change on adm_ey_answers for update to authenticated
  using (adm_is_report_staff()) with check (adm_is_report_staff());
drop policy if exists ey_answers_remove on adm_ey_answers;
create policy ey_answers_remove on adm_ey_answers for delete to authenticated using (adm_is_report_staff());

-- 4. Quarter 2, Weeks 1 and 2: the answers already in Seth's Google Doc "Weekly
--    Newsletters 2026-27" (copied 22 October 2026), each under the question it fits
--    best in the new form. Nursery's "Morning Experiences" answers went under
--    Communication & Language. An answer someone has written in The Current since
--    is left alone.
insert into adm_ey_answers (school_year, quarter, week, class_key, question, answer, updated_by) values
  ('2026-2027', 2, 1, 'nursery', 'focus.1', $t$This week, children focused on preparing for Halloween by creating decorations for our classroom. They enjoyed exploring their creativity and working together to make our learning environment festive and fun.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'nursery', 'communication.1', $t$Children enjoyed creative classroom activities and opportunities to interact and collaborate with their friends. English was naturally reinforced as children talked about their creations, shared materials, and followed simple instructions.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'nursery', 'understanding_world.1', $t$Children explored Halloween-themed decorations and participated in preparing our classroom for the celebration.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'nursery', 'understanding_world.2', $t$They became familiar with Halloween-related vocabulary, including Halloween, pumpkin, and decoration, through hands-on activities.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'nursery', 'applied_english.1', $t$This week, children reviewed the letters i and n, practised family vocabulary through making family finger puppets, and sang songs such as “If You’re Happy and You Know It.” Through singing, dancing and movement activities, they are becoming more confident using English, joining in with familiar songs and expressing themselves through actions and words.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'nursery', 'cooking.1', $t$There was no cooking this week due to the October holiday.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'nursery', 'expressive_arts.1', $t$Children created paper pumpkins by cutting and shaping paper to make Halloween decorations.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'nursery', 'expressive_arts.2', $t$This activity encouraged creativity and fine motor development while helping children explore shapes and colours.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'nursery', 'growing.1', $t$Children showed growing confidence in communicating with teachers and friends. They also demonstrated kindness, sharing, and cooperation while participating in group activities.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'nursery', 'ahead.1', $t$Next week, children will begin exploring “Plants”, discovering plants and learning about the natural world through hands-on exploration and creative activities.

For phonics focus we will review the letters m, c, t and e while exploring the ‘My Family’ unit in Doodle Town books. Children will practice tracing and fine motor skills and learn conversational vocabulary by sharing what they enjoy doing with their families at home.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'nursery', 'reminders.1', $t$Please bring one favourite item for Show & Tell on Tuesday.
Please pack a change of clothes for Water Play on Friday.$t$, 'Google Doc'),

  ('2026-2027', 2, 1, 'kindergarten', 'focus.1', $t$Phonics: Letter sound Uu.
Maths: Numbers 21–50.
Understanding the World: Caring for Plants.
Science: Growing Chia Seeds on Eggshells.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'kindergarten', 'communication.1', $t$Learned the letter sound Uu and practised identifying words beginning with the /u/ sound.
Practised letter formation by learning how to write the letter Uu and writing the letter Hh on a worksheet.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'kindergarten', 'math.1', $t$Learned to count from 21 to 50 through a turn-taking activity, with each child saying the next number in sequence.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'kindergarten', 'understanding_world.1', $t$Parts of a Plant and Their Functions.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'kindergarten', 'understanding_world.2', $t$Learned the words roots, stem, leaves, flowers, and fruit, and explored the functions of each plant part.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'kindergarten', 'science.1', $t$Planted chia seeds on eggshells.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'kindergarten', 'science.2', $t$Learned words such as seeds, eggshells, and water. Practised making predictions.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'kindergarten', 'applied_english.1', $t$Students went outside to do a scientific observation and looked at different types of flowers.
They were able to put different parts of a flower together.
They were able to explain how to grow a flower.$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'kindergarten', 'ahead.1', $t$They will continue expanding plant-related vocabulary and also look at the lifecycle of a plant.
Phonics: Letter sound G g, O o
Maths: Count and recognise numbers 21–50
Understanding the world: Caring for plants$t$, 'Google Doc'),
  ('2026-2027', 2, 1, 'kindergarten', 'reminders.1', $t$Tuesday: Show & Tell
Friday: Water Play$t$, 'Google Doc'),

  ('2026-2027', 2, 2, 'kindergarten', 'applied_english.1', $t$Students learned about caring about uncaring behaviour toward taking care of plants.
Students learned the steps in growing a plant.
Students complete their own presentation about how plants grow.
They continued to practise tracing numbers.$t$, 'Google Doc'),
  ('2026-2027', 2, 2, 'kindergarten', 'ahead.1', $t$They will complete a mini quiz on the alphabets.
They will continue topics on plants.$t$, 'Google Doc')
on conflict (school_year, quarter, week, class_key, question) do nothing;

notify pgrst, 'reload schema';

select 'Early Years questions are set up: ' || (select count(*) from adm_ey_answers) || ' answers so far.' as result;
