const { createLogger, format, transports } = require("winston");

const logger = createLogger({
  level: "info",

  format: format.combine(
    format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    format.errors({ stack: true }),
    format.splat(),
    format.json()
  ),

  transports: [
    // Console logging
    new transports.Console({
      format: format.combine(
        format.colorize(),
        format.simple()
      ),
    }),

    // Save all logs
    new transports.File({
      filename: "logs/app.log",
      level: "info",
    }),

    // Save only errors
    new transports.File({
      filename: "logs/error.log",
      level: "error",
    }),
  ],
});

module.exports = logger;