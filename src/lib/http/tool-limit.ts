import "server-only";
import { createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { clientIp } from "./origin";

/**
 * Daily limits for the free marketing-site tools that call outside services.
 * Visitors are identified only by a hash of their IP address, which is never stored as is.
 * Returns true when the call may go ahead.
 */
export async function toolAllowed(req: Request, tool: string, perVisitor: number, total: number): Promise<boolean> {
  const salt = process.env.ANALYTICS_SALT ?? "studio-analytics";
  const who = createHash("sha256").update(`${salt}|tool|${clientIp(req)}`).digest("hex").slice(0, 32);
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("tool_hit", { p_tool: tool, p_who: who, p_limit: perVisitor, p_global: total });
    return !error && data === true;
  } catch {
    return false;
  }
}
