/**
 * Business ideas for the free ideas generator. Hand-written and kept general: no earnings
 * figures or made-up statistics. Start-up cost is a rough guide only (low, medium, high).
 * Some ideas need qualifications, insurance, licences or registration; the notes say so.
 */

export type IdeaBudget = "low" | "medium" | "high";
export type IdeaWhere = "home" | "online" | "local" | "mobile";
export type IdeaInterest = "food" | "creative" | "care" | "home" | "tech" | "wellbeing" | "teaching" | "events" | "retail" | "outdoors";

export type Idea = {
  id: string;
  title: string;
  interest: IdeaInterest;
  budget: IdeaBudget;
  where: IdeaWhere[];
  sideHustle: boolean;
  what: string;
  steps: [string, string, string];
  site: string;
  note?: string;
};

export const IDEA_INTERESTS: { id: IdeaInterest; label: string }[] = [
  { id: "food", label: "Food and drink" },
  { id: "creative", label: "Creative" },
  { id: "care", label: "People and pets" },
  { id: "home", label: "Home and trades" },
  { id: "tech", label: "Tech and online" },
  { id: "wellbeing", label: "Fitness and wellbeing" },
  { id: "teaching", label: "Teaching" },
  { id: "events", label: "Events" },
  { id: "retail", label: "Selling products" },
  { id: "outdoors", label: "Outdoors" },
];

export const BUDGET_LABEL: Record<IdeaBudget, string> = { low: "Low start-up cost", medium: "Medium start-up cost", high: "Higher start-up cost" };
export const WHERE_LABEL: Record<IdeaWhere, string> = { home: "From home", online: "Online", local: "Local premises", mobile: "Go to customers" };

const i = (id: string, title: string, interest: IdeaInterest, budget: IdeaBudget, where: IdeaWhere[], sideHustle: boolean, what: string, steps: [string, string, string], site: string, note?: string): Idea =>
  ({ id, title, interest, budget, where, sideHustle, what, steps, site, note });

export const IDEAS: Idea[] = [
  i("home-bakery", "Home bakery and celebration cakes", "food", "low", ["home"], true, "Bake cakes, bread or treats to order for birthdays, weddings and local cafés.", ["Perfect three signature bakes and price them properly.", "Register as a food business with your local council.", "Take photos of everything you make and share them locally."], "A gallery of your bakes, flavours and prices, and an order request form.", "Food businesses must register with the local council before trading."),
  i("meal-prep", "Meal prep service", "food", "medium", ["home", "local"], false, "Cook healthy weekly meals for busy people, gym-goers or families.", ["Plan a short rotating menu.", "Check kitchen rules: home kitchens may need upgrades or a rented kitchen.", "Start with a small group of trial customers."], "This week's menu, how ordering and delivery work, and an order form.", "You'll need to register as a food business and follow food hygiene rules."),
  i("street-food", "Street food stall", "food", "high", ["mobile", "local"], false, "Sell one great dish at markets, festivals and events.", ["Choose one dish you can make fast and well.", "Price up equipment, a gazebo or van, and pitch fees.", "Apply for local markets and get a street trading licence."], "Where you'll be this week, your menu and booking for private events.", "Street trading usually needs a council licence as well as food registration."),
  i("coffee-cart", "Mobile coffee cart", "food", "high", ["mobile"], false, "Serve great coffee at events, offices, stations and weddings.", ["Learn the craft and find a good coffee supplier.", "Source a cart or converted vehicle.", "Pitch to venues, events and wedding planners."], "Event hire packages, where to find you, and an enquiry form."),
  i("private-chef", "Private chef or supper clubs", "food", "low", ["mobile"], true, "Cook in people's homes for dinner parties, or host ticketed supper clubs.", ["Design two or three tasting menus.", "Cook for friends to practise and gather honest feedback.", "Take bookings for small events first."], "Sample menus, upcoming supper club dates and a booking form."),
  i("hot-sauce", "Small-batch sauces or preserves", "food", "medium", ["home", "online"], true, "Make chutneys, hot sauces, jams or spice mixes and sell them online and at markets.", ["Develop recipes and check shelf life.", "Get labelling right, including allergens.", "Sell at local markets and to farm shops."], "Your range with ingredients and allergens, and where to buy.", "Packaged food has labelling rules; check the Food Standards Agency guidance."),

  i("photography", "Photography", "creative", "medium", ["mobile"], true, "Photograph weddings, families, products, food or property.", ["Choose a niche you love.", "Build a portfolio with a few free or low-cost shoots.", "Ask every happy client for a review."], "A strong portfolio, packages and an enquiry form."),
  i("graphic-design", "Graphic design", "creative", "low", ["home", "online"], true, "Design logos, menus, flyers, packaging and social posts for local businesses.", ["Pick a style and a type of client.", "Make five sample projects for your portfolio.", "Offer a clear starter package."], "Portfolio, packages, process and a project enquiry form."),
  i("illustration", "Illustration and custom art", "creative", "low", ["home", "online"], true, "Draw pet portraits, house portraits, wedding stationery or book illustrations.", ["Choose a signature subject.", "Post your process online.", "Open commissions with a clear price list."], "Gallery, commission prices, waiting times and a commission form."),
  i("video", "Video production", "creative", "medium", ["mobile", "online"], false, "Make videos for weddings, local businesses, events or social media.", ["Get dependable kit and editing software.", "Make three short showcase videos.", "Offer social media packages to local businesses."], "Showreel, packages and an enquiry form."),
  i("copywriting", "Copywriting", "creative", "low", ["home", "online"], true, "Write websites, emails, product descriptions and adverts for businesses.", ["Write sample pieces for your target industry.", "Offer website copy packages.", "Ask clients for testimonials."], "Samples, services, prices and how you work."),
  i("music-lessons", "Music teaching", "teaching", "low", ["home", "mobile", "online"], true, "Teach an instrument or singing to children or adults.", ["Decide who you'll teach and at what levels.", "Set lesson lengths and prices.", "Offer a trial lesson."], "Lesson types, prices, availability and online booking.", "If you'll teach children, look into a DBS check."),

  i("dog-walking", "Dog walking", "care", "low", ["mobile"], true, "Walk dogs for busy owners, solo or in small groups.", ["Get pet business insurance.", "Learn canine first aid.", "Start with neighbours and local vets' noticeboards."], "Areas covered, prices, how first meetings work, and booking."),
  i("pet-sitting", "Pet sitting and home boarding", "care", "low", ["home", "mobile"], true, "Look after pets in their own home or yours while owners are away.", ["Check whether you need a licence for home boarding.", "Get insurance.", "Write a clear booking agreement."], "Services, prices, a meet-and-greet booking and reviews.", "Boarding dogs or cats at your home usually needs a council animal activity licence."),
  i("dog-grooming", "Dog grooming", "care", "medium", ["local", "mobile"], false, "Groom dogs from a salon, a home room or a mobile van.", ["Train with a recognised course.", "Set up a safe grooming space.", "Build a book of regular customers."], "Services by breed and size, prices and online booking."),
  i("cleaning", "Home cleaning", "home", "low", ["mobile"], true, "Clean homes weekly or fortnightly, or offer deep and end-of-tenancy cleans.", ["Decide what's included in each clean.", "Get public liability insurance.", "Start with a small area so travel time stays low."], "What's included, areas covered, prices and a quote form."),
  i("childminding", "Childminding", "care", "medium", ["home"], false, "Look after children in your own home.", ["Check the registration rules where you live.", "Complete first aid and safeguarding training.", "Get your home ready and insured."], "Your approach, a typical day, availability and an enquiry form.", "Childminders must register (in England, with Ofsted or a childminder agency)."),
  i("senior-help", "Companionship and help for older people", "care", "low", ["mobile"], true, "Offer company, shopping, lifts and help around the home.", ["Decide exactly what you will and won't do.", "Get a DBS check and insurance.", "Build trust through local groups."], "Services, how you keep people safe, prices and contact details.", "Personal care (washing, dressing, medication) is regulated; companionship usually isn't."),

  i("handyman", "Handyman service", "home", "medium", ["mobile"], false, "Do small jobs: shelves, flat-pack, repairs, doors, sealant and odd jobs.", ["List the jobs you'll do and those you won't.", "Get insurance and a reliable vehicle.", "Use clear, fixed prices for common jobs."], "Jobs you do, prices, areas and a quote request with photos."),
  i("decorating", "Painting and decorating", "home", "medium", ["mobile"], false, "Paint and decorate homes and small commercial spaces.", ["Gather quality tools and dust sheets.", "Photograph before and after every job.", "Ask for reviews straight away."], "Before-and-after gallery, reviews and a free quote form."),
  i("gardening", "Gardening and maintenance", "outdoors", "medium", ["mobile"], true, "Mow, prune, weed and tidy gardens on a regular schedule.", ["Get reliable equipment and transport.", "Offer regular visits as well as one-off tidies.", "Check if you need a waste carrier licence for green waste."], "Services, areas, seasonal offers and a quote form.", "Taking garden waste away usually needs a waste carrier registration."),
  i("window-cleaning", "Window cleaning", "home", "medium", ["mobile"], true, "Clean windows, gutters and conservatories on a regular round.", ["Choose pole-fed water or traditional kit.", "Build a round in a tight area.", "Offer gutter clearing as an extra."], "Areas, prices by house size and a sign-up form."),
  i("home-organising", "Home organising and decluttering", "home", "low", ["mobile"], true, "Help people sort, declutter and organise homes, wardrobes and offices.", ["Practise on friends' homes and photograph the results.", "Create clear packages by room.", "Partner with removal firms and estate agents."], "Before-and-after photos, packages and a booking form."),
  i("airbnb-host", "Holiday let management", "home", "medium", ["local"], false, "Manage holiday lets for owners: listings, cleaning, keys and guest messages.", ["Learn the local short-let rules.", "Build a reliable cleaning team.", "Start with one or two properties."], "Services for owners, how it works and an enquiry form.", "Short-term let rules vary by area; check your council's."),

  i("web-design", "Website design for local businesses", "tech", "low", ["home", "online"], true, "Build and look after websites for local businesses.", ["Choose an industry to specialise in.", "Build three example sites.", "Offer a monthly care plan as well as the build."], "Portfolio, packages, process and an enquiry form."),
  i("social-media", "Social media management", "tech", "low", ["home", "online"], true, "Plan, create and post content for small businesses.", ["Pick a niche (cafés, salons, trades).", "Create sample posts and a content plan.", "Offer a clear monthly package."], "Packages, examples, results you can show honestly and a contact form."),
  i("va", "Virtual assistant", "tech", "low", ["home", "online"], true, "Handle email, scheduling, admin and bookkeeping for busy business owners.", ["List the tasks you're strongest at.", "Set up secure ways to share passwords and files.", "Start with one or two clients."], "Services, hourly or package prices, and a discovery call booking."),
  i("it-support", "IT support and tech help", "tech", "low", ["mobile", "online"], true, "Set up and fix computers, Wi-Fi, phones and smart homes for homes and small offices.", ["Choose who you'll help: homes, older people or small offices.", "Set call-out and remote help prices.", "Get insurance."], "Services, prices, areas and a booking form."),
  i("phone-repair", "Phone and laptop repair", "tech", "medium", ["local", "mobile"], false, "Repair screens, batteries and ports for phones, tablets and laptops.", ["Train on the most common repairs.", "Find reliable parts suppliers.", "Offer a clear warranty."], "Repair price list, how drop-off works and a booking form."),
  i("app-saas", "Small software product", "tech", "medium", ["online"], true, "Build a simple tool that solves one problem for one type of business.", ["Talk to ten potential customers about their problem first.", "Build the smallest useful version.", "Charge from the start."], "A clear explanation, pricing, a demo and sign-up."),

  i("personal-training", "Personal training", "wellbeing", "low", ["mobile", "local", "online"], true, "Coach clients one-to-one or in small groups, in person or online.", ["Get a recognised qualification and insurance.", "Choose who you'll specialise in.", "Offer a free first session."], "Your approach, packages, client results with permission, and booking.", "Most gyms and insurers expect a recognised personal training qualification."),
  i("yoga-classes", "Yoga or Pilates classes", "wellbeing", "low", ["local", "online"], true, "Run classes in halls, parks, studios or online.", ["Complete teacher training.", "Book a regular hall slot.", "Offer an introductory class pass."], "Timetable, class types, prices and online booking."),
  i("massage", "Massage therapy", "wellbeing", "medium", ["local", "mobile"], false, "Offer sports, relaxation or pregnancy massage.", ["Train and get insured.", "Check local licensing for treatments.", "Decide on a room or mobile service."], "Treatments, prices, availability and booking.", "Some councils require a special treatment licence."),
  i("nutrition", "Nutrition coaching", "wellbeing", "low", ["online", "local"], true, "Help clients build healthier eating habits.", ["Get a recognised qualification.", "Learn which titles are protected (such as dietitian).", "Offer a clear coaching programme."], "Programmes, how it works, prices and booking.", "\"Dietitian\" is a protected title in the UK; only registered dietitians can use it."),
  i("beauty", "Nails, lashes or brows", "wellbeing", "medium", ["home", "local", "mobile"], true, "Offer beauty treatments from home, a salon chair or mobile.", ["Train with accredited courses.", "Get insurance and check licensing.", "Build a portfolio on social media."], "Treatments, prices, a gallery and online booking."),

  i("tutoring", "Tutoring", "teaching", "low", ["home", "mobile", "online"], true, "Tutor school subjects, exams or languages.", ["Choose subjects and levels.", "Get a DBS check if teaching children.", "Offer a free first session."], "Subjects, approach, prices and booking."),
  i("language-teaching", "Language teaching", "teaching", "low", ["online", "local"], true, "Teach a language to adults or children, one-to-one or in groups.", ["Choose levels and a method.", "Create a short course outline.", "Offer a trial lesson."], "Courses, levels, timetable and booking."),
  i("workshops", "Craft workshops", "teaching", "medium", ["local"], true, "Teach pottery, candle making, floristry, sewing or painting in small groups.", ["Pick a craft you know well.", "Price materials per person.", "Find a venue and run a trial session."], "Upcoming workshops, what's included, private parties and booking."),
  i("driving-instructor", "Driving instructor", "teaching", "high", ["mobile"], false, "Teach people to drive.", ["Qualify as an approved driving instructor.", "Get a dual-control car.", "Build a local reputation."], "Prices, packages, areas covered and lesson booking.", "You must qualify as an Approved Driving Instructor (ADI) to charge for lessons."),

  i("event-planning", "Event and party planning", "events", "low", ["mobile"], true, "Plan birthdays, weddings and corporate events.", ["Choose a type of event.", "Build a list of reliable suppliers.", "Plan a few events at cost to build a portfolio."], "Services, packages, a gallery and an enquiry form."),
  i("dj", "DJ or live music", "events", "medium", ["mobile"], true, "Play at weddings, parties and corporate events.", ["Get reliable equipment and insurance.", "Record a demo mix or video.", "Partner with local venues."], "Packages, videos, availability and booking enquiries."),
  i("balloons", "Balloon and event decoration", "events", "medium", ["mobile"], true, "Style parties and events with balloons, backdrops and props.", ["Practise a few signature designs.", "Price materials and set-up time.", "Photograph every set-up."], "Gallery, packages and a booking form."),
  i("photo-booth", "Photo booth hire", "events", "high", ["mobile"], false, "Hire out a photo booth with props for weddings and parties.", ["Choose a booth and printer.", "Design prop packs and templates.", "Partner with venues and planners."], "Packages, examples and an availability check."),

  i("handmade", "Handmade products", "retail", "low", ["home", "online"], true, "Make and sell candles, soap, jewellery, ceramics or prints.", ["Choose a product you can make consistently.", "Price for materials, time and profit.", "Sell at markets and online."], "Product catalogue, your story, and how to order or where to buy.", "Products like candles and cosmetics have safety rules; check them first."),
  i("vintage", "Vintage and second-hand reselling", "retail", "low", ["online", "home"], true, "Source and resell vintage clothes, furniture or collectables.", ["Choose a niche you know.", "Learn to spot good stock.", "Take great photos."], "New arrivals, how to buy and your story."),
  i("plants", "Plant shop or plant care", "retail", "medium", ["local", "online"], true, "Sell houseplants, or offer plant care for offices.", ["Find growers or wholesalers.", "Learn care and pests.", "Start with markets or pop-ups."], "Plants available, care tips and how to order."),
  i("print-on-demand", "Designs on demand", "retail", "low", ["online"], true, "Sell your designs on T-shirts, mugs and prints made to order.", ["Create a design collection for one audience.", "Choose a print partner.", "Promote through social media."], "Collections, your story and links to buy."),
  i("subscription-box", "Subscription box", "retail", "medium", ["online", "home"], false, "Send a monthly box: snacks, crafts, books or treats.", ["Choose a theme and audience.", "Work out costs including postage.", "Start a waiting list before buying stock."], "What's in the box, plans and a sign-up form."),

  i("tours", "Walking tours", "outdoors", "low", ["local"], true, "Run guided walks: history, food, ghost or nature tours.", ["Research and plan a route.", "Run free trial tours for feedback.", "Get public liability insurance."], "Tours, times, prices and booking."),
  i("bike-repair", "Mobile bike repair", "outdoors", "medium", ["mobile"], true, "Service and repair bikes at people's homes or workplaces.", ["Train in bike maintenance.", "Kit out a van or cargo bike.", "Offer workplace service days."], "Services, prices, areas and booking."),
  i("forest-school", "Outdoor activities for children", "outdoors", "medium", ["local"], false, "Run outdoor play, forest school or holiday clubs.", ["Get relevant training and first aid.", "Find land and permission.", "Get DBS checks and insurance."], "Sessions, what children do, safety and booking.", "Working with children needs safeguarding checks and the right insurance."),
  i("car-valeting", "Mobile car valeting", "outdoors", "medium", ["mobile"], true, "Clean and detail cars at customers' homes or workplaces.", ["Get equipment and water-saving kit.", "Set clear packages.", "Offer regular cleans for businesses."], "Packages, prices, before-and-after photos and booking."),
  i("allotment-produce", "Flowers or produce grower", "outdoors", "medium", ["local"], true, "Grow and sell cut flowers, veg or eggs locally.", ["Start small and learn what grows well.", "Sell at the gate, markets or to florists.", "Offer a seasonal subscription."], "What's in season, how to order and collection times."),
];

export function filterIdeas(o: { interests?: IdeaInterest[]; budget?: IdeaBudget | ""; where?: IdeaWhere | ""; sideHustle?: boolean }) {
  const order: IdeaBudget[] = ["low", "medium", "high"];
  return IDEAS.filter((x) =>
    (!o.interests?.length || o.interests.includes(x.interest)) &&
    (!o.budget || order.indexOf(x.budget) <= order.indexOf(o.budget)) &&
    (!o.where || x.where.includes(o.where)) &&
    (!o.sideHustle || x.sideHustle));
}
