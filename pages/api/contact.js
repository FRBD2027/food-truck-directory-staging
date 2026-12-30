import { rejectCrossSite, rejectMethod, sendMessage } from '../../lib/api.mjs';
import {
  allowContactAttempt,
  clientIp,
  contactEmailText,
  isSpamSubmission,
  parseContact,
} from '../../lib/contact.mjs';
import { sendDirectoryEmail } from '../../lib/notify.mjs';

export const config = { api: { bodyParser: { sizeLimit: '12kb' } } };

export default async function contact(req, res) {
  if (rejectMethod(req, res) || rejectCrossSite(req, res)) return;

  if (isSpamSubmission(req.body)) {
    return sendMessage(res, 201, 'Thanks. Your message was sent.');
  }

  if (!allowContactAttempt(clientIp(req))) {
    return sendMessage(res, 429, 'Please wait a bit before sending another message.');
  }

  const parsed = parseContact(req.body);
  if (!parsed.ok) return sendMessage(res, 400, parsed.message);

  try {
    await sendDirectoryEmail({
      replyTo: parsed.contact.email,
      subject: 'Directory contact from ' + parsed.contact.name,
      text: contactEmailText(parsed.contact),
    });
  } catch (error) {
    console.error('Contact email failed:', error.message);
    return sendMessage(res, 503, 'We could not send your message. Email foodtruckbuilderdirectory@gmail.com instead.');
  }

  return sendMessage(res, 201, 'Thanks. Your message was sent.');
}
