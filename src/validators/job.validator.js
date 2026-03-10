const AppError = require("../utils/AppError");

// ═══════════════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════════════

const isValidCron = (expression) => {
  // Validates standard 5-part cron: * * * * *  (min hour dom mon dow)
  const cronRegex =
    /^(\*|([0-5]?\d)(-([0-5]?\d))?(\/\d+)?(,([0-5]?\d)(-([0-5]?\d))?(\/\d+)?)*)\s(\*|(1?\d|2[0-3])(-((1?\d|2[0-3]))?(\/\d+)?(,(1?\d|2[0-3])(-((1?\d|2[0-3]))(\/\d+)?)*)*)?)\s(\*|([1-9]|[12]\d|3[01])(-([1-9]|[12]\d|3[01]))?(\/\d+)?(,([1-9]|[12]\d|3[01])(-([1-9]|[12]\d|3[01]))?(\/\d+)?)*)\s(\*|([1-9]|1[0-2])(-([1-9]|1[0-2]))?(\/\d+)?(,([1-9]|1[0-2])(-([1-9]|1[0-2]))?(\/\d+)?)*)\s(\*|([0-7])(-([0-7]))?(\/\d+)?(,([0-7])(-([0-7]))?(\/\d+)?)*)$/;
  return cronRegex.test(expression.trim());
};

const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test(email);

const isValidTimezone = (tz) => {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const VALID_STATUSES = ["active", "inactive"];
const VALID_LAST_STATUSES = ["success", "failed", "running", "pending"];
const VALID_LOG_STATUSES = ["success", "failed"];

// ═══════════════════════════════════════════════════════════════════
//  CREATE JOB — POST /api/jobs
// ═══════════════════════════════════════════════════════════════════
const validateCreateJob = (req, _res, next) => {
  try {
    const {
      title,
      description,
      summary,
      author,
      status,
      schedule,
      startDate,
      dueDate,
      notifications,
    } = req.body;

    const errors = [];

    // ── title ──────────────────────────────────────────────────────
    if (!title || typeof title !== "string" || title.trim().length === 0) {
      errors.push("title is required and must be a non-empty string");
    } else if (title.trim().length > 120) {
      errors.push("title must not exceed 120 characters");
    }

    // ── description ────────────────────────────────────────────────
    if (description !== undefined) {
      if (typeof description !== "string") {
        errors.push("description must be a string");
      } else if (description.trim().length > 500) {
        errors.push("description must not exceed 500 characters");
      }
    }

    // ── summary ────────────────────────────────────────────────────
    if (summary !== undefined) {
      if (typeof summary !== "string") {
        errors.push("summary must be a string");
      } else if (summary.trim().length > 250) {
        errors.push("summary must not exceed 250 characters");
      }
    }

    // ── author ─────────────────────────────────────────────────────
    if (author !== undefined && typeof author !== "string") {
      errors.push("author must be a string");
    }

    // ── status ─────────────────────────────────────────────────────
    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      errors.push(`status must be one of: ${VALID_STATUSES.join(", ")}`);
    }

    // ── schedule ───────────────────────────────────────────────────
    if (!schedule || typeof schedule !== "object") {
      errors.push("schedule is required and must be an object");
    } else {
      if (!schedule.cron || typeof schedule.cron !== "string") {
        errors.push("schedule.cron is required and must be a string");
      } else if (!isValidCron(schedule.cron)) {
        errors.push(
          `schedule.cron "${schedule.cron}" is not a valid cron expression (e.g. "0 2 * * *")`
        );
      }

      if (schedule.timezone !== undefined) {
        if (typeof schedule.timezone !== "string") {
          errors.push("schedule.timezone must be a string");
        } else if (!isValidTimezone(schedule.timezone)) {
          errors.push(
            `schedule.timezone "${schedule.timezone}" is not a valid IANA timezone (e.g. "UTC", "America/New_York")`
          );
        }
      }
    }

    // ── startDate ──────────────────────────────────────────────────
    if (startDate !== undefined) {
      const parsed = new Date(startDate);
      if (isNaN(parsed.getTime())) {
        errors.push("startDate must be a valid ISO date string");
      }
    }

    // ── dueDate ────────────────────────────────────────────────────
    if (dueDate !== undefined) {
      const parsed = new Date(dueDate);
      if (isNaN(parsed.getTime())) {
        errors.push("dueDate must be a valid ISO date string");
      } else if (startDate && new Date(dueDate) <= new Date(startDate)) {
        errors.push("dueDate must be after startDate");
      }
    }

    // ── notifications ──────────────────────────────────────────────
    if (notifications !== undefined) {
      if (typeof notifications !== "object") {
        errors.push("notifications must be an object");
      } else {
        if (
          notifications.onFailure !== undefined &&
          typeof notifications.onFailure !== "boolean"
        ) {
          errors.push("notifications.onFailure must be a boolean");
        }

        if (notifications.email !== undefined) {
          if (typeof notifications.email !== "string") {
            errors.push("notifications.email must be a string");
          } else if (!isValidEmail(notifications.email)) {
            errors.push(
              `notifications.email "${notifications.email}" is not a valid email address`
            );
          }
        }
      }
    }

    // ── Return errors ──────────────────────────────────────────────
    if (errors.length > 0) {
      return next(new AppError(errors.join(" | "), 400));
    }

    next();
  } catch (err) {
    next(new AppError("Validation error: " + err.message, 400));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  UPDATE JOB — PATCH /api/jobs/:name
// ═══════════════════════════════════════════════════════════════════
const validateUpdateJob = (req, _res, next) => {
  try {
    const {
      title,
      description,
      summary,
      author,
      status,
      schedule,
      dueDate,
      startDate,
      notifications,
      execution,
    } = req.body;

    const errors = [];

    // Must have at least one field
    if (Object.keys(req.body).length === 0) {
      return next(new AppError("Request body must contain at least one field to update", 400));
    }

    // ── title ──────────────────────────────────────────────────────
    if (title !== undefined) {
      if (typeof title !== "string" || title.trim().length === 0) {
        errors.push("title must be a non-empty string");
      } else if (title.trim().length > 120) {
        errors.push("title must not exceed 120 characters");
      }
    }

    // ── description ────────────────────────────────────────────────
    if (description !== undefined) {
      if (typeof description !== "string") {
        errors.push("description must be a string");
      } else if (description.trim().length > 500) {
        errors.push("description must not exceed 500 characters");
      }
    }

    // ── summary ────────────────────────────────────────────────────
    if (summary !== undefined) {
      if (typeof summary !== "string") {
        errors.push("summary must be a string");
      } else if (summary.trim().length > 250) {
        errors.push("summary must not exceed 250 characters");
      }
    }

    // ── author ─────────────────────────────────────────────────────
    if (author !== undefined && typeof author !== "string") {
      errors.push("author must be a string");
    }

    // ── status ─────────────────────────────────────────────────────
    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      errors.push(`status must be one of: ${VALID_STATUSES.join(", ")}`);
    }

    // ── schedule ───────────────────────────────────────────────────
    if (schedule !== undefined) {
      if (typeof schedule !== "object") {
        errors.push("schedule must be an object");
      } else {
        if (schedule.cron !== undefined) {
          if (typeof schedule.cron !== "string") {
            errors.push("schedule.cron must be a string");
          } else if (!isValidCron(schedule.cron)) {
            errors.push(
              `schedule.cron "${schedule.cron}" is not a valid cron expression`
            );
          }
        }

        if (schedule.timezone !== undefined) {
          if (typeof schedule.timezone !== "string") {
            errors.push("schedule.timezone must be a string");
          } else if (!isValidTimezone(schedule.timezone)) {
            errors.push(
              `schedule.timezone "${schedule.timezone}" is not a valid IANA timezone`
            );
          }
        }
      }
    }

    // ── startDate ──────────────────────────────────────────────────
    if (startDate !== undefined && isNaN(new Date(startDate).getTime())) {
      errors.push("startDate must be a valid ISO date string");
    }

    // ── dueDate ────────────────────────────────────────────────────
    if (dueDate !== undefined) {
      const parsed = new Date(dueDate);
      if (isNaN(parsed.getTime())) {
        errors.push("dueDate must be a valid ISO date string");
      } else if (startDate && new Date(dueDate) <= new Date(startDate)) {
        errors.push("dueDate must be after startDate");
      }
    }

    // ── execution ──────────────────────────────────────────────────
    if (execution !== undefined) {
      if (typeof execution !== "object") {
        errors.push("execution must be an object");
      } else {
        if (
          execution.lastStatus !== undefined &&
          !VALID_LAST_STATUSES.includes(execution.lastStatus)
        ) {
          errors.push(
            `execution.lastStatus must be one of: ${VALID_LAST_STATUSES.join(", ")}`
          );
        }
        if (
          execution.lastDurationMs !== undefined &&
          (typeof execution.lastDurationMs !== "number" || execution.lastDurationMs < 0)
        ) {
          errors.push("execution.lastDurationMs must be a non-negative number");
        }
      }
    }

    // ── notifications ──────────────────────────────────────────────
    if (notifications !== undefined) {
      if (typeof notifications !== "object") {
        errors.push("notifications must be an object");
      } else {
        if (
          notifications.onFailure !== undefined &&
          typeof notifications.onFailure !== "boolean"
        ) {
          errors.push("notifications.onFailure must be a boolean");
        }
        if (notifications.email !== undefined && !isValidEmail(notifications.email)) {
          errors.push(
            `notifications.email "${notifications.email}" is not a valid email address`
          );
        }
      }
    }

    // ── Return errors ──────────────────────────────────────────────
    if (errors.length > 0) {
      return next(new AppError(errors.join(" | "), 400));
    }

    next();
  } catch (err) {
    next(new AppError("Validation error: " + err.message, 400));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  TRIGGER JOB — POST /api/jobs/:name/trigger
// ═══════════════════════════════════════════════════════════════════
const validateTriggerJob = (req, _res, next) => {
  try {
    const { name } = req.params;
    const errors = [];

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      errors.push("Job name param is required");
    } else if (name.trim().length > 100) {
      errors.push("Job name param must not exceed 100 characters");
    }

    if (errors.length > 0) {
      return next(new AppError(errors.join(" | "), 400));
    }

    next();
  } catch (err) {
    next(new AppError("Validation error: " + err.message, 400));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  GET LOGS — GET /api/jobs/:name/logs
// ═══════════════════════════════════════════════════════════════════
const validateGetLogs = (req, _res, next) => {
  try {
    const { limit, status, from, to } = req.query;
    const errors = [];

    if (limit !== undefined) {
      const parsed = parseInt(limit, 10);
      if (isNaN(parsed) || parsed < 1 || parsed > 100) {
        errors.push("limit must be a number between 1 and 100");
      }
    }

    if (status !== undefined && !VALID_LOG_STATUSES.includes(status)) {
      errors.push(`status query must be one of: ${VALID_LOG_STATUSES.join(", ")}`);
    }

    if (from !== undefined && isNaN(new Date(from).getTime())) {
      errors.push("from must be a valid ISO date string");
    }

    if (to !== undefined && isNaN(new Date(to).getTime())) {
      errors.push("to must be a valid ISO date string");
    }

    if (from && to && new Date(to) <= new Date(from)) {
      errors.push("to must be after from");
    }

    if (errors.length > 0) {
      return next(new AppError(errors.join(" | "), 400));
    }

    next();
  } catch (err) {
    next(new AppError("Validation error: " + err.message, 400));
  }
};

// ═══════════════════════════════════════════════════════════════════
//  EXPORTS
// ═══════════════════════════════════════════════════════════════════
module.exports = {
  validateCreateJob,
  validateUpdateJob,
  validateTriggerJob,
  validateGetLogs,
};