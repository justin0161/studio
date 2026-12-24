// The 3D collection: home pages built around a 3D object made from the business's own photos.
//
// Each one uses a "space" section (see schema.ts): a turning cube, a spiral staircase, a deck
// of cards or a tilted wall. Every photo was chosen by eye from the library (photos.ts) to match
// its words. tests/templates.test.ts builds every one and runs the full site check.

import type { Template } from "./templates";
import { sig } from "./templates-signature";

const tag = { cube: "3d cube", helix: "3d spiral", stack: "3d cards", wall: "3d wall" } as const;

export const SPACE_TEMPLATES: Template[] = [
  // ------------------------------------------------------------ staff favourite: laid out like the Maxxe homepage
  { ...sig("brightline", "Brightline", "tech", "Bright app-launch layout", "bold", "gradient", ["#2563eb", "#ffffff", "#0b1020"], ["inter", "inter"], "lg",
    ["about", "contact"], "Manchester", ["app", "startup", "software", "launch", "staff favourite", tag.stack],
    ["Turn your idea into results in minutes", "One bright, simple app for bookings, payments and customers. Free to start, and it works on any phone, tablet or computer."],
    { space: { variant: "stack", eyebrow: "See it in action", heading: "Four steps, one simple app", text: "Scroll through the deck. Each card is one step from idea to done.", cta: true, items: [
      ["Just ask", "Tell us what you need in a sentence, and we set it up for you.", "1551434678-e076c223a692"],
      ["Watch it work", "Everything comes together in front of you, ready in a minute or two.", "1460925895917-afdab827c52f"],
      ["Change anything", "Ask for a new look or a new detail and see it straight away.", "1522071820081-009f0129c71c"],
      ["Go live", "One tap and you're open for business, on every screen.", "1519389950473-47ba0277781c"],
    ] } }), staffPick: true },

  // ------------------------------------------------------------ turning cube
  sig("prism-studio", "Prism", "creative", "Turning 3D cube studio", "bold", "gradient", ["#f25f3a", "#0d0d10", "#f2efe9"], ["unbounded", "inter"], "sm",
    ["services", "about", "contact"], "Glasgow", ["design studio", "branding", tag.cube],
    ["Brand, web and type. Seen from every side.", "A small design studio that builds whole identities, from the first sketch to the finished website."],
    { space: { variant: "cube", eyebrow: "What we make", heading: "Four sides to every brand", text: "Scroll to turn the cube. Each side is one of the things we make for you.", tone: "dark", items: [
      ["Brand", "Colour, voice and a system that holds together everywhere it appears.", "1561070791-2526d30994b5"],
      ["Web", "Websites wireframed properly, then designed and built to load fast.", "1600132806370-bf17e65e942f"],
      ["Illustration", "Drawn by hand, finished digitally and made to feel like yours.", "1586717791821-3f44a563fa4c"],
      ["Type", "Lettering and custom glyphs for logos that can't be mistaken.", "1558655146-9f40138edfeb"],
    ] } }),

  sig("cornerstone-build", "Cornerstone Build", "builder", "3D build-stage cube", "bold", "zoom", ["#f2a900", "#121212", "#f4f1ea"], ["space-grotesk", "inter"], "none",
    ["services", "about", "faq", "contact"], "Leeds", ["builders", "renovation", "extensions", tag.cube],
    ["From first plans to the final coat of paint", "Extensions, renovations and new builds, managed by one team from the first site visit to handing you the keys."],
    { space: { variant: "cube", eyebrow: "How we build", heading: "Every stage, under one roof", text: "One team turns your plans into a finished home. Scroll to see each stage.", cta: true, items: [
      ["Plan", "A site visit, a clear quote and a schedule you can hold us to.", "1541888946425-d81bb19240f5"],
      ["Build", "Qualified trades on site every day, with a project manager you can call.", "1589939705384-5185137a7f0f"],
      ["Renovate", "Walls opened up, light let in and old houses made to work for modern life.", "1517581177682-a085bb7ffb15"],
      ["Finish", "Kitchens, floors and final fixes, all signed off before we leave.", "1484154218962-a197022b5858"],
    ] } }),

  sig("habitat-homes", "Habitat", "property", "Six-sided 3D home tour", "editorial", "image-bg", ["#2f6f62", "#f5f3ee", "#18211e"], ["fraunces", "manrope"], "md",
    ["services", "about", "contact"], "Harrogate", ["estate agent", "homes for sale", "property tour", tag.cube],
    ["Homes worth walking through", "An independent estate agent selling characterful homes, with honest advice and viewings that fit around you."],
    { space: { variant: "cube", eyebrow: "Featured home", heading: "Turn the house around", text: "Every room of this week's featured home, one side at a time.", items: [
      ["Arrival", "A warm welcome under a deep porch, lit up as the evening comes in.", "1568605114967-8130f3a36994"],
      ["Living", "An open, light-filled living space that runs the length of the house.", "1600607687939-ce8a6c25118c"],
      ["Kitchen", "A crisp kitchen with an island built for long breakfasts.", "1484154218962-a197022b5858"],
      ["Reading corner", "A quiet spot by the window for slow Sunday mornings.", "1586023492125-27b2c045efd7"],
      ["Garden room", "Plants, books and a big sofa looking out over the garden.", "1502672260266-1c1ef2d93688"],
      ["Pool", "A pool and terrace that catch the sun all afternoon.", "1564013799919-ab600027ffc6"],
    ] } }),

  sig("tallyhouse", "Tallyhouse", "accountant", "Clean 3D service cube", "soft", "image-bg", ["#3557c5", "#f6f7fb", "#141a2e"], ["plus-jakarta", "inter"], "md",
    ["services", "pricing", "about", "faq", "contact"], "Nottingham", ["accountants", "tax returns", "bookkeeping", tag.cube],
    ["Accounts handled, from every angle", "Friendly, fixed-fee accountants for sole traders and small companies, with one person who knows your numbers."],
    { space: { variant: "cube", eyebrow: "What we do", heading: "Everything your numbers need", text: "", tone: "muted", cta: true, items: [
      ["Tax returns", "Self-assessment and company tax, filed early and explained in plain English.", "1554224155-6726b3ff858f"],
      ["Bookkeeping", "Receipts and bank feeds kept tidy every month, so nothing piles up.", "1554224154-26032ffc0d07"],
      ["Advice", "Time to talk through growth, pay and what to put aside for tax.", "1551836022-d5d88e9218df"],
      ["Contracts", "Company set-up, shareholder paperwork and year-end accounts signed off.", "1450101499163-c8848c66ca85"],
    ] } }),

  // ------------------------------------------------------------ spiral staircase
  sig("ascend-strength", "Ascend Strength", "fitness", "3D spiral of classes", "bold", "zoom", ["#e8ff47", "#0b0c0d", "#f1f2ee"], ["syne", "inter"], "none",
    ["services", "pricing", "about", "contact"], "Sheffield", ["gym", "strength training", "classes", tag.helix],
    ["Climb a little higher every week", "A strength gym with expert coaching, small classes and a programme that keeps you progressing."],
    { space: { variant: "helix", eyebrow: "The programme", heading: "Seven ways to get stronger", text: "Scroll to climb the staircase. Each step is a class on the timetable.", tone: "dark", items: [
      ["Coaching", "One-to-one sessions to learn the lifts properly from day one.", "1571019614242-c5c5dee9f50b"],
      ["Strength", "Squat, bench and press, built up week by week.", "1574680096145-d05b474e2155"],
      ["Conditioning", "Ropes, sleds and intervals for a bigger engine.", "1599058917212-d750089bc07e"],
      ["Powerlifting", "Heavy pulls with a coach watching every rep.", "1517836357463-d25dfeac3438"],
      ["Core", "Floor work for a strong trunk and a happy back.", "1571019613454-1cb2f99b2d8b"],
      ["Hypertrophy", "Dumbbell work for size, shape and strength.", "1583454110551-21f2fa2afe61"],
      ["Technique", "Slow, careful sessions on grip, bracing and form.", "1549060279-7e168fcee0c2"],
    ] } }),

  sig("wayfarer-journeys", "Wayfarer", "travelagent", "3D spiral itinerary", "editorial", "zoom", ["#e0703a", "#f7f3ec", "#1e1a16"], ["newsreader", "dm-sans"], "lg",
    ["services", "about", "faq", "contact"], "Bath", ["travel agent", "tailor-made holidays", "itinerary", tag.helix],
    ["Seven days you'll talk about for years", "Tailor-made trips planned by people who've been there, with every transfer, stay and surprise arranged for you."],
    { space: { variant: "helix", eyebrow: "A sample week", heading: "Climb through the itinerary", text: "One of our favourite routes, day by day.", cta: true, items: [
      ["Day 1 · The lake", "Arrive and drift out across still, emerald water.", "1476514525535-07fb3b4ae5f1"],
      ["Day 2 · The lagoon", "A rowing boat, a picnic and the clearest water you've seen.", "1501785888041-af3ef285b470"],
      ["Day 3 · The peaks", "A guided walk to a viewpoint above the valley.", "1464822759023-fed622ff2c3b"],
      ["Day 4 · The canyon road", "An open road through red rock country.", "1500530855697-b586d89ba3ee"],
      ["Day 5 · The desert", "A classic camper, an empty highway and a sky full of stars.", "1469854523086-cc02fe5d8800"],
      ["Day 6 · The balloons", "Up before dawn to watch hundreds of balloons rise.", "1530789253388-582c481c54b0"],
      ["Day 7 · The beach", "Warm sand and a sunset to end the week.", "1507525428034-b723cf961d3e"],
    ] } }),

  sig("brightpath-tutors", "Brightpath", "tutor", "3D learning staircase", "soft", "gradient", ["#2b8a6e", "#f4f8f5", "#132019"], ["outfit", "figtree"], "lg",
    ["services", "pricing", "about", "faq", "contact"], "Reading", ["tutoring", "11 plus", "GCSE", tag.helix],
    ["Every step towards confident learning", "Patient, qualified tutors for every age, helping children enjoy learning and reach the grades they're capable of."],
    { space: { variant: "helix", eyebrow: "Every stage", heading: "A staircase from first words to final exams", text: "", tone: "muted", items: [
      ["Early years", "Playful, creative sessions that build a love of learning.", "1503454537195-1dcabb73ffb9"],
      ["Building blocks", "Phonics, counting and hands-on problem solving.", "1587654780291-39c9404d746b"],
      ["Primary", "Reading, writing and maths with patient one-to-one support.", "1503676260728-1c00da094a0b"],
      ["11+", "Calm, structured preparation for entrance exams.", "1509062522246-3755977927d7"],
      ["GCSE", "Topic-by-topic revision and plenty of past papers.", "1497633762265-9d179a990aa6"],
      ["A level", "Small groups for essays, exam technique and university prep.", "1522202176988-66273c2fd55f"],
    ] } }),

  sig("fieldbloom", "Fieldbloom", "florist", "3D spiral of bouquets", "soft", "gradient", ["#c25a3c", "#fdf7f2", "#2a1912"], ["cormorant", "dm-sans"], "lg",
    ["services", "pricing", "contact"], "Norwich", ["florist", "bouquets", "flower delivery", tag.helix],
    ["Flowers, arranged a little differently", "Seasonal bouquets and wedding flowers, hand-tied in our Norwich shop and delivered across the city."],
    { space: { variant: "helix", eyebrow: "This season", heading: "A spiral of seasonal flowers", text: "Scroll to climb through this month's bouquets.", items: [
      ["Blush", "Soft peonies and roses, wrapped for a special occasion.", "1563241527-3004b7be0ffd"],
      ["Hand-tied", "Sunflowers and greenery wrapped in brown paper.", "1567696153798-9111f9cd3d0d"],
      ["Tulip season", "Pink double tulips, fresh from the market.", "1561181286-d3fee7d55364"],
      ["Single stem", "One perfect bloom for a bedside or a desk.", "1525310072745-f49212b5ac6d"],
      ["Wild poppies", "Bright, loose and full of summer colour.", "1490750967868-88aa4486c946"],
      ["Sunflowers", "Big, bold and guaranteed to make someone smile.", "1455659817273-f96807779a8a"],
      ["The shop", "Buckets of fresh flowers, ready to be picked by you.", "1487070183336-b863922373d4"],
    ] } }),

  // ------------------------------------------------------------ deck of cards
  sig("stillwater-skin", "Stillwater Skin", "beauty", "3D treatment cards", "editorial", "image-bg", ["#b0805e", "#f8f4ef", "#231a14"], ["bodoni-moda", "manrope"], "lg",
    ["services", "pricing", "about", "contact"], "Cheltenham", ["spa", "facials", "massage", tag.stack],
    ["Time set aside, entirely for you", "Facials, massage and make-up from experienced therapists, in a calm little studio with nowhere you need to be."],
    { space: { variant: "stack", eyebrow: "Treatments", heading: "Deal yourself a little calm", text: "Scroll through the deck. Every card is one of our treatments.", cta: true, items: [
      ["Massage", "Sixty minutes of slow, full-body massage with warm oils.", "1544161515-4ab6ce6db874"],
      ["Hot stones", "Heated basalt stones to melt away deep tension.", "1600334089648-b0d9d3028eb2"],
      ["Facials", "Cleansing, masks and massage tailored to your skin.", "1570172619644-dfd03ed5d881"],
      ["Make-up", "Occasion make-up that lasts all night and still looks like you.", "1487412947147-5cebf100ffc2"],
      ["Aromatherapy", "Essential oils blended for you at the start of each session.", "1515377905703-c4788e51af15"],
    ] } }),

  sig("torque-garage", "Torque", "garage", "3D service cards", "bold", "zoom", ["#ff3b30", "#0e0f11", "#eef0f2"], ["sora", "inter"], "sm",
    ["services", "pricing", "faq", "contact"], "Coventry", ["garage", "car servicing", "MOT", tag.stack],
    ["Proper mechanics. Straight answers.", "Servicing, diagnostics and repairs on every make, with photos of the work and a price agreed before we start."],
    { space: { variant: "stack", eyebrow: "What we do", heading: "Every job, card by card", text: "", tone: "dark", items: [
      ["Diagnostics", "We find the fault first, then explain it before fixing anything.", "1619642751034-765dfdf7c58e"],
      ["Servicing", "Oil, filters and a full check, stamped in your service book.", "1487754180451-c456f719a1fc"],
      ["Engine work", "Belts, pumps and rebuilds by technicians who know the engine.", "1486262715619-67b85e0b08d3"],
      ["Valeting", "Washed inside and out, so it comes back looking new.", "1607860108855-64acf2078ed9"],
      ["Road test", "Every car driven before handover, so it feels right to you.", "1449965408869-eaa3f722e40d"],
    ] } }),

  sig("waggle-pet-care", "Waggle", "pets", "Playful 3D card deck", "soft", "image-bg", ["#f0803c", "#fff8f1", "#2a1a0f"], ["bricolage", "figtree"], "lg",
    ["services", "pricing", "contact"], "Bristol", ["dog walking", "pet sitting", "grooming", tag.stack],
    ["Happy pets, every single day", "Walks, grooming and home visits from a small, fully insured team who treat your pets like their own."],
    { space: { variant: "stack", eyebrow: "Our services", heading: "Pick a card, any card", text: "Everything we can do for your pets, one card at a time.", tone: "muted", cta: true, items: [
      ["Group walks", "An hour of running, sniffing and making friends.", "1548199973-03cce0bbc87b"],
      ["Puppy visits", "Short, gentle visits for little ones still learning.", "1576201836106-db1758fd1c97"],
      ["Grooming", "A bath, a brush and a trim, at your pace.", "1516734212186-a967f81ad0d7"],
      ["Cat sitting", "Feeding, cuddles and fresh litter while you're away.", "1628009368231-7bb7cfcb0def"],
    ] } }),

  sig("tavola-nove", "Tavola Nove", "restaurant", "3D tasting-menu cards", "editorial", "gradient", ["#c8a46b", "#100e0c", "#f2ece2"], ["playfair", "manrope"], "sm",
    ["menu", "about", "contact"], "Edinburgh", ["tasting menu", "fine dining", "restaurant", tag.stack],
    ["Five courses, dealt one at a time", "A seasonal tasting menu from a tiny open kitchen, with wines chosen to match every plate."],
    { space: { variant: "stack", eyebrow: "Tonight's menu", heading: "The tasting menu, course by course", text: "Scroll to deal the next course.", tone: "dark", items: [
      ["Garden", "Leaves, herbs and pickled vegetables picked this morning.", "1540189549336-e6e99c3679fe"],
      ["Grain", "Warm grains, roasted roots and a soft-boiled egg.", "1546069901-ba9599a7e63c"],
      ["Share", "Small plates for the table, with chilli and lime.", "1504674900247-0877df9cc836"],
      ["Fire", "Aged steak over charcoal with crisp, salted chips.", "1600891964092-4316c288032e"],
      ["Sweet", "Raspberry sponge with cream and fresh berries.", "1565958011703-44f9829ba187"],
    ] } }),

  // ------------------------------------------------------------ tilted wall
  sig("frame-and-field", "Frame & Field", "photographer", "Tilted 3D photo wall", "editorial", "zoom", ["#d0a35c", "#0f0f0f", "#efebe4"], ["instrument-sans", "inter"], "none",
    ["services", "pricing", "about", "contact"], "Brighton", ["photographer", "portraits", "weddings", tag.wall],
    ["Portraits, weddings and wild places", "A photographer for people and landscapes, with a calm, natural style and pictures you'll want on your walls."],
    { space: { variant: "wall", eyebrow: "Portfolio", heading: "A wall of favourite moments", text: "Portraits, weddings and landscapes from the last year, gliding past as you scroll.", tone: "dark", cta: true, items: [
      ["Golden portrait", "", "1469334031218-e382a71b716b"],
      ["Winter light", "", "1487412720507-e7ab37603c6f"],
      ["Open road", "", "1500530855697-b586d89ba3ee"],
      ["Highland sunset", "", "1470071459604-3b5ec3a7fe05"],
      ["The rings", "", "1465495976277-4387d4b0b4c6"],
      ["First dance", "", "1511285560929-80b456fea0bc"],
      ["Prints", "", "1452587925148-ce544e77e70d"],
      ["Above the clouds", "", "1492691527719-9d1e07e534b4"],
    ] } }),

  sig("maison-calme", "Maison Calme", "interiors", "Isometric 3D room wall", "soft", "zoom", ["#8a6a4f", "#f6f2ec", "#221b15"], ["fraunces", "inter-tight"], "md",
    ["services", "about", "faq", "contact"], "London", ["interior design", "architecture", "home styling", tag.wall],
    ["Calm rooms for busy lives", "An interior design studio creating warm, considered homes, from a single room to a whole-house renovation."],
    { space: { variant: "wall", eyebrow: "Recent rooms", heading: "Rooms we've made calmer", text: "A slow drift through finished projects across London.", items: [
      ["Sunlit lounge", "", "1618221195710-dd6b41faaea6"],
      ["Gallery wall", "", "1600210492486-724fe5c67fb0"],
      ["Soft neutrals", "", "1615529182904-14819c35db37"],
      ["Blue velvet", "", "1493809842364-78817add7ffb"],
      ["Studio corner", "", "1524758631624-e2822e304c36"],
      ["Bright angles", "", "1487958449943-2429e8be8625"],
      ["On the drawing board", "", "1503387762-592deb58ef4e"],
      ["Family room", "", "1616486338812-3dadae4b4ace"],
    ] } }),

  sig("carat-and-co", "Carat & Co.", "jewellery", "Luxe tilted 3D wall", "editorial", "gradient", ["#c9a45c", "#0c0b0a", "#f3ede3"], ["cormorant", "manrope"], "sm",
    ["services", "about", "contact"], "Hatton Garden", ["jewellery", "engagement rings", "bespoke", tag.wall],
    ["Fine jewellery, made to be kept", "Engagement rings, fine jewellery and bespoke commissions, designed with you and made by hand in our workshop."],
    { space: { variant: "wall", eyebrow: "The collection", heading: "Something that shines from every angle", text: "Rings, chains and one-of-a-kind pieces from the workshop.", tone: "dark", cta: true, items: [
      ["Halo ring", "", "1605100804763-247f67b3557e"],
      ["Diamond bracelet", "", "1573408301185-9146fe634ad0"],
      ["Pendant", "", "1599643478518-a784e5dc4c8f"],
      ["Pearls", "", "1515562141207-7a88fb7ce338"],
      ["Rose gold", "", "1611591437281-460bfbe1220a"],
      ["Sapphire drops", "", "1535632066927-ab7c9ab60908"],
      ["Gold hoops", "", "1617038220319-276d3cfab638"],
      ["Curb chain", "", "1602173574767-37ac01994b2a"],
    ] } }),

  sig("bassline-events", "Bassline", "dj", "Neon 3D photo wall", "bold", "zoom", ["#ff3d8b", "#08070c", "#f1ecf4"], ["unbounded", "dm-sans"], "md",
    ["services", "pricing", "faq", "contact"], "Manchester", ["dj", "weddings", "parties", tag.wall],
    ["Full dance floors, all night long", "DJs, live sets and lighting for weddings, parties and launches, with music planned around your crowd."],
    { space: { variant: "wall", eyebrow: "On the night", heading: "This is what a full floor looks like", text: "", tone: "dark", cta: true, items: [
      ["Hands up", "", "1493225457124-a3eb161ffa5f"],
      ["Main stage", "", "1516450360452-9312f5e86fc7"],
      ["The crowd", "", "1501386761578-eac5c94b800a"],
      ["The studio", "", "1511379938547-c1f69419868d"],
      ["Live room", "", "1514320291840-2e0a9bf2a9ae"],
      ["On the decks", "", "1470225620780-dba8ba36b745"],
    ] } }),
];
