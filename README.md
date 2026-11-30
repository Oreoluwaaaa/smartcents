# SmartCents

A savings journal for first-generation Black college students. Set a goal, add a contribution, and build a daily, weekly or monthly streak. Money Check-in offers a short AI-assisted response to a money concern.

## Run locally

Use Python 3.12, Node 22, and a MongoDB database. Set the following in an untracked `backend/.env` file:

- `MONGO_URI` — MongoDB connection string including the database name
- `SECRET_KEY` — a new random signing key
- `GOOGLE_API_KEY` and `GEMINI_MODEL` — credentials and an available Gemini model for Money Check-in

From the repository root:

```sh
cd backend
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
flask --app app run --port 5050
```

In another terminal:

```sh
cd frontend
npm ci
npm start
```

## Deploy

Serve Flask from the backend directory using `gunicorn app:app`. Use HTTPS, set the server variables above, and set `FRONTEND_ORIGIN=https://smartcents.netlify.app`. Set the Netlify build variable `REACT_APP_API_URL` to the public HTTPS origin of that Flask service before building. The root Netlify configuration selects the frontend build and handles direct route navigation. Only the API origin belongs in the browser build.

Use fresh credentials for production. An early Git snapshot contains a backend environment file. Existing accounts and [target, saved] goal balances remain readable. Streaks begin with new dated contributions. Weekly streaks use Monday as the first day of the week.

## Verify

Run `python -m unittest discover` from backend and `CI=true npm test -- --watchAll=false --runInBand` from frontend. Run `npm run build` in frontend to create the production bundle.
