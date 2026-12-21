# Launch setup: live AI, automatic posting and social accounts

Three things have to be switched on before Ziggy's main features work for real customers (step 4, pictures and videos, is optional):

1. **Live AI.** Without a key, the team gives example answers.
2. **Automatic posting.** Ziggy posts scheduled posts at their time, even when nobody has the app open.
3. **Social accounts.** Customers connect Instagram, Facebook, LinkedIn, X, Pinterest, TikTok and YouTube.

When you're signed in as a platform admin, **/admin/setup** shows which settings are in place. It only says whether a setting exists, never its value. The Supabase Vault secrets in step 2 can't be checked from that page.

**Secrets only go in two places:**
- Vercel: Project → Settings → Environment Variables
- The Supabase Vault (step 2)

Never put them in code, in a `.env` file you commit, or in a chat. After you add or change a Vercel variable, redeploy so the app picks it up.

---

## Step 1: Live AI

1. Create a key at console.anthropic.com under API keys. Set a monthly spend limit under Billing.
2. In Vercel, add `ANTHROPIC_API_KEY` for **Production** (and Preview if you test there). Redeploy.
3. Check it: ask Morgan something in the app. The answer should be about your business, not a sample.

---

## Step 2: Automatic posting

Supabase checks every minute whether a post is due. When one is, it calls `/api/social/cron` on your app, and the app does the posting. This works on any Vercel plan.

### 2a. Make a long random password (the "cron secret")

Run this on your own computer. It prints 64 random characters. Keep the output private.

```bash
openssl rand -hex 32
```

### 2b. Add the server settings in Vercel

| Name | Value |
|---|---|
| `CRON_SECRET` | the 64 characters from 2a |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API keys → the **secret** (service role) key |

The service role key bypasses database security. It only ever lives in Vercel's server settings, never in `NEXT_PUBLIC_…` variables. Redeploy.

### 2c. Tell Supabase where to call and with which password

In Supabase, open **SQL Editor → New query** and run the two lines below.
- Replace the first value with the same secret you used in 2b.
- Replace `your-app-domain` with your real app address. This is the address where people sign in. If the homepage and app are on separate domains, use the app's.

```sql
select vault.create_secret('PASTE-THE-CRON-SECRET-HERE', 'ziggy_cron_secret');
select vault.create_secret('https://your-app-domain/api/social/cron', 'ziggy_cron_url');
```

Type the secret straight into the Supabase editor. Don't save the query, and don't paste the secret anywhere else.

To change a value later, run this, using the id from `select id, name from vault.secrets;`:

```sql
select vault.update_secret('<id>', 'new value');
```

### 2d. Check it

- Schedule a test post a few minutes ahead to an account you own (step 3 comes first).
- Within a minute or two of its time, the post shows **Posted** with a link.
- If it fails, the post shows the platform's reason, and Ziggy retries twice: after 10 minutes, then 30.
- In Supabase, **Integrations → Cron → ziggy-post-due** shows the job's runs.

How it behaves:
- A post more than 24 hours overdue on its first try isn't posted, so nothing old goes out by surprise.
- Workspaces that are no longer on the Business plan aren't posted for.

---

## Step 3: Social accounts

First add `SOCIAL_TOKEN_KEY` in Vercel: a fresh value from `openssl rand -hex 32`. It encrypts every account's sign-in.
- Generate it once.
- If you change it later, every connected account has to connect again.

Each platform needs its own developer app. Every app asks for a **redirect URL**: use exactly what /admin/setup shows, which has this form:

```
https://your-app-domain/api/social/callback/<provider>
```

where `<provider>` is `meta`, `linkedin`, `x`, `pinterest`, `tiktok` or `google`.

### Instagram and Facebook (Meta)

1. Go to developers.facebook.com → My Apps → Create app → **Business** type.
2. Add the **Facebook Login for Business** product. Under its settings, add the redirect URL ending in `/meta`.
3. The app asks for these permissions: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `read_insights`, `instagram_basic`, `instagram_content_publish`, `instagram_manage_insights`, `business_management`.
4. Before going live, Meta requires **App Review** for these permissions and **Business Verification**. Until then, only people with a role on the app can connect, which is fine for testing.
5. In Vercel, add `META_APP_ID` and `META_APP_SECRET` (App settings → Basic).

Requirements for customers:
- Instagram must be a Business or Creator account linked to a Facebook Page.
- Instagram posts need a picture.

### LinkedIn

1. Go to linkedin.com/developers → Create app. It must be tied to a LinkedIn Page.
2. Under Products, add **Sign In with LinkedIn using OpenID Connect** and **Share on LinkedIn**.
3. Under Auth, add the redirect URL ending in `/linkedin`.
4. In Vercel, add `LINKEDIN_CLIENT_ID` and `LINKEDIN_CLIENT_SECRET`.

This posts text to the person's own profile.

### X

1. Go to developer.x.com → create a Project and App.
2. In User authentication settings, choose OAuth 2.0, type **Web App**, with **Read and write** permissions. Add the redirect URL ending in `/x`.
3. In Vercel, add `X_CLIENT_ID` and `X_CLIENT_SECRET` (the OAuth 2.0 client keys, not the API key).

Posting needs an X API plan that allows writing posts; check the current tiers on X's developer site.

### Pinterest

1. Go to developers.pinterest.com → My apps → Connect app.
2. Add the redirect URL ending in `/pinterest`.
3. Request **Standard access** so anyone can connect. Trial access only works for your own account.
4. In Vercel, add `PINTEREST_APP_ID` and `PINTEREST_APP_SECRET`.

Pins need a picture and a board.

### TikTok (stats only)

1. Go to developers.tiktok.com → create an app.
2. Add **Login Kit** with the redirect URL ending in `/tiktok`.
3. Request the scopes `user.info.basic`, `user.info.profile`, `user.info.stats` and `video.list`, then submit the app for review.
4. In Vercel, add `TIKTOK_CLIENT_KEY` and `TIKTOK_CLIENT_SECRET`.

### YouTube (stats only)

1. Go to console.cloud.google.com → create a project.
2. Enable the **YouTube Data API v3**.
3. Set up the OAuth consent screen and request the `youtube.readonly` scope.
4. Create an OAuth client of type **Web application** with the redirect URL ending in `/google`.
5. In Vercel, add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

Google needs to verify the app before people outside your test users can connect.

---

## Step 4: Pictures, videos and team photos (Replicate)

The **Image maker** and **Video maker** in the AI Studio, and the team's portrait photos, are made with Replicate. Until the key is added they show as "Coming soon".

1. Sign up at replicate.com. Under **Account → Billing**, add a card and, if you want, a monthly spend limit.
2. Under **Account → API tokens**, create a token.
3. In Vercel, add `REPLICATE_API_TOKEN` for **Production**. Redeploy.
4. Optional settings (Vercel):
   - `REPLICATE_IMAGE_MODEL` and `REPLICATE_VIDEO_MODEL`: another model, written as `owner/name`, if you'd rather not use the defaults. The model must accept a `prompt` input.
   - `REPLICATE_IMAGE_USD` and `REPLICATE_VIDEO_USD`: what one picture or video roughly costs you, so it counts toward each plan's AI spending cap. Check the prices on each model's page.
5. Check it: open **AI Studio → Image maker** in the app, describe a picture and make it. It should appear on the page and in the content library.
6. Team photos: as a platform admin, open **/admin/portraits**, check each description and press **Make portrait**. This also needs `SUPABASE_SERVICE_ROLE_KEY` (step 2b). Everyone using the app then sees the photos in place of the 3D characters. **Use the character** switches a teammate back.

---

## What Ziggy can and can't post (be honest with customers)

| Platform | Posts by himself? |
|---|---|
| Instagram | Yes, picture posts. Carousels post the first slide. |
| Facebook Page | Yes |
| LinkedIn | Yes, text only |
| X | Yes, up to 280 characters |
| Pinterest | Yes, needs a picture and a board |
| TikTok, YouTube | No: stats only. The owner posts there in the app. |
| Videos (any platform) | Not yet. The owner downloads them and posts them. |

## Final check before launch

- [ ] /admin/setup shows every row you need as **Ready**.
- [ ] Both Vault secrets are saved (step 2c).
- [ ] A live AI answer works (step 1).
- [ ] If you offer pictures and videos: one of each is made and lands in the content library (step 4).
- [ ] Each platform you offer connects with a real account and shows its numbers.
- [ ] A scheduled test post goes out on each platform you offer, and the **Posted** link opens it.
- [ ] Platforms whose apps aren't approved yet stay unconfigured, so customers see them as not available rather than failing.
