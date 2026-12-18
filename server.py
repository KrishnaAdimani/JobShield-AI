import os
import sys
import subprocess
import secrets
import smtplib
import ssl
import io
import uuid
import textwrap
from pathlib import Path
from datetime import datetime, timezone, timedelta
from email.message import EmailMessage
from dotenv import load_dotenv
from flask import Flask, request, session, g, abort, jsonify, send_file
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from itsdangerous import URLSafeTimedSerializer, BadSignature
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.exceptions import HTTPException
from email_validator import validate_email, EmailNotValidError
from reportlab.pdfgen.canvas import Canvas
from engine import analyze, metrics

load_dotenv()
env = os.getenv
prod = env("PRODUCTION") == "1"
origin = env("APP_ORIGIN", "http://127.0.0.1:5173").rstrip("/")
if prod and (
    not origin.startswith("https://")
    or not env("DATABASE_URL")
    or len(env("SECRET_KEY", "")) < 32
):
    raise RuntimeError("Check production environment")
app = Flask(__name__)
app.config.update(
    SECRET_KEY=env("SECRET_KEY") or secrets.token_hex(32),
    SQLALCHEMY_DATABASE_URI=env("DATABASE_URL", "sqlite:///shield.db").replace(
        "postgresql://", "postgresql+psycopg://"
    ),
    SQLALCHEMY_ENGINE_OPTIONS={"pool_pre_ping": True},
    SESSION_COOKIE_SECURE=prod,
    SESSION_COOKIE_SAMESITE="Lax",
    PERMANENT_SESSION_LIFETIME=timedelta(hours=8),
    MAX_CONTENT_LENGTH=11 * 1024**2,
)
db = SQLAlchemy(app)
Migrate(app, db)
limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=["180 per minute"],
    storage_uri=env("REDIS_URL", "memory://"),
)
sign = URLSafeTimedSerializer(app.secret_key)


class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(254), unique=True, nullable=False)
    password = db.Column(db.Text)
    nonce = db.Column(db.String(64), default=lambda: secrets.token_hex(24))
    admin = db.Column(db.Boolean, default=False)
    disabled = db.Column(db.Boolean, default=False)


class JobAnalysis(db.Model):
    id = db.Column(db.String(36), primary_key=True)
    result = db.Column(db.JSON)


class ScanHistory(db.Model):
    id = db.Column(db.ForeignKey("job_analysis.id"), primary_key=True)
    user = db.Column(db.ForeignKey("user.id"), index=True)


class Report(db.Model):
    id = db.Column(db.ForeignKey("job_analysis.id"), primary_key=True)
    created = db.Column(db.String(50))


class Feedback(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    message = db.Column(db.Text)


class ModelVersion(db.Model):
    version = db.Column(db.String(64), primary_key=True)
    evaluation = db.Column(db.JSON)


class Count(db.Model):
    risk = db.Column(db.String(64), primary_key=True)
    total = db.Column(db.Integer, default=0)


risks = ["Lower detected risk", "Requires further verification", "High detected risk"]


def init():
    db.create_all()
    db.session.merge(ModelVersion(version=metrics["version"], evaluation=metrics))
    for r in risks:
        if not db.session.get(Count, r):
            db.session.add(Count(risk=r))
    db.session.commit()


@app.cli.command()
def initialize():
    init()


@app.cli.command()
def promote():
    u = User.query.filter_by(email=os.environ["ADMIN_EMAIL"].lower()).one()
    u.admin = True
    db.session.commit()


@app.before_request
def guard():
    if request.method not in ("GET", "HEAD"):
        if (
            request.headers.get("X-JobShield") != "1"
            or request.headers.get("Origin", origin) != origin
        ):
            abort(403)
    g.user = db.session.get(User, session["uid"]) if "uid" in session else None
    if g.user and (g.user.disabled or g.user.nonce != session.get("nonce")):
        g.user = None


@app.after_request
def secure(r):
    r.headers.update(
        {
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer",
        }
    )
    return r


@app.errorhandler(Exception)
def error(e):
    if isinstance(e, HTTPException):
        return jsonify(error=e.description), e.code
    db.session.rollback()
    app.logger.error("Request failed %s", type(e).__name__)
    return jsonify(error="Service unavailable. Please retry."), 500


def user():
    if not g.user:
        abort(401, "Please log in.")
    return g.user


def body():
    d = request.get_json()
    if (
        not isinstance(d, dict)
        or len(d) > 24
        or any(
            not isinstance(v, str)
            or "\0" in v
            or len(v) > (50000 if k in ("description", "requirements") else 512)
            for k, v in d.items()
        )
    ):
        abort(400, "Check field lengths and values.")
    return d


def remove(id):
    ScanHistory.query.filter_by(id=id).delete()
    Report.query.filter_by(id=id).delete()
    JobAnalysis.query.filter_by(id=id).delete()


@app.get("/api/me")
def me():
    return dict(email=g.user.email, admin=g.user.admin) if g.user else {}


@app.post("/api/auth/<action>")
@limiter.limit("12 per minute")
def auth(action):
    d = body()
    pw = d.get("password", "")
    if action == "logout":
        if g.user:
            g.user.nonce = secrets.token_hex(24)
            db.session.commit()
        session.clear()
        return {}
    if action in ("register", "reset", "change") and len(pw) < 12:
        abort(400, "Use at least 12 characters.")
    if action in ("change", "delete"):
        u = user()
        if not check_password_hash(u.password, d.get("current", "")):
            abort(400, "Incorrect current password.")
        if action == "delete":
            for row in ScanHistory.query.filter_by(user=u.id).all():
                remove(row.id)
            db.session.delete(u)
            db.session.commit()
            session.clear()
            return {}
    elif action == "reset":
        try:
            uid, nonce = sign.loads(d.get("token", ""), salt="reset", max_age=1800)
        except BadSignature:
            abort(400, "Invalid or expired link.")
        u = db.session.get(User, uid)
        if not u or u.disabled or u.nonce != nonce:
            abort(400, "Invalid link.")
    else:
        try:
            email = validate_email(
                d.get("email", ""), check_deliverability=False
            ).normalized.lower()
        except EmailNotValidError:
            abort(400, "Enter a valid email.")
        u = User.query.filter_by(email=email).first()
        if action == "forgot":
            if prod and not env("SMTP_HOST"):
                abort(503, "Email delivery unavailable.")
            if u and not u.disabled:
                link = origin + "/reset#" + sign.dumps([u.id, u.nonce], salt="reset")
                if env("SMTP_HOST"):
                    msg = EmailMessage()
                    msg["From"] = env("SMTP_FROM")
                    msg["To"] = email
                    msg["Subject"] = "Reset JobShield password"
                    msg.set_content("Valid for 30 minutes\n" + link)
                    with smtplib.SMTP_SSL(
                        env("SMTP_HOST"),
                        465,
                        context=ssl.create_default_context(),
                        timeout=8,
                    ) as mail:
                        mail.login(env("SMTP_USER"), env("SMTP_PASSWORD"))
                        mail.send_message(msg)
                else:
                    print("Local reset", link, flush=True)
            return dict(
                message="If registered, check your inbox."
                if prod or env("SMTP_HOST")
                else "Check the local server console for the reset link."
            )
        if action == "register":
            if u:
                abort(409, "Email unavailable.")
            u = User(email=email)
            db.session.add(u)
        elif action == "login":
            if not u or u.disabled or not check_password_hash(u.password, pw):
                abort(401, "Invalid credentials.")
        else:
            abort(404)
    if action != "login":
        u.password = generate_password_hash(pw)
        u.nonce = secrets.token_hex(24)
        db.session.commit()
    session.clear()
    session.permanent = True
    session.update(uid=u.id, nonce=u.nonce)
    g.user = u
    return me()


@app.post("/api/analyze")
@limiter.limit("30 per minute")
def scan():
    d = body()
    if len(d.get("description", "").strip()) < 20:
        abort(400, "Add at least 20 characters of job description.")
    id = str(uuid.uuid4())
    result = dict(analyze(d), id=id, date=datetime.now(timezone.utc).isoformat())
    Count.query.filter_by(risk=result["risk"]).update({Count.total: Count.total + 1})
    if d.get("save") == "yes":
        uid = user().id
        db.session.add(JobAnalysis(id=id, result=result))
        db.session.flush()
        db.session.add_all(
            [ScanHistory(id=id, user=uid), Report(id=id, created=result["date"])]
        )
    db.session.commit()
    return dict(result, ticket=sign.dumps(result, salt="pdf"))


@app.post("/api/upload")
@app.post("/api/analyze-url")
@limiter.limit("8 per minute")
def extract():
    if request.path.endswith("upload"):
        f = request.files["file"]
        kind = Path(f.filename).suffix.lower()[1:]
        data = f.read()
        if kind not in ("txt", "pdf", "docx") or len(data) > 10 * 1024**2:
            abort(400, "Use PDF, DOCX or TXT up to 10 MB.")
    else:
        kind = "url"
        data = body().get("url", "").encode()
    try:
        text = subprocess.run(
            [sys.executable, "extract.py", kind],
            input=data,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            timeout=14,
            check=True,
        ).stdout.decode()
    except subprocess.SubprocessError:
        abort(422, "Could not extract accessible text. Paste the job manually.")
    return dict(description=text)


@app.get("/api/dashboard")
@app.get("/api/history")
def history():
    return jsonify(
        [
            a.result
            for a in JobAnalysis.query.join(ScanHistory)
            .join(Report, Report.id == JobAnalysis.id)
            .filter(ScanHistory.user == user().id)
            .order_by(Report.created.desc())
        ]
    )


@app.delete("/api/history/<id>")
def delete(id):
    if not ScanHistory.query.filter_by(id=id, user=user().id).first():
        abort(404)
    remove(id)
    db.session.commit()
    return {}


@app.get("/api/health")
@limiter.exempt
def health():
    db.session.execute(db.select(Count)).first()
    return dict(status="Online", version=metrics["version"])


@app.get("/api/model-metrics")
def research():
    return metrics


@app.post("/api/feedback")
@limiter.limit("4 per minute")
def feedback():
    msg = body().get("message", "").strip()
    if not msg:
        abort(400)
    db.session.add(Feedback(message=msg))
    db.session.commit()
    return {}


@app.route("/api/admin", methods=["GET", "POST"])
def admin():
    if not user().admin:
        abort(403)
    if request.method == "POST":
        d = body()
        if "report" in d:
            remove(d["report"])
        else:
            u = db.get_or_404(User, int(d["user"]))
            if u.admin:
                abort(403)
            u.disabled = not u.disabled
            u.nonce = secrets.token_hex(24)
        db.session.commit()
    return dict(
        health=health(),
        users=[
            dict(id=u.id, disabled=u.disabled, admin=u.admin) for u in User.query.all()
        ],
        reports=[r.id for r in Report.query.all()],
        counts={r.risk: r.total for r in Count.query.all()},
        feedback=[f.message for f in Feedback.query.all()],
    )


@app.route("/api/report/<id>", methods=["GET", "POST"])
def pdf(id):
    if request.method == "POST":
        try:
            r = sign.loads(request.json["ticket"], salt="pdf", max_age=3600)
        except (BadSignature, KeyError, TypeError):
            abort(400, "Expired report. Scan again.")
        if r["id"] != id:
            abort(403)
    else:
        if not ScanHistory.query.filter_by(id=id, user=user().id).first():
            abort(404)
        r = db.session.get(JobAnalysis, id).result
    stream = io.BytesIO()
    c = Canvas(stream, pagesize=(595, 842))
    c.setFillColorRGB(0.04, 0.09, 0.18)
    c.rect(0, 725, 595, 117, fill=1)
    c.setStrokeColorRGB(0, 0.8, 0.9)
    c.setLineWidth(3)
    c.lines(
        [
            (46, 795, 66, 803),
            (66, 803, 86, 795),
            (86, 795, 83, 772),
            (83, 772, 66, 757),
            (66, 757, 49, 772),
            (49, 772, 46, 795),
            (57, 781, 64, 774),
            (64, 774, 76, 788),
        ]
    )
    c.setFillColorRGB(1, 1, 1)
    c.setFont("Helvetica-Bold", 24)
    c.drawString(105, 773, "JobShield AI   /   Scan report")
    y = 690
    for label, value in [
        ("Report", id + "   /   " + r["date"]),
        ("Role", r["title"] or "Untitled"),
        ("Company", r["company"] or "Unknown"),
        ("Summary", r["risk"]),
        (
            "Model score vs alert threshold",
            "   |   ".join(
                "%.4f / %.4f" % (s["score"], s["threshold"]) for s in r["scores"]
            ),
        ),
        ("Rule warnings", ", ".join(r["flags"]) or "None detected"),
        ("Next steps", " ".join(r["actions"])),
        (
            "Limitations",
            "Scores are uncalibrated. This screen cannot verify authenticity or exclude fraud.",
        ),
    ]:
        c.setFillColorRGB(0.13, 0.34, 0.8)
        c.setFont("Helvetica-Bold", 11)
        c.drawString(46, y, label)
        c.setFillColorRGB(0.04, 0.09, 0.18)
        c.setFont("Helvetica", 11)
        for line in textwrap.wrap(value, 78):
            y -= 17
            c.drawString(46, y, line)
            if y < 60:
                c.showPage()
                y = 780
                c.setFont("Helvetica", 11)
        y -= 31
    c.save()
    stream.seek(0)
    return send_file(
        stream,
        mimetype="application/pdf",
        as_attachment=True,
        download_name="JobShield-" + id + ".pdf",
    )


if __name__ == "__main__":
    from waitress import serve

    with app.app_context():
        init()
    print("JobShield API ready", flush=True)
    serve(app, host="127.0.0.1", port=5050)
