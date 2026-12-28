const LiveMatchPrediction = require('../models/live_match_prediction');
const PredictionUser = require('../models/prediction_user');

// Exact score 5, right result and goal difference 3, right result 1.
const scorePrediction = (predicted1, predicted2, actual1, actual2) => {
  if (predicted1 === actual1 && predicted2 === actual2) return 5;
  const predictedDiff = predicted1 - predicted2;
  const actualDiff = actual1 - actual2;
  if (Math.sign(predictedDiff) !== Math.sign(actualDiff)) return 0;
  return predictedDiff === actualDiff ? 3 : 1;
};

// Finds the leaderboard profile for an account, creating it on first use.
const getPredictionUser = async (user) => {
  const existing = await PredictionUser.findOne({ email: user.email });
  if (existing) return existing;
  for (let attempt = 0; ; attempt++) {
    const latest = await PredictionUser.findOne().sort({ id: -1 }).select('id');
    try {
      return await PredictionUser.create({
        id: (latest?.id || 0) + 1,
        name: user.name,
        email: user.email,
        prediction: '0',
        accuracy: 0
      });
    } catch (error) {
      if (error.code !== 11000 || attempt >= 4) throw error;
      const created = await PredictionUser.findOne({ email: user.email });
      if (created) return created;
    }
  }
};

// Awards points once per prediction, and only after the match has finished.
const settleMatch = async (match) => {
  if (match.status !== 'finished') return 0;
  const open = await LiveMatchPrediction.find({ matchId: match._id, isProcessed: false });
  let settled = 0;
  for (const prediction of open) {
    const points = scorePrediction(
      prediction.predictedTeam1Score, prediction.predictedTeam2Score,
      match.team1_score, match.team2_score
    );
    // Atomic claim, so simultaneous requests cannot award points twice.
    const claimed = await LiveMatchPrediction.findOneAndUpdate(
      { _id: prediction._id, isProcessed: false },
      { points, isProcessed: true }
    );
    if (!claimed) continue;
    settled += 1;
    const user = await PredictionUser.findById(prediction.userId);
    if (!user) continue;
    const scored = { userId: user._id, isProcessed: true };
    const [total, correct] = await Promise.all([
      LiveMatchPrediction.countDocuments(scored),
      LiveMatchPrediction.countDocuments({ ...scored, points: { $gt: 0 } })
    ]);
    await PredictionUser.updateOne({ _id: user._id }, {
      $inc: { total_point: points, wins: points > 0 ? 1 : 0 },
      $set: { accuracy: correct / total, streak: points > 0 ? user.streak + 1 : 0 }
    });
  }
  return settled;
};

module.exports = { scorePrediction, getPredictionUser, settleMatch };
