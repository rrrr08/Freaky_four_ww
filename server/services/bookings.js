const Booking = require('../models/booking');
const transporter = require('../config/mailer');

// Without a Stripe key, bookings are confirmed straight away and paid at the ground.
const stripe = process.env.STRIPE_SECRET_KEY ? require('stripe')(process.env.STRIPE_SECRET_KEY) : null;

const SLOTS = ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'];
const MAX_DAYS_AHEAD = 60;
const MAX_UPCOMING = 3;
const HOLD_MINUTES = 31; // Stripe checkout pages stay open for at least 30

const slotStart = (date, slot) => new Date(`${date}T${slot}:00+05:30`);
const isBookableDate = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const end = slotStart(date, '23:59');
  const real = !Number.isNaN(end.getTime()) && new Date(`${date}T00:00:00Z`).toISOString().startsWith(date);
  return real && end > new Date() && end < new Date(Date.now() + (MAX_DAYS_AHEAD + 1) * 86400000);
};

const sendConfirmation = async (booking, email) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !email) return;
  await transporter.sendMail({
    to: email,
    subject: `Turf booked: ${booking.turfName}, ${booking.date} at ${booking.slot}`,
    text: `Your booking is confirmed.\n\n${booking.turfName}, ${booking.location}\n${booking.date} at ${booking.slot}\n` +
      `Rs ${booking.price}, ${booking.paid ? 'paid online' : 'to pay at the ground'}\n\nYou can see your bookings on your profile page.\n\nCampus Sports Hub`
  }).catch((error) => console.error('Booking email failed:', error.message));
};

const release = (id) => Booking.findOneAndUpdate({ _id: id, status: 'pending' }, { status: 'cancelled', active: false }, { new: true });

/** Confirms a pending booking if Stripe says it is paid, or frees it once the hold runs out. */
const settle = async (booking) => {
  if (booking.status !== 'pending') return booking;
  const { sessionId } = await Booking.findById(booking._id).select('+sessionId') || {};
  if (sessionId && stripe) {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status === 'paid') {
      const confirmed = await Booking.findOneAndUpdate({ _id: booking._id, status: 'pending' }, { status: 'confirmed', paid: true }, { new: true });
      if (confirmed) await sendConfirmation(confirmed, session.customer_email);
      return confirmed || Booking.findById(booking._id);
    }
  }
  if (booking.holdUntil < new Date()) return await release(booking._id) || Booking.findById(booking._id);
  return booking;
};

/** Settles overdue holds matching the filter, so an abandoned payment never blocks a slot. */
const settleOverdue = async (filter) => {
  const overdue = await Booking.find({ ...filter, status: 'pending', holdUntil: { $lt: new Date() } });
  await Promise.all(overdue.map((booking) => settle(booking).catch((error) => console.error('Booking check failed:', error.message))));
};

module.exports = { stripe, SLOTS, MAX_UPCOMING, HOLD_MINUTES, slotStart, isBookableDate, sendConfirmation, release, settle, settleOverdue };
