const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  turf: { type: mongoose.Schema.Types.ObjectId, ref: 'Turf', required: true },
  // Copied so a booking still reads correctly if the turf is renamed or removed.
  turfName: { type: String, required: true },
  location: { type: String, required: true },
  price: { type: Number, required: true },
  date: { type: String, required: true }, // YYYY-MM-DD, campus time
  slot: { type: String, required: true }, // HH:mm, campus time
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled'], required: true },
  payment: { type: String, enum: ['online', 'ground'], required: true },
  paid: { type: Boolean, default: false },
  active: { type: Boolean, default: true }, // false once cancelled, which frees the slot
  sessionId: { type: String, select: false },
  holdUntil: Date
}, { timestamps: true });

// The database itself refuses a second live booking for the same slot.
bookingSchema.index({ turf: 1, date: 1, slot: 1 }, { unique: true, partialFilterExpression: { active: true } });

module.exports = mongoose.model('Booking', bookingSchema);
