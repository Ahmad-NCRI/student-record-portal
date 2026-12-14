const nodemailer = require("nodemailer");

class MailNotConfiguredError extends Error {
  constructor() {
    super(
      "Email service is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in backend/.env."
    );
    this.name = "MailNotConfiguredError";
    this.code = "MAIL_NOT_CONFIGURED";
  }
}

/**
 * Sends a 4-digit verification code dynamically using SMTP settings from environment variables.
 */
async function sendVerificationCodeEmail(toEmail, code) {
  const smtpHost = (process.env.SMTP_HOST || "").trim();
  const smtpPort = Number(process.env.SMTP_PORT || 465);
  const smtpSecure =
    String(process.env.SMTP_SECURE || "true").toLowerCase() === "true";
  const smtpUser = (process.env.SMTP_USER || "").trim();
  const smtpPass = (process.env.SMTP_PASS || "").trim();
  const fromName = (process.env.SMTP_FROM_NAME || "Student Record Portal").trim();
  const expiryMinutes = Number(process.env.OTP_EXPIRY_MINUTES || 10);

  if (!smtpHost || !smtpUser || !smtpPass) {
    throw new MailNotConfiguredError();
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpSecure,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  await transporter.sendMail({
    from: `"${fromName}" <${smtpUser}>`,
    to: toEmail,
    subject: `${code} is your ${fromName} verification code`,
    text: `Your 4-digit password reset code is: ${code}\n\nThis code expires in ${expiryMinutes} minutes. If you did not request a password reset, please ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #064e3b; margin: 0 0 8px;">${fromName}</h2>
        <p style="color: #475569; font-size: 14px; margin: 0 0 20px;">Use the 4-digit verification code below to reset your password. It expires in ${expiryMinutes} minutes.</p>
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 16px; text-align: center; font-size: 32px; font-weight: 700; letter-spacing: 10px; color: #064e3b;">
          ${code}
        </div>
        <p style="color: #64748b; font-size: 12px; margin: 20px 0 0;">If you did not request this password reset, you can safely ignore this email.</p>
      </div>
    `,
  });
}

module.exports = {
  MailNotConfiguredError,
  sendVerificationCodeEmail,
};
