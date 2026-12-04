import {randomUUID} from 'node:crypto';

const types = ['Food truck', 'Concession trailer', 'Other / unsure'];
const fields = {name: 100, email: 254, location: 150, build_type: 40, details: 3000};

export const config = {api: {bodyParser: {sizeLimit: '12kb'}}};

export default async function quote(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({message: 'Use the quote form to submit a request.'});
  }
  const lead = {};
  for (const [field, max] of Object.entries(fields)) {
    const value = req.body?.[field];
    if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
      return res.status(400).json({message: 'Check that each field is filled in and within its limit.'});
    }
    lead[field] = value.trim();
  }
  if (!types.includes(lead.build_type) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
    return res.status(400).json({message: 'Enter a valid email and select a build type.'});
  }
  const id = randomUUID();
  try {
    if (!process.env.SUPABASE_SECRET_KEY) throw Error('Supabase key missing');
    const saved = await fetch('https://jrlcfcombxjowggplzqg.supabase.co/rest/v1/quote_requests', {
      method: 'POST',
      headers: {apikey: process.env.SUPABASE_SECRET_KEY, 'Content-Type': 'application/json'},
      body: JSON.stringify({id, ...lead}),
      signal: AbortSignal.timeout(8000)
    });
    if (!saved.ok) throw Error('Quote storage status ' + saved.status);
  } catch (error) {
    console.error('Quote storage failed:', error.message);
    return res.status(503).json({message: 'We could not confirm receipt. Please try again.'});
  }

  try {
    if (!process.env.RESEND_API_KEY || !process.env.QUOTE_FROM_EMAIL) throw Error('Email settings missing');
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json'},
      body: JSON.stringify({
        from: process.env.QUOTE_FROM_EMAIL,
        to: ['foodtruckbuilderdirectory@gmail.com'],
        reply_to: lead.email,
        subject: 'New directory quote request',
        text: Object.entries({id, ...lead}).map(([key, value]) => key + ': ' + value).join('\n')
      }),
      signal: AbortSignal.timeout(6000)
    });
    if (!sent.ok) throw Error('Email provider status ' + sent.status);
  } catch (error) {
    console.error('Quote saved; notification failed:', id, error.message);
  }
  return res.status(201).json({message: 'Your quote request was received.'});
}
