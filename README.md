# Studio: AI website builder

Studio is an AI website builder for small businesses. You describe a business, paste an existing website address or upload a screenshot. Studio then designs a complete multi-page website that you can refine by chatting with the AI or with a visual editor, and publish in one click.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Supabase (Postgres, Auth, Storage, Row Level Security) · Anthropic Claude (optional) · Vercel.

## Status: what works today

| Area | Status |
|---|---|
| Sign up, log in, password reset, sign out | ✅ Supabase Auth |
| Guest access: try it with no login (anonymous sign-in, on by default) | ✅ Needs "Allow anonymous sign-ins" in Supabase; turn off with `NEXT_PUBLIC_GUEST_ACCESS=off` |
| Workspaces, team invites, roles (owner/admin/editor/viewer) | ✅ (invite links are copied manually; email sending isn't connected) |
| AI generation from a description, a URL redesign or a screenshot | ✅ **Demo mode** until `ANTHROPIC_API_KEY` is set. Screenshot mode only extracts the colour palette in demo mode. |
| AI chat editing | ✅ Demo mode understands common requests (colours, fonts, style, add sections and pages, headlines). Free-form edits need Claude. |
| Visual editor (drag-and-drop sections, inline fields, pages, design, SEO, image upload, undo/redo, autosave, version history) | ✅ |
| Publishing and hosting at `/s/<site-address>` | ✅ |
| Custom domains | ⚠️ Domains and DNS instructions are saved, but routing custom domains to sites is **not built yet**. It needs the Vercel Domains API. |
| Contact forms → leads inbox, CSV export | ✅ (spam honeypot and rate limit; email notifications not connected) |
| Cookie-free analytics (views, visitors, pages, referrers, devices, CTA clicks) | ✅ |
| Plans and limits (sites, AI generations, AI cost cap, team size, custom domains) | ✅ Enforced in the database and on the server |
| Stripe billing | ⚠️ **Not connected.** Plan buttons show "Available soon"; admins can set plans manually. |
| Admin panel (users, workspaces, plan editor, AI model settings, AI cost, errors, audit log) | ✅ `/admin`, admins only |

## Security notes

- Every table uses **Row Level Security**. Public visitors only reach data through narrow `SECURITY DEFINER` functions (`get_published_site`, `submit_lead`, `track_event`).
- No service-role key is used anywhere.
- AI output and editor saves go through `normalizeDoc()`, which whitelists fields, clamps lengths and allows only safe URLs (no `javascript:`, https images). Content is rendered as escaped text and never as raw HTML.
- URL import is SSRF-protected:
  - only http(s) on standard ports;
  - DNS is resolved and **every** address is checked to be public unicast at connect time (blocks localhost, private ranges, link-local/cloud metadata, IPv6 local and mapped addresses);
  - each redirect is re-validated;
  - size, time and content-type are capped.
- Mutating API routes check `Origin`. Admin checks happen on the server and in the database.
- Secrets live only in environment variables. `.env*` files are git-ignored.

## Local development

```bash
npm install
cp .env.example .env.local   # optional: everything has safe defaults
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Unit tests (sanitiser, SSRF guard, demo AI) |
| `npm run lint` · `npm run typecheck` · `npm run build` | Quality checks (also run in CI) |

Database migrations are in `supabase/migrations/` and have been applied to the connected Supabase project.

## Making yourself an admin

After you sign up, run this in Supabase → SQL Editor, using your own email:

```sql
update public.profiles set is_admin = true where email = 'you@example.com';
```

See **DEPLOY.md** for Vercel deployment.
