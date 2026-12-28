/** Campus Sports Hub API. */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const quizRoutes = require('./routes/quizRoutes');
const chatRoutes = require('./routes/chatRoutes');
const accountRoutes = require('./routes/accountRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const { authenticateToken, requireAdmin } = require('./middlewares/adminMiddleware');
const { evaluateMatchPredictions } = require('./controllers/predictionController');
const { getPredictionUser, settleMatch } = require('./services/predictions');
const standings = require('./services/standings');
const { startSimulation } = require('./services/simulation');

const User = require('./models/User');
const Gallery = require('./models/gallery');
const Review = require('./models/review');
const Match = require('./models/match');
const Club = require('./models/club');
const ClubPlayer = require('./models/club-player');
const UpcomingMatch = require('./models/new_match');
const News = require('./models/news');
const Facts = require('./models/facts');
const Stats = require('./models/web_stats');
const LiveMatch = require('./models/live_match');
const LiveMatchPrediction = require('./models/live_match_prediction');
const PredictionUser = require('./models/prediction_user');
const PredictionMatch = require('./models/prediction_match');
const Turf = require('./models/turf');
const Booking = require('./models/booking');
const Message = require('./models/message');

const app = express();
const port = process.env.PORT || 5000;
app.set('trust proxy', 1); // Render sits in front of the app; needed for per-visitor rate limits

const trimSlash = (url) => url.trim().replace(/\/$/, '');
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:4173',
  'https://freaky-four-ww.vercel.app',
  ...(process.env.FRONTEND_URL || '').split(',').filter(Boolean).map(trimSlash)
];

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Express 5 forwards rejected promises to the error handler at the bottom.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exactly = (text) => new RegExp(`^${escapeRegex(String(text))}$`, 'i');
const isId = (value) => typeof value === 'string' && mongoose.isValidObjectId(value) && value.length === 24;
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

app.get('/', (req, res) => res.send('Campus Sports Hub API'));
app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({ status: connected ? 'OK' : 'ERROR', database: { connected } });
});

app.use('/api/auth', authRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/me', accountRoutes);

// --- Gallery
app.get('/api/gallery', async (req, res) => res.json(await Gallery.find().sort({ id: 1 })));
app.post('/api/gallery/:id/:action', async (req, res) => {
  const field = { like: 'likes', unlike: 'likes', view: 'views' }[req.params.action];
  if (!field || !isId(req.params.id)) return res.status(400).json({ message: 'Invalid request' });
  const step = req.params.action === 'unlike' ? -1 : 1;
  const filter = { _id: req.params.id, ...(step < 0 && { likes: { $gt: 0 } }) };
  const item = await Gallery.findOneAndUpdate(filter, { $inc: { [field]: step } }, { new: true });
  if (!item) return res.status(404).json({ message: 'Photo not found' });
  res.json({ likes: item.likes || 0, views: item.views || 0 });
});

// --- Reviews
app.get('/api/review', async (req, res) => res.json(await Review.find().sort({ createdAt: -1 })));
app.post('/api/review', authenticateToken, async (req, res) => {
  const review = typeof req.body?.review === 'string' ? req.body.review.trim() : '';
  if (review.length < 10 || review.length > 1000) {
    return res.status(400).json({ message: 'Reviews must be between 10 and 1000 characters' });
  }
  const position = [req.user.year, req.user.department].filter(Boolean).join(', ') || 'Student';
  res.status(201).json(await Review.create({ name: req.user.name, position, review }));
});

// --- Matches
const resultFilter = ({ sport, time }) => {
  const filter = {};
  if (sport && sport !== 'All Sports') filter.category = exactly(sport);
  const now = new Date();
  if (time === 'This Month') filter.date = { $gte: new Date(now.getFullYear(), now.getMonth(), 1), $lte: now };
  if (time === 'This Season') filter.date = { $gte: new Date(now.getFullYear(), now.getMonth() - 3, 1), $lte: now };
  return filter;
};
app.get('/api/result', async (req, res) => res.json(await Match.find(resultFilter(req.query)).sort({ date: -1 })));
app.get('/api/matches', async (req, res) => res.json(await Match.find().sort({ date: -1 })));
app.get('/api/recent_matches', async (req, res) => res.json(await Match.find().sort({ date: -1 }).limit(6)));
app.get('/api/upcoming_matches', async (req, res) =>
  res.json(await UpcomingMatch.find({ date: { $gte: startOfToday() } }).sort({ date: 1 })));
app.get('/api/recent_matches/:name', async (req, res) =>
  res.json(await Match.find({ category: exactly(req.params.name) }).sort({ date: -1 }).limit(10)));
app.get('/api/upcoming_matches/:name', async (req, res) =>
  res.json(await UpcomingMatch.find({ category: exactly(req.params.name), date: { $gte: startOfToday() } }).sort({ date: 1 }).limit(10)));
app.get('/api/events', async (req, res) => {
  const [played, upcoming] = await Promise.all([Match.find().lean(), UpcomingMatch.find().lean()]);
  res.json([...played, ...upcoming].sort((a, b) => a.date - b.date));
});
app.get('/api/prediction_match', async (req, res) => res.json(await PredictionMatch.find().sort({ date: 1 })));

// --- Clubs
app.get('/api/clubs', async (req, res) => {
  const { type } = req.query;
  res.json(await Club.find(type && type !== 'All' ? { type: String(type) } : {}).sort({ name: 1 }));
});
app.get('/api/clubs/my-club', authenticateToken, async (req, res) =>
  res.json(req.user.club ? await Club.find({ _id: req.user.club }) : []));
app.post('/api/clubs/leave', authenticateToken, async (req, res) => {
  if (req.user.role === 'club_leader') return res.status(400).json({ message: 'Club leaders cannot leave their club' });
  const before = await User.findOneAndUpdate({ _id: req.user._id, club: { $ne: null } }, { club: null });
  if (!before) return res.status(400).json({ message: 'You are not in a club' });
  await Club.updateOne({ _id: before.club, players: { $gt: 0 } }, { $inc: { players: -1 } });
  res.json({ message: 'You have left the club', club: null });
});
app.post('/api/clubs/:id/join', authenticateToken, async (req, res) => {
  const club = isId(req.params.id) && await Club.findById(req.params.id);
  if (!club) return res.status(404).json({ message: 'Club not found' });
  const joined = await User.findOneAndUpdate({ _id: req.user._id, club: null }, { club: club._id });
  if (!joined) return res.status(409).json({ message: 'You are already in a club. Leave it first to join another.' });
  await Club.updateOne({ _id: club._id }, { $inc: { players: 1 } });
  res.json({ message: `Welcome to ${club.name}!`, club: club._id });
});
app.get('/api/club-details/:id', async (req, res) => {
  const { id } = req.params;
  const club = (isId(id) && await Club.findById(id).lean()) || await Club.findOne({ name: exactly(id) }).lean();
  if (!club) return res.status(404).json({ message: 'Club not found' });
  const sport = club.name.replace(/\s*club$/i, '');
  const [players, members, recent, upcoming] = await Promise.all([
    ClubPlayer.find({ club: exactly(club.name) }).lean(),
    User.find({ club: club._id }).select('name year department role').lean(),
    Match.find({ category: exactly(sport) }).sort({ date: -1 }).limit(6).lean(),
    UpcomingMatch.find({ category: exactly(sport), date: { $gte: startOfToday() } }).sort({ date: 1 }).limit(6).lean()
  ]);
  res.json({ ...club, roster: players, members, recent, upcoming });
});

// --- News, facts, stats
app.get('/api/news', async (req, res) => res.json(await News.find().sort({ date: -1 })));
app.get('/api/news/:id', async (req, res) => {
  const story = isId(req.params.id) && await News.findById(req.params.id);
  if (!story) return res.status(404).json({ message: 'Story not found' });
  res.json(story);
});
app.get('/api/funfacts', async (req, res) => res.json(await Facts.find()));
app.get('/api/stats', async (req, res) => res.json(await Stats.find()));

// --- League tables, search and contact
app.get('/api/standings', async (req, res) => res.json(standings(await Match.find().lean())));
app.get('/api/search', async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
  if (query.length < 2) return res.status(400).json({ message: 'Type at least 2 letters' });
  const like = new RegExp(escapeRegex(query), 'i');
  const anyOf = (...fields) => ({ $or: fields.map((field) => ({ [field]: like })) });
  const game = anyOf('team1', 'team2', 'category', 'venue');
  const [clubs, news, turfs, upcoming, results] = await Promise.all([
    Club.find(anyOf('name', 'description', 'type')).sort({ name: 1 }).limit(6),
    News.find(anyOf('title', 'description', 'content', 'category')).sort({ date: -1 }).limit(6),
    Turf.find(anyOf('name', 'location')).limit(6),
    UpcomingMatch.find({ ...game, date: { $gte: startOfToday() } }).sort({ date: 1 }).limit(6),
    Match.find(game).sort({ date: -1 }).limit(6)
  ]);
  res.json({ clubs, news, turfs, upcoming, results });
});
const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false, message: { message: 'You have sent several messages. Please try again in an hour.' } });
app.post('/api/contact', contactLimiter, async (req, res) => {
  const { name, email, message } = req.body || {};
  if (![name, email, message].every((value) => typeof value === 'string')) return res.status(400).json({ message: 'Please fill in every field' });
  if (message.trim().length < 10) return res.status(400).json({ message: 'Please write at least 10 characters' });
  await Message.create({ name, email, message });
  res.status(201).json({ message: 'Message sent' });
});
app.get('/api/admin/messages', authenticateToken, requireAdmin, async (req, res) => res.json(await Message.find().sort({ createdAt: -1 }).limit(500)));
app.delete('/api/admin/messages/:id', authenticateToken, requireAdmin, async (req, res) => {
  const message = isId(req.params.id) && await Message.findByIdAndDelete(req.params.id);
  if (!message) return res.status(404).json({ message: 'Message not found' });
  res.json({ message: 'Message deleted' });
});

// --- Live matches
const statusOrder = { live: 0, upcoming: 1, finished: 2 };
const listLive = async (req, res) => {
  const matches = await LiveMatch.find();
  res.json(matches.sort((a, b) => (statusOrder[a.status] ?? 3) - (statusOrder[b.status] ?? 3)));
};
app.get('/api/live_matches', listLive);
app.get('/api/game/live-matches', listLive);
app.get(['/api/live_matches/:id', '/api/match/:id'], async (req, res) => {
  const match = isId(req.params.id) && await LiveMatch.findById(req.params.id);
  if (!match) return res.status(404).json({ message: 'Match not found' });
  res.json(match);
});

// --- Predictions and leaderboard. The player is always the signed-in account.
app.get('/api/leader', async (req, res) => {
  const leaders = await PredictionUser.find()
    .select('name total_point accuracy wins streak badges')
    .sort({ total_point: -1, accuracy: -1 }).limit(50);
  res.json(leaders);
});
app.get('/api/me/predictions', authenticateToken, async (req, res) => {
  const profile = await getPredictionUser(req.user);
  const predictions = await LiveMatchPrediction.find({ userId: profile._id }).populate('matchId').sort({ createdAt: -1 });
  res.json({ profile, predictions });
});
app.post('/api/me/predictions', authenticateToken, async (req, res) => {
  const { matchId, team1Score, team2Score } = req.body || {};
  const validScore = (score) => Number.isInteger(score) && score >= 0 && score <= 200;
  if (!isId(matchId) || !validScore(team1Score) || !validScore(team2Score)) {
    return res.status(400).json({ message: 'Scores must be whole numbers from 0 to 200' });
  }
  const match = await LiveMatch.findById(matchId);
  if (!match) return res.status(404).json({ message: 'Match not found' });
  if (match.status === 'finished') return res.status(400).json({ message: 'This match has finished' });
  const profile = await getPredictionUser(req.user);
  try {
    const prediction = await LiveMatchPrediction.create({
      userId: profile._id, matchId, predictedTeam1Score: team1Score, predictedTeam2Score: team2Score
    });
    res.status(201).json(prediction);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'You have already predicted this match' });
    throw error;
  }
});
app.post('/api/predictions/evaluate-match', authenticateToken, evaluateMatchPredictions);

// --- Turf
app.get('/api/turfs', async (req, res) => res.json(await Turf.find().sort({ id: 1 })));

const turfFields = (body = {}) => Object.fromEntries(
  ['name', 'location', 'price', 'imageUrl', 'availability'].filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));
app.post('/api/admin/turfs', authenticateToken, requireAdmin, async (req, res) => {
  const latest = await Turf.findOne().sort({ id: -1 });
  const turf = await Turf.create({
    price: 500, availability: true,
    ...turfFields(req.body),
    imageUrl: req.body?.imageUrl || 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=800&q=75',
    id: (latest?.id || 0) + 1
  });
  res.status(201).json(turf);
});
app.put('/api/admin/turfs/:id', authenticateToken, requireAdmin, async (req, res) => {
  const turf = await Turf.findOneAndUpdate({ id: Number(req.params.id) || 0 }, turfFields(req.body), { new: true, runValidators: true });
  if (!turf) return res.status(404).json({ message: 'Turf not found' });
  res.json(turf);
});
app.delete('/api/admin/turfs/:id', authenticateToken, requireAdmin, async (req, res) => {
  const turf = await Turf.findOneAndDelete({ id: Number(req.params.id) || 0 });
  if (!turf) return res.status(404).json({ message: 'Turf not found' });
  res.json({ message: 'Turf deleted successfully', turf });
});

app.post('/api/admin/live-matches/:matchId/update-scores', authenticateToken, requireAdmin, async (req, res) => {
  const { team1_score, team2_score, status } = req.body || {};
  const match = isId(req.params.matchId) &&
    await LiveMatch.findByIdAndUpdate(req.params.matchId, { team1_score, team2_score, status }, { new: true, runValidators: true });
  if (!match) return res.status(404).json({ message: 'Match not found' });
  await settleMatch(match);
  res.json({ message: 'Match scores updated successfully', match });
});

// --- Bookings
app.use('/api', bookingRoutes((origin) => (allowedOrigins.includes(origin) ? origin : trimSlash((process.env.FRONTEND_URL || 'http://localhost:5173').split(',')[0]))));

app.use('/api/admin', adminRoutes);

app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.name === 'ValidationError' || error.name === 'CastError') return res.status(400).json({ message: error.message });
  if (error.status >= 400 && error.status < 500) return res.status(error.status).json({ message: 'Invalid request' });
  console.error(error);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

const start = async () => {
  for (const name of ['MONGO_URI', 'JWT_SECRET']) {
    if (!process.env[name]) throw new Error(`${name} is not set. See server/.env.example`);
  }
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await Booking.init(); // the slot lock must exist before anyone can book
  app.listen(port, () => console.log(`API listening on port ${port}`));
  startSimulation();
};
start().catch((error) => {
  console.error('Failed to start:', error.message);
  process.exit(1);
});
