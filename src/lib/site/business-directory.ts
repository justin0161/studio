// Every kind of business Work Office App has themes for, grouped the way people think about them.
// Each entry is [what people call it, the industry key that powers its themes].
// Several entries can share an industry (e.g. "Cafés" and "Coffee shops").

import { FOOD, TRADES } from "./business-types-1";
import { BEAUTY, HEALTH, FITNESS, MOTOR } from "./business-types-2";
import { PROPERTY, PROFESSIONAL, CLEANING, EVENTS, RETAIL } from "./business-types-3";
import { EDUCATION, PETS, TRAVEL, CREATIVE, LEISURE } from "./business-types-4";
import { INDUSTRY, OUTDOOR, LIFESTYLE, SPECIALIST } from "./business-types-5";

/** Every hand-written business type, ready to be added to the industry list. */
export const BUSINESS_TYPES = [
  ...FOOD, ...TRADES, ...BEAUTY, ...HEALTH, ...FITNESS, ...MOTOR, ...PROPERTY, ...PROFESSIONAL, ...CLEANING, ...EVENTS,
  ...RETAIL, ...EDUCATION, ...PETS, ...TRAVEL, ...CREATIVE, ...LEISURE, ...INDUSTRY, ...OUTDOOR, ...LIFESTYLE, ...SPECIALIST,
];

export type DirectoryGroup = { title: string; items: [label: string, industry: string][] };

const g = (title: string, list: string): DirectoryGroup => ({
  title,
  items: list.trim().split("\n").map((line) => {
    const [label, key] = line.split("=").map((s) => s.trim());
    return [label, key] as [string, string];
  }),
});

export const BUSINESS_DIRECTORY: DirectoryGroup[] = [
  g("Food & drink", `
Restaurants = restaurant
Italian restaurants = italian
Chinese restaurants = chinese
Indian restaurants = indian
Japanese restaurants = japanese
Mexican restaurants = mexican
Fast food restaurants = fastfood
Burger shops = burger
Pizza shops = pizzeria
Fish and chip shops = chippy
Steak houses = steakhouse
Seafood restaurants = seafood
Vegan restaurants = vegan
Cafés = cafe
Coffee shops = cafe
Bakeries = bakery
Cake shops = cakeshop
Dessert shops = dessert
Ice cream parlours = dessert
Donut shops = donuts
Food trucks = streetfood
Catering companies = catering
Private chefs = privatechef
Cocktail bars = bar
Pubs = pub
Nightclubs = nightclub
Wine bars = winebar
Breweries = brewery
Wineries = vineyard
Juice bars = juicebar`),
  g("Construction & trades", `
Builders = builder
Roofing companies = roofer
Plumbers = plumber
Electricians = electrician
Painters and decorators = decorator
Plasterers = plasterer
Bricklayers = bricklayer
Carpenters = joinery
Joiners = joinery
Flooring companies = flooring
Tiling companies = tiling
Kitchen fitters = kitchens
Bathroom fitters = bathrooms
Window installers = windowfitter
Door installers = doors
Conservatory installers = conservatory
Loft conversion companies = loft
Extensions specialists = extensions
Groundworkers = groundworks
Landscapers = landscaping
Garden maintenance companies = gardenmaint
Fencing companies = fencing
Driveway installers = driveways
Paving companies = paving
Scaffolding companies = scaffolding
Demolition companies = demolition
Waste removal companies = wasteremoval
Property maintenance companies = handyman
Damp-proofing companies = damp
Solar panel installers = solar`),
  g("Beauty & personal care", `
Hair salons = hair
Barbers = barber
Nail salons = nails
Beauty salons = beauty
Makeup artists = makeup
Lash technicians = lashes
Brow technicians = brows
Tattoo studios = tattoo
Piercing studios = piercing
Massage therapists = massage
Spas = spa
Day spas = dayspa
Skin clinics = skinclinic
Aesthetic clinics = aesthetics
Laser hair removal clinics = laser
Teeth whitening businesses = whitening
Hair extension specialists = hairext
Hair transplant clinics = hairtransplant
Spray tan businesses = spraytan
Permanent makeup artists = pmu`),
  g("Health & medical", `
Dentists = dental
Orthodontists = ortho
Private doctors = privategp
Physiotherapists = physio
Chiropractors = chiropractor
Osteopaths = osteopath
Opticians = optician
Audiologists = audiology
Podiatrists = podiatry
Psychologists = psychologist
Therapists = counselling
Counselling services = counselling
Mental health clinics = mentalhealth
Nutritionists = nutritionist
Dietitians = dietitian
Medical clinics = health
Private hospitals = hospital
Fertility clinics = fertility
Veterinary clinics = vet
Dental laboratories = dentallab`),
  g("Fitness & sports", `
Gyms = gym
Personal trainers = fitness
Yoga studios = yoga
Pilates studios = pilates
Boxing gyms = boxing
Martial arts schools = martialarts
CrossFit gyms = crossfit
Dance studios = dance
Swimming schools = swimschool
Sports clubs = sportsclub
Football academies = sportscoach
Tennis clubs = tennis
Golf clubs = golf
Running clubs = running
Cycling studios = spin
Fitness boot camps = bootcamp
Sports massage therapists = sportsmassage
Nutrition coaching businesses = nutritioncoach
Online fitness coaches = onlinecoach
Wellness centres = wellness`),
  g("Automotive & transport", `
Car dealerships = carsales
Used car dealerships = usedcars
Luxury car dealerships = luxurycars
Motorcycle dealerships = motorbikes
Car garages = garage
MOT centres = tyres
Car repair shops = garage
Car body shops = bodyshop
Car detailing businesses = detailing
Car valeting businesses = detailing
Vehicle wrapping companies = wraps
Window tinting businesses = tinting
Tyre shops = tyres
Car rental companies = carhire
Van rental companies = vanhire
Driving schools = driving
Taxi companies = chauffeur
Chauffeur services = chauffeur
Transport companies = haulage
Vehicle recovery companies = recovery`),
  g("Property & real estate", `
Estate agents = property
Letting agents = lettings
Property management companies = propmgmt
Commercial property agents = commercialprop
Luxury property agents = luxuryprop
Mortgage brokers = mortgage
Property developers = developer
Property investment companies = propinvest
House builders = housebuilder
Surveyors = surveyor
Building inspectors = inspector
Property photographers = propphoto
Holiday rental companies = holidaylet
Student accommodation providers = studentlets
Co-working spaces = coworking`),
  g("Professional services", `
Solicitors = law
Law firms = law
Accountants = accountant
Bookkeepers = bookkeeper
Financial advisors = financial
Mortgage advisors = mortgage
Insurance brokers = insurance
Business consultants = consultant
Marketing agencies = agency
SEO agencies = seo
Social media agencies = socialmedia
Branding agencies = branding
Graphic designers = graphicdesign
Web design agencies = webdesign
Recruitment agencies = recruitment
HR consultants = hr
IT support companies = itsupport
Cybersecurity companies = cyber
Software development agencies = softwaredev
Virtual assistants = va`),
  g("Cleaning & domestic services", `
Domestic cleaning companies = cleaning
Commercial cleaning companies = commercialclean
Carpet cleaners = carpetclean
Window cleaners = windows
Oven cleaners = ovenclean
End-of-tenancy cleaners = tenancyclean
Pressure washing companies = pressurewash
Gutter cleaners = gutters
Upholstery cleaners = upholstery
House clearance companies = clearance
Pest control companies = pest
Locksmiths = locksmith
Removals companies = removals
Storage companies = storage
Laundry services = laundry`),
  g("Weddings & events", `
Wedding planners = weddingplanner
Wedding photographers = weddingphoto
Wedding videographers = weddingvideo
Wedding venues = venue
Florists = florist
Wedding dress shops = bridal
Suit hire businesses = suithire
Event planners = events
Event venues = eventvenue
Party rental companies = partyhire
DJ services = dj
Live bands = musician
Event entertainers = entertainer
Photo booth companies = photobooth
Marquee hire companies = marquee
Event caterers = catering
Balloon decoration businesses = balloons
Wedding cake makers = weddingcakes
Event production companies = eventproduction
Conference organisers = conference`),
  g("Retail & e-commerce", `
Clothing boutiques = fashion
Fashion brands = fashionbrand
Shoe shops = shoes
Jewellery shops = jewellery
Watch shops = watches
Furniture shops = furniture
Interior design stores = homeware
Homeware shops = homeware
Gift shops = giftshop
Flower shops = florist
Toy shops = toys
Pet shops = petshop
Sports equipment shops = sportsshop
Electronics shops = electronics
Phone shops = phoneshop
Computer shops = computershop
Bookshops = bookshop
Art galleries = gallery
Antiques shops = antiques
Online subscription businesses = subscription`),
  g("Education & training", `
Primary schools = primaryschool
Secondary schools = secondaryschool
Private schools = privateschool
Colleges = college
Universities = university
Nurseries = nursery
Childcare centres = nursery
Tutoring businesses = tutor
Online course creators = onlinecourse
Language schools = language
Music teachers = musicteacher
Driving instructors = driving
Training providers = training
Corporate training companies = corporatetraining
Apprenticeship providers = apprenticeships
Coding boot camps = codingbootcamp
Exam preparation tutors = examprep
Dance schools = dance
Art schools = artschool
Swimming instructors = swimschool`),
  g("Pets & animals", `
Dog groomers = groomer
Dog walkers = dogwalker
Pet sitters = petsitter
Dog trainers = dogtrainer
Dog kennels = kennels
Catteries = cattery
Pet boarding businesses = kennels
Pet photographers = petphoto
Horse riding schools = riding
Equestrian centres = equestrian
Horse breeders = horsebreeder
Animal rescue centres = rescue
Pet food brands = petfood
Pet behaviourists = behaviourist
Mobile pet grooming = mobilegroom`),
  g("Travel & hospitality", `
Hotels = hotel
Boutique hotels = boutiquehotel
Bed and breakfasts = guesthouse
Guest houses = guesthouse
Holiday parks = holidaypark
Campsites = campsite
Glamping sites = glamping
Travel agencies = travelagent
Tour operators = tours
Adventure tourism companies = adventure
Boat hire companies = boathire
Yacht charter businesses = yacht
Airport transfer companies = airporttransfer
Tourist attractions = attraction
Tour guides = tourguide`),
  g("Creative & media", `
Photography studios = photographer
Videography companies = videographer
Film production companies = filmproduction
Music producers = musicproducer
Recording studios = recording
Artists = artist
Illustrators = illustrator
Interior designers = interiors
Architects = architect
Fashion designers = fashiondesigner
Content creators = creator
Influencers = influencer
Podcast production companies = podcast
Animation studios = animation
Printing companies = printing`),
  g("Entertainment & leisure", `
Escape rooms = escaperoom
Bowling alleys = bowling
Trampoline parks = trampoline
Indoor play centres = softplay
Amusement parks = themepark
Gaming centres = gaming
Cinemas = cinema
Theatres = theatre
Comedy clubs = comedy
Live music venues = livemusic
Museums = museum
Art centres = artscentre
Outdoor activity centres = outdoorcentre
Paintball centres = paintball
Go-karting venues = karting`),
  g("Industrial & manufacturing", `
Manufacturing companies = manufacturing
Engineering firms = engineering
Metal fabrication companies = fabrication
CNC machining businesses = cnc
Industrial suppliers = industrialsupply
Wholesale distributors = wholesale
Packaging companies = packaging
Logistics companies = logistics
Warehousing companies = warehousing
Import/export companies = importexport
Electrical wholesalers = electricalwholesale
Building material suppliers = buildersmerchant
Commercial equipment suppliers = commercialequipment
Industrial maintenance companies = industrialmaint
Printing manufacturers = printmanufacture`),
  g("Agriculture & outdoor", `
Farms = farm
Farm shops = deli
Agricultural contractors = agcontractor
Agricultural equipment dealers = agdealer
Tree surgeons = treesurgeon
Arborists = treesurgeon
Forestry companies = forestry
Garden centres = gardencentre
Nurseries and plant suppliers = plantnursery
Turf suppliers = turf
Landscaping designers = gardendesigner
Fishing businesses = fishing
Fisheries = fishery
Equestrian suppliers = equestrianshop
Firewood suppliers = firewood`),
  g("Personal & lifestyle services", `
Life coaches = lifecoach
Business coaches = businesscoach
Career coaches = careercoach
Public speakers = speaker
Personal stylists = stylist
Image consultants = imageconsultant
Professional organisers = organiser
Concierge services = concierge
Private investigators = investigator
Funeral directors = funeral
Celebrants = celebrant
Life planning services = lifeplanning
Personal shopping services = personalshopper
Dating agencies = dating
Spiritual wellness businesses = spiritual`),
  g("Specialist & niche businesses", `
Self-storage facilities = storage
Vending machine companies = vending
ATM operators = atm
Security companies = security
CCTV installers = cctv
Alarm installers = alarms
Fire safety companies = firesafety
Fire extinguisher suppliers = extinguishers
Renewable energy companies = solar
EV charging installers = evcharging
Water treatment companies = watertreatment
Insulation companies = insulation
Asbestos removal companies = asbestos
Skip hire companies = skips
Portable toilet hire companies = portaloo
Sign-making companies = signs
Bespoke manufacturing businesses = bespoke
Funeral florists = funeralflorist
Memorial stone suppliers = memorials
Religious venues and organisations = church`),
];

/** label (lower case) -> industry key, for search. */
export const DIRECTORY_ALIASES: Map<string, string> = new Map(
  BUSINESS_DIRECTORY.flatMap((grp) => grp.items.map(([label, key]) => [label.toLowerCase(), key] as [string, string])),
);
