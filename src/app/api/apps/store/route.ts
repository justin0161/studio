import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { readVisitorRequest, str, fail, busy, UUID } from "@/lib/http/public-api";
import { EMAIL_RE } from "@/lib/apps/collections";

// Places an order from a website's shop. Prices, stock, shipping and payment methods are all
// checked again in the database; the browser only says what and how many.
export async function POST(req: Request) {
  const r = await readVisitorRequest(req);
  if ("res" in r) return r.res;
  if ("bot" in r) return NextResponse.json({ ok: true, number: 0 });
  const { body: b, site } = r;
  if (!site.apps.store) return fail("The shop isn't open right now.", 404);
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 50).map((x) => {
    const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    return { id: str(o.id, 36), qty: Math.round(Number(o.qty)), choice: str(o.choice, 60), title: str(o.title, 80) };
  });
  if (!items.length) return fail("Your basket is empty.");
  if (items.some((i) => !UUID.test(i.id) || !Number.isInteger(i.qty) || i.qty < 1 || i.qty > 99)) return fail("Something in your basket isn't right. Please refresh and try again.");
  const name = str(b.name, 200), email = str(b.email, 254), phone = str(b.phone, 50), address = str(b.address, 1000), note = str(b.note, 2000);
  if (!name || !EMAIL_RE.test(email)) return fail("Please enter your name and a valid email.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("place_order", {
    p_site: site.id, p_items: items, p_shipping: str(b.shipping, 60), p_payment: str(b.payment, 20),
    p_name: name, p_email: email, p_phone: phone, p_address: address, p_note: note,
  });
  if (error) {
    const m = /ORDER:(\w+):([^\n]*)/.exec(error.message);
    if (error.message.includes("RATE_LIMIT")) return busy("Lots of orders right now. Please try again in a few minutes.");
    if (!m) return fail("Couldn't place your order. Please try again.", 500);
    const [, why, detail] = m;
    const [title, left] = detail.split("|");
    const msg: Record<string, string> = {
      closed: "The shop isn't taking orders right now.",
      details: "Please enter your name and a valid email.",
      empty: "Your basket is empty.",
      invalid: "Something in your basket isn't right. Please refresh and try again.",
      gone: `${title || "An item"} is no longer available. Please remove it from your basket.`,
      choice: `Please choose an option for ${title || "an item"}.`,
      stock: Number(left) > 0 ? `Only ${left} of ${title} left. Please lower the quantity.` : `${title} has just sold out.`,
      shipping: "Please choose a delivery option.",
      address: "Please enter your delivery address.",
      payment: "Please choose how you'd like to pay.",
    };
    return fail(msg[why] ?? "Couldn't place your order. Please try again.", 409, why === "stock" || why === "gone" ? { refresh: true } : {});
  }
  return NextResponse.json(data);
}
