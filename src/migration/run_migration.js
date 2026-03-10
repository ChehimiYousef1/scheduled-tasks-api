const mongoose = require("mongoose");
const Job = require("../models/jobModel");
const seedJobs = require("./seedJobs"); 

const runMigrations = async () => {
  try {
        console.log("🚀 Running migrations...");

        // Run default jobs seeding
        await seedJobs();

        console.log("✅ Migrations complete");
    } catch (err) {   
        console.error("❌ Migration failed:", err.message);
        console.error(err.stack);
        process.exit(1); 
    }
};

module.exports = runMigrations;