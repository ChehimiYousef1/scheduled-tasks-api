const cron = require("node-cron");
const Job = require("./models/jobModel");
const cronParser = require("cron-parser");
const cleanupOldRecords = require("./jobs/cleanupJob");
const emailSummaryJob = require("./jobs/emailSummaryJob");

const scheduledJobs = new Map();

// Map job titles to actual handler functions
const handlers = {
  "Cleanup Old Records": cleanupOldRecords,
  "Email Summary Job": emailSummaryJob,
};

const startScheduler = async () => {
  console.log("⏰ Starting Job Scheduler...");

  const jobs = await Job.find({ status: "active" });

  for (const job of jobs) {
    scheduleJob(job);
  }
};

const scheduleJob = (job) => {
  const cronExpression = job.schedule?.cron;
  const timezone = job.schedule?.timezone || "UTC";

  if (!cronExpression || !cron.validate(cronExpression)) {
    console.error(`❌ Invalid cron expression for job: ${job.title}`);
    return;
  }

  const task = cron.schedule(
    cronExpression,
    async () => {
      console.log(`🚀 Running job: ${job.title}`);

      try {
        await executeJobHandler(job.title);

        job.execution.lastRun = new Date();
        job.execution.lastStatus = "success";
        job.metrics.totalRuns += 1;
        job.execution.nextRun = getNextRun(cronExpression, timezone);

        job.logs.push({
          runAt: new Date(),
          status: job.execution.lastStatus,
          durationMs: 0,
          message: "Success",
        });

        await job.save();
        console.log(`✅ Job completed: ${job.title}`);
      } catch (error) {
        job.execution.lastStatus = "failed";
        job.metrics.totalFailures += 1;
        job.logs.push({
          runAt: new Date(),
          status: job.execution.lastStatus,
          durationMs: 0,
          message: error.message,
        });

        await job.save();
        console.error(`❌ Job failed: ${job.title}`, error.message);
      }
    },
    { timezone }
  );

  scheduledJobs.set(job._id.toString(), task);
  console.log(`📅 Scheduled job: ${job.title}`);
};

const executeJobHandler = async (jobTitle) => {
  const handler = handlers[jobTitle];
  if (!handler) throw new Error(`Handler not found for job: ${jobTitle}`);
  await handler();
};

const getNextRun = (cronExpression, timezone) => {
  try {
    const interval = cronParser.parseExpression(cronExpression, { tz: timezone });
    return interval.next().toDate();
  } catch {
    return null;
  }
};

module.exports = startScheduler;