// The signature collection: scroll-driven, 3D, art-directed home pages.
//
// Each template tells its own story with pinned scenes (see the story, showcase, orbit
// and depth sections), with every photo chosen by eye from the library to match its words.
// Photo ids below come from photos.ts. tests/templates.test.ts builds and checks every one.

import type { FontKey, Theme } from "./schema";
import type { Look } from "./industries";
import type { Immersive, Template } from "./templates";
import { CATEGORY } from "./templates-modern";

export function sig(
  id: string, name: string, industry: string, style: string, look: Look, hero: Template["hero"],
  [primary, background, text]: [string, string, string], fonts: [FontKey, FontKey], radius: Theme["radius"],
  pages: string[], location: string, tags: string[], [headline, intro]: [string, string], immersive: Immersive,
): Template {
  return {
    id, name, industry, category: CATEGORY[industry], style, look, palette: { primary, background, text }, fonts, radius, hero, pages, location,
    tags: [...tags, "3d", "scroll story", "signature", "cinematic", "animated", "modern"], motion: "cinematic", copy: [headline, intro], immersive,
  };
}

export const SIGNATURE_TEMPLATES: Template[] = [
  sig("kiln-coffee", "Kiln Coffee Roasters", "cafe", "Scroll-to-brew story", "editorial", "zoom", ["#b5651d", "#f6f1ea", "#1c140f"], ["bricolage", "inter"], "lg",
    ["menu", "about", "contact"], "Bristol", ["coffee roasters", "espresso", "specialty coffee"],
    ["Roasted on Tuesday, in your cup by Friday", "Single-origin beans roasted in small batches in our Bristol roastery, then brewed with care at the bar next door."],
    {
      story: { eyebrow: "From bean to cup", heading: "Scroll to brew your espresso", scenes: [
        ["Roasted.", "Small batches, roasted every Tuesday and rested for three days before they reach the bar.", "Roast day · Tuesday", "1447933601403-0c6688de566e"],
        ["Ground.", "Dialled in every morning, ground fresh for every single shot.", "18 g · fine grind", "1511920170033-f8396924c348"],
        ["Pulled.", "Twenty-seven seconds, thirty-six grams. Sweet, heavy and bright.", "00:27 · 36 g", "1497935586351-b67a49e012bf"],
        ["Poured.", "Silky milk, steamed to sixty degrees and poured with a steady hand.", "Steamed to 60°C", "1509042239860-f550ce710b93"],
      ] },
      showcase: { eyebrow: "The menu", heading: "How do you like your coffee?", variant: "word", items: [
        ["Espresso", "Double shot", "A short, syrupy double shot. The one everything else is built on.", "1559496417-e7f25cb247f3", "#2b1a12"],
        ["Flat white", "Velvet milk", "Two ristretto shots under a thin layer of silky milk.", "1495474472287-4d71bcdd2085", "#c58b5a"],
        ["Filter", "Batch brew", "Clean, bright and changes with whatever's on the roaster this week.", "1514432324607-a09d9b4aefdd", "#e9e1d4"],
        ["Latte", "Soft and long", "A gentle pour of milk over a single shot, for slow mornings.", "1442512595331-e89e73853f31", "#3d4a3e"],
      ] },
    }),

  sig("proof-and-crumb", "Proof & Crumb", "bakery", "Bakery process story", "soft", "image-bg", ["#a4522a", "#fbf6ef", "#26180f"], ["fraunces", "dm-sans"], "md",
    ["services", "about", "faq", "contact"], "Hebden Bridge", ["sourdough", "artisan bakery", "pastries"],
    ["Bread that takes its time", "Naturally leavened loaves and laminated pastries, made over two days and baked before sunrise."],
    {
      story: { eyebrow: "Forty-eight hours", heading: "How a loaf comes to life", scenes: [
        ["Mixed.", "Flour, water, salt and a starter we've fed every day for nine years.", "Day one · 6am", "1517686469429-8bdb88b9f907"],
        ["Proved.", "A slow, cold rise overnight builds flavour you can't rush.", "Day one · 18 hours", "1509440159596-0249088772ff"],
        ["Baked.", "Into a stone oven at full heat for a crackling, blistered crust.", "Day two · 4am", "1586444248902-2f64eddc13df"],
        ["Sliced.", "On the counter by seven, still warm, gone by noon.", "Day two · 7am", "1534620808146-d33bb39128b2"],
      ] },
      showcase: { eyebrow: "On the counter", heading: "Today's bakes", variant: "word", items: [
        ["Sourdough", "Country loaf", "Our everyday loaf with an open crumb and a deep, caramel crust.", "1549931319-a545dcf3bc73", "#6e3b1f"],
        ["Croissant", "72 layers", "All-butter, laminated by hand and baked golden every morning.", "1555507036-ab1f4038808a", "#e3b778"],
        ["Cookies", "Brown butter", "Crisp edges, soft middles, big chunks of dark chocolate.", "1558961363-fa8fdf82db35", "#2f2621"],
      ] },
    }),

  sig("sucre-patisserie", "Sucre", "bakery", "Pastel 3D patisserie", "editorial", "gradient", ["#c4577a", "#fff6f7", "#2a141d"], ["cormorant", "manrope"], "lg",
    ["services", "pricing", "contact"], "Chelsea", ["patisserie", "celebration cakes", "luxury"],
    ["Cakes that become the centre of the room", "Celebration cakes and fine patisserie, designed with you and finished by hand in our Chelsea kitchen."],
    {
      showcase: { eyebrow: "Signature cakes", heading: "Choose your centrepiece", variant: "stage", items: [
        ["Noir", "No. 1", "Dark chocolate sponge, ganache and a glossy mirror glaze.", "1578985545062-69928b1d9587", "#2a1418"],
        ["Forêt", "No. 2", "Cherry, kirsch cream and shaved chocolate, piled high.", "1606890737304-57a1ca8a5b62", "#7d1d34"],
        ["Opéra", "No. 3", "Almond sponge, coffee buttercream and fine layers of ganache.", "1571115177098-24ec42ed204d", "#d9b99b"],
        ["Citron", "No. 4", "Sharp lemon curd under clouds of toasted meringue.", "1519915028121-7d3463d20b13", "#f2e2a4"],
      ] },
      orbit: { eyebrow: "From the counter", heading: "Something sweet for every day", text: "Pastries, petits gâteaux and little cakes, baked fresh every morning.", tone: "muted", photos: [
        ["1517433670267-08bbd4be890f", "The morning counter"], ["1568254183919-78a4f43a2877", "Viennoiserie"], ["1608198093002-ad4e005484ec", "Fresh from the oven"], ["1483695028939-5bb13f8648b0", "Pains au chocolat"], ["1612203985729-70726954388c", "Cream cupcakes"], ["1587668178277-295251f900ce", "Mint and chocolate"], ["1464349095431-e9a21285b5f3", "Party layer cake"], ["1565958011703-44f9829ba187", "Raspberry sponge"],
      ] },
    }),

  sig("coal-and-cleaver", "Coal & Cleaver", "restaurant", "Fire-lit kitchen story", "bold", "zoom", ["#e0642c", "#110e0c", "#f4ece4"], ["syne", "manrope"], "none",
    ["menu", "about", "faq", "contact"], "Manchester", ["grill", "open kitchen", "tasting menu"],
    ["Everything cooked over fire", "An open kitchen built around a six-metre charcoal grill. Seasonal plates, big flavours and a room full of noise."],
    {
      story: { eyebrow: "The kitchen", heading: "From farm to flame", scenes: [
        ["Sourced.", "Whole animals and seasonal veg from farms within an hour of the door.", "Delivered daily", "1504674900247-0877df9cc836"],
        ["Prepped.", "Butchered, brined and prepped by hand from first light.", "Prep · 7am", "1551218808-94e220e084d2"],
        ["Fired.", "Over binchotan and oak, with nothing to hide behind.", "Grill · 400°C", "1577219491135-ce391730fb2c"],
        ["Served.", "Straight from the pass to your table, still crackling.", "Service · 6pm", "1414235077428-338989a2e8c0"],
      ] },
      orbit: { eyebrow: "Tonight", heading: "Plates to share", text: "", tone: "dark", photos: [
        ["1424847651672-bf20a4b0982b", "Small plates"], ["1466978913421-dad2ebd01d17", "Sharing table"], ["1540189549336-e6e99c3679fe", "Charred greens"], ["1546069901-ba9599a7e63c", "Grain bowl"], ["1600891964092-4316c288032e", "Steak frites"], ["1565958011703-44f9829ba187", "To finish"], ["1592861956120-e524fc739696", "Long lunches"],
      ] },
    }),

  sig("kuro", "Kuro", "restaurant", "Monochrome omakase", "editorial", "gradient", ["#c9b38a", "#0b0b0b", "#eeeae2"], ["cormorant", "inter"], "none",
    [], "Soho", ["one page", "japanese", "omakase", "fine dining"],
    ["Twelve seats. One counter. Seventeen courses.", "An intimate omakase counter where the chef cooks for you, course by course, from whatever the morning brought in."],
    {
      showcase: { eyebrow: "The courses", heading: "A taste of the evening", variant: "word", items: [
        ["Kaiseki", "Course 03", "A delicate opening plate, seasoned with yuzu and smoke.", "1414235077428-338989a2e8c0", "#151313"],
        ["Hassun", "Course 07", "Small, seasonal bites served together on one plate.", "1540189549336-e6e99c3679fe", "#2c3a2f"],
        ["Donburi", "Course 12", "Warm rice, cured fish and pickles in a hand-thrown bowl.", "1546069901-ba9599a7e63c", "#8a5a3c"],
        ["Wagyu", "Course 15", "Grilled over charcoal and served with sea salt and wasabi.", "1600891964092-4316c288032e", "#3a1c18"],
      ] },
      depth: { eyebrow: "The room", heading: "Step inside", text: "Two sittings a night, Wednesday to Saturday. Bookings open on the first of each month.", tone: "dark", photos: ["1517248135467-4c7edcad34c4", "1555396273-367ea4eb4db5", "1550966871-3ed3cdb5ed0c", "1590846406792-0adc7f938f1d", "1559339352-11d035aa65de", "1544148103-0773bf10d330"] },
    }),

  sig("midnight-atlas", "Midnight Atlas", "bar", "Moody 3D cocktail list", "bold", "gradient", ["#d4a34a", "#0c0a10", "#f1ebe1"], ["syne", "dm-sans"], "md",
    ["menu", "about", "faq", "contact"], "Edinburgh", ["cocktail bar", "late night", "whisky"],
    ["A late bar for long conversations", "Classic cocktails, rare whisky and a soundtrack of soul, tucked beneath the old town. Open until two."],
    {
      showcase: { eyebrow: "The list", heading: "Pick your poison", variant: "word", items: [
        ["Old Fashioned", "Bourbon · bitters", "Bourbon, demerara and orange bitters, stirred down over one big cube.", "1470337458703-46ad1756a187", "#24140b"],
        ["Spritz", "Bittersweet", "Bright, bubbly and bitter, built for long summer evenings.", "1551024709-8f23befc6f87", "#d7562c"],
        ["Bramble", "Gin · blackberry", "Gin, lemon and crème de mûre poured over crushed ice.", "1536935338788-846bb9981813", "#3b1631"],
      ] },
      orbit: { eyebrow: "The bar", heading: "Pull up a stool", text: "Walk-ins always welcome at the bar. Booths can be booked for groups of four or more.", tone: "dark", photos: [
        ["1514933651103-005eec06c04b", "The back bar"], ["1572116469696-31de0f17cc34", "Golden hour"], ["1543007630-9710e4a00a20", "Friday night"], ["1578474846511-04ba529f0b88", "Quiet corner"], ["1525268323446-0505b6fe7778", "The bottle wall"]
      ] },
    }),

  sig("tapline-brewing", "Tapline Brewing", "brewery", "Brew day story", "bold", "zoom", ["#f2b705", "#101010", "#f3efe6"], ["bricolage", "inter"], "md",
    [], "Leeds", ["one page", "craft beer", "taproom", "brewery tours"],
    ["Brewed here. Poured here. Drunk right here.", "Fresh beer from tanks to taps in metres, not miles. The taproom is open Thursday to Sunday with food trucks every weekend."],
    {
      story: { eyebrow: "Brew day", heading: "Grain to glass in four steps", scenes: [
        ["Mashed.", "Malted barley steeped in hot water to pull out every bit of sweetness.", "Mash · 66°C", "1571613316887-6f8d5cbf7ef7"],
        ["Brewed.", "Boiled with hops, cooled fast and left to ferment for two weeks.", "Ferment · 14 days", "1566633806327-68e152aaf26d"],
        ["Poured.", "Straight from the tank to the tap, as fresh as beer gets.", "Tank to tap · 9 m", "1535958636474-b021ee887b13"],
        ["Raised.", "Best enjoyed outside, with friends, as the sun goes down.", "Taproom · Thu to Sun", "1436076863939-06870fe779c2"],
      ] },
    }),

  sig("chalk-and-vine", "Chalk & Vine", "vineyard", "Vintage year story", "editorial", "zoom", ["#7a2e40", "#f6f1ea", "#22161a"], ["cormorant", "manrope"], "sm",
    ["services", "pricing", "about", "contact"], "South Downs", ["vineyard", "english sparkling", "cellar door"],
    ["Sparkling wine with a sense of place", "Traditional-method English sparkling grown on chalk slopes in the South Downs. Tours, tastings and long lunches among the vines."],
    {
      story: { eyebrow: "A year in the vineyard", heading: "Scroll through the seasons", scenes: [
        ["Grown.", "Chardonnay and pinot noir on south-facing chalk, tended by hand all year.", "Spring · bud burst", "1506377247377-2a5b3b417ebb"],
        ["Picked.", "Every bunch harvested by hand in a few frantic, golden weeks.", "Autumn · harvest", "1474722883778-792e7990302f"],
        ["Shared.", "Aged for at least three years on the lees, then opened with friends.", "Three years on lees", "1510812431401-41d2bd2722f3"],
      ] },
    }),

  sig("solenne", "Solenne", "hotel", "Resort fly-through", "editorial", "zoom", ["#2b7a78", "#f4f7f6", "#122423"], ["playfair", "manrope"], "lg",
    ["services", "about", "faq", "contact"], "Cornwall", ["luxury hotel", "spa", "pool"],
    ["Slow days by the water", "A small coastal hotel with twenty rooms, an outdoor pool, a spa in the gardens and nowhere you need to be."],
    {
      orbit: { eyebrow: "Stay with us", heading: "Rooms, pool and gardens", text: "Every room looks out over the gardens or the sea.", tone: "muted", photos: [
        ["1566073771259-6a8506099945", "The lodge pool"], ["1571896349842-33c89424de2d", "Evening swim"], ["1551882547-ff40c63fe5fa", "Dusk on the terrace"], ["1520250497591-112f2f40a3f4", "The garden pool"], ["1582719478250-c89cae4dc85b", "Sea view room"], ["1590490360182-c33d57733427", "Garden suite"], ["1611892440504-42a792e24d32", "The loft"],
      ] },
      depth: { eyebrow: "Your weekend", heading: "Leave the world behind", text: "Two nights, breakfast, dinner on the terrace and an hour in the spa. Everything else is up to you.", photos: ["1507525428034-b723cf961d3e", "1501785888041-af3ef285b470", "1540555700478-4be289fbecef", "1600334089648-b0d9d3028eb2", "1509042239860-f550ce710b93", "1414235077428-338989a2e8c0"] },
    }),

  sig("onsen-house", "Onsen House", "beauty", "Spa ritual story", "soft", "gradient", ["#9b7b5c", "#f7f3ee", "#231b14"], ["cormorant", "dm-sans"], "lg",
    ["services", "pricing", "faq", "contact"], "Harrogate", ["spa", "massage", "facials", "day spa"],
    ["Ninety minutes that feel like a week away", "A quiet day spa inspired by Japanese bathhouses, with warm pools, deep massage and facials that actually work."],
    {
      story: { eyebrow: "The ritual", heading: "Scroll slowly", scenes: [
        ["Arrive.", "Warm towels, herbal tea and nowhere you need to be.", "00:00", "1540555700478-4be289fbecef"],
        ["Unwind.", "Heated basalt stones ease the knots out of tired shoulders.", "00:20", "1600334089648-b0d9d3028eb2"],
        ["Restore.", "Deep-tissue massage with warm oils, at your pace.", "00:45", "1544161515-4ab6ce6db874"],
        ["Glow.", "A finishing facial that leaves your skin bright and calm.", "01:15", "1570172619644-dfd03ed5d881"],
      ] },
    }),

  sig("cut-theory", "Cut Theory", "barber", "3D service stage", "bold", "image-bg", ["#e4b363", "#0e0e0e", "#efebe4"], ["space-grotesk", "inter"], "sm",
    ["services", "about", "faq", "contact"], "Glasgow", ["barber", "skin fades", "hot towel shave"],
    ["Sharp cuts, no rush", "Precision fades, scissor work and hot-towel shaves from barbers who take their time over every detail."],
    {
      showcase: { eyebrow: "The services", heading: "Choose your cut", variant: "stage", items: [
        ["Skin fade", "45 min", "Clean, sharp and blended down to the skin, finished with a razor line-up.", "1599351431202-1e0f0137899a", "#1b1b1b"],
        ["Scissor cut", "40 min", "Classic scissor work for longer styles, washed and styled.", "1622286342621-4bd786c2447c", "#5a4632"],
        ["Hot towel shave", "30 min", "Hot towels, a cut-throat razor and a cold finish.", "1503951914875-452162b0f3f1", "#2f3a40"],
        ["Beard sculpt", "20 min", "Shaped, lined and conditioned, with oil to finish.", "1621605815971-fbc98d665033", "#8a6a3d"],
      ] },
    }),

  sig("halo-hair", "Halo Hair Studio", "hair", "Fashion carousel", "editorial", "zoom", ["#8c4f5e", "#faf6f4", "#241619"], ["syne", "manrope"], "none",
    ["services", "pricing", "portfolio", "contact"], "Leeds", ["hair salon", "colour specialist", "balayage"],
    ["Colour you'll want to show off", "Lived-in blondes, glossy brunettes and precision cuts from a team that loves colour as much as you do."],
    {
      orbit: { eyebrow: "Recent work", heading: "Fresh from the chair", text: "Book a free consultation and we'll plan your colour together.", photos: [
        ["1633681926022-84c23e8cb2d6", "The studio"], ["1560066984-138dadb4c035", "Styling floor"], ["1600948836101-f9ffda59d250", "Colour bar"], ["1521590832167-7bcbfaa6381f", "Wash lounge"], ["1562322140-8baeececf3df", "Cut and finish"], ["1595476108010-b4d1f102b1b1", "Toning"], ["1580618672591-eb180b1a973f", "Blow-dry"], ["1559599101-f09722fb4948", "The team"],
      ] },
    }),

  sig("forge-athletics", "Forge Athletics", "fitness", "Training block story", "bold", "zoom", ["#ff5a1f", "#0c0c0d", "#f2f0ed"], ["syne", "inter"], "sm",
    ["services", "pricing", "about", "faq", "contact"], "Sheffield", ["strength gym", "coaching", "classes"],
    ["Stronger every single week", "Coached strength and conditioning in small groups, with a programme that changes as you do."],
    {
      story: { eyebrow: "One session", heading: "What an hour here looks like", scenes: [
        ["Prime.", "Mobility and activation to get every joint ready to work.", "00:00 · warm-up", "1594737625785-a6cbdabd333c"],
        ["Lift.", "Heavy compound lifts, coached rep by rep.", "00:15 · strength", "1517836357463-d25dfeac3438"],
        ["Push.", "A short, sharp finisher that leaves nothing in the tank.", "00:40 · conditioning", "1571019614242-c5c5dee9f50b"],
        ["Recover.", "Stretch, breathe and log your numbers.", "00:55 · cool-down", "1571019613454-1cb2f99b2d8b"],
      ] },
      showcase: { eyebrow: "Programmes", heading: "Find your format", variant: "stage", items: [
        ["Strength", "5 × 5", "Build a base on squats, presses and pulls.", "1549060279-7e168fcee0c2", "#1a1a1a"],
        ["Hybrid", "Mixed", "Strength and engine work, for athletes who want both.", "1583454110551-21f2fa2afe61", "#ff5a1f"],
        ["Engine", "Zone 2", "Conditioning that builds a bigger, fitter heart.", "1517963879433-6ad2b056d712", "#2d3b45"],
      ] },
    }),

  sig("dawn-yoga", "Dawn Yoga", "yoga", "Sunrise flow story", "soft", "zoom", ["#c0703f", "#fbf6f1", "#2a1a10"], ["fraunces", "outfit"], "lg",
    ["services", "pricing", "contact"], "Brighton", ["yoga", "sunrise classes", "meditation"],
    ["Start the day by the sea", "Sunrise yoga and slow evening flows in a light-filled studio, two minutes from the beach."],
    {
      story: { eyebrow: "Morning practice", heading: "Breathe in, scroll on", scenes: [
        ["Arrive.", "Leave your phone in the cubby and roll out your mat.", "06:30", "1506126613408-eca07ce68773"],
        ["Breathe.", "Ten slow minutes to settle the mind before you move.", "06:40", "1544367567-0f2fcb009e0b"],
        ["Flow.", "A steady vinyasa that warms every muscle.", "06:50", "1575052814086-f385e2e2ad1b"],
        ["Rest.", "Savasana, stillness and a cup of tea before work.", "07:25", "1593810450967-f9c42742e326"],
      ] },
      depth: { eyebrow: "Classes", heading: "There's a class for every body", text: "Twenty classes a week, from gentle and restorative to strong and sweaty.", photos: ["1588286840104-8957b019727f", "1518611012118-696072aa579a", "1599901860904-17e6ed7083a0", "1552196563-55cd4e45efb3", "1599058917212-d750089bc07e"] },
    }),

  sig("clarity-dental", "Clarity Dental", "dental", "Clean clinical story", "soft", "gradient", ["#0e8a9a", "#f4fafb", "#0f2227"], ["plus-jakarta", "inter"], "lg",
    ["services", "pricing", "about", "faq", "contact"], "Oxford", ["dentist", "invisalign", "cosmetic dentistry"],
    ["A dentist you might actually look forward to", "Modern, gentle dental care for the whole family, with clear prices and a team that explains everything as they go."],
    {
      story: { eyebrow: "Your visit", heading: "What happens when you come in", scenes: [
        ["Welcome.", "A calm waiting room, no rush and plenty of time for questions.", "Step 01", "1629909613654-28e377c37b09"],
        ["Check.", "Digital scans and a thorough check-up, explained on screen.", "Step 02", "1588776814546-1ffcf47267a5"],
        ["Care.", "Gentle treatment with numbing that actually works.", "Step 03", "1606811971618-4486d14f3f99"],
        ["Smile.", "Whitening, aligners and bonding when you want a little extra.", "Step 04", "1609840114035-3c981b782dfe"],
      ] },
    }),

  sig("atelier-nord", "Atelier Nord", "interiors", "Architecture story", "editorial", "zoom", ["#a06b46", "#f5f2ed", "#1b1612"], ["syne", "inter"], "none",
    ["portfolio", "services", "about", "contact"], "Edinburgh", ["architects", "interior design", "renovation"],
    ["Homes shaped around how you live", "An architecture and interiors studio designing calm, light-filled homes, from first sketch to the last cushion."],
    {
      story: { eyebrow: "Our process", heading: "From a line on paper to a home", scenes: [
        ["Drawn.", "We start with how you live, then sketch until it feels right.", "Phase 01 · design", "1503387762-592deb58ef4e"],
        ["Built.", "Trusted builders, weekly site visits and no surprises.", "Phase 02 · build", "1513467535987-fd81bc7d62f8"],
        ["Finished.", "Joinery, light and texture, chosen down to the door handles.", "Phase 03 · detail", "1524758631624-e2822e304c36"],
        ["Lived in.", "A home that feels settled from the day you move in.", "Phase 04 · handover", "1618221195710-dd6b41faaea6"],
      ] },
      orbit: { eyebrow: "Selected work", heading: "Recent homes", text: "", tone: "muted", photos: [
        ["1600210492486-724fe5c67fb0", "Coach house"], ["1615529182904-14819c35db37", "Garden flat"], ["1616486338812-3dadae4b4ace", "Loft living"], ["1493809842364-78817add7ffb", "Townhouse"], ["1586023492125-27b2c045efd7", "Reading corner"], ["1502672260266-1c1ef2d93688", "Plant room"], ["1522708323590-d24dbb6b0267", "Open plan"], ["1484154218962-a197022b5858", "Kitchen"],
      ] },
    }),

  sig("altitude-homes", "Altitude Homes", "property", "Luxury property showcase", "bold", "gradient", ["#c9a66b", "#0d0f12", "#eeeae3"], ["syne", "manrope"], "none",
    ["services", "about", "contact"], "Surrey", ["luxury homes", "new builds", "estate agents"],
    ["Exceptional homes, beautifully sold", "A boutique agency for contemporary and architect-designed homes across Surrey and the South Downs."],
    {
      showcase: { eyebrow: "Featured homes", heading: "Now available", variant: "word", items: [
        ["Pavilion", "5 bed · pool", "Glass, oak and a pool that runs the length of the garden.", "1580587771525-78b9dba3b914", "#1d2b33"],
        ["Glasshouse", "4 bed · views", "Floor-to-ceiling glass and views across the valley.", "1600596542815-ffad4c1539a9", "#d8d2c6"],
        ["Timber Lodge", "6 bed · woodland", "A woodland home with vaulted ceilings and a wraparound deck.", "1568605114967-8130f3a36994", "#2e3a2c"],
      ] },
      depth: { eyebrow: "Viewings", heading: "Walk through before you visit", text: "Every home comes with a full video tour, floor plans and an honest view on price.", tone: "dark", photos: ["1600585154340-be6161a56a0c", "1570129477492-45c003edd2be", "1600566753190-17f0baa2a6c3", "1512917774080-9991f1c4c750", "1600607687939-ce8a6c25118c", "1564013799919-ab600027ffc6"] },
    }),

  sig("wild-stem", "Wild Stem", "florist", "Petal colour stage", "soft", "image-bg", ["#c2456b", "#fff7f8", "#2a121b"], ["playfair", "dm-sans"], "lg",
    ["services", "pricing", "contact"], "Bath", ["florist", "flower delivery", "wedding flowers"],
    ["Flowers picked like you picked them yourself", "Loose, seasonal bouquets and wedding flowers from a small Bath studio, delivered by hand the same day."],
    {
      showcase: { eyebrow: "In season", heading: "This week's flowers", variant: "word", items: [
        ["Tulips", "Spring", "Bright, bending and gone too soon. Make the most of them.", "1561181286-d3fee7d55364", "#e8506f"],
        ["Sunflowers", "Summer", "Big, bold heads that light up any kitchen table.", "1455659817273-f96807779a8a", "#f2b632"],
        ["Peonies", "Early summer", "Blowsy, scented and the bridal favourite every year.", "1563241527-3004b7be0ffd", "#f4d6d8"],
        ["Lilies", "All year", "Tall, elegant and long-lasting in a cool room.", "1525310072745-f49212b5ac6d", "#4e6b4f"],
      ] },
      orbit: { eyebrow: "Weddings", heading: "Flowers for the big day", text: "From a single bouquet to a whole marquee.", tone: "muted", photos: [
        ["1469371670807-013ccf25f16a", "Ceremony aisle"], ["1464366400600-7168b8af9bc3", "Marquee tables"], ["1511795409834-ef04bbd61622", "Long table"], ["1515934751635-c81c6bc9a2d8", "Bridal posy"], ["1487070183336-b863922373d4", "The studio"], ["1567696153798-9111f9cd3d0d", "Wrapped to go"],
      ] },
    }),

  sig("ever-after-co", "Ever After Co.", "events", "Wedding day story", "editorial", "zoom", ["#a8806a", "#faf7f3", "#2a1f19"], ["cormorant", "manrope"], "none",
    ["services", "portfolio", "about", "faq", "contact"], "Cotswolds", ["wedding planner", "luxury weddings"],
    ["Your wedding, beautifully looked after", "Full planning and design for couples who want a day that feels personal, relaxed and quietly spectacular."],
    {
      story: { eyebrow: "The day", heading: "Scroll through a wedding", scenes: [
        ["The rings.", "Months of planning, all leading to this quiet moment.", "2:00 pm", "1465495976277-4387d4b0b4c6"],
        ["The aisle.", "Flowers, music and every guest in their seat on time.", "2:30 pm", "1469371670807-013ccf25f16a"],
        ["The table.", "A long feast under the lights with the people you love.", "6:00 pm", "1511795409834-ef04bbd61622"],
        ["The night.", "Sparklers, dancing and not a single thing to worry about.", "10:00 pm", "1519741497674-611481863552"],
      ] },
    }),

  sig("silver-hour", "Silver Hour", "photographer", "Lens stage and fly-through", "bold", "gradient", ["#9fb4c7", "#0b0d10", "#e9edf1"], ["space-grotesk", "inter"], "sm",
    ["portfolio", "pricing", "about", "contact"], "Lake District", ["landscape photographer", "weddings", "adventure"],
    ["Photographs that feel like being there", "Landscape, adventure and wedding photography from the Lakes and beyond, shot in the best light of the day."],
    {
      depth: { eyebrow: "Portfolio", heading: "Fly through the archive", text: "Ten years of mountains, coastlines and the people who love them.", tone: "dark", photos: ["1500530855697-b586d89ba3ee", "1470071459604-3b5ec3a7fe05", "1476514525535-07fb3b4ae5f1", "1464822759023-fed622ff2c3b", "1469854523086-cc02fe5d8800", "1493863641943-9b68992a8d07", "1542038784456-1ea8e935640e"] },
      showcase: { eyebrow: "The kit", heading: "What's in the bag", variant: "stage", items: [
        ["Wide", "24 mm", "For big skies and bigger mountains.", "1516035069371-29a1b244cc32", "#14181d"],
        ["Classic", "35 mm", "The everyday storyteller, close to how we see.", "1452587925148-ce544e77e70d", "#7c6a55"],
        ["Portrait", "85 mm", "Soft backgrounds and honest faces.", "1554048612-b6a482bc67e5", "#c7d2dc"],
      ] },
      order: ["depth", "showcase"],
    }),

  sig("vector-app", "Vector", "tech", "Product launch stage", "bold", "gradient", ["#7c5cff", "#0a0a12", "#eceaf7"], ["plus-jakarta", "inter"], "lg",
    ["services", "pricing", "faq", "contact"], "Remote", ["saas", "analytics", "product launch"],
    ["Your whole business in one clear view", "Vector pulls sales, marketing and support into one live dashboard, so every team knows what's working."],
    {
      showcase: { eyebrow: "How it works", heading: "Four steps to clarity", variant: "stage", items: [
        ["Connect", "01", "Link your tools in a couple of clicks. No engineers needed.", "1460925895917-afdab827c52f", "#151228"],
        ["Build", "02", "Drag in the numbers that matter and arrange your dashboard.", "1498050108023-c5249f4df085", "#3d2fa3"],
        ["Share", "03", "Send live views to your team, clients or board.", "1517694712202-14dd9538aa97", "#d9d4ff"],
        ["Decide", "04", "Spot trends early and act before they become problems.", "1488590528505-98d2b5aba04b", "#0d2b2a"],
      ] },
      depth: { eyebrow: "Built for teams", heading: "Made for people who move fast", text: "Startups, agencies and growing companies use Vector to stay on the same page.", tone: "dark", photos: ["1551434678-e076c223a692", "1556761175-b413da4baf72", "1504384308090-c894fdcc538d", "1522071820081-009f0129c71c", "1519389950473-47ba0277781c", "1552581234-26160f608093"] },
    }),

  sig("kinetic-studio", "Kinetic Studio", "agency", "Creative carousel", "editorial", "zoom", ["#ff4f2e", "#f3f0ea", "#141414"], ["syne", "dm-sans"], "none",
    ["services", "portfolio", "about", "contact"], "London", ["creative agency", "branding", "motion"],
    ["Brands that move people", "An independent studio for identity, websites and motion, made for companies with something to say."],
    {
      showcase: { eyebrow: "What we make", heading: "Our disciplines", variant: "word", items: [
        ["Brand", "Identity", "Names, logos and systems that hold together everywhere.", "1561070791-2526d30994b5", "#ff4f2e"],
        ["Web", "Digital", "Fast, beautiful websites that people enjoy using.", "1572044162444-ad60f128bdea", "#141414"],
        ["Motion", "Film", "Animation and film that gives your brand a heartbeat.", "1586717791821-3f44a563fa4c", "#2c4bff"],
        ["Print", "Craft", "Packaging, books and posters, made to be held.", "1460661419201-fd4cecdf8a8b", "#f1d9b5"],
      ] },
      orbit: { eyebrow: "Selected projects", heading: "Recent work", text: "", tone: "dark", photos: [
        ["1531403009284-440f080d1e12", "Workshop"], ["1558655146-9f40138edfeb", "Product design"], ["1497032628192-86f99bcd76bc", "Studio desk"], ["1600132806370-bf17e65e942f", "Interface"], ["1513364776144-60967b0f800f", "Paint study"], ["1547891654-e66ed7ebb968", "Mural"],
      ] },
    }),

  sig("aurum", "Aurum", "jewellery", "Luxe 3D jewellery", "editorial", "gradient", ["#d4af37", "#0b0a09", "#f1ebe0"], ["cormorant", "manrope"], "none",
    ["services", "about", "testimonials", "faq", "contact"], "Hatton Garden", ["fine jewellery", "engagement rings", "bespoke"],
    ["Made to be worn for a lifetime", "Fine jewellery and bespoke engagement rings, designed with you and handmade in our Hatton Garden workshop."],
    {
      showcase: { eyebrow: "Collections", heading: "Find your piece", variant: "word", items: [
        ["Solitaire", "Engagement", "A single brilliant stone, set to catch the light from every side.", "1605100804763-247f67b3557e", "#141210"],
        ["Pearl", "Classic", "Lustrous freshwater pearls, hand-knotted on silk.", "1515562141207-7a88fb7ce338", "#e9e3da"],
        ["Chain", "Everyday", "Heavy gold links that only get better with wear.", "1602173574767-37ac01994b2a", "#b78a3d"],
        ["Sapphire", "Heirloom", "Deep blue stones in a vintage-inspired setting.", "1535632066927-ab7c9ab60908", "#13294b"],
      ] },
      orbit: { eyebrow: "The workshop", heading: "Handmade in London", text: "", tone: "dark", photos: [
        ["1573408301185-9146fe634ad0", "Diamond line"], ["1599643478518-a784e5dc4c8f", "Pendant"], ["1611591437281-460bfbe1220a", "Rose gold"], ["1617038220319-276d3cfab638", "Pearl drop"],
      ] },
    }),

  sig("obsidian-detailing", "Obsidian Detailing", "detailing", "Showroom story", "bold", "zoom", ["#3fb8ff", "#08090b", "#e8eef2"], ["space-grotesk", "inter"], "md",
    ["services", "pricing", "faq", "contact"], "Surrey", ["ceramic coating", "paint correction", "detailing"],
    ["Better than the day it left the showroom", "Paint correction, ceramic coatings and protection film in a heated studio, for cars that deserve more than a car wash."],
    {
      story: { eyebrow: "The process", heading: "Scroll to bring it back", scenes: [
        ["Foamed.", "Snow foam lifts the dirt before a mitt ever touches the paint.", "Stage 01 · wash", "1520340356584-f9917d1eea6f"],
        ["Washed.", "Two buckets, soft mitts and a careful hand.", "Stage 02 · decontaminate", "1607860108855-64acf2078ed9"],
        ["Corrected.", "Swirls and scratches polished out, panel by panel.", "Stage 03 · correct", "1494976388531-d1058494cdd8"],
        ["Protected.", "A ceramic coating that keeps the gloss for years.", "Stage 04 · coat", "1503376780353-7e6692767b70"],
      ] },
      orbit: { eyebrow: "Recent cars", heading: "Fresh out of the studio", text: "", tone: "dark", photos: [
        ["1601362840469-51e4d8d58785", "Grand tourer"], ["1580273916550-e323be2ae537", "Coupé"], ["1492144534655-ae79c964c9d7", "Night finish"], ["1449965408869-eaa3f722e40d", "Interior detail"], ["1486262715619-67b85e0b08d3", "Engine bay"], ["1530046339160-ce3e530c7d2f", "The studio"],
      ] },
    }),

  sig("far-horizons", "Far Horizons", "tours", "Journey story", "editorial", "zoom", ["#e07a3f", "#f7f4ef", "#1a1714"], ["fraunces", "manrope"], "md",
    ["services", "about", "faq", "contact"], "Edinburgh", ["small group tours", "adventure travel"],
    ["Wild places, small groups, unforgettable days", "Guided small-group journeys to lakes, mountains and coastlines, planned by people who've walked every step."],
    {
      story: { eyebrow: "Our journeys", heading: "Scroll to start your trip", scenes: [
        ["Lakes.", "Glassy water, wooden boats and mornings so quiet you can hear the oars.", "Day 01", "1501785888041-af3ef285b470"],
        ["Peaks.", "Ridgelines and summit views earned on foot.", "Day 03", "1464822759023-fed622ff2c3b"],
        ["Desert.", "Red rock canyons and endless roads under huge skies.", "Day 05", "1469854523086-cc02fe5d8800"],
        ["Coast.", "Soft sand, warm water and a long, slow last evening.", "Day 07", "1507525428034-b723cf961d3e"],
      ] },
      depth: { eyebrow: "Where next", heading: "Your next adventure starts here", text: "Groups of twelve or fewer, local guides and everything taken care of.", photos: ["1476514525535-07fb3b4ae5f1", "1530789253388-582c481c54b0", "1488646953014-85cb44e25828", "1500530855697-b586d89ba3ee", "1470071459604-3b5ec3a7fe05"] },
    }),

  sig("neon-hall", "Neon Hall", "venue", "Live music fly-through", "bold", "gradient", ["#ff2e93", "#09070d", "#f4eef5"], ["syne", "inter"], "md",
    ["services", "portfolio", "faq", "contact"], "Glasgow", ["music venue", "club nights", "private hire"],
    ["Loud nights in a legendary room", "A 900-capacity music venue hosting live bands, club nights and private parties, five nights a week."],
    {
      depth: { eyebrow: "What's on", heading: "Get lost in the night", text: "Live music Thursday to Saturday, club nights till late and the room available for private hire.", tone: "dark", photos: ["1493225457124-a3eb161ffa5f", "1501386761578-eac5c94b800a", "1514320291840-2e0a9bf2a9ae", "1438232992991-995b7058bbb3", "1572116469696-31de0f17cc34"] },
      showcase: { eyebrow: "The rooms", heading: "Three spaces, one building", variant: "word", items: [
        ["Main Hall", "900 standing", "A sprung floor, a huge rig and sightlines from everywhere.", "1516450360452-9312f5e86fc7", "#2a0a2e"],
        ["The Club", "300 standing", "A low-ceilinged basement made for long DJ sets.", "1470225620780-dba8ba36b745", "#ff2e93"],
        ["Studio", "60 seated", "An intimate room for acoustic shows and launches.", "1511379938547-c1f69419868d", "#1d2a36"],
      ] },
      order: ["depth", "showcase"],
    }),

  sig("verdant-gardens", "Verdant", "landscaping", "Garden growth story", "soft", "zoom", ["#3f7d4e", "#f5f8f2", "#142116"], ["fraunces", "dm-sans"], "lg",
    ["services", "portfolio", "about", "contact"], "Cotswolds", ["garden design", "landscaping", "planting"],
    ["Gardens that get better every year", "Garden design, build and planting for country homes, designed to feel settled from the very first season."],
    {
      story: { eyebrow: "How a garden grows", heading: "Scroll through a season", scenes: [
        ["Planned.", "A design shaped around your light, soil and the way you live.", "Winter · design", "1416879595882-3373a0480b5b"],
        ["Planted.", "Thousands of young plants set out by hand.", "Spring · planting", "1523348837708-15d4a09cfac2"],
        ["Grown.", "Beds fill out and the structure starts to show.", "Summer · growth", "1584479898061-15742e14f50d"],
        ["Enjoyed.", "A garden that feels like it has always been there.", "Year two · settled", "1585320806297-9794b3e4eeae"],
      ] },
      orbit: { eyebrow: "Recent gardens", heading: "Planted with care", text: "", tone: "muted", photos: [
        ["1557429287-b2e26467fc2b", "Cottage garden"], ["1591857177580-dc82b9ac4e1e", "Kitchen garden"], ["1598902108854-10e335adac99", "Woodland walk"], ["1617576683096-00fc8eecb3af", "Clipped yew"], ["1558904541-efa843a96f01", "Lawn and meadow"], ["1592150621744-aca64f48394a", "Glasshouse"],
      ] },
    }),

  sig("night-owl-books", "Night Owl Books", "bookshop", "Bookshop fly-through", "editorial", "gradient", ["#c88b3a", "#0f0d0b", "#efe8dc"], ["libre-baskerville", "manrope"], "sm",
    ["services", "about", "contact"], "York", ["bookshop", "late opening", "author events"],
    ["A bookshop that stays open late", "New and secondhand books, a little wine bar and author evenings every Thursday, open until ten."],
    {
      depth: { eyebrow: "Wander in", heading: "Lose an evening between the shelves", text: "Three floors of books, comfy chairs and someone always happy to recommend the next one.", tone: "dark", photos: ["1507842217343-583bb7270b66", "1481627834876-b7833e8f5570", "1524995997946-a1c2e315a42f", "1512820790803-83ca734da794", "1503676260728-1c00da094a0b", "1427504494785-3a9ca7044f45"] },
    }),

  sig("good-boy-club", "Good Boy Club", "pets", "Playful colour stage", "bold", "image-bg", ["#ff7a1a", "#fff8f1", "#24160b"], ["bricolage", "dm-sans"], "lg",
    ["services", "pricing", "faq", "contact"], "Bristol", ["dog day care", "dog walking", "grooming"],
    ["The best day of your dog's week", "Day care, adventure walks and gentle grooming for happy, tired, well-loved dogs across Bristol."],
    {
      showcase: { eyebrow: "What we do", heading: "Pick their perfect day", variant: "word", items: [
        ["Walks", "Small groups", "Off-lead adventures in fields and woods, six dogs at most.", "1548199973-03cce0bbc87b", "#ff7a1a"],
        ["Day care", "8am to 6pm", "Play, naps and plenty of fuss while you're at work.", "1587300003388-59208cc962cb", "#2f6fdb"],
        ["Grooming", "Gentle", "Calm, unhurried grooming for nervous and senior dogs too.", "1516734212186-a967f81ad0d7", "#f6d9a8"],
        ["Cuddles", "Unlimited", "Included with everything, for every dog, every visit.", "1628009368231-7bb7cfcb0def", "#3f2a1d"],
      ] },
    }),

  sig("common-ground", "Common Ground", "charity", "Impact story", "editorial", "zoom", ["#e2573b", "#f7f4ee", "#1c1714"], ["fraunces", "inter"], "sm",
    ["services", "about", "faq", "contact"], "Manchester", ["charity", "community", "volunteering"],
    ["Nobody should face hard times alone", "A community charity offering hot meals, advice and friendship to families across Manchester, every day of the year."],
    {
      story: { eyebrow: "How we help", heading: "What one donation does", scenes: [
        ["Listen.", "Every visit starts with a cup of tea and a proper conversation.", "Day one", "1532629345422-7515f3d16bb6"],
        ["Feed.", "Hot meals and food parcels for families who need them.", "Every day", "1529156069898-49953e39b3ac"],
        ["Support.", "Advice on money, housing and work from people who care.", "Every week", "1488521787991-ed7bbaae773c"],
        ["Belong.", "A community that's still there long after the crisis passes.", "For good", "1469571486292-0ba58a3f068b"],
      ] },
    }),

  sig("pitchside", "Pitchside FC", "sportsclub", "Match day story", "bold", "zoom", ["#16a34a", "#0b110d", "#ecf3ee"], ["syne", "inter"], "md",
    ["services", "about", "faq", "contact"], "Leeds", ["football club", "juniors", "adult teams"],
    ["Everyone plays. Everyone belongs.", "A community football club with junior, women's and men's teams, training every week and matches every weekend."],
    {
      story: { eyebrow: "Match day", heading: "Scroll to kick off", scenes: [
        ["Train.", "Tuesday and Thursday sessions for every age and ability.", "Tues · Thurs", "1461896836934-ffe607ba8211"],
        ["Play.", "League and friendly matches every weekend.", "Saturday · 10am", "1574629810360-7efbbe195018"],
        ["Score.", "The moments everyone talks about for weeks.", "90 minutes", "1517466787929-bc90951d0974"],
        ["Celebrate.", "Win or lose, the clubhouse is open after every game.", "Full time", "1546519638-68e109498ffc"],
      ] },
    }),

  sig("needle-and-night", "Needle & Night", "tattoo", "Dark 3D portfolio", "editorial", "gradient", ["#c43a3a", "#0b0909", "#efe8e6"], ["syne", "manrope"], "none",
    ["portfolio", "faq", "contact"], "Brighton", ["tattoo studio", "fine line", "blackwork"],
    ["Permanent art, made with care", "Custom fine line, blackwork and colour tattoos by appointment, in a calm private studio."],
    {
      showcase: { eyebrow: "Styles", heading: "Find your style", variant: "word", items: [
        ["Fine line", "Delicate", "Thin, precise lines for botanicals, script and small pieces.", "1611501275019-9b5cda994e8d", "#1a1414"],
        ["Blackwork", "Bold", "Solid black, ornamental and illustrative work that lasts.", "1598371839696-5c5bb00bdc28", "#5a1f1f"],
        ["Colour", "Vivid", "Rich, saturated colour packed in to stay bright.", "1565058379802-bbe93b2f703a", "#c43a3a"],
      ] },
    }),

  sig("gallery-nine", "Gallery Nine", "artist", "Gallery carousel", "editorial", "zoom", ["#1f1f1f", "#f4f1ea", "#151515"], ["cormorant", "inter"], "none",
    ["services", "about", "contact"], "St Ives", ["art gallery", "painter", "exhibitions"],
    ["New work, in a room full of light", "A small seaside gallery showing painting, print and sculpture from artists living and working in Cornwall."],
    {
      orbit: { eyebrow: "Now showing", heading: "The current exhibition", text: "Open Wednesday to Sunday, 10am to 5pm. Free entry.", photos: [
        ["1579783902614-a3fb3927b6a5", "Still life with flowers"], ["1460661419201-fd4cecdf8a8b", "The palette"], ["1513364776144-60967b0f800f", "Colour study"], ["1547891654-e66ed7ebb968", "Portrait mural"], ["1524758631624-e2822e304c36", "Gallery room"], ["1487958449943-2429e8be8625", "Light and line"],
      ] },
      depth: { eyebrow: "Visit", heading: "Step into the gallery", text: "Talks, late openings and studio visits through the year.", photos: ["1511818966892-d7d671e672a2", "1600585154526-990dced4db0d", "1616486338812-3dadae4b4ace", "1497032628192-86f99bcd76bc", "1558655146-9f40138edfeb"] },
    }),

  sig("helio-solar", "Helio Solar", "solar", "Sunlight story", "bold", "zoom", ["#f59e0b", "#0d1110", "#eef2ee"], ["space-grotesk", "inter"], "md",
    ["services", "faq", "contact"], "Somerset", ["solar panels", "batteries", "renewables"],
    ["Power your home with sunlight", "Solar panels and home batteries designed around your roof and your bills, installed by a certified local team."],
    {
      story: { eyebrow: "How it works", heading: "Follow the sunlight", scenes: [
        ["Sunrise.", "Your panels start working from first light, even on cloudy days.", "06:00", "1613665813446-82a78c468a1d"],
        ["Capture.", "High-efficiency panels turn every hour of daylight into power.", "12:00", "1497440001374-f26997328c1b"],
        ["Store.", "A home battery saves what you don't use for the evening.", "17:00", "1509391366360-2e959784a276"],
        ["Save.", "Lower bills every month and a smaller footprint every year.", "All year", "1508514177221-188b1cf16e9d"],
      ] },
    }),

  sig("signal-studio-film", "Signal Films", "videographer", "Cinematic reel", "bold", "zoom", ["#f2c14e", "#0a0a0a", "#efece4"], ["syne", "manrope"], "none",
    ["portfolio", "services", "contact"], "Bristol", ["video production", "brand films", "documentary"],
    ["Every frame chosen, every cut earned", "Brand films, documentaries and campaigns from a small crew who care about every frame."],
    {
      story: { eyebrow: "How we work", heading: "From idea to premiere", scenes: [
        ["Imagine.", "Workshops and treatments to find the story worth telling.", "Pre-production", "1533488765986-dfa2a9939acd"],
        ["Shoot.", "A small, nimble crew on location wherever it takes us.", "Production", "1492691527719-9d1e07e534b4"],
        ["Cut.", "Edit, grade and sound mix until it sings.", "Post-production", "1574717024653-61fd2cf4d44d"],
      ] },
    }),
];
