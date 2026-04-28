/**
 * GitHub OAuth bridge for Decap CMS
 * Deploy as a Cloudflare Worker. Set OAUTH_CLIENT_ID and OAUTH_CLIENT_SECRET
 * (the Secret encrypted) in Worker → Settings → Variables.
 *
 * Decap calls /auth → we redirect to GitHub.
 * GitHub redirects back to /callback?code=… → we exchange for a token →
 * post it back to the parent window via postMessage so Decap captures it.
 */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Step 1: Decap opens this in a popup. We redirect to GitHub's auth page.
    if (url.pathname === '/auth') {
      const params = new URLSearchParams({
        client_id: env.OAUTH_CLIENT_ID,
        redirect_uri: `${url.origin}/callback`,
        scope: 'repo,user',
        state: crypto.randomUUID(),
      });
      return Response.redirect(`https://github.com/login/oauth/authorize?${params}`, 302);
    }

    // Step 2: GitHub redirects back here with a temporary code.
    // We exchange it for an access token, then send the token to the
    // opener window via postMessage in the format Decap expects.
    if (url.pathname === '/callback') {
      const code = url.searchParams.get('code');
      if (!code) return new Response('Missing code', { status: 400 });

      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: env.OAUTH_CLIENT_ID,
          client_secret: env.OAUTH_CLIENT_SECRET,
          code,
        }),
      });
      const data = await tokenRes.json();
      if (!data.access_token) {
        return new Response('OAuth failed: ' + JSON.stringify(data), { status: 400 });
      }

      // The exact message format Decap CMS listens for:
      const msg = `authorization:github:success:${JSON.stringify({ token: data.access_token, provider: 'github' })}`;

      const html = `<!doctype html><html><body><script>
        (function() {
          function send(state) {
            window.opener.postMessage('authorization:github:' + state + ':${JSON.stringify({ provider: 'github' })}', '*');
          }
          window.addEventListener('message', function(e) {
            if (e.data === 'authorizing:github') {
              window.opener.postMessage(${JSON.stringify(msg)}, e.origin);
            }
          });
          send('success');
          // Close shortly after the message has been received
          setTimeout(function() { window.close(); }, 1200);
        })();
      </script><p>Logged in. You can close this window.</p></body></html>`;

      return new Response(html, { headers: { 'Content-Type': 'text/html' } });
    }

    return new Response('AMP OAuth bridge — see /auth', { status: 200 });
  }
}
