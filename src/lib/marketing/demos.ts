// Example chats for the homepage and each teammate's page: one per AI employee, each for a
// made-up UK business, from plumbers to solicitors. They're shown as examples, labelled as
// such, so no real customers, reviews or numbers are claimed. Pure data: shared by server and
// browser.
import type { MemberId } from "@/lib/employees/roster";

export type DemoLine = { me?: true; t: string };

export type DemoCard =
  | { kind: "site"; name: string; headline: string; button: string; tone: string; address: string }
  | { kind: "slots"; title: string; day: string; times: string[]; taken: number[]; picked: number }
  | { kind: "review"; stars: number; name: string; text: string; reply: string }
  | { kind: "search"; query: string; title: string; url: string; snippet: string; rating: string }
  | { kind: "tips"; title: string; rows: string[] }
  | { kind: "email"; from: string; subject: string; preview: string; list: string }
  | { kind: "sms"; who: string; text: string }
  | { kind: "post"; handle: string; caption: string; picture: string; tone: string }
  | { kind: "quote"; ref: string; rows: [string, string][]; total: string; deposit: string }
  | { kind: "contacts"; rows: { name: string; note: string; tag: string }[] }
  | { kind: "listing"; title: string; price: string; facts: string[]; tone: string }
  | { kind: "popup"; headline: string; text: string; field: string; button: string; when: string; tone: string };

export type Demo = {
  id: MemberId;
  /** The made-up business, like "Hartley Plumbing, Manchester". */
  business: string;
  /** The section heading on the homepage, muse-style: what they do for you. */
  heading: string;
  text: string;
  /** What they're doing, under their name. */
  status: string;
  chat: DemoLine[];
  card: DemoCard;
  /** Said after the card. */
  after?: DemoLine[];
};

export const DEMOS: Demo[] = [
  {
    id: "maxxe", business: "Hartley Plumbing & Heating, Manchester",
    heading: "Your website, built from one sentence",
    text: "Tell Maxxe what you do and where. Maxxe writes every page, picks the photos, sets up your contact form and puts it online, then changes anything you ask in plain words.",
    status: "Building your website",
    chat: [
      { me: true, t: "I'm a plumber in Manchester. Boilers, bathrooms and emergency call-outs." },
      { t: "Lovely. I've written your pages and added a call-out button. Here's your website." },
    ],
    card: { kind: "site", name: "Hartley Plumbing", headline: "Boiler down? We're there today.", button: "Call us now", tone: "#0e3a5b", address: "hartley-plumbing.caspa.website" },
    after: [{ me: true, t: "Make the button orange" }, { t: "Done. Want me to publish it?" }],
  },
  {
    id: "pip", business: "Studio Nine Hair, Bristol",
    heading: "Bookings that take care of themselves",
    text: "Pip puts a booking calendar on your website, so clients book a cut, colour or appointment any time of day. You see every booking in one place, and nothing double-books.",
    status: "Setting up bookings",
    chat: [
      { me: true, t: "Let clients book cuts and colours online. I'm closed Mondays." },
      { t: "Done. Clients can now book any free slot, Tuesday to Saturday." },
    ],
    card: { kind: "slots", title: "Cut & blow-dry · £42", day: "Saturday 14 March", times: ["9:00", "9:45", "10:30", "11:15", "12:00", "13:30", "14:15", "15:00"], taken: [0, 2, 5], picked: 3 },
    after: [{ t: "Sophie just booked Saturday at 11:15." }],
  },
  {
    id: "millie", business: "Kirkgate Dental, Leeds",
    heading: "More five-star reviews, and kind replies to every one",
    text: "Millie asks happy patients and customers for a review, shows the best ones on your website and writes a thoughtful reply for you to check, even to the tricky ones.",
    status: "Writing a reply",
    chat: [
      { t: "You've got a new review. I've written a reply for you to check." },
    ],
    card: { kind: "review", stars: 5, name: "Hannah R.", text: "So nervous about my filling but the whole team were brilliant. Didn't feel a thing!", reply: "Thank you, Hannah! We know dentist visits can be daunting, so this means a lot. See you at your check-up." },
    after: [{ me: true, t: "Perfect, post it" }],
  },
  {
    id: "ace", business: "Ashworth Family Law, Birmingham",
    heading: "Found on Google by people near you",
    text: "Ace sets up your website so Google understands what you do and where, checks every page and tells you, in plain words, what to fix to show up higher.",
    status: "Checking your website",
    chat: [
      { me: true, t: "How do I show up when people search for a family solicitor in Birmingham?" },
      { t: "I've fixed your page titles and added your opening hours and area. This is how you'll look:" },
    ],
    card: { kind: "search", query: "family solicitor birmingham", title: "Ashworth Family Law · Divorce & Child Arrangements", url: "ashworth-law.co.uk", snippet: "Friendly, fixed-fee family solicitors in Birmingham city centre. Free 20-minute first call.", rating: "4.9" },
  },
  {
    id: "scout", business: "Forge Fitness, Glasgow",
    heading: "A marketing expert who knows your business",
    text: "Ask Scout anything about getting more customers. Scout reads your website, looks at what's working for others like you and gives you a short plan made for you.",
    status: "Making a plan",
    chat: [
      { me: true, t: "January was quiet. How do I get more people joining my gym?" },
      { t: "Here's what I'd do this month, in order:" },
    ],
    card: { kind: "tips", title: "Your plan for March", rows: ["Offer a free first class on your home page", "Ask your 10 regulars for a Google review", "Post a 15-second class video twice a week", "Send last year's leavers a 'come back' email"] },
  },
  {
    id: "penny", business: "Bloom & Thistle Florist, York",
    heading: "Emails your customers actually open",
    text: "Penny collects sign-ups on your website and writes newsletters, offers and welcome emails in your voice, ready for you to check and send.",
    status: "Writing your newsletter",
    chat: [
      { me: true, t: "Mother's Day is coming. Write an email to my list." },
      { t: "Here's a draft with an order-by date. Want me to send it Friday at 9am?" },
    ],
    card: { kind: "email", from: "Bloom & Thistle", subject: "Mum deserves more than a card", preview: "Hand-tied bouquets from £30, delivered across York. Order by Thursday 26th for Sunday delivery.", list: "To 214 subscribers" },
  },
  {
    id: "dot", business: "Cardiff Spark Electrical",
    heading: "Never lose a job to a missed call",
    text: "When you're up a ladder and can't answer, Dot sends the caller a friendly message straight away, finds out what they need and passes it to you.",
    status: "Replying to a missed call",
    chat: [
      { t: "You missed a call from 07700 900412. I've messaged them back:" },
    ],
    card: { kind: "sms", who: "To 07700 900412", text: "Hi, it's Cardiff Spark Electrical. Sorry we missed you, we're on a job. What can we help with? We'll call you back within the hour." },
    after: [{ t: "They need a new fuse box fitted. I've added it to your enquiries." }],
  },
  {
    id: "ziggy", business: "Crumb & Co Bakery, Edinburgh",
    heading: "A week of posts, written and designed for you",
    text: "Ziggy plans your social media, writes the captions and designs the pictures, carousels and short videos, all in your colours. You approve and post.",
    status: "Designing your posts",
    chat: [
      { me: true, t: "We've got a new cardamom bun this weekend" },
      { t: "Ooh! Here's Saturday's post. I've done Instagram and Facebook." },
    ],
    card: { kind: "post", handle: "crumbandco", caption: "New this weekend: cardamom buns, warm from 8am. Get here early, they won't last.", picture: "Cardamom buns are here", tone: "#7c4a1e" },
  },
  {
    id: "quinn", business: "Trent Valley Roofing, Nottingham",
    heading: "Quotes customers accept in one tap",
    text: "Tell Quinn the job and the price. Quinn sends a tidy quote by WhatsApp, text or email that your customer can accept on their phone, then helps you confirm the job.",
    status: "Sending a quote",
    chat: [
      { me: true, t: "Quote Mrs Patel £1,850 to replace the flat roof on her garage" },
      { t: "Here's the quote. I'll send it to her by WhatsApp." },
    ],
    card: { kind: "quote", ref: "Quote Q-0142", rows: [["Strip old felt roof", "£350"], ["Fit new EPDM rubber roof", "£1,300"], ["New fascia and trims", "£200"]], total: "£1,850", deposit: "£370 deposit to book" },
    after: [{ t: "Mrs Patel accepted your quote." }],
  },
  {
    id: "poppy", business: "Bloom & Stem, a florist in Leeds",
    heading: "Popups that turn visitors into leads",
    text: "Tell Poppy what you want, a welcome offer, a call-back or a free quote. Poppy writes a friendly popup, shows it at the right moment and sends every answer to your Enquiries.",
    status: "Making a popup",
    chat: [
      { me: true, t: "Give new visitors 10% off their first bouquet" },
      { t: "Here's your popup. It shows after 8 seconds, once per visit." },
    ],
    card: { kind: "popup", headline: "10% off your first bouquet", text: "Pop your email in for a welcome code.", field: "Your email", button: "Get my code", when: "Shows after 8 seconds", tone: "#db2777" },
    after: [{ t: "New lead: someone just joined from your popup." }],
  },
  {
    id: "bruno", business: "Mercer & Lane Accountants, London",
    heading: "Every customer and follow-up in one place",
    text: "Bruno keeps a tidy list of everyone who gets in touch, reminds you who to follow up and keeps track of every job from first hello to finished.",
    status: "Sorting your contacts",
    chat: [
      { me: true, t: "Who do I need to chase this week?" },
      { t: "Three people. I've drafted a short follow-up for each:" },
    ],
    card: { kind: "contacts", rows: [{ name: "Priya Shah", note: "Tax return · asked for a price", tag: "Follow up" }, { name: "Tom Evans", note: "New limited company", tag: "Call back" }, { name: "Green Leaf Café", note: "Bookkeeping · quote sent", tag: "Chase" }] },
  },
  {
    id: "caspa", business: "Hallam Homes Estate Agents, Sheffield",
    heading: "Listings and directories, a page for each",
    text: "Morgan builds listing websites: homes to buy or rent, or a local directory, each with its own page, photos and enquiry button.",
    status: "Adding a listing",
    chat: [
      { me: true, t: "Add the 3-bed semi on Ecclesall Road, £325,000" },
      { t: "Added. It has its own page with photos and a viewing button." },
    ],
    card: { kind: "listing", title: "3 bed semi-detached house", price: "£325,000", facts: ["3 bedrooms", "Garden", "Ecclesall Road, S11"], tone: "#365314" },
  },
];

export const demoFor = (id: MemberId) => DEMOS.find((d) => d.id === id);
