import { formatDate, rupees } from '../../src/format';

const text = (name, label, extra) => ({ name, label, required: true, ...extra });
const optional = (name, label, extra) => ({ name, label, ...extra });
const number = (name, label, extra) => ({ name, label, type: 'number', required: true, min: 0, default: 0, ...extra });
const image = (name = 'image') => text(name, 'Image URL', { type: 'url' });

const teams = [text('team1', 'Home team'), text('team2', 'Away team')];
const date = text('date', 'Date', { type: 'date' });
const stat = (key, label) => ['home', 'away'].map((side) => number(`stats.${key}.${side}`, `${label}, ${side}`));

/**
 * Each section of the admin area. `path` is the write route, `list` the read
 * route, `unwrap` picks the rows, `row` returns the title and the detail line.
 */
export const resources = {
  matches: {
    title: 'Results', one: 'result', path: '/api/admin/matches', unwrap: (d) => d.matches,
    fields: [...teams, number('team1_score', 'Home score'), number('team2_score', 'Away score'), date, text('venue', 'Venue'), text('category', 'Sport'), text('mvp', 'MVP')],
    row: (m) => [`${m.team1} ${m.team1_score} – ${m.team2_score} ${m.team2}`, `${m.category}, ${formatDate(m.date)}`]
  },
  fixtures: {
    title: 'Fixtures', one: 'fixture', path: '/api/admin/upcoming-matches', leaderPath: '/api/admin/my-upcoming-matches', list: '/api/upcoming_matches',
    fields: [...teams, date, text('time', 'Start time', { type: 'time' }), text('venue', 'Venue'), text('category', 'Sport', { adminOnly: true })],
    row: (m) => [`${m.team1} v ${m.team2}`, `${m.category}, ${formatDate(m.date)} at ${m.time}`]
  },
  live: {
    title: 'Live matches', one: 'live match', path: '/api/admin/live-matches',
    note: 'Setting a match to finished awards prediction points straight away, using the score you save.',
    fields: [
      text('sport', 'Sport'), text('venue', 'Venue'), ...teams,
      number('team1_score', 'Home score'), number('team2_score', 'Away score'),
      text('status', 'Status', { type: 'select', options: ['upcoming', 'live', 'finished'], default: 'upcoming' }),
      text('time', 'Clock or start time'), optional('url', 'YouTube embed URL', { type: 'url', full: true }),
      ...stat('possession', 'Possession %'), ...stat('shots', 'Shots'), ...stat('shots_on_target', 'On target'), ...stat('fouls', 'Fouls'),
      { name: 'events', label: 'Events', type: 'events', default: [] }
    ],
    prepare: (doc, rows, editing) => (editing ? doc : { ...doc, id: String(Math.max(0, ...rows.map((r) => Number(r.id) || 0)) + 1) }),
    row: (m) => [`${m.team1} ${m.team1_score} – ${m.team2_score} ${m.team2}`, `${m.sport}, ${m.status}, ${m.time}`]
  },
  clubs: {
    title: 'Clubs', one: 'club', path: '/api/admin/clubs', list: '/api/clubs',
    fields: [text('name', 'Name', { hint: 'Fixtures are matched by sport, so use “Football Club” for Football.' }), text('type', 'Type', { type: 'select', options: ['Team Sports', 'Racket Sports', 'Individual Sports'], default: 'Team Sports' }), text('description', 'Description', { type: 'textarea' }), image(), number('players', 'Members', { createOnly: true, hidden: true }), number('matches', 'Matches played')],
    row: (c) => [c.name, `${c.type}, ${c.players} members`]
  },
  users: {
    title: 'Users', one: 'user', path: '/api/admin/users', unwrap: (d) => d.users,
    note: 'To make someone a club leader, open Players.',
    fields: [text('name', 'Name'), text('email', 'Email', { type: 'email' }), text('password', 'Password', { type: 'password', createOnly: true, minLength: 8 }), optional('mobile', 'Mobile number'), optional('year', 'Year', { type: 'select', options: ['', 'First Year', 'Second Year', 'Third Year', 'Final Year'] }), optional('department', 'Department'), text('role', 'Role', { type: 'select', options: ['user', 'admin'], default: 'user' }), { name: 'isActive', label: 'Can sign in', type: 'checkbox', default: true, editOnly: true }],
    row: (u) => [u.name, `${u.email}, ${u.role.replace('_', ' ')}${u.isActive ? '' : ', deactivated'}`]
  },
  turfs: {
    title: 'Turfs', one: 'turf', path: '/api/admin/turfs', list: '/api/turfs', key: 'id',
    fields: [text('name', 'Name'), text('location', 'Location'), number('price', 'Price (₹)', { min: 1, default: 500 }), image('imageUrl'), { name: 'availability', label: 'Open for booking', type: 'checkbox', default: true }],
    row: (t) => [t.name, `${t.location}, ₹${t.price}${t.availability ? '' : ', closed'}`]
  },
  news: {
    title: 'News', one: 'story', path: '/api/admin/news', list: '/api/news',
    fields: [text('title', 'Title'), text('category', 'Category'), text('description', 'Summary', { type: 'textarea' }), optional('content', 'Full story', { type: 'textarea', hint: 'Leave an empty line between paragraphs.' }), image()],
    row: (n) => [n.title, `${n.category}, ${formatDate(n.date)}`]
  },
  gallery: {
    title: 'Gallery', one: 'photo', path: '/api/admin/gallery', list: '/api/gallery',
    fields: [text('title', 'Title'), text('category', 'Category'), image(), optional('description', 'Description', { type: 'textarea' })],
    prepare: (doc, rows, editing) => (editing ? doc : { ...doc, id: Math.max(0, ...rows.map((r) => r.id || 0)) + 1, likes: 0, views: 0 }),
    row: (g) => [g.title, `${g.category}, ${g.likes || 0} likes`]
  },
  quiz: {
    title: 'Quiz', one: 'question', path: '/api/admin/quiz',
    unwrap: (d) => (Array.isArray(d) ? d : d.questions),
    fields: [text('question', 'Question', { type: 'textarea' }), text('options', 'Options, one per line', { type: 'lines', default: [] }), text('correctAnswer', 'Correct answer', { hint: 'Must match one of the options exactly.' }), text('category', 'Sport'), text('difficulty', 'Difficulty', { type: 'select', options: ['easy', 'medium', 'hard'], default: 'easy' })],
    check: (q) => (q.options.length < 2 ? 'Add at least two options' : !q.options.includes(q.correctAnswer) && 'The correct answer must match one of the options'),
    row: (q) => [q.question, `${q.category}, ${q.difficulty}`]
  },
  reviews: {
    title: 'Reviews', one: 'review', path: '/api/admin/reviews', list: '/api/review', readOnly: true, fields: [],
    row: (r) => [r.review, `${r.name}, ${r.position}`]
  },
  bookings: {
    title: 'Bookings', one: 'booking', path: '/api/admin/bookings', readOnly: true, fields: [],
    removeWord: 'Cancel', removed: 'Booking cancelled', canRemove: (b) => b.active,
    removeText: (b) => `${b.turfName} on ${formatDate(b.date)} at ${b.slot} will be free to book again.${b.paid ? ' This booking was paid online, so you also need to refund it in Stripe.' : ''}`,
    row: (b) => [`${b.turfName}, ${formatDate(b.date)} at ${b.slot}`, [b.user ? `${b.user.name}, ${b.user.mobile || b.user.email}` : 'Deleted user', rupees(b.price), b.status === 'confirmed' ? (b.paid ? 'paid online' : 'pay at the ground') : b.status === 'pending' ? 'awaiting payment' : 'cancelled'].join(', ')]
  },
  messages: {
    title: 'Messages', one: 'message', path: '/api/admin/messages', readOnly: true, fields: [],
    row: (m) => [m.message, `${m.name}, ${m.email}, ${formatDate(m.createdAt)}`]
  }
};
