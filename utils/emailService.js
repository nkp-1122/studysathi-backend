import nodemailer from 'nodemailer';

const getSmtpConfig = () => ({
  host: process.env.SMTP_HOST || '',
  port: Number(process.env.SMTP_PORT || 587),
  secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
  user: process.env.SMTP_USER || '',
  pass: process.env.SMTP_PASS || '',
  from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
  rejectUnauthorized: String(process.env.SMTP_TLS_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false',
});

export const isEmailServiceConfigured = () => {
  const config = getSmtpConfig();
  return Boolean(config.host && config.port && config.user && config.pass && config.from);
};

const createTransporter = () => {
  const config = getSmtpConfig();

  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    tls: {
      rejectUnauthorized: config.rejectUnauthorized,
    },
  });
};

export const sendPasswordResetCodeEmail = async ({ to, name, code }) => {
  if (!isEmailServiceConfigured()) {
    throw new Error('Email service is not configured. Add SMTP settings in backend/.env.');
  }

  const config = getSmtpConfig();
  const transporter = createTransporter();

  await transporter.sendMail({
    from: config.from,
    to,
    subject: 'StudySathi password reset code',
    text: `Hello ${name || 'Student'}, your StudySathi password reset code is ${code}. This code will expire in 10 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">
        <h2 style="margin-bottom: 12px;">StudySathi Password Reset</h2>
        <p>Hello ${name || 'Student'},</p>
        <p>Your password reset code is:</p>
        <p style="font-size: 28px; font-weight: 700; letter-spacing: 4px; margin: 16px 0;">${code}</p>
        <p>This code will expire in 10 minutes.</p>
        <p>If you did not request this reset, you can safely ignore this email.</p>
      </div>
    `,
  });
};
