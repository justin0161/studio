# Deploying Studio to Vercel

Studio deploys to Vercel with no code changes. It runs in **demo mode** until you add an AI key.

## 1. Import the project

1. Go to <https://vercel.com/new> and sign in.
2. Under **Import Git Repository**, choose **justin0161/studio**. If you can't see it, click **Adjust GitHub App Permissions** and give Vercel access to that repo.
3. Framework preset: **Next.js** (it's detected automatically). Leave the build settings as they are.
4. Click **Deploy**. After about a minute you'll get an address like `https://studio-xxxx.vercel.app`.

## 2. Tell Supabase about your Vercel address (required for sign-up emails and password reset)

In Supabase, open project **studio** → **Authentication** → **URL Configuration**:

- **Site URL:** `https://<your-vercel-address>`
- **Redirect URLs:** add `https://<your-vercel-address>/auth/callback`
  - Optionally add `https://*-<your-vercel-team>.vercel.app/auth/callback` so preview deployments work too.

Supabase's built-in email sender only sends a few emails per hour. For real customers, add your own SMTP under **Authentication → Emails → SMTP Settings** (e.g. Resend or Postmark).

## 3. Environment variables (all optional)

Add these in Vercel → your project → **Settings → Environment Variables**, then redeploy (**Deployments → ⋯ → Redeploy**). **Never** paste secrets into code or commit them to GitHub.

| Name | Needed? | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | To turn on real AI | Switches generation and editing from demo mode to Claude. Create one at console.anthropic.com → API keys. Mark it **Sensitive**. |
| `ANALYTICS_SALT` | Recommended | Any long random string; anonymises visitor counts. |
| `AI_MODEL` | No | Overrides the model chosen in `/admin`. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `..._ANON_KEY`) | No | Default to the connected Supabase project. The Vercel ↔ Supabase integration sets these automatically; they must point at the project **rfonpwclxkgoiolmzyqk**, which has the database tables. |
| `STRIPE_SECRET_KEY` | Not yet | Billing isn't built yet; this only removes the "not connected" notice. Leave it empty for now. |

## Homepage and app on separate domains

Example: the homepage on `caspastudio.com` and the app on `app.caspastudio.com`. One Vercel project serves both.

1. **Vercel → your project → Settings → Domains:** add `caspastudio.com`, `www.caspastudio.com` (choose "Redirect to caspastudio.com") and `app.caspastudio.com`. Vercel then shows the DNS records each one needs.
2. **At your domain registrar (e.g. GoDaddy → My Products → the domain → DNS):** add exactly the records Vercel shows, usually:
   - an **A** record with name `@` pointing at the IP Vercel gives you (replace or delete any existing `@` A record, such as GoDaddy's "Parked" one);
   - a **CNAME** record with name `www` and the value Vercel gives you;
   - a **CNAME** record with name `app` and the value Vercel gives you.

   Turn off any domain forwarding on the registrar. Wait until Vercel shows "Valid Configuration" for all three (often minutes, up to a few hours).
3. **Vercel → Settings → Environment Variables** (Production): add
   - `NEXT_PUBLIC_MARKETING_URL` = `https://caspastudio.com`
   - `NEXT_PUBLIC_APP_URL` = `https://app.caspastudio.com`

   These aren't secret. Then redeploy, because they're built into the pages.
4. **Supabase → Authentication → URL Configuration:** set **Site URL** to `https://app.caspastudio.com` and add `https://app.caspastudio.com/**` to **Redirect URLs**.

With both variables set, app pages opened on the homepage domain move to the app domain and the reverse, and the app domain's root opens the dashboard. Other addresses (like `*.vercel.app` previews) are left alone. The homepage can't see the login on the app domain, so it always shows "Log in" and "Start free".

## Password-protecting the whole site

To keep every address (homepage, app, published sites and APIs) private while you're testing, add `SITE_PASSWORD` in Vercel → Settings → Environment Variables (Production, marked **Sensitive**) and redeploy. Visitors see a password screen; once they enter it, a cookie lets them in for 30 days, shared between `caspastudio.com` and `app.caspastudio.com`. Delete the variable and redeploy to open the site to everyone. Never put the password in the code.

## Guest access (testing without logging in)

Guest access is **on** by default. Visitors who open the dashboard get a private guest account automatically, with no login screen.

- To use it, turn on Supabase → **Authentication → Sign In / Providers → Allow anonymous sign-ins**.
- Each guest has their own workspace and the same security rules as a normal account.
- A guest's work lasts until they log out or clear their browser data.
- `/admin` always needs a real admin account.
- To require normal logins again, add `NEXT_PUBLIC_GUEST_ACCESS=off` in Vercel and redeploy.

## 4. Branches

- `main` → **Production** (Vercel's default).
- `dev` → automatic **Preview** deployments for testing changes before merging into `main`.

## 5. After the first deploy

1. Open your Vercel address and sign up.
2. Confirm your email (check spam).
3. Make yourself an admin (see README) to open `/admin`.
4. Create a website, then click **Publish**. It goes live at `https://<your-vercel-address>/s/<site-address>`.

## Known limits on Vercel

- **Hobby plan:** AI generation with Claude can take 1–2 minutes. The route allows up to 300 seconds, which Vercel supports with Fluid Compute (the default for new projects).
- **Custom domains:** these can't be routed yet (see README).
- **Going live with Ziggy:** see [LAUNCH-SETUP.md](LAUNCH-SETUP.md) for live AI, automatic posting and social account setup.
