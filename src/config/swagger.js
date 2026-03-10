const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Scheduled Tasks Management API",
      version: "1.0.0",
      description: `
Backend Task – Scheduled Jobs Management System
Developed by Youssef El Chehimi.

This API provides a system for managing and monitoring scheduled background jobs.

Key Features:

✅ Scheduled background jobs using cron scheduling  
✅ Automated tasks such as cleanup operations and email summaries  
✅ Ability to manually trigger jobs via API endpoints  
✅ Endpoint to list all registered scheduled jobs  
✅ Logging of job execution results (success / failure)  
✅ Error handling and structured API responses  
✅ Modular and scalable Node.js backend architecture  

Example Jobs:

• cleanupJob – removes stale or outdated records from the database  
• emailSummaryJob – sends periodic summary emails  

This system demonstrates real-world backend concepts such as job scheduling,
background processing, logging, and operational monitoring.
      `,
      contact: {
        name: "Youssef El Chehimi",
        email: "chehimi030@gmail.com",
      },
    },
    servers: [
      {
        url: "http://localhost:3000",
        description: "Local Development Server",
      },
      {
       url: "https://Scheduled-Tasks-API.onrender.com",
       description: "Deployed Render Server",
      },
    ],
  },

  apis: [
    "./src/routes/*.js"
  ],
};

module.exports = swaggerOptions;