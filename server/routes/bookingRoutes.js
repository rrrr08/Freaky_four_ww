const express = require('express');
const Booking = require('../models/booking');
const Turf = require('../models/turf');
const { authenticateToken, requireAdmin } = require('../middlewares/adminMiddleware');
const { stripe, SLOTS, MAX_UPCOMING, HOLD_MINUTES, slotStart, isBookableDate, sendConfirmation, release, settle, settleOverdue } = require('../services/bookings');

const isId = (value) => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

module.exports = (siteUrlFor) => {
  const router = express.Router();

  router.get('/turfs/:id/slots', async (req, res) => {
    const { date } = req.query;
    if (!isId(req.params.id) || typeof date !== 'string' || !isBookableDate(date)) return res.status(400).json({ message: 'Choose a date in the next 60 days' });
    await settleOverdue({ turf: req.params.id, date });
    const taken = await Booking.find({ turf: req.params.id, date, active: true }).distinct('slot');
    res.json({
      payment: stripe ? 'online' : 'ground',
      slots: SLOTS.map((time) => ({ time, free: !taken.includes(time) && slotStart(date, time) > new Date() }))
    });
  });

  router.post('/booking', authenticateToken, async (req, res) => {
    const { turfId, date, slot } = req.body || {};
    if (!isId(turfId) || typeof date !== 'string' || !isBookableDate(date) || !SLOTS.includes(slot) || slotStart(date, slot) <= new Date()) {
      return res.status(400).json({ message: 'Please choose a turf, a date in the next 60 days and a time' });
    }
    const turf = await Turf.findById(turfId);
    if (!turf) return res.status(404).json({ message: 'Turf not found' });
    if (!turf.availability) return res.status(409).json({ message: 'This turf is not available' });

    await Promise.all([settleOverdue({ turf: turf._id, date }), settleOverdue({ user: req.user._id })]);
    const mine = await Booking.find({ user: req.user._id, active: true });
    if (mine.filter((b) => slotStart(b.date, b.slot) > new Date()).length >= MAX_UPCOMING) {
      return res.status(409).json({ message: `You can have ${MAX_UPCOMING} upcoming bookings at a time` });
    }

    let booking;
    try {
      booking = await Booking.create({
        user: req.user._id, turf: turf._id, turfName: turf.name, location: turf.location, price: turf.price, date, slot,
        status: stripe ? 'pending' : 'confirmed', payment: stripe ? 'online' : 'ground',
        holdUntil: stripe ? new Date(Date.now() + HOLD_MINUTES * 60000) : undefined
      });
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ message: 'Someone has just taken that time. Please choose another.' });
      throw error;
    }
    if (!stripe) {
      sendConfirmation(booking, req.user.email);
      return res.status(201).json({ booking });
    }

    const siteUrl = siteUrlFor(req.get('origin'));
    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        payment_method_types: ['card'],
        customer_email: req.user.email,
        expires_at: Math.floor(Date.now() / 1000) + 30 * 60 + 20,
        line_items: [{
          quantity: 1,
          price_data: {
            currency: 'inr',
            unit_amount: Math.round(turf.price * 100), // paise; always from the database
            product_data: { name: `Turf booking: ${turf.name}`, description: `${turf.location}, ${date} at ${slot}` }
          }
        }],
        metadata: { bookingId: String(booking._id) },
        success_url: `${siteUrl}/payment/PaymentSuccess?booking=${booking._id}`,
        cancel_url: `${siteUrl}/payment/PaymentFailed?booking=${booking._id}`
      });
      await Booking.updateOne({ _id: booking._id }, { sessionId: session.id });
      res.status(201).json({ booking, url: session.url });
    } catch (error) {
      console.error('Stripe checkout error:', error.message);
      await release(booking._id);
      res.status(502).json({ message: 'Could not start the payment. Please try again.' });
    }
  });

  router.get('/me/bookings', authenticateToken, async (req, res) => {
    await settleOverdue({ user: req.user._id });
    res.json(await Booking.find({ user: req.user._id }).sort({ date: -1, slot: -1 }).limit(50));
  });

  router.get('/me/bookings/:id', authenticateToken, async (req, res) => {
    const booking = isId(req.params.id) && await Booking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    res.json(await settle(booking));
  });

  router.post('/me/bookings/:id/cancel', authenticateToken, async (req, res) => {
    let booking = isId(req.params.id) && await Booking.findOne({ _id: req.params.id, user: req.user._id }).select('+sessionId');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.status === 'pending') {
      // Close the payment page first, so a cancelled booking can never be paid for.
      const { sessionId } = booking;
      const closed = !sessionId || !stripe || await stripe.checkout.sessions.expire(sessionId).then(() => true, () => false);
      if (!closed) booking = await settle(booking);
      else return res.json(await release(booking._id) || await Booking.findById(booking._id));
    }
    if (booking.status === 'cancelled') return res.json(booking);
    if (booking.status === 'pending') return res.status(409).json({ message: 'This payment is still being processed. Please try again shortly.' });
    if (slotStart(booking.date, booking.slot) <= new Date()) return res.status(409).json({ message: 'This booking has already started' });
    if (booking.paid) return res.status(409).json({ message: 'This booking is paid. Please contact us to cancel it and arrange a refund.' });
    res.json(await Booking.findByIdAndUpdate(booking._id, { status: 'cancelled', active: false }, { new: true }));
  });

  router.get('/admin/bookings', authenticateToken, requireAdmin, async (req, res) => {
    await settleOverdue({});
    res.json(await Booking.find().sort({ date: -1, slot: -1 }).limit(500).populate('user', 'name email mobile'));
  });
  router.delete('/admin/bookings/:id', authenticateToken, requireAdmin, async (req, res) => {
    const booking = isId(req.params.id) && await Booking.findById(req.params.id).select('+sessionId');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.status === 'pending' && booking.sessionId && stripe) {
      const closed = await stripe.checkout.sessions.expire(booking.sessionId).then(() => true, () => false);
      if (!closed) {
        const current = await settle(booking);
        return res.status(409).json({ message: current.paid ? 'The payment has just gone through. Reload and check before cancelling.' : 'This payment is still being processed. Try again shortly.' });
      }
    }
    res.json(await Booking.findByIdAndUpdate(booking._id, { status: 'cancelled', active: false }, { new: true }));
  });

  return router;
};
