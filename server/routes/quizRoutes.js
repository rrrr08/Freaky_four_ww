const express = require('express');
const { getRandomQuestion, submitAnswer } = require('../controllers/quizController');
const { authenticateToken } = require('../middlewares/adminMiddleware');

const router = express.Router();
router.get('/random-question', authenticateToken, getRandomQuestion);
router.post('/answer', authenticateToken, submitAnswer);

module.exports = router;
