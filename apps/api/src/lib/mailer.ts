import nodemailer from 'nodemailer';
import type { SmtpConfigInput } from '@applyatlas/shared';
import { decryptSecret } from './crypto.js';

export function buildGmailComposeUrl(params: {
  to?: string | null;
  subject: string;
  body: string;
}): string {
  const query = new URLSearchParams();
  query.set('view', 'cm');
  query.set('fs', '1');
  if (params.to) query.set('to', params.to);
  query.set('su', params.subject);
  query.set('body', params.body);
  return `https://mail.google.com/mail/?${query.toString()}`;
}

export function buildMailtoUrl(params: {
  to?: string | null;
  subject: string;
  body: string;
}): string {
  const to = params.to ? encodeURIComponent(params.to) : '';
  const subject = encodeURIComponent(params.subject);
  const body = encodeURIComponent(params.body);
  return `mailto:${to}?subject=${subject}&body=${body}`;
}

export async function sendWithEncryptedSmtp(params: {
  encryptedConfig: string;
  to: string;
  subject: string;
  body: string;
}): Promise<{ messageId: string }> {
  const raw = decryptSecret(params.encryptedConfig);
  const cfg = JSON.parse(raw) as SmtpConfigInput;

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.password,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
  });

  const from = cfg.fromName ? `"${cfg.fromName}" <${cfg.user}>` : cfg.user;
  const info = await transporter.sendMail({
    from,
    to: params.to,
    subject: params.subject,
    text: params.body,
  });

  return { messageId: info.messageId };
}
