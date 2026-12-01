// NotePad Studio sign-in helper (Netlify Function).
// GitHub only hands out a user's access token in exchange for the app's client secret, which a web page
// can't keep hidden. This tiny function holds the secret and does that one exchange. It never sees or
// stores anyone's notes, and it only talks to github.com.
//
// The app itself is served from GitHub Pages (notepad.techarcanist.com); only this helper runs on Netlify.
//
// Set these in Netlify → Site configuration → Environment variables:
//   GITHUB_CLIENT_ID      the GitHub App's Client ID
//   GITHUB_CLIENT_SECRET  a client secret generated on the GitHub App's settings page

// The only web addresses allowed to use this helper.
const ALLOWED = new Set(['https://notepad.techarcanist.com', 'https://notepadstudio.netlify.app']);

const headersFor = origin => {
  const h = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' };
  if (origin && ALLOWED.has(origin)) Object.assign(h, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' });
  return h;
};

export default async (req) => {
  const origin = req.headers.get('origin');
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: headersFor(origin) });

  // Only accept calls from the app's own addresses (browsers always send Origin on these requests).
  if (origin && !ALLOWED.has(origin) && origin !== new URL(req.url).origin) return json(403, { error: 'Not allowed from this site.' });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: headersFor(origin) });
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' });

  const id = process.env.GITHUB_CLIENT_ID, secret = process.env.GITHUB_CLIENT_SECRET;
  if (!id || !secret) return json(503, { error: 'Sign-in is not set up yet on this site.' });

  let body;
  try { body = await req.json(); } catch (_) { return json(400, { error: 'Bad request.' }); }

  const params = new URLSearchParams({ client_id: id, client_secret: secret });
  if (typeof body.code === 'string' && /^[\w-]{4,100}$/.test(body.code)) {
    params.set('code', body.code);
  } else if (typeof body.refresh_token === 'string' && /^[\w.-]{10,400}$/.test(body.refresh_token)) {
    params.set('grant_type', 'refresh_token');
    params.set('refresh_token', body.refresh_token);
  } else {
    return json(400, { error: 'Bad request.' });
  }

  let r, j;
  try {
    r = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params
    });
    j = await r.json();
  } catch (_) {
    return json(502, { error: 'Could not reach GitHub. Try again.' });
  }
  if (!r.ok || j.error || !j.access_token) return json(400, { error: j.error_description || j.error || 'GitHub refused the sign-in.' });

  // Pass back only what the app needs.
  return json(200, {
    access_token: j.access_token,
    expires_in: j.expires_in || null,
    refresh_token: j.refresh_token || null,
    refresh_token_expires_in: j.refresh_token_expires_in || null
  });
};
