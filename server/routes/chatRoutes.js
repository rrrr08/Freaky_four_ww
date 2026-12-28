const express = require('express');
const axios = require('axios');
const rateLimit = require('express-rate-limit');

const router = express.Router();
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many messages. Please try again in a few minutes.' }
});

const SYSTEM_PROMPT = 'You are a friendly, professional sports coach for a college sports hub. ' +
  'Answer questions about sport, training and fitness in short, practical paragraphs without markdown. ' +
  'Politely decline anything unrelated to sport. Suggest seeing a professional for injuries.';

// The API key stays on the server; the browser never sees it.
router.post('/', limiter, async (req, res) => {
  const messages = req.body?.messages;
  const valid = Array.isArray(messages) && messages.length > 0 && messages.every((m) =>
    m && ['user', 'bot'].includes(m.from) && typeof m.text === 'string' && m.text.trim() && m.text.length <= 4000);
  if (!valid) return res.status(400).json({ message: 'Please enter a message' });
  if (!process.env.GOOGLE_API_KEY) {
    return res.status(503).json({ message: 'The sports bot is not available right now.' });
  }
  try {
    const recent = messages.slice(-12);
    while (recent.length && recent[0].from !== 'user') recent.shift();
    const model = process.env.GEMINI_MODEL || 'gemini-flash-latest';
    const { data } = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: recent.map((m) => ({ role: m.from === 'user' ? 'user' : 'model', parts: [{ text: m.text }] }))
      },
      { headers: { 'x-goog-api-key': process.env.GOOGLE_API_KEY }, timeout: 30000 }
    );
    const reply = data.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
    if (!reply) return res.status(502).json({ message: 'The sports bot had no answer. Try rephrasing.' });
    res.json({ reply });
  } catch (error) {
    console.error('Chat error:', error.response?.status || error.code || error.message);
    res.status(502).json({ message: 'The sports bot could not reply. Please try again.' });
  }
});

module.exports = router;
