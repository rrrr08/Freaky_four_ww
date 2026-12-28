const Quiz = require('../models/quiz');
const PredictionUser = require('../models/prediction_user');
const { getPredictionUser } = require('../services/predictions');

const POINTS = 10;

// Prefers questions this player has not answered. Never sends the answer.
const getRandomQuestion = async (req, res) => {
  const profile = await getPredictionUser(req.user);
  const { answeredQuestions } = await PredictionUser.findById(profile._id).select('+answeredQuestions');
  const [question] = await Quiz.aggregate([
    { $match: { _id: { $nin: answeredQuestions } } },
    { $sample: { size: 1 } },
    { $project: { question: 1, options: 1, category: 1, difficulty: 1 } }
  ]);
  if (!question) return res.status(404).json({ message: 'You have answered every question. Check back later!' });
  res.json(question);
};

const submitAnswer = async (req, res) => {
  const { questionId, answer } = req.body || {};
  const question = /^[a-f\d]{24}$/i.test(questionId) && await Quiz.findById(questionId);
  if (!question) return res.status(404).json({ message: 'Question not found' });
  const correct = question.correctAnswer === answer;
  const profile = await getPredictionUser(req.user);
  const updated = await PredictionUser.findOneAndUpdate(
    { _id: profile._id, answeredQuestions: { $ne: question._id } },
    { $push: { answeredQuestions: question._id }, $inc: { total_point: correct ? POINTS : 0 } }
  );
  if (!updated) return res.status(409).json({ message: 'You have already answered this question' });
  res.json({ correct, points: correct ? POINTS : 0, correctAnswer: question.correctAnswer });
};

module.exports = { getRandomQuestion, submitAnswer };
