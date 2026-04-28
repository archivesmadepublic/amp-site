# AMP OAuth Worker

Tiny Cloudflare Worker that bridges GitHub OAuth for the Decap CMS admin.

## Deploy

1. **Cloudflare dashboard → Workers & Pages → Create → Workers → Hello World**
2. Name it `amp-oauth`, deploy.
3. Edit code → paste contents of `worker.js` → deploy.
4. **Settings → Variables and Secrets:**
   - `OAUTH_CLIENT_ID` (from your GitHub OAuth App)
   - `OAUTH_CLIENT_SECRET` (from your GitHub OAuth App, **mark as Encrypt**)
5. Copy your worker's URL (e.g. `https://amp-oauth.your-subdomain.workers.dev`).
6. Update the **Authorization callback URL** in your GitHub OAuth App to `https://amp-oauth.your-subdomain.workers.dev/callback`.
7. Update `admin/config.yml` → `base_url:` to your worker URL.

That's it.
