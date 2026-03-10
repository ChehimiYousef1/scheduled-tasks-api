const Job = require("../models/jobModel");
const logger = require("../utils/logger");

const seedJobs = async () => {
  try {
    logger.info("🚀 Seeding default jobs...");

    const defaultJobs = [
      {
        title: "Cleanup Old Records",
        description: "Deletes stale database entries older than 30 days",
        summary: "Database cleanup job",
        author: "Youssef El Chehimi (Software Engineer)",
        status: "active",
        schedule: {
          cron: "0 2 * * *", // every day at 2:00 AM
          timezone: "UTC",
        },
        startDate: new Date(),
        notifications: {
          onFailure: true,
          email: process.env.SMTP_USER,  // ✅ from .env
        },
      },
      {
        title: "Email Summary Job",
        description: "Sends periodic summary emails to stakeholders",
        summary: "Daily email report",
        author: "Youssef El Chehimi (Software Developer)",
        status: "active",
        schedule: {
          cron: "0 0 * * *", // every day at 12:00 AM
          timezone: "UTC",
        },
        startDate: new Date(),
        notifications: {
          onFailure: true,
          email: process.env.SMTP_USER,  // ✅ from .env
        },
      },
    ];

    for (const jobData of defaultJobs) {
      const exists = await Job.findOne({ title: jobData.title });
      if (!exists) {
        await Job.create(jobData);
        logger.info(`✅ Job created: ${jobData.title}`);
      } else {
        logger.info(`ℹ️  Job already exists: ${jobData.title}`);
      }
    }

    logger.info("✅ Default jobs seeding complete");

  } catch (err) {
    logger.error(`❌ Seeding failed: ${err.message}`);
    process.exit(1);
  }
};

module.exports = seedJobs;