import type { Destination, UpcomingDestination } from '../types/roamora.ts';
import { EXTRA_DESTINATIONS } from './expandedCatalogue.ts';

export const ROAMORA_IMAGES = {
  heroMountains: '/src/assets/images/roamora_hero_mountains_1796541715855.jpg',
  teaPlantations: '/src/assets/images/roamora_tea_plantations_1796541717100.jpg',
  coastalBeach: '/src/assets/images/roamora_coastal_beach_1796541718390.jpg',
  baliTerraces: '/src/assets/images/roamora_bali_terraces_1796541718796.jpg',
  boutiqueStay: '/src/assets/images/roamora_boutique_stay_1796541720910.jpg',
  regionalCuisine: '/src/assets/images/roamora_regional_cuisine_1796541721816.jpg',
  gokarnaOmBeach: '/src/assets/images/gokarna_om_beach_1796547605351.jpg',
  goaShore: '/src/assets/images/gokarna_kudle_beach_1796547605731.jpg',
  munnarHills: '/src/assets/images/munnar_tea_hills_1796550925316.jpg',
  gandikotaCanyon: '/src/assets/images/red_rock_river_canyon_1796547668266.jpg',
  kolukkumalaiSunrise: '/src/assets/images/kolukkumalai_sunrise_1796550926868.jpg',
  tirthanRiver: '/src/assets/images/tirthan_pine_river_1796551004784.jpg',
  majuliIsland: '/src/assets/images/majuli_river_island_1796551003017.jpg',
  dzukouMeadow: '/src/assets/images/dzukou_valley_meadow_1796551004469.jpg',
  ziroValley: '/src/assets/images/ziro_paddy_valley_1796551005000.jpg',
  haGiangPass: '/src/assets/images/hagiang_mountain_pass_1796551038974.jpg',
} as const;

export type TravelScope = 'Local' | 'National' | 'International';

const LOCAL_DESTINATION_IDS = new Set([
  'coorg',
  'gokarna',
  'munnar',
  'gandikota',
  'kolukkumalai',
  'chikmagalur',
  'hampi',
  'sakleshpur',
  'wayanad',
  'badami',
  'dandeli',
  'kodaikanal',
  'varkala',
]);

export function getTravelScope(
  destinationId: string,
  region: 'Domestic' | 'International',
  override?: TravelScope,
): TravelScope {
  if (override) return override;
  if (region === 'International') return 'International';
  return LOCAL_DESTINATION_IDS.has(destinationId) ? 'Local' : 'National';
}

export const TRAVEL_STYLES = [
  {
    name: 'Mountain Escapes',
    description: 'High passes, cool alpine air, and quiet hillside viewpoints.',
  },
  {
    name: 'Beach Holidays',
    description: 'Quiet coves, golden shorelines, and coastal walks.',
  },
  {
    name: 'Adventure and Trekking',
    description: 'Valley trails, jeep routes, and canyon camping.',
  },
  {
    name: 'Nature Retreats',
    description: 'Coffee estates, tea slopes, forests, and riverside stays.',
  },
  {
    name: 'Cultural Experiences',
    description: 'River islands, village heritage, and living local traditions.',
  },
  {
    name: 'Honeymoon Holidays',
    description: 'Unhurried scenic stays crafted for two.',
  },
  {
    name: 'Family Vacations',
    description: 'Balanced itineraries with comfortable stays and gentle pacing.',
  },
  {
    name: 'International Getaways',
    description: 'Scenic road loops, island life, and tropical terraces abroad.',
  },
  {
    name: 'Weekend Trips',
    description: 'Short two-to-three-day breaks designed for quick renewal.',
  },
] as const;

export const DESTINATIONS: Destination[] = [
  {
    id: 'coorg',
    name: 'Coorg',
    stateOrCountry: 'Karnataka, India',
    region: 'Domestic',
    theme: 'Coffee plantations and nature retreats',
    shortDescription:
      'Misty Kodagu hills blanketed in shade-grown coffee, waterfalls, and warm Kodava hospitality.',
    introduction:
      'Set along the eastern slopes of the Western Ghats in Karnataka, Coorg (Kodagu) pairs fragrant coffee and spice estates with forested ridges, cool mornings, and a distinctive regional cuisine.',
    geography:
      'Undulating highland terrain rising between 900 m and 1,700 m above sea level, anchored around Madikeri, Virajpet, and Kushalnagar.',
    bestTimeToVisit:
      'October to March generally brings crisp mornings and clear viewpoints. June to September delivers lush monsoon greenery and full waterfalls, though heavy rain can affect outdoor trails.',
    seasonTags: ['Winter', 'Post-Monsoon', 'Monsoon'],
    categories: ['Nature Retreats', 'Weekend Trips', 'Family Vacations', 'Honeymoon Holidays'],
    budgetTier: 'Under ₹10,000',
    approximateBudget: 'Indicative from ₹6,999 per person (3 Days / 2 Nights, 3-star-style)',
    suggestedDuration: '3 Days / 2 Nights',
    durationCategory: '3–4 Days',
    image: ROAMORA_IMAGES.teaPlantations,
    imageAlt: 'Misty rolling coffee and estate hills in Coorg at dawn',
    featuredOnHome: true,
    attractions: [
      'Guided shade-grown coffee and pepper estate walks',
      'Abbey and Iruppu waterfalls',
      "Raja's Seat and Mandalpatti ridge viewpoints",
      'Namdroling Monastery at Bylakuppe',
    ],
    thingsToDo: [
      'Coffee plantation visits',
      'Waterfalls',
      'Nature walks',
      'Scenic viewpoints',
      'Local cuisine experiences',
    ],
    suggestedItinerary: [
      {
        day: 'Day 1',
        title: 'Arrival & Coffee Estate Walk',
        details: 'Check in to your plantation stay, unwind over fresh estate coffee, and take a late-afternoon walk through spice and coffee groves.',
      },
      {
        day: 'Day 2',
        title: 'Viewpoints, Waterfalls & Kodava Flavours',
        details: 'Visit a nearby ridge viewpoint at sunrise, explore Abbey Falls, and sample traditional akki rotti and local curries in Madikeri.',
      },
      {
        day: 'Day 3',
        title: 'Slow Morning & Departure',
        details: 'Enjoy a quiet breakfast overlooking the mist before picking up roasted beans and departing.',
      },
    ],
    availableTiers: ['3-star-style', '4-star-style', '5-star-style'],
    accommodationSummary: [
      {
        tier: '3-star-style',
        label: '3-Star-Style Comfort',
        options: ['Plantation homestays', 'Comfort guesthouses'],
      },
      {
        tier: '4-star-style',
        label: '4-Star-Style Comfort',
        options: ['Boutique plantation resorts', 'Forest retreats'],
      },
      {
        tier: '5-star-style',
        label: '5-Star-Style Comfort',
        options: ['Luxury estate villas', 'Premium valley retreats'],
      },
    ],
    localFoods: [
      { name: 'Kadambuttu', description: 'Soft steamed rice dumplings traditionally paired with spiced curries.', diet: 'Vegetarian' },
      { name: 'Akki Rotti', description: 'Warm roasted rice-flour flatbread served with chutney and curry.', diet: 'Vegetarian' },
      { name: 'Bamboo Shoot Curry', description: 'Seasonal baimbale curry simmered with roasted coconut and local spices.', diet: 'Vegetarian' },
      { name: 'Kodava-Style Curries', description: 'Slow-cooked regional gravies flavoured with dark kachampuli vinegar.', diet: 'Both Available' },
      { name: 'Vegetarian Regional Meals', description: 'Wholesome estate thalis featuring seasonal greens, rice, and lentils.', diet: 'Vegetarian' },
      { name: 'Coorg Coffee', description: 'Freshly brewed Arabica and Robusta filter coffee from surrounding estates.', diet: 'Vegetarian' },
    ],
    suggestedMealPlans: ['Breakfast Only', 'Half Board (recommended for remote estate stays)', 'Full Board'],
    travelTips: [
      'Carry a light rain jacket even outside peak monsoon months.',
      'Pre-arrange local transport for hilly viewpoints such as Mandalpatti.',
      'Respect private estate boundaries during walks.',
    ],
    importantNotice:
      'Weather and waterfall flow vary seasonally. All sample budgets and stay categories are illustrative until confirmed via enquiry.',
  },
  {
    id: 'gokarna',
    name: 'Gokarna',
    stateOrCountry: 'Karnataka, India',
    region: 'Domestic',
    theme: 'Beach relaxation and coastal adventure',
    shortDescription:
      'Calm crescent beaches, headland trails linking Kudle and Om Beach, and relaxed Konkan coastal cuisine.',
    introduction:
      'Tucked along Karnataka’s Uttara Kannada coastline, Gokarna blends temple-town heritage with quiet coves connected by rocky coastal footpaths and breezy palm groves.',
    geography:
      'Coastal stretch framed by the Arabian Sea to the west and laterite headlands rising from the Western Ghats foothills.',
    bestTimeToVisit:
      'October to March typically offers pleasant temperatures and calmer sea conditions. Monsoon months (June to September) bring rough surf and greener cliffs, limiting beach access.',
    seasonTags: ['Winter', 'Post-Monsoon'],
    categories: ['Beach Holidays', 'Adventure and Trekking', 'Weekend Trips'],
    budgetTier: 'Under ₹10,000',
    approximateBudget: 'Indicative from ₹4,499 per person (2 Days / 1 Night, 3-star-style)',
    suggestedDuration: '2 Days / 1 Night',
    durationCategory: '1–2 Days',
    image: ROAMORA_IMAGES.gokarnaOmBeach,
    imageAlt: 'Quiet crescent beach lined with palms and dark rocky headlands in Gokarna',
    featuredOnHome: true,
    attractions: ['Kudle Beach', 'Om Beach', 'Half Moon and Paradise coves', 'Historic town streets'],
    thingsToDo: [
      'Kudle Beach',
      'Om Beach',
      'Coastal walks',
      'Beach photography',
      'Local food exploration',
    ],
    suggestedItinerary: [
      {
        day: 'Day 1',
        title: 'Arrival & Sunset at Kudle Beach',
        details: 'Arrive in Gokarna, settle into your beach guesthouse or boutique resort, and spend the evening walking along Kudle Beach.',
      },
      {
        day: 'Day 2',
        title: 'Om Beach & Coastal Headland Walk',
        details: 'Take a morning coastal walk linking Om Beach and nearby cliffs, enjoy coastal seafood or vegetarian neer dosa, and depart late afternoon.',
      },
    ],
    availableTiers: ['3-star-style', '4-star-style'],
    accommodationSummary: [
      {
        tier: '3-star-style',
        label: '3-Star-Style Comfort',
        options: ['Beach guesthouses', 'Town hotels'],
      },
      {
        tier: '4-star-style',
        label: '4-Star-Style Comfort',
        options: ['Boutique beach resorts', 'Garden resorts'],
      },
    ],
    localFoods: [
      { name: 'Fish Curry Rice', description: 'Coastal coconut-tamarind fish curry served with steamed boiled rice.', diet: 'Non-Vegetarian' },
      { name: 'Prawn Masala', description: 'Fresh prawns sautéed with shallots, curry leaves, and Konkan spices.', diet: 'Non-Vegetarian' },
      { name: 'Neer Dosa', description: 'Delicate lacy rice crepes paired with chutney or vegetable sagu.', diet: 'Vegetarian' },
      { name: 'Grilled Fish', description: 'Catch of the day lightly marinated with turmeric, chilli, and lime.', diet: 'Non-Vegetarian' },
      { name: 'Vegetarian Meals', description: 'Traditional banana-leaf coastal meals with dal, rasam, and stir-fries.', diet: 'Vegetarian' },
      { name: 'Local Desserts', description: 'Jaggery-sweetened payasam and coastal banana preparations.', diet: 'Vegetarian' },
    ],
    suggestedMealPlans: ['Breakfast Only', 'Half Board'],
    travelTips: [
      'Wear gripped footwear for rocky headland trails between beaches.',
      'Follow local safety advisories before entering the water.',
      'Dress modestly when visiting temple areas in the main town.',
    ],
    importantNotice:
      'Sea conditions change seasonally. Coastal trails are best walked in daylight with adequate drinking water.',
  },
  {
    id: 'munnar',
    name: 'Munnar',
    stateOrCountry: 'Kerala, India',
    region: 'Domestic',
    theme: 'Tea plantations and green mountain escapes',
    shortDescription:
      'High-altitude emerald tea estates, silver mist valleys, waterfalls, and serene Kerala highland culture.',
    introduction:
      'Resting where three mountain streams meet in Kerala’s Idukki district, Munnar is renowned for sculpted tea gardens rolling across high hills, crisp mountain air, and unhurried scenic drives.',
    geography:
      'High-elevation hill station around 1,600 m above sea level in the Kannan Devan Hills of the Western Ghats.',
    bestTimeToVisit:
      'September to March brings cool, clear days ideal for estate walks and viewpoints. April to May stays milder than the plains, while monsoon months (June to August) cover the hills in thick mist.',
    seasonTags: ['Winter', 'Post-Monsoon', 'Summer'],
    categories: ['Mountain Escapes', 'Nature Retreats', 'Honeymoon Holidays', 'Family Vacations'],
    budgetTier: 'Under ₹10,000',
    approximateBudget: 'Indicative from ₹7,499 per person (3 Days / 2 Nights, 3-star-style)',
    suggestedDuration: '3 Days / 2 Nights',
    durationCategory: '3–4 Days',
    image: ROAMORA_IMAGES.munnarHills,
    imageAlt: 'Rolling manicured green tea plantations of Munnar draped in morning mist',
    featuredOnHome: true,
    attractions: [
      'Sculpted tea gardens and estate viewpoints',
      'Mattupetty reservoir and Top Station ridge',
      'Attukad and Lakkam waterfalls',
      'Local tea heritage museum',
    ],
    thingsToDo: [
      'Tea gardens',
      'Scenic viewpoints',
      'Waterfalls',
      'Nature walks',
      'Plantation experiences',
    ],
    suggestedItinerary: [
      {
        day: 'Day 1',
        title: 'Scenic Ascent & Tea Garden Views',
        details: 'Arrive through winding cardamom and tea roads, settle into your hillside stay, and enjoy fresh afternoon tea.',
      },
      {
        day: 'Day 2',
        title: 'Viewpoints, Waterfalls & Tea Heritage',
        details: 'Explore morning viewpoints, visit a tea plantation museum, pause beside cascading waterfalls, and browse handmade chocolates in town.',
      },
      {
        day: 'Day 3',
        title: 'Morning Walk & Return',
        details: 'Take an early mist walk along permitted estate lanes before breakfast and departure.',
      },
    ],
    availableTiers: ['3-star-style', '4-star-style', '5-star-style'],
    accommodationSummary: [
      { tier: '3-star-style', label: '3-Star-Style Comfort', options: ['Plantation homestays', 'Town hotels'] },
      { tier: '4-star-style', label: '4-Star-Style Comfort', options: ['Boutique resorts', 'Premium hillside retreats'] },
      { tier: '5-star-style', label: '5-Star-Style Comfort', options: ['Luxury tea estate resorts', 'Mountain retreats'] },
    ],
    localFoods: [
      { name: 'Puttu', description: 'Steamed cylindrical rice and grated coconut cake served hot.', diet: 'Vegetarian' },
      { name: 'Appam', description: 'Soft-centred fermented rice hoppers with crisp lacy edges.', diet: 'Vegetarian' },
      { name: 'Idiyappam', description: 'Steamed string hoppers paired with mild coconut-milk stew.', diet: 'Vegetarian' },
      { name: 'Kerala Meals', description: 'Balanced rice meals served with sambar, avial, thoran, and rasam.', diet: 'Both Available' },
      { name: 'Parotta', description: 'Flaky layered flatbread enjoyed with spiced vegetable or meat curries.', diet: 'Both Available' },
      { name: 'Homemade Chocolates & Fresh Tea', description: 'Locally made chocolates alongside aromatic high-grown highland tea.', diet: 'Vegetarian' },
    ],
    suggestedMealPlans: ['Breakfast Only', 'Half Board', 'Full Board'],
    travelTips: [
      'Pack warm layers for chilly evenings between November and February.',
      'Start sightseeing early to avoid midday fog at upper viewpoints.',
      'Verify entry timings for protected wildlife zones in advance.',
    ],
    importantNotice:
      'Certain protected parks observe seasonal breeding closures. Indicative prices are demonstration figures only.',
  },
  {
    id: 'manali',
    name: 'Manali',
    stateOrCountry: 'Himachal Pradesh, India',
    region: 'Domestic',
    theme: 'Himalayan mountain holidays and adventure',
    shortDescription:
      'Deodar pine forests, snow-dusted Pir Panjal peaks, rushing Beas waters, and cosy mountain stays.',
    introduction:
      'Situated in the upper Kullu Valley of Himachal Pradesh, Manali serves as both a serene alpine retreat and a gateway to dramatic Himalayan passes, pine trails, and hearty Himachali food.',
    geography:
      'High river valley along the Beas River at approximately 2,050 m elevation, bordered by deodar forests and glaciated peaks.',
    bestTimeToVisit:
      'March to June offers crisp alpine days and open high-altitude roads. December to February brings seasonal snowfall possibilities, while July to August can see heavy monsoon rains and road delays.',
    seasonTags: ['Summer', 'Winter', 'Spring'],
    categories: ['Mountain Escapes', 'Adventure and Trekking', 'Honeymoon Holidays', 'Family Vacations'],
    budgetTier: '₹10,000 – ₹25,000',
    approximateBudget: 'Indicative from ₹12,999 per person (5 Days / 4 Nights, 3-star-style)',
    suggestedDuration: '5 Days / 4 Nights',
    durationCategory: '5+ Days',
    image: ROAMORA_IMAGES.heroMountains,
    imageAlt: 'High Himalayan mountain ridges and forested valleys near Manali at sunrise',
    featuredOnHome: true,
    attractions: [
      'Old Manali cedar lanes and riverside cafés',
      'Hadimba forest sanctuary surroundings',
      'Solang Valley mountain viewpoints',
      'Atal Tunnel corridor and high valley vistas (weather permitting)',
    ],
    thingsToDo: [
      'Mountain sightseeing',
      'Snow experiences where seasonally available',
      'Nature walks',
      'Adventure activities',
      'Local food experiences',
    ],
    suggestedItinerary: [
      { day: 'Day 1', title: 'Arrival in Kullu Valley', details: 'Check in, acclimatise gently, and stroll along the Beas riverside.' },
      { day: 'Day 2', title: 'Old Manali & Cedar Forests', details: 'Explore historic wooden architecture, pine forest trails, and local eateries.' },
      { day: 'Day 3', title: 'Solang Valley Excursion', details: 'Spend the day viewing alpine slopes and seasonal snow fields.' },
      { day: 'Day 4', title: 'Nearby Village & Hot Springs Trail', details: 'Visit quieter hillside villages and sample traditional Himachali siddu and thukpa.' },
      { day: 'Day 5', title: 'Morning Views & Departure', details: 'Enjoy mountain breakfast before beginning your onward journey.' },
    ],
    availableTiers: ['3-star-style', '4-star-style', '5-star-style'],
    accommodationSummary: [
      { tier: '3-star-style', label: '3-Star-Style Comfort', options: ['Standard mountain hotels', 'Guesthouses'] },
      { tier: '4-star-style', label: '4-Star-Style Comfort', options: ['Boutique mountain resorts', 'Riverside cottages'] },
      { tier: '5-star-style', label: '5-Star-Style Comfort', options: ['Luxury mountain resorts', 'Premium valley retreats'] },
    ],
    localFoods: [
      { name: 'Siddu', description: 'Steamed wheat bun stuffed with spiced walnut or lentil filling, served with ghee.', diet: 'Vegetarian' },
      { name: 'Madra', description: 'Slow-cooked chickpea curry in a rich, aromatic yoghurt gravy.', diet: 'Vegetarian' },
      { name: 'Himachali Dham', description: 'Traditional festive multi-course vegetarian meal served with rice.', diet: 'Vegetarian' },
      { name: 'Babru', description: 'Crisp fried flatbread filled with seasoned black gram paste.', diet: 'Vegetarian' },
      { name: 'Rajma Chawal', description: 'Comforting mountain kidney-bean curry over steamed rice.', diet: 'Vegetarian' },
      { name: 'Momos & Thukpa', description: 'Steamed dumplings and warming Himalayan noodle soup ideal for chilly evenings.', diet: 'Both Available' },
    ],
    suggestedMealPlans: ['Breakfast Only', 'Half Board', 'Full Board'],
    travelTips: [
      'Snow availability and high-pass access depend strictly on weather and local authority advisories.',
      'Pack insulated footwear and layered clothing for winter trips.',
      'Build buffer time into road transfers during peak holiday weeks.',
    ],
    importantNotice:
      'High-altitude routes may close temporarily during heavy snow or monsoon rain. Adventure activities should only be booked through authorised operators.',
  },
  {
    id: 'goa',
    name: 'Goa',
    stateOrCountry: 'Goa, India',
    region: 'Domestic',
    theme: 'Beach holidays and coastal experiences',
    shortDescription:
      'Palm-fringed northern and southern shores, Indo-Portuguese heritage quarters, local markets, and spice-rich cuisine.',
    introduction:
      'India’s beloved coastal state balances serene southern beaches, historic Latin Quarter architecture, vibrant artisan markets, and one of the country’s most distinctive culinary traditions.',
    geography:
      'Narrow coastal strip along the Arabian Sea interlaced with tidal rivers, mangroves, laterite cliffs, and white-to-golden beaches.',
    bestTimeToVisit:
      'November to February offers warm sunny days and breezy evenings. June to September reveals lush green backwaters and quieter heritage towns, though sea swimming is restricted during monsoon swells.',
    seasonTags: ['Winter', 'Post-Monsoon', 'Monsoon'],
    categories: ['Beach Holidays', 'Cultural Experiences', 'Family Vacations', 'Honeymoon Holidays', 'Weekend Trips'],
    budgetTier: '₹10,000 – ₹25,000',
    approximateBudget: 'Enquiry-based (varies widely by season, coast, and stay tier)',
    suggestedDuration: '4 Days / 3 Nights',
    durationCategory: '3–4 Days',
    image: ROAMORA_IMAGES.goaShore,
    imageAlt: 'Sunlit palm-lined beach and turquoise sea along the Goa coastline',
    featuredOnHome: true,
    attractions: [
      'Quiet South Goa beaches and northern headlands',
      'Fontainhas heritage lanes in Panaji',
      'Coastal forts overlooking the Arabian Sea',
      'Local spice farms and weekend markets',
    ],
    thingsToDo: [
      'Beach visits',
      'Water activities through authorised operators',
      'Local markets',
      'Coastal sightseeing',
      'Cultural exploration',
    ],
    suggestedItinerary: [
      { day: 'Day 1', title: 'Coastal Arrival & Evening Shore Walk', details: 'Check in to your chosen beach stay and enjoy sunset along the Arabian Sea.' },
      { day: 'Day 2', title: 'Heritage Lanes & Local Markets', details: 'Walk through historic Panaji neighbourhoods, explore local craft stalls, and taste authentic Goan fish curry or vegetarian thali.' },
      { day: 'Day 3', title: 'Relaxed Beach Day & Coastal Fort', details: 'Unwind by the coast or join authorised water activities, followed by a fort sunset.' },
      { day: 'Day 4', title: 'Bakery Breakfast & Departure', details: 'Sample traditional bebinca and warm local bread before departing.' },
    ],
    availableTiers: ['3-star-style', '4-star-style', '5-star-style'],
    accommodationSummary: [
      { tier: '3-star-style', label: '3-Star-Style Comfort', options: ['Beach guesthouses', 'Comfort hotels'] },
      { tier: '4-star-style', label: '4-Star-Style Comfort', options: ['Boutique beach resorts', 'Heritage stays'] },
      { tier: '5-star-style', label: '5-Star-Style Comfort', options: ['Luxury coastal resorts', 'Premium private villas'] },
    ],
    localFoods: [
      { name: 'Goan Fish Curry Rice', description: 'Tangy coconut and kokum curry served daily with steamed parboiled rice.', diet: 'Non-Vegetarian' },
      { name: 'Prawn Curry', description: 'Velvety coastal curry spiced with Kashmiri chilli and tamarind.', diet: 'Non-Vegetarian' },
      { name: 'Chicken Cafreal', description: 'Coriander, green chilli, and spice-marinated pan-roasted chicken.', diet: 'Non-Vegetarian' },
      { name: 'Xacuti', description: 'Complex roasted-coconut and poppy-seed curry made in both veg and non-veg styles.', diet: 'Both Available' },
      { name: 'Sol Kadhi', description: 'Cooling pink kokum and coconut-milk digestive drink.', diet: 'Vegetarian' },
      { name: 'Bebinca', description: 'Traditional multi-layered baked Goan coconut and jaggery dessert.', diet: 'Vegetarian' },
      { name: 'Vegetarian Goan Meals', description: 'Regional thalis with mushroom xacuti, khatkhate vegetable stew, and rice.', diet: 'Vegetarian' },
    ],
    suggestedMealPlans: ['Breakfast Only', 'Half Board', 'Full Board'],
    travelTips: [
      'Choose South Goa for quieter beaches or North Goa for livelier markets and heritage access.',
      'Use only authorised operators for any water-based excursions.',
      'Book well ahead for December and January travel windows.',
    ],
    importantNotice:
      'Pricing fluctuates significantly between peak winter and off-peak monsoon months. Request a tailored enquiry for seasonal estimates.',
  },
  {
    id: 'bali-sidemen',
    name: 'Bali (Sidemen)',
    stateOrCountry: 'Indonesia',
    region: 'International',
    theme: 'Tropical nature, rice terraces and wellness',
    shortDescription:
      'Stepped emerald rice terraces beneath Mount Agung, quiet weaving villages, and restorative tropical calm.',
    introduction:
      'While southern Bali bustles, the valley of Sidemen preserves the island’s unhurried soul: emerald terraced fields, small family compounds, river walks, and sweeping sunrise views of Mount Agung.',
    geography:
      'Lush river valley in eastern Bali’s Karangasem regency, framed by stepped paddies, clove trees, and volcanic slopes.',
    bestTimeToVisit:
      'April to October generally marks the drier season with clearer morning views of Mount Agung. November to March brings tropical showers that keep the valley intensely green.',
    seasonTags: ['Summer', 'Spring', 'Post-Monsoon'],
    categories: ['International Getaways', 'Nature Retreats', 'Honeymoon Holidays', 'Cultural Experiences'],
    budgetTier: '₹25,000+',
    approximateBudget: 'Enquiry-based (international flights excluded unless requested)',
    suggestedDuration: '5 Days / 4 Nights',
    durationCategory: '5+ Days',
    image: ROAMORA_IMAGES.baliTerraces,
    imageAlt: 'Stepped emerald rice terraces in Sidemen Bali beneath a misty volcano at sunrise',
    featuredOnHome: true,
    attractions: [
      'Sidemen valley rice terrace footpaths',
      'Traditional endek and songket weaving villages',
      'Scenic viewpoints facing Mount Agung',
      'Quiet water palaces and hillside temples nearby',
    ],
    thingsToDo: [
      'Rice terrace exploration',
      'Cultural activities',
      'Nature walks',
      'Wellness experiences',
      'Local cuisine',
    ],
    suggestedItinerary: [
      { day: 'Day 1', title: 'Arrival in Sidemen Valley', details: 'Transfer east from Denpasar into the quiet hills and settle overlooking the rice terraces.' },
      { day: 'Day 2', title: 'Guided Rice Terrace & Village Walk', details: 'Follow shaded morning trails past bamboo bridges, irrigation channels, and family farms.' },
      { day: 'Day 3', title: 'Weaving Heritage & Local Cooking', details: 'Meet traditional textile weavers and prepare classic Balinese spice pastes and dishes.' },
      { day: 'Day 4', title: 'Wellness & Rest Day', details: 'Enjoy gentle yoga, reading by the valley, or an optional visit to East Bali’s heritage water gardens.' },
      { day: 'Day 5', title: 'Sunrise Breakfast & Departure', details: 'Take in final morning mist over the paddies before onward travel.' },
    ],
    availableTiers: ['3-star-style', '4-star-style', '5-star-style'],
    accommodationSummary: [
      { tier: '3-star-style', label: '3-Star-Style Comfort', options: ['Family homestays', 'Rice terrace guesthouses'] },
      { tier: '4-star-style', label: '4-Star-Style Comfort', options: ['Boutique eco-lodges', 'Premium private villas'] },
      { tier: '5-star-style', label: '5-Star-Style Comfort', options: ['Luxury private pool villas', 'Valley retreats'] },
    ],
    localFoods: [
      { name: 'Nasi Goreng', description: 'Aromatic Indonesian wok-fried rice seasoned with sweet soy and shallots.', diet: 'Both Available' },
      { name: 'Nasi Campur', description: 'Steamed rice accompanied by small portions of spiced vegetables, tempeh, and sambal.', diet: 'Both Available' },
      { name: 'Gado-Gado', description: 'Steamed garden vegetables, tofu, and crackers dressed in warm peanut sauce.', diet: 'Vegetarian' },
      { name: 'Sate Lilit', description: 'Minced spiced skewers wrapped around fragrant lemongrass stalks.', diet: 'Non-Vegetarian' },
      { name: 'Tempeh & Tofu', description: 'Crisp marinated fermented soybean and tofu served across local warungs.', diet: 'Vegetarian' },
      { name: 'Tropical Fruit', description: 'Fresh mango, salak, dragon fruit, papaya, and rambutan.', diet: 'Vegetarian' },
    ],
    suggestedMealPlans: ['Breakfast Only', 'Half Board', 'Full Board'],
    travelTips: [
      'Check current passport validity and Indonesian visa/entry rules before booking flights.',
      'Wear a sarong and sash when entering traditional temple spaces.',
      'Carry Indonesian Rupiah for small village warungs and artisan workshops.',
    ],
    importantNotice:
      'International travel requires valid passport, applicable visa, and travel insurance. All package options are enquiry-based.',
  },
  {
    id: 'fulidhoo-maldives',
    name: 'Fulidhoo, Maldives',
    stateOrCountry: 'Maldives',
    region: 'International',
    theme: 'Island relaxation and marine experiences',
    shortDescription:
      'An intimate local community island in Vaavu Atoll with turquoise lagoons, soft coral sands, and Maldivian warmth.',
    introduction:
      'Fulidhoo offers an authentic window into everyday island life in the Maldives. Small enough to walk from end to end in minutes, this community island combines clear blue lagoons with friendly local guesthouses and traditional Dhivehi flavours.',
    geography:
      'Compact coral island in northern Vaavu Atoll, reachable by public ferry or speedboat transfer from Malé (subject to weather and schedules).',
    bestTimeToVisit:
      'November to April generally provides calmer seas and bright sunny skies. May to October sees occasional tropical showers and breezes, often with quieter beaches.',
    seasonTags: ['Winter', 'Spring'],
    categories: ['International Getaways', 'Beach Holidays', 'Honeymoon Holidays'],
    budgetTier: '₹25,000+',
    approximateBudget: 'Enquiry-based (depends on transfers, dates, and flights)',
    suggestedDuration: '4 Days / 3 Nights',
    durationCategory: '3–4 Days',
    image: ROAMORA_IMAGES.coastalBeach,
    imageAlt: 'Clear turquoise tropical lagoon and sandy shore inspired by Fulidhoo island in the Maldives',
    featuredOnHome: true,
    specialAdvisory:
      'Important distinction: Fulidhoo is a local community island, not a private luxury resort island. Accommodation consists of modest local and beachside guesthouses, and visitors are expected to follow local community dress guidelines outside designated tourist beaches.',
    attractions: [
      'Crystal-clear lagoon shoreline and designated tourist beach',
      'Sandbank excursions via authorised boats',
      'House-reef snorkelling zones',
      'Quiet sandy village lanes and harbour front',
    ],
    thingsToDo: [
      'Beach relaxation',
      'Snorkelling through authorised operators',
      'Island exploration',
      'Marine excursions',
      'Local food experiences',
    ],
    suggestedItinerary: [
      { day: 'Day 1', title: 'Malé Arrival & Island Transfer', details: 'Arrive in Malé and transfer by speedboat or ferry to Fulidhoo; relax along the harbour at sunset.' },
      { day: 'Day 2', title: 'Lagoon & Guided Snorkelling', details: 'Join an authorised local boat trip to explore surrounding coral reefs and clear sandbanks.' },
      { day: 'Day 3', title: 'Slow Island Day & Maldivian Flavours', details: 'Unwind at the designated beach, stroll village paths, and sample fresh hedhikaa afternoon snacks.' },
      { day: 'Day 4', title: 'Return Transfer to Malé', details: 'Enjoy a traditional mas huni breakfast before your boat transfer back to the airport.' },
    ],
    availableTiers: ['3-star-style'],
    accommodationSummary: [
      {
        tier: '3-star-style',
        label: 'Basic 3-Star-Style Comfort Tier',
        options: ['Local island guesthouses', 'Beachside comfort guesthouses'],
      },
    ],
    localFoods: [
      { name: 'Mas Huni', description: 'Classic Maldivian breakfast of shredded tuna, grated coconut, onion, and chilli.', diet: 'Non-Vegetarian' },
      { name: 'Mas Riha', description: 'Aromatic coconut-based Maldivian fish curry simmered with curry leaves.', diet: 'Non-Vegetarian' },
      { name: 'Garudhiya', description: 'Clear fragrant tuna broth enjoyed with steamed rice, lime, and chilli.', diet: 'Non-Vegetarian' },
      { name: 'Roshi', description: 'Warm flatbread served alongside breakfast and evening curries.', diet: 'Vegetarian' },
      { name: 'Grilled Fish & Coconut Curries', description: 'Fresh reef catch grilled lightly or paired with mild vegetable coconut curries.', diet: 'Both Available' },
      { name: 'Hedhikaa Snacks', description: 'Traditional savoury and sweet bite-sized tea-time island snacks.', diet: 'Both Available' },
    ],
    suggestedMealPlans: ['Breakfast Only', 'Half Board', 'Full Board (convenient on small islands)'],
    travelTips: [
      'Respect local community customs and swimwear rules on inhabited islands.',
      'Reef-safe sunscreen helps protect delicate coral habitats.',
      'Ferry and speedboat timings depend on sea conditions—avoid tight airport connections.',
    ],
    importantNotice:
      'Fulidhoo does not feature private overwater luxury resorts. Only basic 3-star-style local guesthouses are listed for accuracy.',
  },
  {
    id: 'ha-giang',
    name: 'Ha Giang Loop',
    stateOrCountry: 'Vietnam',
    region: 'International',
    theme: 'Mountain adventure and scenic road journeys',
    shortDescription:
      'Dramatic limestone karst passes, winding highland roads, ethnic minority villages, and unforgettable viewpoints.',
    introduction:
      'In far northern Vietnam near the Chinese border, the Ha Giang Loop traces one of Asia’s most striking mountain circuits—carving through terraced slopes, towering karst canyons, and welcoming highland homestays.',
    geography:
      'Rugged Dong Van Karst Plateau characterised by deep river gorges, hairpin mountain passes such as Ma Pi Leng, and elevations exceeding 1,500 m.',
    bestTimeToVisit:
      'September to November (golden rice harvests and buckwheat blooms) and March to May generally offer comfortable temperatures and clearer mountain passes. Winter can be cold and misty; summer brings heavier rain.',
    seasonTags: ['Post-Monsoon', 'Spring'],
    categories: ['International Getaways', 'Adventure and Trekking', 'Mountain Escapes', 'Cultural Experiences'],
    budgetTier: '₹25,000+',
    approximateBudget: 'Enquiry-based (guided vehicle or easy-rider loop formats)',
    suggestedDuration: '4 Days / 3 Nights',
    durationCategory: '3–4 Days',
    image: ROAMORA_IMAGES.haGiangPass,
    imageAlt: 'High misty mountain passes and deep green valleys representing the Ha Giang Loop in northern Vietnam',
    featuredOnHome: true,
    attractions: [
      'Quan Ba Heaven Gate and Twin Mountains',
      'Dong Van Old Quarter and highland markets',
      'Ma Pi Leng Pass overlooking the Nho Que canyon',
      'Quiet terraced hillside villages',
    ],
    thingsToDo: [
      'Scenic mountain routes',
      'Local villages',
      'Mountain viewpoints',
      'Cultural exploration',
      'Guided loop experiences',
    ],
    suggestedItinerary: [
      { day: 'Day 1', title: 'Ha Giang City to Yen Minh', details: 'Begin the guided loop across Quan Ba pass, stopping at panoramic limestone overlooks.' },
      { day: 'Day 2', title: 'Yen Minh to Dong Van', details: 'Traverse the karst plateau, visit local highland settlements, and stay in a traditional guesthouse.' },
      { day: 'Day 3', title: 'Ma Pi Leng Pass to Du Gia', details: 'Experience dramatic cliffside canyon views before descending into peaceful green valleys.' },
      { day: 'Day 4', title: 'Return to Ha Giang City', details: 'Complete the loop through terraced ridges before onward transfer to Hanoi.' },
    ],
    availableTiers: ['3-star-style', '4-star-style'],
    accommodationSummary: [
      { tier: '3-star-style', label: '3-Star-Style Comfort', options: ['Traditional mountain homestays', 'Comfort guesthouses'] },
      { tier: '4-star-style', label: '4-Star-Style Comfort', options: ['Boutique mountain lodges', 'Premium highland retreats'] },
    ],
    localFoods: [
      { name: 'Pho', description: 'Fragrant rice-noodle soup simmered with herbs and spices.', diet: 'Both Available' },
      { name: 'Banh Cuon', description: 'Delicate steamed rice rolls popular across northern Vietnam for breakfast.', diet: 'Both Available' },
      { name: 'Com Rang', description: 'Wok-fried rice with seasonal greens, egg, and aromatics.', diet: 'Both Available' },
      { name: 'Grilled Pork & Rice', description: 'Char-grilled highland pork served with steamed rice and dipping herbs.', diet: 'Non-Vegetarian' },
      { name: 'Mountain Vegetables & Soups', description: 'Fresh sautéed leafy greens and light broths sourced from valley farms.', diet: 'Vegetarian' },
      { name: 'Tofu-Based Meals', description: 'Tomato-braised or crisp fried tofu dishes available across homestays.', diet: 'Vegetarian' },
    ],
    suggestedMealPlans: ['Half Board (ideal for family-style homestay dinners)', 'Full Board', 'Breakfast Only'],
    travelTips: [
      'Choose a licensed local driver or guided car option unless holding valid motorcycle licensing recognised in Vietnam.',
      'Pack windproof layers; temperatures drop sharply on high passes.',
      'Travel light so luggage can be carried easily along the loop.',
    ],
    importantNotice:
      'Mountain road conditions vary with rainfall and fog. Applicable Vietnam e-visa and border-zone permits must be arranged prior to travel.',
  },
  {
    id: 'gandikota',
    name: 'Gandikota',
    stateOrCountry: 'Andhra Pradesh, India',
    region: 'Domestic',
    theme: 'Canyon exploration and camping',
    shortDescription:
      'Dramatic red-granite gorge carved by the Pennar River, historic fort walls, and quiet stargazing camps.',
    introduction:
      'Known for its sweeping gorge along the Pennar River, Gandikota pairs ancient stone fort architecture with stark canyon panoramas, unforgettable sunrises, and simple riverside or rim-side camping.',
    geography:
      'Erramala hills plateau in Kadapa district, Andhra Pradesh, where the Pennar River cuts through layered red sandstone and quartzite cliffs.',
    bestTimeToVisit:
      'October to February brings comfortable daytime temperatures and crisp nights suited for camping. March to June is typically very hot.',
    seasonTags: ['Winter', 'Post-Monsoon'],
    categories: ['Adventure and Trekking', 'Weekend Trips', 'Cultural Experiences'],
    budgetTier: 'Under ₹10,000',
    approximateBudget: 'Enquiry-based (typically 2 Days / 1 Night weekend trip)',
    suggestedDuration: '2 Days / 1 Night',
    durationCategory: '1–2 Days',
    image: ROAMORA_IMAGES.gandikotaCanyon,
    imageAlt: 'Expansive sunlit canyon ridge and deep river valley landscape at dawn',
    attractions: [
      'Pennar River gorge panoramic boulders',
      'Gandikota Fort ramparts and historic granary',
      'Madhavaraya and Ranganatha temple architecture',
      'Sunset and sunrise canyon ledges',
    ],
    thingsToDo: [
      'Canyon viewpoints',
      'Sunrise and sunset photography',
      'Camping',
      'Nature exploration',
    ],
    suggestedItinerary: [
      { day: 'Day 1', title: 'Fort Walk & Canyon Sunset', details: 'Arrive at Gandikota, check into your camp or guesthouse, explore historic fort monuments, and watch dusk over the gorge.' },
      { day: 'Day 2', title: 'Dawn Over the Gorge & Departure', details: 'Wake early for first light along the canyon rim, enjoy traditional breakfast, and depart late morning.' },
    ],
    availableTiers: ['3-star-style'],
    accommodationSummary: [
      {
        tier: '3-star-style',
        label: 'Basic 3-Star-Style Comfort Tier',
        options: ['Organised camping', 'Comfort lodge or guesthouse'],
      },
    ],
    localFoods: [
      { name: 'Ragi Sangati', description: 'Traditional Rayalaseema finger-millet and rice balls served warm.', diet: 'Vegetarian' },
      { name: 'Pappu & Rice', description: 'Comforting spiced lentil curry over steamed rice with ghee.', diet: 'Vegetarian' },
      { name: 'Andhra-Style Curries', description: 'Flavourful regional vegetable and meat curries tempered with curry leaves.', diet: 'Both Available' },
      { name: 'Pickles', description: 'Tangy homemade mango, gongura, and tomato chutneys.', diet: 'Vegetarian' },
      { name: 'Curd Rice', description: 'Cooling tempered yoghurt rice ideal for warm afternoons.', diet: 'Vegetarian' },
    ],
    suggestedMealPlans: ['Half Board (recommended for camp stays)', 'Breakfast Only'],
    travelTips: [
      'Keep safe distance from unrailed canyon cliff edges, especially during sunrise.',
      'Carry sun protection, torchlight, and plenty of water.',
      'Leave zero litter around camping areas and boulders.',
    ],
    importantNotice:
      'Accommodation in Gandikota is simple and rural; luxury resorts are not located inside the fort area.',
  },
  {
    id: 'kolukkumalai',
    name: 'Kolukkumalai',
    stateOrCountry: 'Kerala, India',
    region: 'Domestic',
    theme: 'Sunrise, tea plantations and mountain adventure',
    shortDescription:
      'High-elevation sunrise ridges above the clouds, historic hillside tea estates, and rugged off-road jeep tracks.',
    introduction:
      'High above the Suryanelli valley near Munnar, Kolukkumalai is celebrated as one of the world’s highest tea-growing ridges—rewarding early risers with sweeping seas of cloud and crisp mountain air.',
    geography:
      'Elevated mountain ridge near the Kerala–Tamil Nadu border exceeding 2,100 m above sea level, accessed via steep estate tracks from Suryanelli.',
    bestTimeToVisit:
      'September to March typically gives clearer sunrise visibility. Monsoon months shroud the peak in heavy cloud and can make jeep tracks slippery.',
    seasonTags: ['Winter', 'Post-Monsoon', 'Summer'],
    categories: ['Mountain Escapes', 'Adventure and Trekking', 'Nature Retreats', 'Weekend Trips'],
    budgetTier: 'Under ₹10,000',
    approximateBudget: 'Enquiry-based (including authorised local jeep transfer)',
    suggestedDuration: '2 Days / 1 Night',
    durationCategory: '1–2 Days',
    image: ROAMORA_IMAGES.kolukkumalaiSunrise,
    imageAlt: 'High-altitude tea slopes catching soft golden sunrise light over misty clouds',
    attractions: [
      'Kolukkumalai sunrise peak viewpoint',
      'Jaguar Rock panoramic ledge',
      'High-altitude orthodox tea plantation slopes',
      'Suryanelli valley trails',
    ],
    thingsToDo: [
      'Sunrise viewpoint',
      'Tea plantation visits',
      'Jeep excursions',
      'Mountain photography',
    ],
    suggestedItinerary: [
      { day: 'Day 1', title: 'Arrival in Suryanelli Valley', details: 'Check into your plantation homestay or hillside retreat and relax with views of the surrounding ridges.' },
      { day: 'Day 2', title: 'Pre-Dawn Jeep Ride & Sunrise', details: 'Board a local 4x4 jeep before dawn to reach the viewpoint, tour nearby tea slopes, return for Kerala breakfast, and depart.' },
    ],
    availableTiers: ['3-star-style', '4-star-style'],
    accommodationSummary: [
      { tier: '3-star-style', label: '3-Star-Style Comfort', options: ['Plantation homestays', 'Mountain guesthouses'] },
      { tier: '4-star-style', label: '4-Star-Style Comfort', options: ['Boutique plantation resorts', 'Premium hillside retreats'] },
    ],
    localFoods: [
      { name: 'Puttu & Kadala Curry', description: 'Steamed rice-coconut cake served with spiced black chickpea curry.', diet: 'Vegetarian' },
      { name: 'Appam & Stew', description: 'Soft lacy hoppers accompanied by mild aromatic coconut-milk stew.', diet: 'Both Available' },
      { name: 'Idiyappam', description: 'Steamed string hoppers ideal for a light mountain breakfast.', diet: 'Vegetarian' },
      { name: 'Kerala Meals', description: 'Wholesome regional lunch with red rice, sambar, and seasonal vegetables.', diet: 'Both Available' },
      { name: 'Banana Fritters & Tea', description: 'Warm pazham pori paired with freshly brewed highland orthodox tea.', diet: 'Vegetarian' },
    ],
    suggestedMealPlans: ['Breakfast Only', 'Half Board'],
    travelTips: [
      'The jeep track is bumpy—avoid it if you have acute back issues or prefer smooth roads.',
      'Dress warmly for pre-dawn winds at the summit.',
      'Verify estate entry tickets and jeep schedules through local operators.',
    ],
    importantNotice:
      'Sunrise visibility depends entirely on morning cloud cover and weather conditions.',
  },
  {
    id: 'tirthan-valley',
    name: 'Tirthan Valley',
    stateOrCountry: 'Himachal Pradesh, India',
    region: 'Domestic',
    theme: 'Riverside nature and mountain exploration',
    shortDescription:
      'Quiet glacial riverbanks, wooden Himalayan homestays, forested trails, and unhurried village life.',
    introduction:
      'Far quieter than commercial hill stations, Tirthan Valley winds alongside the clear Tirthan River near the Great Himalayan National Park buffer zone—welcoming travellers seeking calm, crisp air, and forest walks.',
    geography:
      'Narrow wooded valley in Kullu district at roughly 1,600 m elevation, dotted with small slate-roofed villages such as Gushaini, Nagini, and Banjar.',
    bestTimeToVisit:
      'March to June and September to November offer pleasant walking weather and clear river views. Winter brings cold quiet nights; July to August sees heavy rain.',
    seasonTags: ['Spring', 'Summer', 'Post-Monsoon'],
    categories: ['Nature Retreats', 'Mountain Escapes', 'Adventure and Trekking', 'Family Vacations'],
    budgetTier: '₹10,000 – ₹25,000',
    approximateBudget: 'Enquiry-based (3 to 4 nights recommended)',
    suggestedDuration: '4 Days / 3 Nights',
    durationCategory: '3–4 Days',
    image: ROAMORA_IMAGES.tirthanRiver,
    imageAlt: 'Warm timber mountain cottage opening onto misty green forest canopy in Tirthan Valley',
    attractions: [
      'Tirthan River pebble banks',
      'Chhoie waterfall trail',
      'Jibhi and Jalori Pass scenic drives (weather permitting)',
      'Traditional Kath-Kuni timber-and-stone villages',
    ],
    thingsToDo: [
      'Riverside relaxation',
      'Nature trails',
      'Village experiences',
      'Mountain photography',
      'Local food exploration',
    ],
    suggestedItinerary: [
      { day: 'Day 1', title: 'Riverside Check-In', details: 'Arrive in Gushaini or Nagini, settle by the river, and unwind with hot tea.' },
      { day: 'Day 2', title: 'Forest Trail & Waterfall Walk', details: 'Walk shaded trails to Chhoie waterfall and visit a neighbouring hillside village.' },
      { day: 'Day 3', title: 'High Pass & Cedar Lakes (Seasonal)', details: 'Drive toward Jalori Pass for panoramic ridge views if roads are open, or enjoy a slow day by the river.' },
      { day: 'Day 4', title: 'Quiet Morning & Departure', details: 'Enjoy home-cooked breakfast before heading onward.' },
    ],
    availableTiers: ['3-star-style', '4-star-style'],
    accommodationSummary: [
      { tier: '3-star-style', label: '3-Star-Style Comfort', options: ['Riverside homestays', 'Valley guesthouses'] },
      { tier: '4-star-style', label: '4-Star-Style Comfort', options: ['Boutique wooden cottages', 'Premium eco-lodges'] },
    ],
    localFoods: [
      { name: 'Siddu', description: 'Warm stuffed steamed Himachali bread dipped in clarified butter and chutney.', diet: 'Vegetarian' },
      { name: 'Madra', description: 'Traditional yoghurt-based chickpea curry flavoured with cardamom and cloves.', diet: 'Vegetarian' },
      { name: 'Babru', description: 'Savory black-gram stuffed flatbread.', diet: 'Vegetarian' },
      { name: 'Rajma Chawal & Seasonal Vegetables', description: 'Home-style mountain beans, steamed rice, and locally grown greens.', diet: 'Vegetarian' },
      { name: 'Trout (Lawfully Sourced)', description: 'Pan-seared valley trout offered only where lawfully sourced and seasonally available.', diet: 'Non-Vegetarian' },
    ],
    suggestedMealPlans: ['Half Board (highly recommended in rural valley stays)', 'Full Board'],
    travelTips: [
      'Respect quiet hours and river cleanliness guidelines.',
      'Entry inside the core Great Himalayan National Park requires official permits.',
      'Mobile network strength varies across deeper valley pockets.',
    ],
    importantNotice:
      'Trout availability and high-pass access are subject to local seasonal rules and weather.',
  },
  {
    id: 'majuli',
    name: 'Majuli',
    stateOrCountry: 'Assam, India',
    region: 'Domestic',
    theme: 'River island and cultural exploration',
    shortDescription:
      'Broad Brahmaputra wetlands, centuries-old Satra monasteries, mask-making artisans, and serene bamboo homestays.',
    introduction:
      'Floating in the wide channel of the Brahmaputra River, Majuli is celebrated for its Neo-Vaishnavite Satra heritage, warm Mising community villages, migratory birds, and peaceful cycling lanes.',
    geography:
      'Low-lying alluvial river island in upper Assam, reached via ferry crossing from Nimati Ghat near Jorhat (subject to river levels).',
    bestTimeToVisit:
      'October to March brings dry, mild days, comfortable ferry crossings, and vibrant cultural festivals. Monsoon months (June to September) cause high river levels and seasonal flooding.',
    seasonTags: ['Winter', 'Post-Monsoon'],
    categories: ['Cultural Experiences', 'Nature Retreats'],
    budgetTier: '₹10,000 – ₹25,000',
    approximateBudget: 'Enquiry-based (2 to 3 nights on the island)',
    suggestedDuration: '3 Days / 2 Nights',
    durationCategory: '3–4 Days',
    image: ROAMORA_IMAGES.majuliIsland,
    imageAlt: 'Lush green rural valley and wooden pavilion evoking peaceful river-island landscapes in Majuli',
    attractions: [
      'Kamalabari, Auniati, and Samaguri Satras',
      'Traditional bamboo mask-making workshops',
      'Mising stilt-house villages and handloom weavers',
      'Brahmaputra sunset banks and birding wetlands',
    ],
    thingsToDo: [
      'River island exploration',
      'Local village visits',
      'Cultural experiences',
      'Traditional food experiences',
      'Nature photography',
    ],
    suggestedItinerary: [
      { day: 'Day 1', title: 'Ferry Across the Brahmaputra', details: 'Cross from Nimati Ghat to Majuli, settle into a community homestay, and watch dusk over the river.' },
      { day: 'Day 2', title: 'Satra Heritage & Artisan Villages', details: 'Cycle or ride quietly between mask-making workshops, weaving looms, and historic monasteries.' },
      { day: 'Day 3', title: 'Wetland Morning & Return Ferry', details: 'Enjoy a quiet rural breakfast before taking the morning ferry back toward Jorhat.' },
    ],
    availableTiers: ['3-star-style'],
    accommodationSummary: [
      {
        tier: '3-star-style',
        label: '3-Star-Style Comfort',
        options: ['Community homestays', 'Eco-lodges'],
      },
    ],
    localFoods: [
      { name: 'Assamese Khar', description: 'Distinctive traditional alkaline starter prepared with raw papaya or greens.', diet: 'Vegetarian' },
      { name: 'Maas Tenga', description: 'Light, tangy Assamese fish curry soured with tomato, elephant apple, or lime.', diet: 'Non-Vegetarian' },
      { name: 'Rice & Dal', description: 'Staple fragrant local rice paired with gently spiced lentils.', diet: 'Vegetarian' },
      { name: 'Seasonal Leafy Vegetables', description: 'Freshly foraged and farm-grown greens lightly steamed or sautéed.', diet: 'Vegetarian' },
      { name: 'Traditional Rice-Based Dishes', description: 'Pitha and sticky-rice preparations served during morning tea.', diet: 'Vegetarian' },
    ],
    suggestedMealPlans: ['Half Board', 'Full Board'],
    travelTips: [
      'Confirm ferry departure windows on the day of travel, as river conditions affect timings.',
      'Ask permission before photographing artisans or monastery prayer halls.',
      'Carry cash; ATM connectivity can be intermittent on the island.',
    ],
    importantNotice:
      'Only community homestays and modest eco-lodges operate on Majuli; luxury resorts are not available.',
  },
  {
    id: 'dzukou-valley',
    name: 'Dzükou Valley',
    stateOrCountry: 'Nagaland, India',
    region: 'Domestic',
    theme: 'Trekking and valley camping',
    shortDescription:
      'High-altitude rolling bamboo meadows, winding valley streams, and rewarding Himalayan frontier trekking.',
    introduction:
      'Straddling the border of Nagaland and Manipur at over 2,400 m, Dzükou Valley captivates trekkers with emerald dwarf-bamboo hills, crisp mountain solitude, and seasonal wildflowers.',
    geography:
      'Elevated amphitheatre valley accessed via steep forested trails from Viswema or Zakhama villages near Kohima.',
    bestTimeToVisit:
      'June to July is prized for seasonal valley lilies (expect rain and muddy trails). October to March offers drier skies and cold, crisp camping nights.',
    seasonTags: ['Post-Monsoon', 'Winter', 'Monsoon'],
    categories: ['Adventure and Trekking', 'Mountain Escapes'],
    budgetTier: 'Under ₹10,000',
    approximateBudget: 'Enquiry-based (depends on guide, permit, and shelter arrangements)',
    suggestedDuration: '3 Days / 2 Nights',
    durationCategory: '3–4 Days',
    image: ROAMORA_IMAGES.dzukouMeadow,
    imageAlt: 'High misty mountain ridge trail and rolling green valley representing Dzükou Valley trek',
    specialAdvisory:
      'Important trekking advisory: There are NO luxury hotel facilities inside Dzükou Valley. Accommodation and food inside the valley are strictly basic (shared shelters or permitted trekking camps) and remain subject to local community arrangements, valid access permissions (including ILP where required), and weather conditions.',
    attractions: [
      'Rolling dwarf-bamboo hills and winding valley streams',
      'Ridge viewpoint overlooking the valley floor',
      'Seasonal alpine flora and wild Dzükou lilies',
      'Nearby Naga heritage villages around Kohima',
    ],
    thingsToDo: [
      'Trekking',
      'Valley landscapes',
      'Camping where permitted',
      'Nature photography',
    ],
    suggestedItinerary: [
      { day: 'Day 1', title: 'Kohima Arrival & Preparation', details: 'Stay overnight at a basic Kohima guesthouse, verify permits, and pack essential trekking gear.' },
      { day: 'Day 2', title: 'Ascent to Dzükou Valley', details: 'Drive to Viswema trailhead, trek upward with a local guide, and settle into basic valley shelter or permitted camp.' },
      { day: 'Day 3', title: 'Morning Valley Exploration & Descent', details: 'Catch sunrise across the bamboo ridges, trek back down to the roadhead, and return to Kohima.' },
    ],
    availableTiers: ['3-star-style'],
    accommodationSummary: [
      {
        tier: '3-star-style',
        label: 'Basic 3-Star-Style Comfort Tier (Trekking)',
        options: [
          'Trekking camps (where permitted)',
          'Basic valley shelters',
          'Kohima guesthouses before or after the trek',
        ],
      },
    ],
    localFoods: [
      { name: 'Rice & Vegetable Curry', description: 'Simple, warming trail meals cooked fresh at base shelters.', diet: 'Vegetarian' },
      { name: 'Seasonal Greens', description: 'Lightly boiled local greens paired with salt and herbs.', diet: 'Vegetarian' },
      { name: 'Eggs', description: 'Basic protein additions prepared where supplies allow.', diet: 'Non-Vegetarian' },
      { name: 'Simple Local Meals', description: 'Hearty rustic plates served in Kohima before and after the hike.', diet: 'Both Available' },
      { name: 'Hot Beverages', description: 'Black tea and warm water essential in cool evening air.', diet: 'Vegetarian' },
    ],
    suggestedMealPlans: ['Simple Trek Meal Arrangements (subject to local supply)', 'Breakfast Only (in Kohima)'],
    travelTips: [
      'Indian domestic visitors require an Inner Line Permit (ILP) to enter Nagaland; verify current rules before travel.',
      'Carry out every single piece of plastic or non-biodegradable waste.',
      'Good physical fitness, waterproof layers, and warm sleeping gear are essential.',
    ],
    importantNotice:
      'Access, camping permissions, shelter space, and meal supplies are managed locally and may change with weather or conservation rules.',
  },
  {
    id: 'ziro-valley',
    name: 'Ziro Valley',
    stateOrCountry: 'Arunachal Pradesh, India',
    region: 'Domestic',
    theme: 'Cultural tourism and mountain landscapes',
    shortDescription:
      'Pine-ringed paddy plains, living Apatani village traditions, quiet walks, and slow eastern Himalayan days.',
    introduction:
      'Cradled in the Lower Subansiri district of Arunachal Pradesh, Ziro Valley is home to the Apatani community—celebrated for sustainable paddy-cum-fish farming, bamboo groves, and warm village hospitality.',
    geography:
      'Flat, lush high-altitude plateau around 1,500 m surrounded by blue-pine and bamboo hills.',
    bestTimeToVisit:
      'March to October brings lush green or golden rice fields and mild days (September hosts cultural gatherings). November to February is crisp, bright, and chilly at night.',
    seasonTags: ['Spring', 'Summer', 'Post-Monsoon', 'Winter'],
    categories: ['Cultural Experiences', 'Nature Retreats', 'Mountain Escapes'],
    budgetTier: '₹10,000 – ₹25,000',
    approximateBudget: 'Enquiry-based (includes permit guidance and road transfers)',
    suggestedDuration: '4 Days / 3 Nights',
    durationCategory: '3–4 Days',
    image: ROAMORA_IMAGES.ziroValley,
    imageAlt: 'Lush terraced green rice plains surrounded by forested hills resembling Ziro Valley',
    attractions: [
      'Hong, Hari, and Hija Apatani villages',
      'Paddy-cum-fish agricultural plains',
      'Kile Pakho pine ridge viewpoint',
      'Local bamboo craft workshops',
    ],
    thingsToDo: [
      'Village exploration',
      'Cultural learning',
      'Nature walks',
      'Rice field photography',
      'Local cuisine',
    ],
    suggestedItinerary: [
      { day: 'Day 1', title: 'Arrival in Ziro Valley', details: 'Arrive by road from Itanagar or Naharlagun and settle into an Apatani village homestay.' },
      { day: 'Day 2', title: 'Apatani Village & Farming Walk', details: 'Walk gently across paddy embankments with a local host learning about traditional water management and bamboo crafts.' },
      { day: 'Day 3', title: 'Pine Ridges & Local Cuisine', details: 'Visit Kile Pakho viewpoint, browse local markets, and enjoy a home-cooked seasonal dinner.' },
      { day: 'Day 4', title: 'Morning Mist & Onward Journey', details: 'Take final rice-field photographs before departing.' },
    ],
    availableTiers: ['3-star-style'],
    accommodationSummary: [
      {
        tier: '3-star-style',
        label: '3-Star-Style Comfort',
        options: ['Apatani village homestays', 'Valley guesthouses'],
      },
    ],
    localFoods: [
      { name: 'Rice & Bamboo Shoot Preparations', description: 'Steamed local rice served with fragrant fermented or fresh bamboo shoots.', diet: 'Vegetarian' },
      { name: 'Smoked Pork (Where Available)', description: 'Traditional highland smoked pork cooked with herbs and greens.', diet: 'Non-Vegetarian' },
      { name: 'Seasonal Vegetables', description: 'Boiled and lightly seasoned hill vegetables straight from village gardens.', diet: 'Vegetarian' },
      { name: 'Fish Preparations', description: 'Fresh local fish simmered gently with ginger and aromatic herbs.', diet: 'Non-Vegetarian' },
      { name: 'Local Rice-Based Dishes', description: 'Simple wholesome dishes anchored in indigenous valley rice varieties.', diet: 'Vegetarian' },
    ],
    suggestedMealPlans: ['Half Board', 'Full Board'],
    travelTips: [
      'Inner Line Permit (ILP) is mandatory for domestic Indian visitors; international visitors require a Protected Area Permit (PAP).',
      'Always seek respectful consent before photographing village elders or private homes.',
      'Pack light woollens year-round for cool plateau evenings.',
    ],
    importantNotice:
      'Permit requirements are regulated by the Government of Arunachal Pradesh and must be verified prior to travel.',
  },
  ...EXTRA_DESTINATIONS,
];

export const UPCOMING_DESTINATIONS: UpcomingDestination[] = [
  {
    id: 'dubai',
    name: 'Dubai',
    country: 'United Arab Emirates',
    note: 'Future international catalogue entry — detailed package and stay concepts will be added once verified.',
    image: ROAMORA_IMAGES.boutiqueStay,
    imageAlt: 'Placeholder architectural hospitality aesthetic for upcoming Dubai listing',
  },
  {
    id: 'singapore',
    name: 'Singapore',
    country: 'Singapore',
    note: 'Future international catalogue entry — detailed package and stay concepts will be added once verified.',
    image: ROAMORA_IMAGES.teaPlantations,
    imageAlt: 'Lush tropical greenery placeholder aesthetic for upcoming Singapore listing',
  },
  {
    id: 'thailand',
    name: 'Thailand',
    country: 'Thailand',
    note: 'Future international catalogue entry — detailed package and stay concepts will be added once verified.',
    image: ROAMORA_IMAGES.coastalBeach,
    imageAlt: 'Turquoise tropical beach aesthetic for upcoming Thailand listing',
  },
];
