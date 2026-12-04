import nodemailer from 'nodemailer';
import { Notification } from '../models/Notification.js';

let transporter;
function getTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) return null;
  if (!transporter) transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
  return transporter;
}

export async function notifyUser(user, complaint, title, message) {
  await Notification.create({ recipient: user._id || user, complaint: complaint?._id || complaint || null, title, message });
  await sendEmail(user.email, title, message);
}

export async function sendEmail(to, subject, text) {
  const mailer = getTransporter();
  if (!mailer || !to) return false;
  await mailer.sendMail({ from: process.env.MAIL_FROM, to, subject, text }).catch((error) => {
    console.error('Email could not be sent:', error.message);
  });
  return true;
}
