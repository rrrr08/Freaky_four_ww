const mongoose = require('mongoose');

module.exports = mongoose.model('Message', new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200, match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email address'] },
  message: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 }
}, { timestamps: true }));
