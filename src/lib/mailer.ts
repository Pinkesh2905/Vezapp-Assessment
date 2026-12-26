import nodemailer from 'nodemailer';

/**
 * Sends mail through any mail account. Set SMTP_USER and SMTP_PASS (see .env.example).
 * Without them the app does not send; the Candidates page then opens the user's own mail app.
 */
export const mailReady = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

export async function sendMail(mail: { to: string; subject: string; text: string; html: string }) {
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transport.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, ...mail });
}
