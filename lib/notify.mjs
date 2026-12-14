// Same inbox and email provider as the quote request form.
export const DIRECTORY_INBOX = 'foodtruckbuilderdirectory@gmail.com';

export async function sendDirectoryEmail({ subject, text, replyTo, to }) {
  if (!process.env.RESEND_API_KEY || !process.env.QUOTE_FROM_EMAIL) {
    throw new Error('Email settings missing');
  }
  const message = {
    from: process.env.QUOTE_FROM_EMAIL,
    to: [to || DIRECTORY_INBOX],
    subject,
    text,
  };
  if (replyTo) message.reply_to = replyTo;
  const sent = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.RESEND_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(6000),
  });
  if (!sent.ok) {
    const detail = await sent.text();
    console.error('Resend refused the email:', sent.status, detail);
    throw new Error('Email provider status ' + sent.status);
  }
}

export function siteOrigin(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const proto = (req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  if (!host || /[\s/]/.test(host)) return '';
  return proto + '://' + host.split(',')[0].trim();
}
