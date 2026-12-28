# Campus Sports Hub

Clubs, fixtures, results, live scores, score predictions, a quiz and turf booking for campus sport.

- **Site:** React 19 + Vite, in `frontend/sports-hub`, deployed on Vercel
- **API:** Express 5 + MongoDB, in `server`, deployed on Render

## Run it locally

You need Node 20.19 or newer and a MongoDB database.

```bash
cd server
npm install
cp .env.example .env      # then fill in MONGO_URI and JWT_SECRET
npm run seed              # sample data; only fills empty collections
npm run dev               # http://localhost:5000
```

```bash
cd frontend/sports-hub
npm install
npm run dev               # http://localhost:5173
```

Signing in needs a 6-digit code sent by email. See `EMAIL_SETUP.md` for the email settings.

To create the first admin, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your shell and run `npm run create-admin` in `server`.

## Test the API

The tests wipe the database they use, so point them at a throwaway one with "test" in its name.

```bash
cd server
TEST_MONGO_URI=mongodb://127.0.0.1:27017/sports-hub-test npm test
```

## Roles

| Role | Can do |
| --- | --- |
| User | Join one club, predict scores, play the quiz, review, book turfs |
| Club leader | Also manage their own club's players and fixtures |
| Admin | Everything, including live scores, users and content |

Predictions score 5 points for the exact score, 3 for the right result and margin, and 1 for the right result. Points are awarded when an admin marks the match finished.

## Deploy

**API on Render:** `render.yaml` holds the setup. In the dashboard, set `MONGO_URI`, the `EMAIL_*` values and, if you use them, `STRIPE_SECRET_KEY` and `GOOGLE_API_KEY`. Set `FRONTEND_URL` to the site's address, or browsers will be refused. For email use Brevo: Render's free plan blocks the ports Gmail and Outlook need. In MongoDB Atlas, allow connections from Render. `/api/health` returns 200 when the database is connected.

**Site on Vercel:** set the root directory to `frontend/sports-hub`. The API address is `VITE_API_BASE_URL` in `.env.production`. Everything in a `VITE_` variable is public, so never put a secret there.

Turf bookings are stored and each slot can be booked once. With `STRIPE_SECRET_KEY` set, players pay through Stripe Checkout and the slot is held for about half an hour while they do. Without it, bookings are confirmed at once and paid at the ground. Cancelling a paid booking in the admin area frees the slot but does not refund it; do that in the Stripe dashboard.

Without `GOOGLE_API_KEY`, the coach answers with prepared tips instead of AI replies.
