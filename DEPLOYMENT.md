# Publishing JobShield AI

This repository has no cloud credentials. No deployment or paid service has been created. Use a staging environment before opening public access.

## 1. Prepare a private GitHub repository

Install Git for Windows if needed. Create a blank private GitHub repository. From the project root, review the staged paths before committing. Keep the CSV, local database, logs, backups and .env private. The three Joblib files, evaluation.json, policy.json and migrations must be tracked. Confirm rights to redistribute the model and original offline demo before changing repository visibility.

```powershell
git init -b main
git add .
git diff --cached --name-only
git commit -m "Build JobShield AI"
git remote add origin https://github.com/OWNER/REPOSITORY.git
git push -u origin main
```

Replace OWNER and REPOSITORY. If a local repository already exists, skip initialization and use its main branch.

## 2. Create the database and reserve the frontend origin

1. Create a Neon PostgreSQL project near your Render region. Use Connect to obtain a PostgreSQL connection string with TLS options preserved. Use a dedicated role that owns only this database. Keep this value exclusively in Render as DATABASE_URL. A direct connection suits this single service and its startup migrations. [Neon connection guide](https://neon.com/docs/connect/connect-from-any-app)
2. Choose a Vercel production domain you control, for example a custom subdomain. APP_ORIGIN is its full HTTPS origin without a path or trailing slash. If using an assigned Vercel domain, update APP_ORIGIN and redeploy Render once the actual domain is known.
3. Obtain an SMTP account with verified sender and implicit TLS on port 465. Render free web services block this port. The blueprint specifies a paid starter instance. Review current prices and measure memory with concurrent uploads before accepting billing. [Render free service restrictions](https://render.com/docs/free) and [pricing](https://render.com/pricing)

## 3. Deploy the backend

1. In Render choose New Blueprint, connect the private repository, choose main and load render.yaml. Review region, plan and charges before applying. Supply DATABASE_URL, APP_ORIGIN, SMTP_HOST, SMTP_FROM, SMTP_USER and SMTP_PASSWORD. Render generates SECRET_KEY. Keep it stable and private. [Blueprint reference](https://render.com/docs/blueprint-spec)
2. The Docker image installs Python 3.12 dependencies, runs Flask-Migrate, initializes the model version and counters and starts Gunicorn using the assigned PORT. One worker uses four threads. No training occurs during startup. Back up the database before later migration deployments.
3. Confirm that /api/health on the assigned HTTPS Render hostname returns Online and group42-v1. Set ADMIN_EMAIL temporarily in the Render shell and run `flask --app server promote` only after registering and verifying your own account. Never promote an account based only on an unverified signup address.
4. Replace the reserved host jobshield-api.invalid in vercel.json with your exact Render hostname, preserving https and /api/:path*. Commit and push the change. The placeholder deliberately fails closed until configured.

## 4. Deploy the frontend

Import the private GitHub repository in Vercel. Set the root to the repository root, framework Vite, Node 24.x, install command `npm ci`, build `npm run build`, output dist. No database password, SMTP credential or signing key belongs in Vercel. The first rewrite proxies /api, the second supports React Router refreshes. Responses use no-store. [Vercel rewrites](https://vercel.com/docs/routing/rewrites) and [Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

Verify the final HTTPS domain matches APP_ORIGIN. Preview domains do not have write access unless separately configured as a staging environment. Configure DNS and verify HTTPS before enabling signups.

## 5. Release checks

- Confirm /api/health and /api/model-metrics through the frontend domain. Test a guest scan and PDF, sign up, save a report, refresh /dashboard and remove it. Check password reset delivery, expired links and account deletion.
- Check cross-account isolation, admin denial, cookie security and CSRF rejection. Try a small upload, one near 10 MiB, an oversize upload, a permitted public job page and a blocked private address. Verify actual proxy body limits and timeouts on your plan.
- Review database backups, retention, feedback handling, domain ownership and privacy text. Add provider-specific contact information and service terms before launch. Configure monitoring without request bodies or token logging.
- Rate limits use process memory and the direct peer IP. Reverse proxies may group clients. Establish a trusted proxy boundary and edge rate limits before public traffic. For multiple workers configure a shared limiter backend with the appropriate Flask-Limiter storage dependency. Isolate untrusted extraction workloads and restrict network egress at infrastructure level for public deployments.
- Render automatic deploys are off. For updates deploy and verify the API first, then the frontend. To roll back, restore compatible model artifacts, database schema and application revision together.
