import { BRANDING } from '@/config/branding';

export interface Invite {
  candidateName: string;
  testName: string;
  minutes: number;
  questions: number;
  expiresAt: string | Date;
  /** Full address of the test, for example https://.../test/ABCD */
  link: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The invitation mail, as plain text and as a formatted mail. Used by the server and by the "open mail app" button. */
export function buildInvite(i: Invite) {
  const lastDay = new Date(i.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
  const subject = `Your ${BRANDING.companyName} test link`;
  const facts = [
    ['Test', i.testName],
    ['Time', `${i.minutes} minutes, counted from when you press Start`],
    ['Questions', String(i.questions)],
    ['Open it before', lastDay],
  ];
  const rules = [
    'Use a laptop if you can, with a steady internet connection.',
    'The test runs in full screen. Leaving the test page is noted.',
    'Your answers are saved as you go. If you get cut off, open the same link again.',
    'This link is only for you. Please do not forward it.',
  ];

  const text = [
    `Hello ${i.candidateName},`,
    '',
    `${BRANDING.companyName} invites you to take a skill test. Open this link when you are ready:`,
    i.link,
    '',
    ...facts.map(([k, v]) => `${k}: ${v}`),
    '',
    'Before you start:',
    ...rules.map((r) => `- ${r}`),
    '',
    'All the best,',
    BRANDING.companyName,
  ].join('\n');

  // Tables and inline styles, because Outlook and Gmail ignore most other CSS
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:24px 12px;background:#f4f7f7;font-family:Arial,Helvetica,sans-serif;color:#1f2625">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #d8e0df">
<tr><td style="padding:24px 28px 0"><img src="${esc(new URL(BRANDING.logoPath, i.link).href)}" alt="Vezapp" width="132" height="36" style="display:block;border:0"></td></tr>
<tr><td style="padding:20px 28px 0;font-size:16px;line-height:1.55">Hello ${esc(i.candidateName)},<br><br>${esc(BRANDING.companyName)} invites you to take a skill test. Open it when you are ready.</td></tr>
<tr><td style="padding:22px 28px"><a href="${esc(i.link)}" style="display:inline-block;background:#0b6b63;color:#ffffff;text-decoration:none;font-size:16px;font-weight:bold;padding:13px 24px">Open the test</a></td></tr>
<tr><td style="padding:0 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;line-height:1.5;border-top:1px solid #d8e0df">${facts
    .map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #e9eeee;color:#566462;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #e9eeee">${esc(v)}</td></tr>`)
    .join('')}</table></td></tr>
<tr><td style="padding:20px 28px 0;font-size:14px;line-height:1.55"><b>Before you start</b><ul style="margin:8px 0 0;padding-left:20px">${rules.map((r) => `<li style="margin-bottom:4px">${esc(r)}</li>`).join('')}</ul></td></tr>
<tr><td style="padding:18px 28px 26px;font-size:13px;line-height:1.5;color:#566462">If the button does not work, copy this address into your browser:<br><a href="${esc(i.link)}" style="color:#0b6b63;word-break:break-all">${esc(i.link)}</a></td></tr>
</table></td></tr></table></body></html>`;

  return { subject, text, html };
}
