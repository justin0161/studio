/**
 * Website limit switch. While this is false, workspaces can create as many websites as they like,
 * whatever their plan says. The database has a matching switch: private.site_limit_enabled()
 * (see supabase/migrations/20261205000001_site_limit_switch.sql). Flip both to turn the limit back on.
 */
export const WEBSITE_LIMIT_ENABLED = false;

/** True when the plan's website limit is switched on and this many active websites already fill it. */
export function websiteLimitReached(activeSites: number, maxWebsites: number) {
  return WEBSITE_LIMIT_ENABLED && activeSites >= maxWebsites;
}
