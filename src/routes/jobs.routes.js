const express = require("express");
const router = express.Router();

// ═══════════════════════════════════════════════════════════════════
//  VALIDATORS
// ═══════════════════════════════════════════════════════════════════
const {
  validateCreateJob,
  validateUpdateJob,
  validateTriggerJob,
  validateGetLogs,
} = require("../validators/job.validator");

// ═══════════════════════════════════════════════════════════════════
//  CONTROLLERS
// ═══════════════════════════════════════════════════════════════════
const {
  getAllJobs,
  getJobByName,
  createJob,
  updateJob,
  deleteJob,
  triggerJob,
  startJob,
  stopJob,
  getJobLogs,
  clearJobLogs,
} = require("../controllers/job.controller");


// ═══════════════════════════════════════════════════════════════════
//  SWAGGER SCHEMAS (reusable)
// ═══════════════════════════════════════════════════════════════════

/**
 * @swagger
 * components:
 *   schemas:
 *
 *     Job:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *           example: "664f1b2c9a1e4b0012345678"
 *         title:
 *           type: string
 *           example: "Cleanup Stale Records"
 *         description:
 *           type: string
 *           example: "Removes records older than 30 days"
 *         summary:
 *           type: string
 *           example: "Daily DB cleanup job"
 *         author:
 *           type: string
 *           example: "system"
 *         status:
 *           type: string
 *           enum: [active, inactive, running]
 *           example: "active"
 *         schedule:
 *           type: object
 *           properties:
 *             cron:
 *               type: string
 *               example: "0 2 * * *"
 *             timezone:
 *               type: string
 *               example: "UTC"
 *         execution:
 *           type: object
 *           properties:
 *             lastRun:
 *               type: string
 *               format: date-time
 *             nextRun:
 *               type: string
 *               format: date-time
 *             lastStatus:
 *               type: string
 *               enum: [success, failed, running, pending]
 *             lastDurationMs:
 *               type: number
 *               example: 142
 *         metrics:
 *           type: object
 *           properties:
 *             totalRuns:
 *               type: number
 *               example: 30
 *             totalFailures:
 *               type: number
 *               example: 2
 *         notifications:
 *           type: object
 *           properties:
 *             onFailure:
 *               type: boolean
 *               example: true
 *             email:
 *               type: string
 *               example: "admin@example.com"
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *
 *     CreateJobBody:
 *       type: object
 *       required:
 *         - title
 *         - schedule
 *       properties:
 *         title:
 *           type: string
 *           maxLength: 120
 *           example: "Cleanup Stale Records"
 *         description:
 *           type: string
 *           maxLength: 500
 *           example: "Removes records older than 30 days"
 *         summary:
 *           type: string
 *           maxLength: 250
 *           example: "Daily DB cleanup"
 *         author:
 *           type: string
 *           example: "system"
 *         status:
 *           type: string
 *           enum: [active, inactive]
 *           example: "active"
 *         schedule:
 *           type: object
 *           required:
 *             - cron
 *           properties:
 *             cron:
 *               type: string
 *               example: "0 2 * * *"
 *             timezone:
 *               type: string
 *               example: "UTC"
 *         startDate:
 *           type: string
 *           format: date-time
 *         dueDate:
 *           type: string
 *           format: date-time
 *         notifications:
 *           type: object
 *           properties:
 *             onFailure:
 *               type: boolean
 *               example: true
 *             email:
 *               type: string
 *               example: "admin@example.com"
 *
 *     UpdateJobBody:
 *       type: object
 *       properties:
 *         title:
 *           type: string
 *           example: "Updated Job Title"
 *         description:
 *           type: string
 *           example: "Updated description"
 *         status:
 *           type: string
 *           enum: [active, inactive]
 *         schedule:
 *           type: object
 *           properties:
 *             cron:
 *               type: string
 *               example: "0 8 * * 1-5"
 *             timezone:
 *               type: string
 *               example: "America/New_York"
 *
 *     LogEntry:
 *       type: object
 *       properties:
 *         runAt:
 *           type: string
 *           format: date-time
 *         status:
 *           type: string
 *           enum: [success, failed]
 *         durationMs:
 *           type: number
 *           example: 85
 *         message:
 *           type: string
 *           example: "Deleted 42 stale records"
 *
 *     SuccessResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         message:
 *           type: string
 *           example: "Operation completed successfully"
 *
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         message:
 *           type: string
 *           example: "Error description"
 */


// ═══════════════════════════════════════════════════════════════════
//  COLLECTION ROUTES
// ═══════════════════════════════════════════════════════════════════

/**
 * @swagger
 * /api/jobs:
 *   get:
 *     summary: Get all scheduled jobs
 *     description: Returns a list of all registered cron jobs. Supports filtering by status and tag.
 *     tags: [Jobs]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, running]
 *         description: Filter jobs by status
 *       - in: query
 *         name: tag
 *         schema:
 *           type: string
 *         description: Filter jobs by tag
 *     responses:
 *       200:
 *         description: List of jobs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: number
 *                   example: 3
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Job'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/", getAllJobs);


/**
 * @swagger
 * /api/jobs:
 *   post:
 *     summary: Create a new scheduled job
 *     description: Registers a new cron job with a schedule, notifications, and metadata.
 *     tags: [Jobs]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateJobBody'
 *     responses:
 *       201:
 *         description: Job created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Job created successfully"
 *                 data:
 *                   $ref: '#/components/schemas/Job'
 *       400:
 *         description: Validation error — missing or invalid fields
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: Job with this title already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/", validateCreateJob, createJob);


// ═══════════════════════════════════════════════════════════════════
//  ACTION ROUTES  ← ✅ MUST come before /:name to avoid conflicts
// ═══════════════════════════════════════════════════════════════════

/**
 * @swagger
 * /api/jobs/{name}/trigger:
 *   post:
 *     summary: Manually trigger a job
 *     description: Executes a scheduled job immediately on-demand without waiting for its cron schedule. Logs the result with duration.
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         example: "cleanup-stale-records"
 *     responses:
 *       200:
 *         description: Job triggered and executed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Job executed successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     durationMs:
 *                       type: number
 *                       example: 142
 *                     result:
 *                       type: object
 *       400:
 *         description: Invalid job name param
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Job not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: Job is already running
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Job execution failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/:name/trigger", validateTriggerJob, triggerJob);


/**
 * @swagger
 * /api/jobs/{name}/start:
 *   patch:
 *     summary: Start a job
 *     description: Sets a job status to active, allowing it to run on its cron schedule.
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         example: "email-summary-report"
 *     responses:
 *       200:
 *         description: Job started successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       404:
 *         description: Job not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.patch("/:name/start", startJob);


/**
 * @swagger
 * /api/jobs/{name}/stop:
 *   patch:
 *     summary: Stop a job
 *     description: Sets a job status to inactive, preventing it from running on its cron schedule.
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         example: "email-summary-report"
 *     responses:
 *       200:
 *         description: Job stopped successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       404:
 *         description: Job not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.patch("/:name/stop", stopJob);


// ═══════════════════════════════════════════════════════════════════
//  LOG ROUTES  ← ✅ MUST come before /:name to avoid conflicts
// ═══════════════════════════════════════════════════════════════════

/**
 * @swagger
 * /api/jobs/{name}/logs:
 *   get:
 *     summary: Get execution logs for a job
 *     description: Returns the execution history of a job with optional filters for status, date range, and limit.
 *     tags: [Logs]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         example: "cleanup-stale-records"
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Number of logs to return
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [success, failed]
 *         description: Filter logs by status
 *       - in: query
 *         name: from
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Filter logs from this date
 *       - in: query
 *         name: to
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Filter logs up to this date
 *     responses:
 *       200:
 *         description: Logs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: number
 *                   example: 5
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/LogEntry'
 *       400:
 *         description: Invalid query parameters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Job not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/:name/logs", validateGetLogs, getJobLogs);


/**
 * @swagger
 * /api/jobs/{name}/logs:
 *   delete:
 *     summary: Clear all logs for a job
 *     description: Permanently deletes all execution log entries for the specified job.
 *     tags: [Logs]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         example: "cleanup-stale-records"
 *     responses:
 *       200:
 *         description: Logs cleared successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       404:
 *         description: Job not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete("/:name/logs", clearJobLogs);


// ═══════════════════════════════════════════════════════════════════
//  SINGLE JOB ROUTES  ← ✅ Generic /:name routes go LAST
// ═══════════════════════════════════════════════════════════════════

/**
 * @swagger
 * /api/jobs/{name}:
 *   get:
 *     summary: Get a job by name
 *     description: Returns full details of a single scheduled job including execution history.
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         description: The unique job name
 *         example: "cleanup-stale-records"
 *     responses:
 *       200:
 *         description: Job found and returned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Job'
 *       404:
 *         description: Job not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/:name", getJobByName);


/**
 * @swagger
 * /api/jobs/{name}:
 *   patch:
 *     summary: Update a job
 *     description: Partially updates a scheduled job. Fields like logs, metrics, and execution are protected and cannot be modified.
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         example: "cleanup-stale-records"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateJobBody'
 *     responses:
 *       200:
 *         description: Job updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Job updated successfully"
 *                 data:
 *                   $ref: '#/components/schemas/Job'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Job not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.patch("/:name", validateUpdateJob, updateJob);


/**
 * @swagger
 * /api/jobs/{name}:
 *   delete:
 *     summary: Delete a job
 *     description: Permanently removes a scheduled job and all its logs from the database.
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         example: "cleanup-stale-records"
 *     responses:
 *       200:
 *         description: Job deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       404:
 *         description: Job not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete("/:name", deleteJob);


module.exports = router;