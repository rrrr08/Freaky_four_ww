const LiveMatch = require('../models/live_match');
const { settleMatch } = require('../services/predictions');

const evaluateMatchPredictions = async (req, res) => {
  try {
    const match = await LiveMatch.findById(String(req.body?.matchId));
    if (!match) return res.status(404).json({ message: 'Match not found' });
    if (match.status !== 'finished') {
      return res.status(400).json({ message: 'Match is not finished yet' });
    }
    res.json({ message: 'Predictions evaluated', processed: await settleMatch(match) });
  } catch (error) {
    console.error('Error evaluating predictions:', error);
    res.status(500).json({ message: 'Could not evaluate predictions' });
  }
};

module.exports = { evaluateMatchPredictions };
