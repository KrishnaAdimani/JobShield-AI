# JobShield AI

**Verify Before You Apply.**  
Detection of Fake Job Offers and Recruitment Scams  
Krishna Natanil Adimani · MSc IT – Artificial Intelligence · Seat Number 1323033

## Windows

Double-click START_PROJECT.bat and open [JobShield](http://127.0.0.1:5173/). Keep the two minimized processes running. Close their windows to stop the application. The launcher uses Node.js with npm and uv, installs Python 3.12 and project dependencies if needed, builds the frontend and applies migrations. Internet access is required on first setup. Use the exact loopback address shown so the Origin check matches. The local server generates a fresh signing key per restart unless SECRET_KEY is set.

Try Live Demo loads an editable fictional listing. The sample buttons illustrate language patterns and never determine a prediction. The dashboard shows only opted-in reports. With no SMTP configured, local reset links appear in the API console for development. Never share that output. Password changes and logout invalidate other sessions.

## Development

Run these PowerShell commands from the project root after the first setup, with the launcher stopped.

```powershell
$env:PYTHONPATH = "$PWD\vendor"
$python = uv python find --system 3.12
& $python server.py
```

In another terminal run `npm run dev`. Vite proxies /api to the loopback Waitress server on port 5050. For Linux use a Python 3.12 virtual environment with `pip install -r requirements.txt`, then `flask --app server db upgrade`, `python server.py`, `npm ci` and `npm run dev`. The Windows setup can use SQLAlchemy's pure Python modules where optional native extensions are blocked.

## Research and verification

The original desktop page is offline.html. ORIGINAL.md describes that version using the old filename index.html. The original project is backed up in original.zip in the working folder. Only load trusted Joblib artifacts. The server loads them once per process.

```powershell
$env:PYTHONPATH = "$PWD\vendor"
$python = uv python find --system 3.12
& $python test_api.py
& $python audit.py
& $python verify.py
npm run build
npm test
```

The API tests use SQLite in memory. Browser tests require a running local app and Edge. They create and delete a temporary user and contribute real scans to the local anonymous counters. Use a separate development database for clean benchmarks. The sample browser tests cover 390 and 1440 CSS pixels. The public website does not need the CSV. For retraining, keep the original fake_job_postings.csv beside train.py, run `& $python train.py`, then rerun both audits, rebuild and restart. Training overwrites generated artifacts. Update the model version when changing data or methodology.

The 17,880 rows include 866 fraudulent postings. The SHA-256 check is in audit.py. StratifiedGroupKFold groups exact matches after lowercasing and whitespace normalization of title, description and requirements. Near-duplicates can remain. Three folds train, one validates and one tests (10,728 / 3,576 / 3,576). Training uses unigram and bigram TF-IDF with minimum frequency two documents, balanced L2 logistic regression, C=1, seed 42 and up to 1,000 iterations. Validation maximizes recall subject to 80% precision, breaking ties at the highest threshold. The 2,000 paired cluster bootstrap replicates resample test groups together across classifiers.

The primary classifier uses both company indicators when known and otherwise uses text alone. Threshold crossings produce high risk. Below the threshold a rule hit or fewer than five matching features triggers review. Other results receive lower risk. Indicators and text contributions are additive in log odds before the sigmoid. Rules do not change model scores. The charts use sampled points from held-out curves. See /research for classification results and policy.json for replay counts with known metadata. The review heuristic has limited coverage. Lower risk included 62 missed scams. Never treat the score as a calibrated probability or a guarantee.

## Data and security

- Requests use same-origin /api paths. Mutations require X-JobShield set to 1. The API checks Origin when present and does not enable cross-origin reads. Authentication uses signed HTTP-only cookies, server-checked session nonces and Werkzeug password hashing.
- The SQLite database is in instance. The production database uses PostgreSQL. Guests receive an expiring signed report ticket valid for one hour. Saved report downloads require ownership. Optional reports retain a title, company, selected features, matched phrases and possibly an email domain. Anonymous category counts persist after deletion. No full ad, document or URL is saved in the database.
- Temporary multipart files are managed by Werkzeug and closed at request end. Extraction runs in a time-limited child process. Linux also limits its address space. TXT must be UTF-8. PDFs require a text layer, at most 100 pages and no encryption. DOCX reads body XML only. Maximum upload is 10 MiB and extracted text is capped at 50,000 characters.
- URL extraction permits HTTPS port 443 and public IPv4 connections with validated DNS answers, pinned connections, TLS hostname checking, robots checks and up to three redirects. It rejects inaccessible content, JavaScript-only jobs may require manual paste, and no credentials or cookies are forwarded.
- For admin access first register an account you control, verify its identity independently, set ADMIN_EMAIL to that account address and run `& $python -m flask --app server promote` in the correct environment. No default administrator exists.

See [DEPLOYMENT.md](DEPLOYMENT.md) for the production setup.
