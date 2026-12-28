const LiveMatch = require('../models/live_match');

// Demo only: invents goals for live matches. It overwrites real scores, so it
// runs only when SIMULATE_LIVE_MATCHES=true.
const tick = async () => {
  const matches = await LiveMatch.find({ status: 'live' });
  for (const match of matches) {
    const minute = Math.min(90, (parseInt(match.time, 10) || 0) + 1);
    const update = { $set: { time: `${minute}'` } };
    if (Math.random() < 0.08) {
      const home = Math.random() < 0.5;
      update.$inc = { [home ? 'team1_score' : 'team2_score']: 1 };
      update.$push = { events: { $each: [{
        time: `${minute}'`, type: 'goal', team: home ? match.team1 : match.team2,
        player: 'Demo player', description: 'Simulated goal'
      }], $slice: -10 } };
    }
    await LiveMatch.updateOne({ _id: match._id, status: 'live' }, update);
  }
};

const startSimulation = () => {
  if (process.env.SIMULATE_LIVE_MATCHES !== 'true') return;
  console.log('Demo score simulation is ON');
  setInterval(() => tick().catch((error) => console.error('Simulation error:', error.message)), 15000).unref();
};

module.exports = { startSimulation };
