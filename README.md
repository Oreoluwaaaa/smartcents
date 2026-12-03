# SmartCents

[Open SmartCents](https://smartcents.netlify.app)

SmartCents is a savings journal for first-generation Black college students. Set a goal, log money you’ve put aside, and see how much you still need.

## How streaks work

Choose a daily, weekly or monthly streak. A contribution to any goal counts once for that period, whether you save $1 or $100. Weeks start on Monday. If you switch rhythms, SmartCents recalculates your streak from the contributions you’ve already logged.

## Project history

I built SmartCents with my Claflin University team for the 2024 BLACK ENTERPRISE BE Smart Hackathon. We had 24 hours to explore what a team could build with AI and a sponsor integration. Our team received an honorable mention for design and technical architecture. The original prototype included an AI money check-in. The personal edition focuses on savings goals and streaks.

## Run locally

Use Python 3.12, Node 22 and MongoDB. Create an untracked `backend/.env` with `MONGO_URI` (a connection string that includes the database name) and `SECRET_KEY` (a random signing key).

From the repository root, start Flask.

```sh
cd backend
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
flask --app app run --port 5050
```

Open a second terminal at the repository root and start React.

```sh
cd frontend
npm ci
npm start
```

Open [localhost:3000](http://localhost:3000). The development build calls Flask on port 5050.

## Deployment

Netlify serves the React frontend. Google Cloud Run hosts Flask, and MongoDB Atlas stores accounts and savings data.

- Build the API from `backend/` and serve it with `gunicorn app:app`. Set `MONGO_URI`, `SECRET_KEY` and `FRONTEND_ORIGIN=https://smartcents.netlify.app` on the server. An early commit included a backend environment file. Use fresh production credentials.
- Set `REACT_APP_API_URL` to the public HTTPS origin of the API before building on Netlify. The root `netlify.toml` sets the frontend build command, output directory and route fallback.

Existing accounts and goal balances carry over. Streaks start with dated contributions.

## Verify

Run `python -m unittest discover` from `backend/`. From `frontend/`, run `CI=true npm test -- --watchAll=false --runInBand` and `npm run build`.
