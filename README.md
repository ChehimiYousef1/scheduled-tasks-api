# Scheduled Tasks Management API

**Version:** 1.0.0 | **Author:** Youssef El Chehimi | **Stack:** Node.js · Express · MongoDB · Mongoose

---

## 🌐 Live Demo

The API is deployed and publicly accessible — no installation needed:

| | URL |
|---|---|
| **Base API** | `https://Scheduled-Tasks-API.onrender.com/api/jobs` |
| **Swagger UI** | `https://Scheduled-Tasks-API.onrender.com/api-docs` |

> ⚠️ The server may take **30–60 seconds** to wake up on first request (Render free tier spins down when idle).

---

## 🚀 Run Locally (One Command)

The fastest way to run the project locally is with the provided setup script. It automatically handles Node.js detection, dependency installation, database seeding, port conflicts, and server startup.

### Mac / Linux / Git Bash (Windows)

**Step 1 — Download the script** (place it in the project root folder):

```bash
# If you have the repo cloned, the script is already there.
# Otherwise download it manually and place it next to package.json
```

**Step 2 — Make it executable and run:**

```bash
chmod +x setup.sh
./setup.sh
```

That's it. The script will:

| Step | What it does |
|------|-------------|
| ✔ | Check if Node.js is installed — installs it via nvm if missing |
| ✔ | Check if npm is available |
| ✔ | Check for `.env` — creates one from template if missing and pauses for you to fill it in |
| ✔ | Install dependencies — runs `npm install` only if `node_modules` is absent |
| ✔ | Seed the database with default jobs |
| ✔ | Check if the configured port is free — if not, asks to kill the process or pick a new port |
| ✔ | Start the server with `npm run dev` |

Once running, visit:
- API: `http://localhost:3000/api/jobs`
- Swagger: `http://localhost:3000/api-docs`

---

## 🛠 Manual Setup (Without the Script)

If you prefer to set up manually:

```bash
# 1. Install dependencies
npm install

# 2. Create and configure environment file
cp .env.example .env
# Edit .env and fill in MONGO_URI, EMAIL_HOST, EMAIL_USER, EMAIL_PASS

# 3. Seed the database
node src/migration/run_migration.js

# 4. Start the development server
npm run dev

# 5. Open Swagger docs
open http://localhost:3000/api-docs
```

---

## ⚙️ Environment Variables

Create a `.env` file in the project root with the following values:

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/scheduled-tasks
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
NODE_ENV=development
```

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 3000) |
| `MONGO_URI` | MongoDB connection string |
| `EMAIL_HOST` | SMTP host for Nodemailer |
| `EMAIL_PORT` | SMTP port |
| `EMAIL_USER` | SMTP username |
| `EMAIL_PASS` | SMTP password / app password |
| `NODE_ENV` | `development` or `production` |

---

## 📁 Project Structure

```
src/
├── server.js                    # App entry point
├── scheduler.js                 # Cron job runner
├── config/
│   ├── db.js                    # MongoDB connection
│   └── swagger.js               # Swagger/OpenAPI config
├── controllers/
│   └── job.controller.js        # All route handlers
├── jobs/
│   ├── cleanupJob.js            # Stale record removal job
│   └── emailSummaryJob.js       # Email summary dispatch job
├── middleware/
│   ├── 400_bad_request_handler.js
│   ├── 404_error_handler.js
│   └── 500_server_error_handler.js
├── migration/
│   ├── run_migration.js
│   └── seedJobs.js              # DB seed data
├── models/
│   └── jobModel.js              # Mongoose Job schema
├── responses/
│   ├── createdResponse.js
│   └── successResponse.js
├── routes/
│   └── jobs.routes.js           # Express router
├── utils/
│   ├── AppError.js              # Custom error class
│   ├── jobMail.js               # Job-specific email logic
│   ├── logger.js                # Winston logger setup
│   └── mail.js                  # Nodemailer transport
└── validators/
    └── job.validator.js         # Request validation middleware
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/jobs` | List all scheduled jobs |
| POST | `/api/jobs` | Create a new job |
| GET | `/api/jobs/:name` | Get a job by name |
| PATCH | `/api/jobs/:name` | Update job metadata |
| DELETE | `/api/jobs/:name` | Delete a job |
| POST | `/api/jobs/:name/trigger` | Manually trigger a job |
| PATCH | `/api/jobs/:name/start` | Set job status to active |
| PATCH | `/api/jobs/:name/stop` | Set job status to inactive |
| GET | `/api/jobs/:name/logs` | Get execution logs |
| DELETE | `/api/jobs/:name/logs` | Clear all logs |

Full interactive documentation available at `/api-docs` (Swagger UI).

---

## ✨ Key Features

- Scheduled background jobs via cron expressions
- Manual job triggering via API
- Execution logging with duration tracking
- Failure notifications via email
- Full OpenAPI 3.0 documentation via Swagger UI
- Structured error responses with status codes
- Port conflict detection and auto-resolution (via `setup.sh`)
- Modular, scalable Node.js architecture

---

## 🐛 Known Bug Fixes

See [`FIXES.md`](./FIXES.md) for a full breakdown of all bugs fixed during development, including:

1. **Route order conflict** — `/:name` was capturing `/start` and `/stop` before they could match
2. **Wrong Mongoose option** — `returnDocument: 'after'` replaced with `new: true`
3. **Lookup by mutable title** — architectural recommendation to switch to `_id`
4. **Swagger example values** — default param values updated to match real DB entries
