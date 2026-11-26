// NotePad Studio sign-in helper (Netlify Function).
// GitHub only hands out a user's access token in exchange for the app's client secret, which a web page
// can't keep hidden. This tiny function holds the secret and does that one exchange. It never sees or
// stores anyone's notes, and it only talks to github.com.
//
// Set these in Netlify → Site configuration → Environment variables:
//   GITHUB_CLIENT_ID      the GitHub App's Client ID
//   GITHUB_CLIENT_SECRET  a client secret generated on the GitHub App's settings page

const json = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
});

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' });

  // Only accept calls from this site itself.
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) return json(403, { error: 'Not allowed from this site.' });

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
