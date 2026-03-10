const Job = require("../models/jobModel");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

// ═══════════════════════════════════════════════════════════════════
//  JOB HANDLERS MAP — maps DB title → job file
// ═══════════════════════════════════════════════════════════════════
const JOB_HANDLERS = {
  "Cleanup Old Records": require("../jobs/cleanupJob"),
  "Email Summary Job":   require("../jobs/emailSummaryJob"),
};

// ═══════════════════════════════════════════════════════════════════
//  GET ALL JOBS
//  GET /api/jobs
// ═══════════════════════════════════════════════════════════════════
const getAllJobs = async (req, res, next) => {
  try {
    const { status, tag } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (tag) filter.tags = tag;

    const jobs = await Job.find(filter).select("-logs").sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: jobs.length,
      data: jobs,
    });
  } catch (err) {
    logger.error(`getAllJobs error: ${err.message}`);
    next(new AppError(err.message, 500));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  GET JOB BY NAME
//  GET /api/jobs/:name
// ═══════════════════════════════════════════════════════════════════
const getJobByName = async (req, res, next) => {
  try {
    const job = await Job.findOne({ title: req.params.name });

    if (!job) {
      return next(new AppError(`Job "${req.params.name}" not found`, 404));
    }

    res.status(200).json({
      success: true,
      data: job,
    });
  } catch (err) {
    logger.error(`getJobByName error: ${err.message}`);
    next(new AppError(err.message, 500));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  CREATE JOB
//  POST /api/jobs
// ═══════════════════════════════════════════════════════════════════
const createJob = async (req, res, next) => {
  try {
    const existing = await Job.findOne({ title: req.body.title });
    if (existing) {
      return next(new AppError(`Job "${req.body.title}" already exists`, 409));
    }

    const job = await Job.create(req.body);

    logger.info(`✅ Job created: ${job.title}`);

    res.status(201).json({
      success: true,
      message: "Job created successfully",
      data: job,
    });
  } catch (err) {
    logger.error(`createJob error: ${err.message}`);
    next(new AppError(err.message, 500));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  UPDATE JOB
//  PATCH /api/jobs/:name
// ═══════════════════════════════════════════════════════════════════
const updateJob = async (req, res, next) => {
  try {
    const forbidden = ["logs", "metrics", "execution"];
    forbidden.forEach((field) => delete req.body[field]);

    const job = await Job.findOneAndUpdate(
      { title: req.params.name },
      req.body,
      { returnDocument: "after", runValidators: true }
    );

    if (!job) {
      return next(new AppError(`Job "${req.params.name}" not found`, 404));
    }

    logger.info(`✏️  Job updated: ${req.params.name}`);

    res.status(200).json({
      success: true,
      message: "Job updated successfully",
      data: job,
    });
  } catch (err) {
    logger.error(`updateJob error: ${err.message}`);
    next(new AppError(err.message, 500));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  DELETE JOB
//  DELETE /api/jobs/:name
// ═══════════════════════════════════════════════════════════════════
const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findOneAndDelete({ title: req.params.name });

    if (!job) {
      return next(new AppError(`Job "${req.params.name}" not found`, 404));
    }

    logger.info(`🗑️  Job deleted: ${req.params.name}`);

    res.status(200).json({
      success: true,
      message: `Job "${req.params.name}" deleted successfully`,
    });
  } catch (err) {
    logger.error(`deleteJob error: ${err.message}`);
    next(new AppError(err.message, 500));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  TRIGGER JOB MANUALLY
//  POST /api/jobs/:name/trigger
// ═══════════════════════════════════════════════════════════════════
const triggerJob = async (req, res, next) => {
  try {
    const job = await Job.findOne({ title: req.params.name });

    if (!job) {
      return next(new AppError(`Job "${req.params.name}" not found`, 404));
    }

    if (job.status === "running") {
      return next(new AppError(`Job "${req.params.name}" is already running`, 409));
    }

    // ── Resolve handler ─────────────────────────────────────────
    const handler = JOB_HANDLERS[req.params.name];

    if (!handler) {
      return next(new AppError(`No handler found for job "${req.params.name}"`, 404));
    }

    const startedAt = new Date();
    job.status = "running";
    job.execution.lastStatus = "running";
    await job.save();

    // ── Execute handler ─────────────────────────────────────────
    let result;
    try {
      result = await handler();

      const durationMs = new Date() - startedAt;

      job.status = "active";
      job.execution.lastRun = startedAt;
      job.execution.lastStatus = "success";
      job.execution.lastDurationMs = durationMs;
      job.metrics.totalRuns += 1;

      job.logs.unshift({
        runAt: startedAt,
        status: "success",
        durationMs,
        message: result?.message || "Triggered manually — completed successfully",
      });

      if (job.logs.length > 100) job.logs = job.logs.slice(0, 100);

      await job.save();

      logger.info(`▶️  Job "${req.params.name}" triggered manually — success (${durationMs}ms)`);

      res.status(200).json({
        success: true,
        message: `Job "${req.params.name}" executed successfully`,
        data: { durationMs, result },
      });

    } catch (handlerErr) {
      const durationMs = new Date() - startedAt;

      job.status = "active";
      job.execution.lastRun = startedAt;
      job.execution.lastStatus = "failed";
      job.execution.lastDurationMs = durationMs;
      job.metrics.totalRuns += 1;
      job.metrics.totalFailures += 1;

      job.logs.unshift({
        runAt: startedAt,
        status: "failed",
        durationMs,
        message: handlerErr.message,
      });

      if (job.logs.length > 100) job.logs = job.logs.slice(0, 100);

      await job.save();

      logger.error(`❌ Job "${req.params.name}" trigger failed: ${handlerErr.message}`);
      return next(new AppError(`Job execution failed: ${handlerErr.message}`, 500));
    }

  } catch (err) {
    logger.error(`triggerJob error: ${err.message}`);
    next(new AppError(err.message, 500));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  START JOB
//  PATCH /api/jobs/:name/start
// ═══════════════════════════════════════════════════════════════════
const startJob = async (req, res, next) => {
  try {
    const job = await Job.findOneAndUpdate(
        { title: { $regex: new RegExp(`^${req.params.name.trim()}$`, "i") } },
        { status: "active" },
        { new: true }
    );

    if (!job) {
      return next(new AppError(`Job "${req.params.name}" not found`, 404));
    }

    logger.info(`▶️  Job started: ${req.params.name}`);

    res.status(200).json({
      success: true,
      message: `Job "${req.params.name}" is now active`,
      data: job,
    });
  } catch (err) {
    logger.error(`startJob error: ${err.message}`);
    next(new AppError(err.message, 500));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  STOP JOB
//  PATCH /api/jobs/:name/stop
// ═══════════════════════════════════════════════════════════════════
const stopJob = async (req, res, next) => {
  try {
    const job = await Job.findOneAndUpdate(
      { title: req.params.name },
      { status: "inactive" },
      { returnDocument: "after" }
    );

    if (!job) {
      return next(new AppError(`Job "${req.params.name}" not found`, 404));
    }

    logger.info(`⏹️  Job stopped: ${req.params.name}`);

    res.status(200).json({
      success: true,
      message: `Job "${req.params.name}" has been stopped`,
      data: job,
    });
  } catch (err) {
    logger.error(`stopJob error: ${err.message}`);
    next(new AppError(err.message, 500));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  GET JOB LOGS
//  GET /api/jobs/:name/logs
// ═══════════════════════════════════════════════════════════════════
const getJobLogs = async (req, res, next) => {
  try {
    const { limit = 20, status, from, to } = req.query;

    const job = await Job.findOne({ title: req.params.name }).select("logs title");

    if (!job) {
      return next(new AppError(`Job "${req.params.name}" not found`, 404));
    }

    let logs = job.logs;

    if (status) {
      logs = logs.filter((log) => log.status === status);
    }
    if (from) {
      logs = logs.filter((log) => new Date(log.runAt) >= new Date(from));
    }
    if (to) {
      logs = logs.filter((log) => new Date(log.runAt) <= new Date(to));
    }

    logs = logs.slice(0, parseInt(limit, 10));

    res.status(200).json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (err) {
    logger.error(`getJobLogs error: ${err.message}`);
    next(new AppError(err.message, 500));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  CLEAR JOB LOGS
//  DELETE /api/jobs/:name/logs
// ═══════════════════════════════════════════════════════════════════
const clearJobLogs = async (req, res, next) => {
  try {
    const job = await Job.findOneAndUpdate(
      { title: req.params.name },
      { $set: { logs: [] } },
      { returnDocument: "after" }
    );

    if (!job) {
      return next(new AppError(`Job "${req.params.name}" not found`, 404));
    }

    logger.info(`🧹 Logs cleared for job: ${req.params.name}`);

    res.status(200).json({
      success: true,
      message: `Logs for job "${req.params.name}" cleared successfully`,
    });
  } catch (err) {
    logger.error(`clearJobLogs error: ${err.message}`);
    next(new AppError(err.message, 500));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  EXPORTS
// ═══════════════════════════════════════════════════════════════════
module.exports = {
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
};