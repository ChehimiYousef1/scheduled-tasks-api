# Project Structure Reference

## Root Files

| File | Purpose |
|------|---------|
| `server.js` | Entry point. Initializes Express, connects to MongoDB, registers middleware, mounts routes, and starts the HTTP server. |
| `scheduler.js` | Registers and starts all cron jobs on server boot using `node-cron`. Each job is mapped to its handler function. |
| `.env` | Environment configuration (not committed to source control). |
| `package.json` | NPM dependencies and scripts. |

---

## `src/config/`

| File | Purpose |
|------|---------|
| `db.js` | Establishes the Mongoose connection to MongoDB using the `MONGO_URI` env variable. Handles connection errors and logs status. |
| `swagger.js` | Configures `swagger-jsdoc` and `swagger-ui-express`. Defines the OpenAPI base document and scans route files for JSDoc annotations. |

---

## `src/controllers/`

| File | Purpose |
|------|---------|
| `job.controller.js` | Contains all route handler functions: `getAllJobs`, `getJobByName`, `createJob`, `updateJob`, `deleteJob`, `triggerJob`, `startJob`, `stopJob`, `getJobLogs`, `clearJobLogs`. Each function interacts with the `Job` Mongoose model and returns structured JSON responses. |

---

## `src/jobs/`

| File | Purpose |
|------|---------|
| `cleanupJob.js` | Business logic for the cleanup job. Removes stale or outdated records from the database. Called by the scheduler on its cron schedule, or manually via the trigger endpoint. |
| `emailSummaryJob.js` | Business logic for the email summary job. Compiles a report and dispatches it via `jobMail.js`. Called by the scheduler or triggered manually. |

---

## `src/middleware/`

| File | Purpose |
|------|---------|
| `400_bad_request_handler.js` | Catches validation errors and returns a structured 400 response with the error message. |
| `404_error_handler.js` | Catches unmatched routes and returns a 404 `{ success: false, message: "Not found" }` response. |
| `500_server_error_handler.js` | Global error handler. Catches any error passed to `next(err)` and returns a 500 response. In development, includes the stack trace. |

---

## `src/migration/`

| File | Purpose |
|------|---------|
| `seedJobs.js` | Defines seed data for the two default jobs: `Cleanup Stale Records` and `Email Summary Job`. |
| `run_migration.js` | Executes the seed script. Connects to MongoDB, inserts seed jobs if they don't already exist, then disconnects. Run with `node src/migration/run_migration.js`. |

---

## `src/models/`

| File | Purpose |
|------|---------|
| `jobModel.js` | Defines the Mongoose `Job` schema. Includes fields for title, description, summary, author, status, schedule (cron + timezone), execution metadata (lastRun, nextRun, lastStatus, lastDurationMs), metrics (totalRuns, totalFailures), notifications (onFailure, email), logs array, and timestamps. |

---

## `src/responses/`

| File | Purpose |
|------|---------|
| `successResponse.js` | Helper that returns a standardized `{ success: true, message, data }` JSON response with a 200 status. |
| `createdResponse.js` | Same as `successResponse` but sends a 201 status. Used when a new resource is created. |

---

## `src/routes/`

| File | Purpose |
|------|---------|
| `jobs.routes.js` | Express router. Defines all `/api/jobs` routes and maps them to controller functions and validators. **Route order is critical** — specific sub-routes (`/:name/start`, `/:name/stop`, etc.) must be registered before the generic `/:name` route to prevent Express from capturing them as a job name parameter. |

---

## `src/utils/`

| File | Purpose |
|------|---------|
| `AppError.js` | Custom error class extending `Error`. Accepts a `message` and `statusCode`. Used throughout controllers to create typed errors passed to the global error handler. |
| `logger.js` | Configures a Winston logger instance with console and file transports. Writes to `logs/app.log` (all levels) and `logs/error.log` (errors only). |
| `mail.js` | Creates and exports a Nodemailer transporter using SMTP credentials from environment variables. |
| `jobMail.js` | Wraps `mail.js` to send job-specific notification emails (e.g., failure alerts, summary reports). |

---

## `src/validators/`

| File | Purpose |
|------|---------|
| `job.validator.js` | Express middleware functions that validate incoming request bodies and query parameters. Exports `validateCreateJob`, `validateUpdateJob`, `validateTriggerJob`, and `validateGetLogs`. Returns 400 errors for invalid input before the request reaches the controller. |

---

## `logs/`

| File | Purpose |
|------|---------|
| `app.log` | Combined application log (info, warn, error). Rotated automatically by Winston. |
| `error.log` | Error-only log. Useful for monitoring failures without noise from info-level entries. |
