import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const createTransporter = () => {
  if (!env.EMAIL_USER || !env.EMAIL_PASS) {
    console.warn('Email credentials not configured. Password reset emails will not be sent.');
    return null;
  }

  return nodemailer.createTransport({
    host: env.EMAIL_HOST,
    port: env.EMAIL_PORT,
    secure: false,
    auth: {
      user: env.EMAIL_USER,
      pass: env.EMAIL_PASS,
    },
  });
};

export const sendPasswordResetEmail = async (email, resetToken) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.log(`[DEV] Password reset token for ${email}: ${resetToken}`);
    return;
  }

  const resetUrl = `${env.CLIENT_URL}/reset-password/${resetToken}`;

  const mailOptions = {
    from: `"Yogara" <${env.EMAIL_USER}>`,
    to: email,
    subject: 'Yogara — Password Reset Request',
    html: `
      <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <h1 style="color: #1a1a2e; font-size: 24px; margin-bottom: 8px;">Yogara</h1>
        <p style="color: #64748b; margin-bottom: 32px;">Your Adaptive Yoga Companion</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin-bottom: 32px;" />
        <h2 style="color: #1a1a2e; font-size: 20px;">Password Reset</h2>
        <p style="color: #475569; line-height: 1.6;">
          You requested a password reset. Click the button below to set a new password.
          This link expires in 10 minutes.
        </p>
        <a href="${resetUrl}" style="display: inline-block; background: #4a6741; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 500; margin: 24px 0;">
          Reset Password
        </a>
        <p style="color: #94a3b8; font-size: 14px;">
          If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};
