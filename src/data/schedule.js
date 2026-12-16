// Weekly timetable for 2026-2027, from the workbook "Schedule 2026-2027"
// (sheets Nursery+Kindy, Year 1-6, Teacher's schedule and Duty; updated
// 16 November 2026 from Hien's and Seth's answers of 12-13 November). These are only the
// starting values: once someone edits the schedule in the app it is stored in
// adm_settings (key 'schedule') and that copy is used instead.
//
// A row is either one thing for the whole week ({ time, all, kind }) or five
// cells, Monday to Friday ({ time, days: [cell × 5] }). A cell is
// { s: subject, t: [teachers], kind?, r? }; `kind` marks the rows that are not
// lessons: 'routine' (arrival, pick-up), 'homeroom', 'break' or 'lunch'; `r`
// is a room for that one lesson when it is not the usual one.
//
// Rooms: from Ms. Hien's answer of 14 December 2026 (email "Room for each
// class / Phòng học của từng lớp"): every room by level and each class's
// room. She wrote "Year 3" for Room 2.2, which is the Year 2-3 class. The
// kitchen and the courtyard (PE) are from Bowen (10 December 2026). The
// art room's bookings are from the sheet's "Room's schedule" tab.

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
export const DAYS_VI = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu']

const c = (s, ...t) => ({ s, t })
const week = (cell) => DAYS.map(() => ({ ...cell, t: [...(cell.t || [])] }))
const all = (time, label, kind, t = []) => ({ time, all: label, kind, t })
const SNACK = { s: 'Snack / Break', t: [], kind: 'break' }

const SOLO = 'Ms. Solo'
const CALEB = 'Mr. Caleb'
const KIU = 'Ms. Kiu'
const DAVID = 'Mr. David'
const BOWEN = 'Mr. Bowen'
const SETH = 'Mr. Seth'
const DUYEN = 'Ms. Duyen'
const THAM_V = 'Ms. Thắm V'
const THAM_N = 'Ms. Tham N'
const THANH = 'Ms. Thanh'
const THOA = 'Ms. Thoa'
const CHIEN = 'Mr. Chiến'
const VI = 'Ms. Vi'

const primaryMorning = (homeroom, p1, p2, p3) => [
  all('8:00–8:30', 'Arrival / Soft Start', 'routine'),
  all('8:30–8:45', 'Homeroom', 'homeroom', [homeroom]),
  { time: '8:45–9:35', days: week(p1) },
  { time: '9:35–10:25', days: week(p2) },
  all('10:25–10:45', 'Snack / Break', 'break'),
  { time: '10:45–11:35', days: week(p3) },
]

// Years 2 to 5 share their afternoons.
const afternoonY2to5 = () => [
  all('11:35–12:25', 'Lunch', 'lunch'),
  { time: '12:25–13:15', days: [c('Review', THAM_V, VI), c('Movement & Exercise', CHIEN), c('Boredom', THAM_V), c('Movement & Exercise', CHIEN), c('Boredom', CALEB)] },
  { time: '13:15–14:05', days: [c('Book Worms', CALEB), c('Wellbeing', KIU), c('Craft', VI), c('Review', THAM_V, VI), c('Craft, then snack at 13:45', THAM_V, VI)] },
  { time: '14:05–14:25', days: [SNACK, SNACK, SNACK, SNACK, c('Cooking', SETH)].map((x) => ({ ...x })) },
  { time: '14:25–15:15', days: [c('Technology', CALEB), c('Everyday Experts', CALEB), c('Dance', CALEB), c('Everyday Experts', CALEB), c('Cooking', SETH)] },
]

export const DEFAULT_SCHEDULE = {
  version: 1,
  schoolYear: '2026-2027',
  classes: [
    {
      key: 'nursery', name: 'Nursery', yearGroups: ['Nursery'], room: 'Room 1.3', homeroom: THAM_N,
      rows: [
        all('8:00–8:30', 'Welcome / Drop-off', 'routine'),
        { time: '8:30–9:15', days: week(c('Learning time', THAM_N, THOA)) },
        { time: '9:15–10:00', days: week(c('Learning time', THAM_N, THOA)) },
        all('10:00–10:30', 'Snack and play', 'break'),
        { time: '10:30–11:15', days: week(c('Learning time', THAM_N, THOA)) },
        all('11:15–13:45', 'Lunch and nap', 'lunch'),
        { time: '13:45–14:30', days: week(c('Learning time', SOLO, THOA)) },
        all('14:30–15:15', 'Snack and play', 'break'),
        all('15:15–15:30', 'Goodbye / Pick-up', 'routine'),
        all('15:30–16:00', 'Teacher time', 'routine'),
      ],
    },
    {
      key: 'kindergarten', name: 'Kindergarten', yearGroups: ['Kindergarten'], room: 'Room 1.4', homeroom: THANH,
      rows: [
        all('8:00–8:30', 'Welcome / Drop-off', 'routine'),
        { time: '8:30–9:15', days: week(c('Outside play', THANH)) },
        { time: '9:15–10:00', days: week(c('Phonics and Math', THANH)) },
        all('10:00–10:30', 'Snack and play', 'break'),
        { time: '10:30–11:15', days: week(c('Literacy', KIU)) },
        all('11:15–13:45', 'Lunch and nap', 'lunch'),
        { time: '13:45–14:45', days: week(c('Understanding the World', THANH)) },
        all('14:45–15:15', 'Snack and play', 'break'),
        all('15:15–15:30', 'Goodbye / Pick-up', 'routine'),
        all('15:30–16:00', 'Teacher time', 'routine'),
      ],
    },
    {
      key: 'year1', name: 'Year 1', yearGroups: ['Year 1'], room: 'Room 2.5', homeroom: SOLO,
      rows: [
        ...primaryMorning(SOLO, c('English', SOLO), c('Math', SOLO), c('Science', SOLO)),
        all('11:35–12:25', 'Lunch', 'lunch'),
        { time: '12:25–13:15', days: [c('Boredom', DUYEN), c('Practice, Presentation & Play', SOLO), c('Technology', DUYEN), c('Cooking', SETH), c('Crafts', DUYEN)] },
        { time: '13:15–14:05', days: [c('Movement & Exercise', CHIEN), c('Master Minds', SETH), c('Movement & Exercise', CHIEN), c('Cooking', SETH), c('Review', DUYEN)] },
        all('14:05–14:25', 'Snack / Break', 'break'),
        { time: '14:25–15:15', days: [c('Practice, Presentation & Play', SOLO), c('Boredom', DUYEN), c('Crafts', DUYEN), c('Technology', DUYEN), c('Boredom', SOLO)] },
      ],
    },
    {
      key: 'year2_3', name: 'Year 2–3', yearGroups: ['Year 2', 'Year 3'], room: 'Room 2.2', homeroom: CALEB,
      rows: [...primaryMorning(CALEB, c('English', CALEB), c('Math', CALEB), c('Science', CALEB)), ...afternoonY2to5()],
    },
    {
      key: 'year5', name: 'Year 5', yearGroups: ['Year 4', 'Year 5', 'Year 6'], room: 'Room 2.1', homeroom: KIU,
      rows: [...primaryMorning(KIU, c('English', KIU), c('Science', KIU), c('Math', DAVID)), ...afternoonY2to5()],
    },
    {
      key: 'year7', name: 'Year 7', yearGroups: ['Year 7'], room: 'Room 2.4', homeroom: BOWEN,
      rows: [
        all('8:00–8:30', 'Arrival / Soft Start', 'routine'),
        all('8:30–8:45', 'Homeroom', 'homeroom', [BOWEN]),
        { time: '8:45–9:35', days: week(c('Science', BOWEN)) },
        { time: '9:35–10:25', days: week(c('English', DAVID)) },
        all('10:25–10:45', 'Snack / Break', 'break'),
        { time: '10:45–11:35', days: week(c('Math', BOWEN)) },
        { time: '11:35–12:25', days: [c('Social Studies', KIU), c('Think Smart', KIU), c('Social Studies', KIU), c('Think Smart', DAVID), c('Review: Social Studies / Think Smart', KIU)] },
        all('12:25–13:15', 'Lunch', 'lunch'),
        { time: '13:15–14:05', days: [c('Science Workshop', SETH), c('Movement', CALEB), c('Science Workshop', SETH), c('Movement', CALEB), c('Science Workshop', SETH)] },
        all('14:05–14:25', 'Snack / Break', 'break'),
        { time: '14:25–15:20', days: [c('Review', DAVID), c('Maker Space', DAVID), c('Maker Space', DAVID), c('Review', BOWEN), c('Wellbeing', KIU)] },
      ],
    },
    {
      key: 'teens', name: 'Teens', yearGroups: ['Year 8', 'Year 9', 'Upper Secondary'], room: 'Room 2.3', homeroom: DAVID,
      note: 'Blocks 1 and 2 follow each student’s own program.',
      rows: [
        all('8:00–8:30', 'Arrival / Soft Start', 'routine'),
        all('8:30–8:45', 'Homeroom', 'homeroom', [DAVID]),
        { time: '8:45–9:35', days: week(c('Block 1', DAVID)) },
        { time: '9:35–10:25', days: week(c('Block 1', BOWEN)) },
        all('10:25–10:45', 'Snack / Break', 'break'),
        { time: '10:45–11:35', days: week(c('Block 2', SETH)) },
        { time: '11:35–12:25', days: [c('Block 2', VI), c('Block 2', VI), c('Block 2', BOWEN), c('Block 2', BOWEN), c('Block 2', BOWEN)] },
        all('12:25–13:15', 'Lunch', 'lunch'),
        { time: '13:15–14:05', days: [c('Study time', DAVID), c('Movement', CALEB), c('Study time', DAVID), c('Movement', CALEB), c('Science Workshop or Study time', DAVID)] },
        all('14:05–14:25', 'Snack / Break', 'break'),
        { time: '14:25–15:20', days: [c('Study time', BOWEN), c('Maker Space', DAVID), c('Maker Space', DAVID), c('Wellbeing', KIU), c('Study time', BOWEN)] },
      ],
    },
  ],
  // Playground and gate duty: who is where, Monday to Friday.
  duties: [
    { time: '8:00–8:30', area: 'Gate', classes: 'All', who: week({ t: [DUYEN] }).map((x) => x.t) },
    { time: '8:00–8:30', area: 'Treehouse', classes: 'All', who: week({ t: [THAM_V] }).map((x) => x.t) },
    { time: '8:00–8:30', area: 'Yard', classes: 'All', who: week({ t: [THANH, THAM_N] }).map((x) => x.t) },
    { time: '8:30–8:45', area: 'Gate (late arrivals)', classes: 'All', who: week({ t: [VI] }).map((x) => x.t) },
    { time: '10:25–10:45', area: 'Yard', classes: 'Year 1 – Teens', who: [[DAVID], [DUYEN], [DUYEN], [DAVID], [SETH]] },
    { time: '10:25–10:45', area: 'Jungle', classes: 'Year 1 – Teens', who: [[DUYEN], [CALEB], [SOLO], [DUYEN], [DUYEN]] },
    { time: '11:35–12:10', area: 'Cafeteria (lunch)', classes: 'Year 1–5', who: week({ t: [THAM_V] }).map((x) => x.t) },
    { time: '12:10–12:25', area: 'Treehouse and yard', classes: 'Year 1–5', who: [[CALEB], [SOLO], [DAVID], [SOLO], [THAM_V]] },
    { time: '12:25–13:15', area: 'Cafeteria, yard and treehouse', classes: 'Year 7 – Teens', who: [[KIU], [SETH], [KIU], [BOWEN], [BOWEN]] },
    { time: '14:05–14:25', area: 'Cafeteria, yard and treehouse', classes: 'Year 1 – Teens', who: [[CALEB], [DUYEN], [THAM_V], [KIU], [DAVID]] },
    { time: '15:15–15:30', area: 'Gate (pick-up)', classes: 'All', who: week({ t: [VI] }).map((x) => x.t) },
  ],
  // The rooms, level by level in Ms. Hien's order (level 0: not in a
  // building level). A room named anywhere else in the schedule is shown too,
  // after these.
  rooms: [
    { name: 'Room 1.1', level: 1, note: 'Ms. Hien’s room' },
    { name: 'Room 1.2', level: 1, note: '' },
    { name: 'Room 1.3', level: 1, note: 'Nursery' },
    { name: 'Room 1.4', level: 1, note: 'Kindergarten' },
    { name: 'Art room (1.5)', level: 1, note: 'Art, Science Workshop and Maker Space' },
    { name: 'Room 2.1', level: 2, note: 'Year 5' },
    { name: 'Room 2.2', level: 2, note: 'Year 2–3' },
    { name: 'Room 2.3', level: 2, note: 'Teens' },
    { name: 'Teacher room', level: 2, note: '' },
    { name: 'Room 2.4', level: 2, note: 'Year 7' },
    { name: 'Library', level: 2, note: '' },
    { name: 'Room 2.5', level: 2, note: 'Year 1' },
    { name: 'Room 3.1', level: 3, note: '' },
    { name: 'Kitchen', level: 0, note: 'Cooking' },
    { name: 'Courtyard', level: 0, note: 'PE' },
  ],
  // Lessons with these names are held in that room, whichever class has them.
  roomRules: [
    { subject: 'Science Workshop', room: 'Art room (1.5)' },
    { subject: 'Maker Space', room: 'Art room (1.5)' },
    { subject: 'Cooking', room: 'Kitchen' },
    { subject: 'Movement & Exercise', room: 'Courtyard' },
    { subject: 'Movement', room: 'Courtyard' },
  ],
  // Room use that is not a class lesson, every week (days: 0 = Monday …
  // 4 = Friday; `what` is an optional note). From the sheet's "Room's
  // schedule" tab; Bowen's Thursday booking is 8:30–9:35, for a Year 7 science
  // lab (10 Dec 2026).
  bookings: [
    { room: 'Art room (1.5)', time: '8:30–9:35', days: [3], what: 'Y7 Science lab', who: [BOWEN] },
    { room: 'Art room (1.5)', time: '9:30–11:00', days: [4], what: '', who: ['Landon'] },
  ],
}
