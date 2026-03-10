const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    summary: {
      type: String,
      trim: true,
      maxlength: 250,
    },

    author: {
      type: String,
      default: "system",
    },

    status: {
      type: String,
      enum: ["active", "inactive", "running"],
      default: "active",
    },

    schedule: {
      cron: {
        type: String,
        required: true,
      },
      timezone: {
        type: String,
        default: "UTC",
      },
    },

    startDate: {
      type: Date,
      default: Date.now,
    },

    dueDate: {
      type: Date,
    },

    execution: {
      lastRun: {
        type: Date,
      },
      nextRun: {
        type: Date,
      },
      lastStatus: {
        type: String,
        enum: ["success", "failed", "running", "pending"],
        default: "pending",
      },
      lastDurationMs: {
        type: Number,
      },
    },

    metrics: {
      totalRuns: {
        type: Number,
        default: 0,
      },
      totalFailures: {
        type: Number,
        default: 0,
      },
    },

    notifications: {
      onFailure: {
        type: Boolean,
        default: true,
      },
      email: {
        type: String,
        default: process.env.SMTP_USER,
        match: [/^\S+@\S+\.\S+$/, "Please use a valid email address"],
      },
    },

    logs: [
      {
        runAt: {
          type: Date,
          default: Date.now,
        },
        status: {
          type: String,
          enum: ["success", "failed"],
        },
        durationMs: {
          type: Number,
        },
        message: {
          type: String,
          trim: true,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Job", jobSchema);