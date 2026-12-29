import { onMissedCall, twilioForm } from "@/lib/phone/handle";
import { phoneReady } from "@/lib/phone/twilio";
import { messageReply } from "@/lib/phone/numbers";

// Twilio calls this when a forwarded (missed) call reaches one of Dot's numbers.
// Every request is checked against Twilio's signature before anything is read or written.
export const dynamic = "force-dynamic";

const xml = (body: string, status = 200) => new Response(body, { status, headers: { "Content-Type": "text/xml; charset=utf-8" } });

export async function POST(req: Request) {
  if (!phoneReady()) return xml(messageReply(null), 503);
  const params = await twilioForm(req);
  if (!params) return xml(messageReply(null), 403);
  try {
    return xml(await onMissedCall(params));
  } catch {
    return xml(messageReply(null), 500);
  }
}
