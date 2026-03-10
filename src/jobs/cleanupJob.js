const Job = require("../models/jobModel");

/**
 * Cleanup Old Records Job
 * This job will remove outdated or expired data from the database.
 * Customize this function based on your app's cleanup requirements.
 */
async function cleanupOldRecords() {
  try {
    console.log("🧹 Running Cleanup Old Records Job...");

    // Example: Delete jobs older than 90 days
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 90);

    const result = await Job.deleteMany({ createdAt: { $lt: cutoffDate } });
    console.log(`✅ Cleanup complete. ${result.deletedCount} old jobs removed.`);

  } catch (err) {
    console.error("❌ Cleanup job failed:", err.message);
    throw err; // Throw to be caught by scheduler
  }
}

module.exports = cleanupOldRecords;