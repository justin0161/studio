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
