// Run against a throwaway database: TEST_MONGO_URI=mongodb://... npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const mongoose = require('mongoose');

const uri = process.env.TEST_MONGO_URI;
if (!uri || !/test/i.test(uri)) throw new Error('Set TEST_MONGO_URI to a database whose name contains "test"');
const PORT = process.env.TEST_PORT || '5098';
const base = `http://127.0.0.1:${PORT}`;
const paid = `http://127.0.0.1:${Number(PORT) + 1}`;
const dayAhead = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const cwd = path.join(__dirname, '..');
const env = { ...process.env, PORT, MONGO_URI: uri, JWT_SECRET: 'test-secret', NODE_ENV: 'test', EMAIL_USER: '', EMAIL_PASS: '', STRIPE_SECRET_KEY: '', GOOGLE_API_KEY: '', ADMIN_EMAIL: 'admin@example.com', ADMIN_PASSWORD: 'admin-pass-1' };
let server, paidServer, db; const tokens = {};

const call = async (method, url, body, token, host = base) => {
  const res = await fetch(host + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  return { status: res.status, body: await res.json().catch(() => null) };
};
const run = (file) => new Promise((resolve, reject) => spawn(process.execPath, [file], { cwd, env, stdio: 'inherit' }).on('exit', (code) => code ? reject(new Error(`${file} exited ${code}`)) : resolve()));
const users = () => db.collection('users');
const signIn = async (email, password) => {
  assert.equal((await call('POST', '/api/auth/login', { email, password })).status, 200);
  const { otp } = await users().findOne({ email });
  const res = await call('POST', '/api/auth/verify-otp', { email, otp });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body.token;
};

before(async () => {
  await mongoose.connect(uri); db = mongoose.connection.db; await db.dropDatabase();
  await run('seed.js'); await run('createAdmin.js');
  const start = async (url, extra, args = []) => {
    const child = spawn(process.execPath, [...args, 'server.js'], { cwd, env: { ...env, ...extra }, stdio: ['ignore', 'ignore', 'inherit'] });
    for (let i = 0; i < 100; i++) { try { if ((await fetch(`${url}/api/health`)).ok) return child; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 100)); }
    throw new Error('server did not start');
  };
  server = await start(base, {});
  paidServer = await start(paid, { PORT: String(Number(PORT) + 1), STRIPE_SECRET_KEY: 'fake' }, ['-r', './tests/fakeStripe.js']);
});
after(async () => { server?.kill(); paidServer?.kill(); await db?.dropDatabase(); await mongoose.disconnect(); });

test('public pages have data', async () => {
  for (const url of ['clubs', 'result', 'recent_matches', 'upcoming_matches', 'events', 'news', 'funfacts', 'gallery', 'turfs', 'live_matches', 'game/live-matches', 'result?sport=Football&time=This%20Season', 'upcoming_matches/football']) {
    const res = await call('GET', `/api/${url}`);
    assert.equal(res.status, 200, url); assert.ok(res.body.length > 0, `${url} is empty`);
  }
  assert.equal((await call('GET', '/api/result?sport=%5B(')).status, 200);
  const club = await call('GET', '/api/club-details/Football%20Club');
  assert.equal(club.status, 200); assert.ok(club.body.recent.length && club.body.upcoming.length);
  assert.equal((await call('GET', '/api/club-details/nope')).status, 404);
  assert.equal((await call('GET', '/api/nope')).status, 404);
});

test('register, sign in with the code, and reset the password', async () => {
  const email = 'student@example.com';
  assert.equal((await call('POST', '/api/auth/register', { name: 'Sam Student', email, password: 'first-pass', year: 'First Year', department: 'Physics' })).status, 201);
  assert.equal((await call('POST', '/api/auth/verify-otp', { email })).status, 400);
  assert.equal((await call('POST', '/api/auth/verify-otp', { email, otp: '000000' })).status, 400);
  assert.equal((await call('POST', '/api/auth/reset-password', { email, newPassword: 'stolen-pass' })).status, 400);
  await signIn(email, 'first-pass');
  assert.equal((await call('POST', '/api/auth/forgot-password', { email })).status, 200);
  const { resetToken } = await users().findOne({ email });
  assert.equal((await call('POST', '/api/auth/verify-reset-token', { email, otp: resetToken })).status, 200);
  assert.equal((await call('POST', '/api/auth/reset-password', { email, resetToken, newPassword: 'second-pass' })).status, 200);
  assert.equal((await call('POST', '/api/auth/login', { email, password: 'first-pass' })).status, 400);
  tokens.student = await signIn(email, 'second-pass');
  tokens.admin = await signIn('admin@example.com', 'admin-pass-1');
  const me = await call('GET', '/api/auth/me', null, tokens.student);
  assert.equal(me.body.name, 'Sam Student'); assert.equal(me.body.password, undefined);
});

test('join and leave a club', async () => {
  const [first, second] = (await call('GET', '/api/clubs')).body;
  assert.equal((await call('POST', `/api/clubs/${first._id}/join`)).status, 401);
  assert.equal((await call('POST', `/api/clubs/${first._id}/join`, {}, tokens.student)).status, 200);
  assert.equal((await call('POST', `/api/clubs/${second._id}/join`, {}, tokens.student)).status, 409);
  assert.equal((await call('GET', '/api/clubs/my-club', null, tokens.student)).body[0].players, first.players + 1);
  assert.equal((await call('POST', '/api/clubs/leave', {}, tokens.student)).status, 200);
});

test('predictions score once, when the match finishes', async () => {
  const match = (await call('GET', '/api/live_matches')).body.find((m) => m.sport === 'Football' && m.status === 'live');
  const guess = { matchId: match._id, team1Score: 3, team2Score: 1 };
  assert.equal((await call('POST', '/api/me/predictions', guess)).status, 401);
  assert.equal((await call('POST', '/api/me/predictions', { ...guess, team1Score: -1 }, tokens.student)).status, 400);
  assert.equal((await call('POST', '/api/me/predictions', guess, tokens.student)).status, 201);
  assert.equal((await call('POST', '/api/me/predictions', guess, tokens.student)).status, 409);
  const update = { team1_score: 3, team2_score: 1, status: 'finished' };
  assert.equal((await call('PUT', `/api/admin/live-matches/${match._id}`, update, tokens.student)).status, 403);
  assert.equal((await call('PUT', `/api/admin/live-matches/${match._id}`, update, tokens.admin)).status, 200);
  await call('PUT', `/api/admin/live-matches/${match._id}`, update, tokens.admin);
  const { profile, predictions } = (await call('GET', '/api/me/predictions', null, tokens.student)).body;
  assert.equal(predictions[0].points, 5); assert.equal(profile.total_point, 5); assert.equal(profile.accuracy, 1);
  const leader = (await call('GET', '/api/leader')).body[0];
  assert.equal(leader.name, 'Sam Student'); assert.equal(leader.email, undefined);
});

test('quiz hides the answer and scores each question once', async () => {
  const { body: question } = await call('GET', '/api/quiz/random-question', null, tokens.student);
  assert.equal(question.correctAnswer, undefined);
  const { correctAnswer } = await db.collection('quizzes').findOne({ question: question.question });
  const answer = { questionId: question._id, answer: correctAnswer };
  assert.equal((await call('POST', '/api/quiz/answer', answer, tokens.student)).body.points, 10);
  assert.equal((await call('POST', '/api/quiz/answer', answer, tokens.student)).status, 409);
});

test('reviews, gallery likes and coach', async () => {
  assert.equal((await call('POST', '/api/review', { review: 'Great courts and people.' })).status, 401);
  assert.equal((await call('POST', '/api/review', { review: 'Great courts and people.' }, tokens.student)).status, 201);
  const [photo] = (await call('GET', '/api/gallery')).body;
  assert.equal((await call('POST', `/api/gallery/${photo._id}/like`)).body.likes, 1);
  assert.equal((await call('POST', `/api/gallery/${photo._id}/unlike`)).body.likes, 0);
  const tip = await call('POST', '/api/chat', { messages: [{ from: 'user', text: 'How do I warm up?' }] });
  assert.equal(tip.body.prepared, true); assert.match(tip.body.reply, /jogging/);
  assert.equal((await call('POST', '/api/chat', { messages: [] })).status, 400);
});

test('bookings hold a slot for one person until cancelled', async () => {
  const turfs = (await call('GET', '/api/turfs')).body;
  const date = dayAhead(5);
  const booking = { turfId: turfs[0]._id, date, slot: '18:00' };
  const slot = async (time) => (await call('GET', `/api/turfs/${turfs[0]._id}/slots?date=${date}`)).body.slots.find((s) => s.time === time).free;
  assert.equal((await call('POST', '/api/booking', booking)).status, 401);
  for (const bad of [{ date: '2020-01-01' }, { date: '2099-01-01' }, { date: '2027-02-31' }, { slot: '03:00' }, { turfId: { $ne: null } }]) assert.equal((await call('POST', '/api/booking', { ...booking, ...bad }, tokens.student)).status, 400, JSON.stringify(bad));
  assert.equal((await call('POST', '/api/booking', { ...booking, turfId: turfs[2]._id }, tokens.student)).status, 409);
  assert.equal(await slot('18:00'), true);
  const race = await Promise.all([tokens.student, tokens.admin].map((token) => call('POST', '/api/booking', booking, token)));
  assert.deepEqual(race.map((r) => r.status).sort(), [201, 409]);
  assert.equal(await slot('18:00'), false);
  const [winner, loser] = race[0].status === 201 ? [tokens.student, tokens.admin] : [tokens.admin, tokens.student];
  const { booking: made } = race.find((r) => r.status === 201).body;
  assert.equal(made.status, 'confirmed'); assert.equal(made.paid, false);
  assert.equal((await call('POST', `/api/me/bookings/${made._id}/cancel`, {}, loser)).status, 404);
  assert.equal((await call('POST', `/api/me/bookings/${made._id}/cancel`, {}, winner)).body.status, 'cancelled');
  assert.equal(await slot('18:00'), true);
  for (const time of ['06:00', '08:00', '10:00']) assert.equal((await call('POST', '/api/booking', { ...booking, slot: time }, tokens.student)).status, 201);
  assert.equal((await call('POST', '/api/booking', { ...booking, slot: '12:00' }, tokens.student)).status, 409);
  const mine = (await call('GET', '/api/me/bookings', null, tokens.student)).body.filter((b) => b.active);
  assert.equal(mine.length, 3);
  assert.equal((await call('GET', '/api/admin/bookings', null, tokens.student)).status, 403);
  assert.ok((await call('GET', '/api/admin/bookings', null, tokens.admin)).body.some((b) => b.user.name === 'Sam Student'));
  for (const b of mine) assert.equal((await call('DELETE', `/api/admin/bookings/${b._id}`, null, tokens.admin)).body.status, 'cancelled');
});

test('online payment confirms a booking only once Stripe says it is paid', async () => {
  const turfs = (await call('GET', '/api/turfs')).body;
  const book = (slot, turf = turfs[1]) => call('POST', '/api/booking', { turfId: turf._id, date: dayAhead(6), slot }, tokens.student, paid);
  const check = (id) => call('GET', `/api/me/bookings/${id}`, null, tokens.student, paid);
  const cancel = (id) => call('POST', `/api/me/bookings/${id}/cancel`, {}, tokens.student, paid);
  const good = (await book('18:00')).body; assert.ok(good.url); assert.equal(good.booking.status, 'pending'); assert.equal(good.booking.sessionId, undefined);
  assert.equal((await book('18:00')).status, 409);
  const done = (await check(good.booking._id)).body; assert.equal(done.status, 'confirmed'); assert.equal(done.paid, true);
  assert.equal((await cancel(done._id)).status, 409);
  const unpaid = (await book('20:00')).body.booking;
  assert.equal((await check(unpaid._id)).body.status, 'pending');
  assert.equal((await cancel(unpaid._id)).body.status, 'cancelled');
  const left = (await book('20:00')).body.booking; // abandoned: the hold runs out and the slot opens again
  await db.collection('bookings').updateOne({ _id: new mongoose.Types.ObjectId(left._id) }, { $set: { holdUntil: new Date(0) } });
  const slots = (await call('GET', `/api/turfs/${turfs[1]._id}/slots?date=${dayAhead(6)}`, null, null, paid)).body;
  assert.equal(slots.payment, 'online'); assert.equal(slots.slots.find((s) => s.time === '20:00').free, true); assert.equal(slots.slots.find((s) => s.time === '18:00').free, false);
  const broken = (await call('POST', '/api/admin/turfs', { name: 'Broken', location: 'L' }, tokens.admin)).body;
  assert.equal((await book('10:00', broken)).status, 502);
  assert.equal(await db.collection('bookings').countDocuments({ turfName: 'Broken', active: true }), 0);
  await call('DELETE', `/api/admin/turfs/${broken.id}`, null, tokens.admin);
});

test('profile and password changes', async () => {
  const change = (body) => call('PUT', '/api/me/profile', body, tokens.student);
  assert.equal((await change({ name: 'S' })).status, 400);
  assert.equal((await change({ name: 'Sam S', mobile: 'abc' })).status, 400);
  assert.equal((await change({ name: 'Sam Student', mobile: '9876500000', year: 'Second Year', department: 'Maths', role: 'admin' })).status, 200);
  const me = (await call('GET', '/api/auth/me', null, tokens.student)).body;
  assert.equal(me.department, 'Maths'); assert.equal(me.role, 'user');
  const password = (currentPassword, newPassword) => call('POST', '/api/me/password', { currentPassword, newPassword }, tokens.student);
  assert.equal((await password('wrong-pass', 'third-pass')).status, 400);
  assert.equal((await password('second-pass', 'short')).status, 400);
  assert.equal((await password('second-pass', 'third-pass')).status, 200);
  assert.equal((await call('POST', '/api/auth/login', { email: 'student@example.com', password: 'third-pass' })).status, 200);
});

test('news articles, tables, search and contact', async () => {
  const [story] = (await call('GET', '/api/news')).body;
  assert.ok((await call('GET', `/api/news/${story._id}`)).body.content.length > 100);
  assert.equal((await call('GET', '/api/news/nope')).status, 404);
  const tables = (await call('GET', '/api/standings')).body;
  for (const { rows } of tables) for (const r of rows) { assert.equal(r.won + r.drawn + r.lost, r.played); assert.equal(r.points, r.won * 3 + r.drawn); }
  const found = (await call('GET', '/api/search?q=foot')).body;
  assert.ok(found.clubs.length && found.upcoming.length && found.results.length);
  assert.equal((await call('GET', '/api/search?q=(%5B')).status, 200);
  assert.equal((await call('GET', '/api/search?q=a')).status, 400);
  const message = { name: 'Vee', email: 'v@example.com', message: 'When do trials start?' };
  assert.equal((await call('POST', '/api/contact', { ...message, email: 'nope' })).status, 400);
  assert.equal((await call('POST', '/api/contact', message)).status, 201);
  assert.equal((await call('GET', '/api/admin/messages', null, tokens.student)).status, 403);
  const inbox = (await call('GET', '/api/admin/messages', null, tokens.admin)).body; assert.equal(inbox.length, 1);
  assert.equal((await call('DELETE', `/api/admin/messages/${inbox[0]._id}`, null, tokens.admin)).status, 200);
});

test('admin can manage everything; students cannot', async () => {
  const image = 'https://example.com/a.jpg';
  const cases = [
    ['clubs', { name: 'Chess Club', description: 'd', image, players: 0, matches: 0, type: 'Individual Sports' }, 'club', { description: 'e' }],
    ['matches', { team1: 'A', team2: 'B', date: '2026-01-01', venue: 'v', category: 'Chess', team1_score: 1, team2_score: 0, mvp: 'm' }, 'match', { team1_score: 2 }],
    ['upcoming-matches', { team1: 'A', team2: 'B', date: '2099-01-01', venue: 'v', category: 'Chess', time: '10:00' }, 'match', { venue: 'w' }],
    ['news', { title: 't', image, description: 'd', category: 'c' }, 'news', { title: 'u' }],
    ['gallery', { id: 99, title: 't', image, category: 'c' }, 'item', { title: 'u' }],
    ['quiz', { question: 'q', options: ['a', 'b'], correctAnswer: 'a' }, 'newQuestion', { question: 'r', options: ['a', 'b'], correctAnswer: 'b' }],
    ['turfs', { name: 'T', location: 'L', price: 100 }, null, { price: 200 }],
    ['live-matches', { id: '9', sport: 'Chess', team1: 'A', team2: 'B', time: '1', venue: 'v' }, 'match', { team1_score: 1 }],
    ['users', { name: 'N', email: 'new@example.com', password: 'password1', role: 'user' }, 'user', { department: 'Maths' }]
  ];
  for (const [url, doc, key, change] of cases) {
    assert.equal((await call('POST', `/api/admin/${url}`, doc, tokens.student)).status, 403, url);
    const made = await call('POST', `/api/admin/${url}`, doc, tokens.admin);
    assert.equal(made.status, 201, `${url} ${JSON.stringify(made.body)}`);
    const id = key ? made.body[key]._id : made.body.id;
    if (url === 'upcoming-matches') assert.ok((await call('GET', '/api/upcoming_matches')).body.some((m) => m._id === id));
    assert.equal((await call('PUT', `/api/admin/${url}/${id}`, change, tokens.admin)).status, 200, url);
    assert.equal((await call('DELETE', `/api/admin/${url}/${id}`, null, tokens.admin)).status, 200, url);
  }
  for (const url of ['dashboard', 'analytics?timeRange=year', 'users', 'matches', 'quiz', 'club-leader/list']) assert.equal((await call('GET', `/api/admin/${url}`, null, tokens.admin)).status, 200, url);
});

test('club leaders manage only their own club', async () => {
  const clubs = (await call('GET', '/api/clubs')).body;
  const me = await users().findOne({ email: 'student@example.com' });
  assert.equal((await call('POST', '/api/admin/club-leader/assign', { userId: String(me._id), clubId: clubs[0]._id }, tokens.admin)).status, 200);
  const added = await call('POST', '/api/admin/clubs/add-new-player', { clubId: clubs[1]._id, playerData: { name: 'New Player', email: 'player@example.com' } }, tokens.student);
  assert.equal(added.status, 201); assert.equal(added.body.user.password, undefined); assert.equal(added.body.user.club, clubs[0]._id);
  assert.equal((await call('GET', `/api/admin/clubs/${clubs[1]._id}/players`, null, tokens.student)).body.players.length, 2);
  assert.equal((await call('GET', '/api/clubs')).body[0].players, clubs[0].players + 2);
  const sport = clubs[0].name.replace(' Club', '');
  const fixture = { team1: 'A', team2: 'B', date: '2099-02-02', venue: 'v', time: '10:00', category: 'Chess' };
  const own = await call('POST', '/api/admin/my-upcoming-matches', fixture, tokens.student);
  assert.equal(own.status, 201); assert.equal(own.body.match.category, sport);
  const other = (await call('GET', '/api/upcoming_matches')).body.find((m) => m.category !== sport);
  assert.equal((await call('DELETE', `/api/admin/my-upcoming-matches/${other._id}`, null, tokens.student)).status, 403);
  assert.equal((await call('DELETE', `/api/admin/my-upcoming-matches/${own.body.match._id}`, null, tokens.student)).status, 200);
  assert.equal((await call('POST', '/api/admin/clubs/remove-player', { userId: added.body.user._id }, tokens.student)).status, 200);
  assert.equal((await call('POST', '/api/admin/club-leader/remove', { clubId: clubs[0]._id }, tokens.admin)).status, 200);
  assert.equal((await call('GET', '/api/clubs')).body[0].players, clubs[0].players + 1);
  assert.equal((await call('DELETE', `/api/admin/clubs/${clubs[0]._id}`, null, tokens.admin)).status, 200);
  assert.equal((await users().findOne({ _id: me._id })).club, null);
  const admin = await users().findOne({ email: 'admin@example.com' });
  assert.equal((await call('DELETE', `/api/admin/users/${admin._id}`, null, tokens.admin)).status, 400);
  assert.equal((await call('PUT', `/api/admin/users/${admin._id}`, { isActive: false }, tokens.admin)).status, 400);
});
