/**
 * Fills EMPTY collections with sample data. Collections that already hold
 * anything are left alone; this script never deletes or overwrites.
 */
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const mongoose = require('mongoose');

const photo = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1000&q=75`;
const days = (offset) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + offset); return d; };

const clubs = [
  ['Football Club', 'Weekly training and inter-college fixtures. All positions welcome.', '1579952363873-27f3bade9f55', 'Team Sports'],
  ['Basketball Club', 'Open runs on weekdays, league games at the weekend.', '1546519638-68e109498ffc', 'Team Sports'],
  ['Cricket Club', 'Nets through the week and T20 matches on Sundays.', '1540747913346-19e32dc3e97e', 'Team Sports'],
  ['Tennis Club', 'Coaching for beginners and a ladder for regular players.', '1554068865-24cecd4e34b8', 'Racket Sports'],
  ['Badminton Club', 'Indoor courts four evenings a week. Rackets provided.', '1626224583764-f87db24ac4ea', 'Racket Sports'],
  ['Swimming Club', 'Lane sessions, stroke clinics and timed meets.', '1530549387789-4c1017266635', 'Individual Sports']
].map(([name, description, image, type], i) => ({ name, description, image: photo(image), type, players: 0, matches: 4 + i }));

const teams = ['Engineering Eagles', 'Business Bears', 'Arts Arrows', 'Science Sharks', 'Law Lions', 'Medical Mavericks'];
const pair = (i) => ({ team1: teams[i % 6], team2: teams[(i + 1 + (i % 4)) % 6] });
const scores = { Football: [[2, 1], [0, 0], [1, 3]], Basketball: [[78, 82], [91, 85], [66, 70]], Cricket: [[164, 158], [142, 145], [181, 176]], Tennis: [[2, 0], [1, 2], [2, 1]] };
const sports = Object.keys(scores);
const venues = ['Main Stadium', 'North Gymnasium', 'East Oval', 'Tennis Centre'];
const names = ['Aarav Shah', 'Maya Iyer', 'Kabir Rao', 'Zoya Khan', 'Rohan Mehta', 'Isha Patel'];

const results = Array.from({ length: 12 }, (_, i) => {
  const [team1_score, team2_score] = scores[sports[i % 4]][Math.floor(i / 4)];
  return { ...pair(i), team1_score, team2_score, date: days(-3 - i * 6), venue: venues[i % 4], category: sports[i % 4], mvp: names[i % 6] };
});
const upcoming = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1, ...pair(i + 2), date: days(2 + i * 4), venue: venues[i % 4], time: ['15:00', '17:30', '10:00', '16:00'][i % 4], category: sports[i % 4]
}));

const zero = { home: 0, away: 0 };
const live = [
  { id: '1', sport: 'Football', team1: teams[2], team2: teams[3], team1_score: 2, team2_score: 1, status: 'live', time: "67'", venue: venues[0],
    events: [{ time: "22'", type: 'goal', team: teams[3], player: names[3], description: 'Free kick from the edge of the box' }, { time: "45'", type: 'goal', team: teams[2], player: names[0], description: 'Penalty' }, { time: "61'", type: 'goal', team: teams[2], player: names[4], description: 'Header from a corner' }],
    stats: { possession: { home: 58, away: 42 }, shots: { home: 12, away: 8 }, shots_on_target: { home: 5, away: 3 }, fouls: { home: 7, away: 11 } } },
  { id: '2', sport: 'Basketball', team1: teams[0], team2: teams[1], team1_score: 54, team2_score: 57, status: 'live', time: 'Q3 4:10', venue: venues[1],
    events: [{ time: 'Q3 5:02', type: 'three pointer', team: teams[1], player: names[2], description: 'From the corner' }],
    stats: { possession: { home: 48, away: 52 }, shots: { home: 41, away: 44 }, shots_on_target: { home: 21, away: 23 }, fouls: { home: 9, away: 8 } } },
  { id: '3', sport: 'Football', team1: teams[4], team2: teams[5], team1_score: 0, team2_score: 0, status: 'upcoming', time: '18:00', venue: venues[2], events: [],
    stats: { possession: { home: 50, away: 50 }, shots: zero, shots_on_target: zero, fouls: zero } }
];

const news = [
  ['Trials open for the spring squads', 'All six clubs are holding open trials this month. Turn up in kit; no experience is needed for the development squads.', '1461896836934-ffe607ba8211', 'Clubs',
    'Every club is looking for new players before the spring fixtures begin.\n\nEach trial lasts about an hour: a warm-up, some basic drills and a short game. Coaches are looking for people who want to train and improve, not only for experienced players.\n\nBring water, comfortable kit and suitable shoes. Rackets are provided for badminton. If you can’t make a trial, join the club from its page and introduce yourself at the next training session.'],
  ['Floodlights back on at the Main Stadium', 'Evening sessions have resumed after the upgrade, and the turf can be booked until 22:00 again.', '1431324155629-1a6deb1dec8d', 'Facilities',
    'The new lights cover the whole pitch evenly, so the dark corner by the north goal is gone.\n\nThe last session of the day starts at 20:00. Turf slots are two hours long and can be booked up to 60 days ahead from the Book a turf page.\n\nPlease leave the ground on time so the staff can lock up.'],
  ['How to pace your first 5K', 'Start slower than feels natural, hold it for the first kilometre, then build. Three easy runs a week is plenty.', '1552674605-db6ffd4facb5', 'Training',
    'Most first-timers start too fast and spend the last two kilometres paying for it.\n\nRun the first kilometre at a pace where you could still talk. If you feel good at halfway, speed up slightly. Save any real effort for the last 500 metres.\n\nIn training, keep two of your three weekly runs easy and make the third a little longer each week. Rest for a day between runs.']
].map(([title, description, image, category, content], i) => ({ title, description, content, image: photo(image), category, date: days(-2 - i * 5) }));

const facts = [
  ['Basketball started with a peach basket', 'James Naismith nailed peach baskets to a gym balcony in 1891. Someone had to climb up to fetch the ball after every score.', '🏀', 'Basketball', '1891-12-21'],
  ['The longest tennis match took three days', 'John Isner beat Nicolas Mahut at Wimbledon in 2010 after 11 hours and 5 minutes of play.', '🎾', 'Tennis', '2010-06-24'],
  ['Cricket was once an Olympic sport', 'It was played at the Paris Games of 1900, with Great Britain beating France in the only match.', '🏏', 'Cricket', '1900-08-19'],
  ['Football’s first international was goalless', 'Scotland and England drew 0–0 in Glasgow in 1872.', '⚽', 'Football', '1872-11-30']
].map(([title, description, image, category, date], i) => ({ id: i + 1, title, description, image, category, date: new Date(date) }));

const gallery = [
  ['Under the lights', '1574629810360-7efbbe195018', 'Football'], ['Kick-off', '1459865264687-595d652de67e', 'Football'],
  ['On the blocks', '1461896836934-ffe607ba8211', 'Athletics'], ['Centre court', '1554068865-24cecd4e34b8', 'Tennis'],
  ['Lane four', '1530549387789-4c1017266635', 'Swimming'], ['Tip-off', '1546519638-68e109498ffc', 'Basketball'],
  ['Match day', '1540747913346-19e32dc3e97e', 'Cricket'], ['Early miles', '1552674605-db6ffd4facb5', 'Athletics']
].map(([title, image, category], i) => ({ id: i + 1, title, image: photo(image), category, description: '', likes: 0, views: 0 }));

const turfs = [
  ['Green Valley Turf', 'North Campus', 500, '1574629810360-7efbbe195018', true], ['Champions Ground', 'South Campus', 600, '1431324155629-1a6deb1dec8d', true],
  ['East Oval', 'East Campus', 700, '1540747913346-19e32dc3e97e', false]
].map(([name, location, price, image, availability], i) => ({ id: i + 1, name, location, price, imageUrl: photo(image), availability }));

const quiz = [
  ['How many players does a basketball team have on court?', ['4', '5', '6', '7'], '5', 'Basketball', 'easy'],
  ['How many players does a football team have on the pitch?', ['9', '10', '11', '12'], '11', 'Football', 'easy'],
  ['How long is an Olympic swimming pool?', ['25 metres', '50 metres', '75 metres', '100 metres'], '50 metres', 'Swimming', 'easy'],
  ['In tennis, what does "love" mean?', ['Match point', 'A tie', 'Zero', 'A perfect serve'], 'Zero', 'Tennis', 'easy'],
  ['How long is a marathon?', ['40 km', '41.5 km', '42.195 km', '44 km'], '42.195 km', 'Athletics', 'medium'],
  ['How many legal balls are in a cricket over?', ['5', '6', '8', '10'], '6', 'Cricket', 'easy'],
  ['What is the top score in ten-pin bowling?', ['200', '250', '300', '350'], '300', 'Bowling', 'medium'],
  ['How many points win a game of badminton?', ['11', '15', '21', '25'], '21', 'Badminton', 'medium']
].map(([question, options, correctAnswer, category, difficulty]) => ({ question, options, correctAnswer, category, difficulty }));

const collections = { club: clubs, match: results, new_match: upcoming, live_match: live, news, facts, gallery, turf: turfs, quiz };

const run = async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set');
  await mongoose.connect(process.env.MONGO_URI);
  for (const [file, docs] of Object.entries(collections)) {
    const Model = require(`./models/${file}`);
    const existing = await Model.estimatedDocumentCount();
    if (existing) console.log(`${file}: kept ${existing} existing`);
    else console.log(`${file}: added ${(await Model.insertMany(docs)).length}`);
  }
};
run().catch((error) => { console.error(error.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
