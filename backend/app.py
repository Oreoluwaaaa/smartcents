import os
from datetime import datetime, timedelta, timezone
from functools import wraps
from uuid import UUID
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import jwt
import requests
from bson import ObjectId
from dotenv import load_dotenv
from flask import Flask, abort, g, jsonify, request
from flask_bcrypt import Bcrypt
from flask_cors import CORS
from pymongo import MongoClient, ReturnDocument
from pymongo.errors import DuplicateKeyError, PyMongoError
from werkzeug.exceptions import HTTPException

from savings import RHYTHMS, money, streak

load_dotenv()
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16384
CORS(app, origins=os.getenv("FRONTEND_ORIGIN", "http://localhost:3000").split(","))
bcrypt = Bcrypt(app)
client = None


def users():
    global client
    if client is None:
        candidate = MongoClient(os.environ["MONGO_URI"], serverSelectionTimeoutMS=5000)
        candidate.get_default_database().users.create_index("username", unique=True)
        client = candidate
    return client.get_default_database().users


@app.errorhandler(HTTPException)
def http_error(error):
    return jsonify(error=error.description), error.code


@app.errorhandler(ValueError)
def invalid_input(error):
    return jsonify(error=str(error)), 400


@app.errorhandler(PyMongoError)
def unavailable(_error):
    return jsonify(error="Savings are temporarily unavailable. Please try again."), 503


def body():
    data = request.get_json()
    if not isinstance(data, dict):
        abort(400, "Expected a JSON object.")
    return data


def text(data, key, limit):
    value = data.get(key)
    if not isinstance(value, str) or not value.strip() or len(value) > limit:
        abort(400, f"Enter a valid {key}.")
    return value.strip()


def authenticated(handler):
    @wraps(handler)
    def wrapped(*args, **kwargs):
        token = request.headers.get("Authorization", "").removeprefix("Bearer ")
        try:
            claims = jwt.decode(token, os.environ["SECRET_KEY"], algorithms=["HS256"],
                                options={"require": ["exp", "user_id"]})
            if not ObjectId.is_valid(claims["user_id"]):
                raise jwt.InvalidTokenError()
        except jwt.InvalidTokenError:
            abort(401, "Please sign in again.")
        g.user_id = ObjectId(claims["user_id"])
        return handler(*args, **kwargs)
    return wrapped


def today():
    try:
        zone = ZoneInfo(request.headers.get("X-Time-Zone", "UTC"))
    except (ZoneInfoNotFoundError, ValueError):
        abort(400, "Unknown time zone.")
    return datetime.now(zone).date()


def summary(user, day):
    if not user:
        abort(404, "Account unavailable.")
    return jsonify(firstName=user.get("first_name", ""), goals=user.get("goals", {}),
                   streak=streak(user.get("saving_days", []), user.get("rhythm", "weekly"), day))


@app.post("/signup")
def signup():
    data = body()
    first = text(data, "firstName", 80)
    name = text(data, "username", 100)
    password = data.get("password")
    if not isinstance(password, str) or len(password) < 8 or len(password.encode()) > 72:
        abort(400, "Use at least 8 characters and at most 72 bytes for your password.")
    try:
        users().insert_one({"username": name, "first_name": first, "goals": {},
                            "password": bcrypt.generate_password_hash(password).decode()})
    except DuplicateKeyError:
        abort(409, "That username is already taken.")
    return jsonify(message="Account created."), 201


@app.post("/login")
def login():
    data = body()
    user = users().find_one({"username": text(data, "username", 100)})
    password = data.get("password")
    if not user or not isinstance(password, str) or not bcrypt.check_password_hash(user["password"], password):
        abort(401, "Incorrect username or password.")
    token = jwt.encode({"user_id": str(user["_id"]), "exp": datetime.now(timezone.utc) + timedelta(hours=2)},
                       os.environ["SECRET_KEY"], algorithm="HS256")
    return jsonify(token=token)


@app.get("/account")
@authenticated
def account():
    return summary(users().find_one({"_id": g.user_id}, {"password": 0}), today())


@app.post("/savings")
@authenticated
def savings():
    data = body()
    day = today()
    action = data.get("action")
    operation = str(UUID(text(data, "requestId", 36)))
    for _ in range(5):
        user = users().find_one({"_id": g.user_id}, {"password": 0})
        if not user:
            abort(404, "Account unavailable.")
        if operation in user.get("operations", []):
            return summary(user, day)
        goals = dict(user.get("goals", {}))
        changes = {"goals": goals}
        update = {"$set": changes, "$inc": {"revision": 1}, "$addToSet": {"operations": operation}}
        if action in ("create", "contribute", "delete"):
            name = text(data, "name", 100)
            if action == "create":
                if name in goals:
                    abort(409, "A goal with that name already exists.")
                if "." in name or name.startswith("$"):
                    abort(400, "Choose a name without a period or leading dollar sign.")
                goals[name] = [float(money(data.get("target"))), 0]
            elif name not in goals:
                abort(404, "This goal no longer exists.")
            elif action == "delete":
                del goals[name]
            else:
                target, saved = goals[name]
                balance = money(saved, allow_zero=True) + money(data.get("amount"))
                goals[name] = [target, float(money(balance))]
                update["$addToSet"]["saving_days"] = day.isoformat()
        elif action != "rhythm":
            abort(400, "Unknown savings action.")
        if action == "rhythm" or (action == "create" and "rhythm" in data):
            if data.get("rhythm") not in RHYTHMS:
                abort(400, "Choose daily, weekly or monthly.")
            changes["rhythm"] = data["rhythm"]
        match = {"_id": g.user_id, "revision": user.get("revision", {"$exists": False})}
        updated = users().find_one_and_update(match, update, return_document=ReturnDocument.AFTER)
        if updated:
            return summary(updated, day)
    abort(409, "Your goals just changed. Please try again.")


@app.post("/invest")
@authenticated
def check_in():
    message = text(body(), "input", 2000)
    key, model = os.getenv("GOOGLE_API_KEY"), os.getenv("GEMINI_MODEL")
    if not key or not model:
        abort(503, "Money Check-in is temporarily unavailable.")
    try:
        result = requests.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            headers={"x-goog-api-key": key}, timeout=20,
            json={"systemInstruction": {"parts": [{"text": "Help a college student reflect on a money concern. Respond in two or three empathetic sentences with one practical savings step. Avoid investment recommendations."}]},
                  "contents": [{"parts": [{"text": message}]}]})
        result.raise_for_status()
        reply = "".join(part.get("text", "") for part in result.json()["candidates"][0]["content"]["parts"]).strip()
        if not reply:
            raise ValueError
    except (requests.RequestException, KeyError, IndexError, ValueError):
        abort(503, "Money Check-in could not respond. Please try again.")
    return jsonify(advice=reply)


@app.get("/health")
def health():
    return jsonify(status="ok")
