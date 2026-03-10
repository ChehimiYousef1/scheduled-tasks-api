// src/utils/jobMail.js
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

function buildJobHtml(payload) {
  const statusColor =
    payload.status === "SUCCESS" || payload.status === "CREATED"
      ? "#059669"
      : "#dc2626";

  const statusEmoji =
    payload.status === "SUCCESS" || payload.status === "CREATED"
      ? "✅"
      : "❌";

  const statusText =
    payload.status === "SUCCESS" || payload.status === "CREATED"
      ? "Job Completed"
      : "Job Failed";

  return `
<!DOCTYPE html>
<html>
<body style="font-family:Arial;background:#f3f4f6;padding:30px">
  <table style="max-width:600px;margin:auto;background:#fff;border-radius:10px">
    <tr style="background:${statusColor};color:white">
      <td style="padding:20px;font-size:20px;font-weight:bold;text-align:center">
        ${statusEmoji} ${statusText}: ${payload.jobTitle}
      </td>
    </tr>

    <tr>
      <td style="padding:20px">
        Hello <strong>${payload.toName}</strong>,<br><br>

        Job <strong>${payload.jobTitle}</strong> status: <b>${payload.status}</b><br>

        ${
          payload.jobDescription
            ? `<p>${payload.jobDescription}</p>`
            : ""
        }

        ${
          payload.errorMessage
            ? `<p style="color:red"><b>Error:</b> ${payload.errorMessage}</p>`
            : ""
        }

        <br>
        Scheduled Tasks API
      </td>
    </tr>
  </table>
</body>
</html>
`;
}

async function sendJobEmail(payload) {
  try {
    await transporter.sendMail({
      from: `"Task4 Scheduled Jobs" <${process.env.SMTP_USER}>`,
      to: payload.toEmail,
      subject: `[${payload.status}] ${payload.jobTitle}`,
      html: buildJobHtml(payload),
    });

    console.log(`📧 Job email sent to ${payload.toEmail}`);
  } catch (err) {
    console.error("[jobMail] send failed:", err);
  }
}

module.exports = {
  sendJobEmail,
};