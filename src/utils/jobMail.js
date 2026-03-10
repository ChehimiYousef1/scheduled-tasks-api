const nodemailer = require("nodemailer");

// Define the possible job statuses
const JobStatusType = ["SUCCESS", "FAILURE", "CREATED"];

/**
 * Job email payload
 * @typedef {Object} JobEmailPayload
 * @property {string} toEmail - Recipient email
 * @property {string} toName - Recipient name
 * @property {string} jobTitle - Job title
 * @property {string} [jobDescription] - Optional job description
 * @property {string} status - Job status: SUCCESS | FAILURE | CREATED
 * @property {string} [errorMessage] - Optional error message for failed jobs
 */

// Create the transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Build the HTML content of the job email
const buildJobHtml = (payload) => {
  const isSuccess = payload.status === "SUCCESS" || payload.status === "CREATED";
  const statusColor = isSuccess ? "#059669" : "#dc2626";
  const statusEmoji = isSuccess ? "✅" : "❌";
  const statusText = isSuccess ? "Job Completed" : "Job Failed";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${statusText}: ${payload.jobTitle}</title>
</head>
<body style="font-family:Arial,sans-serif;background:#f3f4f6;margin:0;padding:32px;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:auto;background:#fff;border-radius:12px;overflow:hidden;">
    <tr style="background:${statusColor};color:#fff;text-align:center;padding:16px;">
      <td style="padding:24px;font-size:22px;font-weight:bold;">
        ${statusEmoji} ${statusText}: ${payload.jobTitle}
      </td>
    </tr>
    <tr>
      <td style="padding:24px;font-size:15px;color:#1f2937;">
        Hello <strong>${payload.toName}</strong>,<br/><br/>
        The job <strong>${payload.jobTitle}</strong> has status: <strong>${payload.status}</strong>.<br/>
        ${payload.jobDescription ? `<p>${payload.jobDescription}</p>` : ""}
        ${payload.errorMessage ? `<p style="color:#dc2626;font-style:italic;">Error: ${payload.errorMessage}</p>` : ""}
        <br/>
        Thank you for using our Scheduled Jobs API.
      </td>
    </tr>
    <tr style="background:#f9fafb;text-align:center;padding:16px;font-size:12px;color:#6b7280;">
      <td style="padding:16px;">
        OMAH Connect Scheduled Jobs System
      </td>
    </tr>
  </table>
</body>
</html>`;
};

// Send the job email
const sendJobEmail = async (payload) => {
  try {
    if (!JobStatusType.includes(payload.status)) {
      throw new Error(`Invalid job status: ${payload.status}`);
    }

    await transporter.sendMail({
      from: `"OMAH Connect Jobs" <${process.env.SMTP_USER}>`,
      to: payload.toEmail,
      subject: `[${payload.status}] ${payload.jobTitle}`,
      html: buildJobHtml(payload),
    });

    console.log(`📧 Job email sent to ${payload.toEmail} for ${payload.jobTitle}`);
  } catch (err) {
    console.error("[jobMail] Failed to send email:", err.message);
  }
};

module.exports = { sendJobEmail, JobStatusType };