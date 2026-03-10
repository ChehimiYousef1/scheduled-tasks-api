const Job = require("../models/jobModel");
const { sendJobEmail } = require("../utils/jobMail");
const logger = require("../utils/logger");

async function emailSummaryJob() {
  try {
    logger.info("📧 Running Email Summary Job...");

    const since = new Date();
    since.setDate(since.getDate() - 1);

    const recentJobs = await Job.find({ createdAt: { $gte: since } });

    for (const job of recentJobs) {
      await sendJobEmail({
        toEmail: job.notifications.email,
        toName: job.author || "Admin",
        jobTitle: job.title,
        jobDescription: job.summary || job.description,
        status: job.execution.lastStatus === "failed" ? "FAILURE" : "SUCCESS",
        errorMessage: job.execution.lastStatus === "failed" ? "Check job logs" : undefined,
      });
    }

    logger.info(`✅ Email Summary Job completed for ${recentJobs.length} jobs.`);

    return { message: `Email summary sent for ${recentJobs.length} jobs` };

  } catch (err) {
    logger.error(`❌ Email Summary Job failed: ${err.message}`);
    throw err;
  }
}

module.exports = emailSummaryJob;