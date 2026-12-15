import { FaqGroup, JournalArticle, PolicyType } from '../types/roamora';
import { ROAMORA_IMAGES } from './destinations';

export const MEAL_PLANS = [
  {
    id: 'Breakfast Only',
    title: 'Breakfast Only',
    summary: 'Daily morning breakfast served at your selected accommodation.',
    idealFor: 'Travellers who enjoy exploring local cafés, town eateries, and regional food stalls during the day.',
  },
  {
    id: 'Half Board',
    title: 'Half Board',
    summary: 'Daily breakfast and evening dinner included at your stay.',
    idealFor: 'Remote plantation homestays, valley lodges, and mountain retreats where dining out at night is limited.',
  },
  {
    id: 'Full Board',
    title: 'Full Board',
    summary: 'Daily breakfast, lunch, and dinner arranged throughout the stay.',
    idealFor: 'Island guesthouses, unhurried retreats, or family trips preferring seamless all-day dining.',
  },
] as const;

export const FOOD_PREFERENCES = [
  { id: 'Vegetarian', label: 'Vegetarian', note: 'Widely available across domestic and international stays.' },
  { id: 'Non-vegetarian', label: 'Non-vegetarian', note: 'Includes regional seafood, poultry, or local meat dishes.' },
  { id: 'Vegan', label: 'Vegan', note: 'Plant-based dishes arranged with prior notice.' },
  { id: 'Jain', label: 'Jain (subject to provider confirmation)', note: 'Confirmed with accommodation kitchen before finalising.' },
  {
    id: 'No onion and garlic',
    label: 'No onion & garlic (subject to provider confirmation)',
    note: 'Available at select stays when requested during enquiry.',
  },
  {
    id: 'Special dietary',
    label: 'Special dietary requirements / allergies',
    note: 'Share allergy details clearly in your enquiry form notes.',
  },
] as const;

export const JOURNAL_ARTICLES: JournalArticle[] = [
  {
    id: 'coffee-trails-coorg',
    title: 'Exploring the Coffee Trails of Coorg',
    category: 'Destination Guides',
    readTime: '5 min read',
    dateLabel: 'Updated 2026',
    intro:
      'Beyond busy viewpoints, Coorg rewards travellers who slow down inside shade-grown coffee estates, listen to morning birdsong, and learn how pepper vines and Arabica beans grow side by side.',
    content: [
      'A walk through a Kodagu plantation at 7 a.m. carries the unmistakable scent of damp red earth, cardamom leaves, and roasting coffee drifting from a homestay veranda. Unlike open monoculture farms, traditional Coorg estates thrive beneath tall silver-oak and native forest canopies.',
      'Between December and February, estates hum quietly with hand-picking season, while March and April bring brief white coffee-blossom showers that perfume entire valleys. Staying inside a small family homestay or boutique estate lets you step directly onto shaded trails without spending hours in highway traffic.',
      'Pair your morning walk with warm akki rotti, coconut chutney, and freshly brewed filter coffee served hot—then save the late afternoon for Abbey Falls or a quiet sunset ridge outside Madikeri.',
    ],
    tips: [
      'Wear closed-toe walking shoes; morning dew and monsoon leeches are common on shaded estate paths.',
      'Book an early-morning guided walk so you catch cool temperatures and active birdlife.',
      'Buy whole roasted beans rather than pre-ground packets if you want the aroma to last at home.',
    ],
    relatedDestinationId: 'coorg',
    relatedPackageId: 'pkg-coorg-nature',
    image: ROAMORA_IMAGES.teaPlantations,
    imageAlt: 'Misty rolling green coffee and spice estate path in Coorg',
  },
  {
    id: 'sunrise-kolukkumalai',
    title: 'A Sunrise Journey Through Kolukkumalai',
    category: 'Adventure Stories',
    readTime: '4 min read',
    dateLabel: 'Updated 2026',
    intro:
      'Setting off in a 4x4 jeep before first light from Suryanelli leads to one of South India’s highest tea ridges—where valleys fill with drifting white cloud just before the sun clears the horizon.',
    content: [
      'At 4:30 a.m., the air in Suryanelli is sharp enough to make you zip up your jacket. Local jeeps rumble steadily up rocky hairpin estate tracks that ordinary sedans cannot climb, headlights catching endless rows of dark green tea bushes.',
      'Reaching the upper ridge before dawn is worth every bump. As the sky shifts from deep slate to soft amber, distant mountain peaks emerge like islands above a sea of silver valley fog.',
      'Once the sun warms the ridge, linger for a freshly brewed cup of high-grown orthodox tea before descending slowly to a generous Kerala breakfast of hot puttu and kadala curry.',
    ],
    tips: [
      'Hold onto grab bars during the rocky off-road jeep ascent and avoid heavy breakfasts beforehand.',
      'Carry a light windbreaker and beanie—dawn ridge breezes feel much colder than Munnar town.',
      'Cloud cover shifts rapidly; build a flexible morning window into your trip if photography is a priority.',
    ],
    relatedDestinationId: 'kolukkumalai',
    relatedPackageId: 'pkg-kolukkumalai-sunrise',
    image: ROAMORA_IMAGES.heroMountains,
    imageAlt: 'Golden sunrise breaking over misty mountain peaks above a sea of valley clouds',
  },
  {
    id: 'coastal-beauty-gokarna',
    title: 'The Coastal Beauty of Gokarna',
    category: 'Budget Travel',
    readTime: '4 min read',
    dateLabel: 'Updated 2026',
    intro:
      'Where rocky headlands separate quiet sandy crescents, Gokarna lets you explore four distinct beaches on foot in a single unhurried morning.',
    content: [
      'Gokarna moves at a gentler tempo than larger beach hubs. In the heart of town, narrow streets carry incense and morning temple bells; a short ride away, Kudle and Om Beach curve gently toward the Arabian Sea.',
      'One of the simplest pleasures here is the coastal walk connecting Kudle Beach over red laterite cliffs to Om Beach and onward to smaller coves. Start just after sunrise to walk in cool shade and watch fishing boats glide past offshore rocks.',
      'Even on a modest weekend budget, travellers can enjoy comfortable beachside guesthouses, crisp neer dosa breakfasts, and freshly prepared fish curry rice overlooking the water.',
    ],
    tips: [
      'Pack at least two litres of water and sun protection before setting out on headland trails.',
      'Wear sandals with firm heel straps or lightweight trainers rather than flat flip-flops.',
      'Check sea flags and local advisories before swimming, as currents vary by cove.',
    ],
    relatedDestinationId: 'gokarna',
    relatedPackageId: 'pkg-gokarna-coastal',
    image: ROAMORA_IMAGES.coastalBeach,
    imageAlt: 'Quiet palm-lined beach and rocky cliffs along the Gokarna coastline',
  },
  {
    id: 'green-valleys-munnar',
    title: 'Discovering the Green Valleys of Munnar',
    category: 'Destination Guides',
    readTime: '5 min read',
    dateLabel: 'Updated 2026',
    intro:
      'From sculpted Kannan Devan tea slopes to quiet cardamom valleys, here is how to plan a calm, crowd-free stay in Kerala’s favourite hill station.',
    content: [
      'Most first-time visitors try to pack every viewpoint around Munnar into one rushed afternoon. Yet the real charm of the region appears when you step slightly away from the busy town junction into quieter ridges such as Chithirapuram, Devikulam, or Pallivasal.',
      'Start mornings early while sunlight slants sideways across freshly pruned tea terraces. Midday works well for visiting the tea museum, pausing over a banana-leaf Kerala meal, or simply reading on a balcony as mist rolls across the slope.',
      'Whether you choose a welcoming family homestay or a secluded hillside villa, leaving space between stops turns Munnar from a checklist into a restorative break.',
    ],
    tips: [
      'Choose accommodation slightly outside main town traffic for uninterrupted valley views.',
      'Keep evenings free—mountain fog reduces visibility quickly after dusk.',
      'Support local spice cooperatives and ask about estate walking rules before stepping into planted rows.',
    ],
    relatedDestinationId: 'munnar',
    relatedPackageId: 'pkg-munnar-green',
    image: ROAMORA_IMAGES.teaPlantations,
    imageAlt: 'Sculpted emerald tea slopes draped in soft morning fog in Munnar',
  },
  {
    id: 'first-timers-guide-bali',
    title: "A Complete First-Timer's Guide to Bali",
    category: 'International Travel',
    readTime: '6 min read',
    dateLabel: 'Updated 2026',
    intro:
      'Skip endless traffic loops and discover East Bali’s Sidemen Valley—where terraced rice paddies, weaving artisans, and quiet morning views of Mount Agung define the island.',
    content: [
      'First-time travellers often hear only about southern Bali’s beach clubs, yet the island’s interior valleys feel a world apart. Sidemen, roughly ninety minutes east of Ubud, preserves traditional irrigation canals, shaded footpath loops, and warm family compounds.',
      'Food is equally welcoming for Indian travellers: local warungs serve fragrant nasi goreng, steamed gado-gado with warm peanut sauce, spiced tempeh, tofu dishes, and fresh tropical fruit at approachable prices.',
      'Plan fewer hotel changes and spend at least three or four nights in one valley base so you actually experience village mornings instead of unpacking every evening.',
    ],
    tips: [
      'Verify passport validity (typically 6+ months) and current Indonesian visa rules ahead of departure.',
      'Carry a modest sarong and shoulder wrap if planning temple visits.',
      'Hire an experienced local driver for inter-region transfers rather than navigating narrow rural lanes yourself.',
    ],
    relatedDestinationId: 'bali-sidemen',
    relatedPackageId: 'pkg-bali-sidemen',
    image: ROAMORA_IMAGES.baliTerraces,
    imageAlt: 'Stepped green rice paddies overlooking Mount Agung in Sidemen, Bali',
  },
  {
    id: 'island-life-fulidhoo',
    title: 'Exploring the Island Life of Fulidhoo',
    category: 'Sustainable Tourism',
    readTime: '5 min read',
    dateLabel: 'Updated 2026',
    intro:
      'Discover how staying on a local Maldivian community island offers clear blue lagoons, meaningful cultural connection, and an honest alternative to private resorts.',
    content: [
      'Fulidhoo in Vaavu Atoll shows a quieter, more personal side of the Maldives. Because it is an inhabited local island rather than a private resort enclave, your stay directly supports local guesthouse hosts, boat captains, and small island kitchens.',
      'Mornings begin slowly with mas huni—fresh tuna mixed with grated coconut, lime, and warm roshi flatbread—before walking barefoot along soft white coral paths to the designated tourist beach or joining an authorised snorkelling boat.',
      'Understanding local norms makes the visit effortless: dress modestly while strolling village streets, save swimwear for the designated bikini beach, and choose reef-safe sunscreen to protect the surrounding lagoon.',
    ],
    tips: [
      'Respect local customs and prayer-time quiet across community lanes.',
      'Leave extra buffer time between island boat transfers and international flights from Malé.',
      'Carry a reusable water bottle to minimise single-use plastic on small islands.',
    ],
    relatedDestinationId: 'fulidhoo-maldives',
    relatedPackageId: 'pkg-fulidhoo-island',
    image: ROAMORA_IMAGES.coastalBeach,
    imageAlt: 'Clear turquoise tropical lagoon and palm beach in Fulidhoo, Maldives',
  },
  {
    id: 'guide-ha-giang-loop',
    title: "A Traveller's Guide to the Ha Giang Loop",
    category: 'Adventure Stories',
    readTime: '6 min read',
    dateLabel: 'Updated 2026',
    intro:
      'Everything you need to know about pacing northern Vietnam’s iconic limestone mountain circuit safely, comfortably, and respectfully.',
    content: [
      'Few road journeys rival the sheer scale of northern Vietnam’s Dong Van Karst Plateau. Over three to four days, the Ha Giang Loop rises from river valleys past jagged grey peaks, terraced cornfields, and weekly highland markets.',
      'Travellers do not need to ride a motorbike themselves to experience the route. Guided car tours and licensed local “easy-rider” drivers let you take in cliffside panoramas such as Ma Pi Leng Pass safely while supporting local livelihoods.',
      'Evenings inside traditional wooden homestays are a highlight in their own right—bringing travellers together over steaming bowls of pho, sautéed mountain greens, braised tofu, and warm green tea.',
    ],
    tips: [
      'Do not drive a motorbike yourself without legal licensing recognised in Vietnam and appropriate insurance.',
      'Pack layers: bright sunny valleys can turn cool and windy atop 1,500-metre passes.',
      'Bring a small daypack for the loop and leave large suitcases safely stored at Ha Giang City.',
    ],
    relatedDestinationId: 'ha-giang',
    relatedPackageId: 'pkg-ha-giang-loop',
    image: ROAMORA_IMAGES.heroMountains,
    imageAlt: 'Misty high mountain ridges representing the Ha Giang Loop in Vietnam',
  },
  {
    id: 'first-himalayan-escape',
    title: 'Planning Your First Himalayan Escape',
    category: 'Food and Culture',
    readTime: '5 min read',
    dateLabel: 'Updated 2026',
    intro:
      'How to choose between lively Manali and quiet Tirthan Valley, pack smartly for shifting mountain weather, and enjoy hearty regional Himachali cuisine.',
    content: [
      'Choosing your first Himachal Pradesh holiday comes down to pace. Manali offers grand alpine passes, seasonal snow excursions, and bustling Old Manali cafés, while Tirthan Valley slows everything down to the sound of a clear glacial river and quiet cedar forests.',
      'Smart packing makes mountain travel far easier: instead of one bulky coat, layer a breathable base shirt, a fleece mid-layer, and a windproof outer shell so you stay comfortable from sunny noon walks to chilly evenings.',
      'Make time for regional dishes beyond standard café menus—order steamed walnut-stuffed siddu dipped in warm ghee, comforting rajma chawal, yoghurt-based madra, or a steaming bowl of thukpa after a forest walk.',
    ],
    tips: [
      'Plan realistic road-transfer times; mountain kilometres take far longer than flat highways.',
      'Stay hydrated and avoid over-scheduling your very first day at higher elevations.',
      'Keep a flexible backup day during winter or monsoon travel in case of weather delays.',
    ],
    relatedDestinationId: 'manali',
    relatedPackageId: 'pkg-manali-mountain',
    image: ROAMORA_IMAGES.regionalCuisine,
    imageAlt: 'Traditional authentic regional meal served fresh with aromatic curries and warm hospitality',
  },
];

export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: 'general',
    title: 'General Questions',
    items: [
      {
        question: 'What is ROAMORA?',
        answer:
          'ROAMORA is a travel discovery and holiday planning platform created as an MCA academic demonstration project. It brings domestic and international destination guides, sample travel packages, accommodation concepts, regional food information, and customised travel enquiry forms together in one place.',
      },
      {
        question: 'Which destinations are available?',
        answer:
          'The directory currently features 30 detailed destinations: 11 local & regional South India getaways (Coorg, Gokarna, Munnar, Gandikota, Kolukkumalai, Chikmagalur, Hampi, Sakleshpur, Wayanad, Badami & Pattadakal, and Dandeli), 11 national destinations across India (Manali, Goa, Tirthan Valley, Majuli, Dzükou Valley, Ziro Valley, Spiti Valley, Dawki & Shnongpdeng, Udaipur & Kumbhalgarh, Swaraj Dweep / Havelock, and Orchha), and 8 international destinations (Bali – Sidemen, Nusa Penida, Fulidhoo in the Maldives, Ha Giang Loop, Sapa & Mu Cang Chai, Ella in Sri Lanka, Paro & Punakha in Bhutan, and Kyōto & Arashiyama in Japan), plus expandable future listings for Dubai, Singapore, and Thailand.',
      },
      {
        question: 'Does ROAMORA offer domestic and international trips?',
        answer:
          'Yes. Both Indian domestic getaways and select international travel experiences are represented in our catalogue and custom enquiry planner.',
      },
      {
        question: 'Can I customise my itinerary?',
        answer:
          'Yes. Use the Custom Trip Planning page to specify your preferred destination, travel dates, duration, travel style, accommodation comfort tier, room type, meal plan, dietary preferences, and budget range.',
      },
    ],
  },
  {
    id: 'packages',
    title: 'Package Questions',
    items: [
      {
        question: 'What is included in a travel package?',
        answer:
          'Each package detail sheet clearly lists included and excluded services. Sample packages typically cover the illustrative stay concept, selected meal plan (such as daily breakfast), and curated sightseeing notes.',
      },
      {
        question: 'Are flights included?',
        answer:
          'No. Intercity and international flights, trains, visas, and travel insurance are excluded by default unless specifically requested and quoted during custom planning.',
      },
      {
        question: 'Can I choose my accommodation?',
        answer:
          'Yes. Depending on the destination, you may indicate a preference for 3-star-style, 4-star-style, or 5-star-style comfort categories, or specific property types such as homestays, cottages, eco-lodges, or camping.',
      },
      {
        question: 'Can I select a meal plan?',
        answer:
          'Yes. You can select Breakfast Only, Half Board (breakfast and dinner), or Full Board (breakfast, lunch, and dinner) in both the Food & Experiences planner and the Custom Trip Planning form.',
      },
      {
        question: 'Are package prices fixed?',
        answer:
          'No. All displayed INR prices are illustrative academic demonstration figures, not live quotations or guaranteed fares. Actual trip costs depend on travel dates, availability, group size, stay tier, and transport choices.',
      },
    ],
  },
  {
    id: 'accommodation',
    title: 'Accommodation Questions',
    items: [
      {
        question: 'What are the available comfort categories?',
        answer:
          'ROAMORA groups stay concepts into three transparent comfort categories: 3-star-style comfort (homestays, guesthouses, standard hotels, eco-lodges, trekking camps), 4-star-style comfort (boutique resorts, premium cottages, plantation retreats), and 5-star-style comfort (luxury resorts, private villas, premium suites). Only realistic tiers are shown for each destination.',
      },
      {
        question: 'Are homestays available?',
        answer:
          'Yes. Homestays are featured across destinations including Coorg, Munnar, Kolukkumalai, Tirthan Valley, Majuli, Ziro Valley, Ha Giang Loop, and Bali (Sidemen).',
      },
      {
        question: 'Can I request a private room?',
        answer:
          'Yes. The Custom Trip Planning form lets you choose between shared rooms, private rooms, premium rooms, or independent villas/cottages where available. In remote trekking zones like Dzükou Valley, only basic shared shelters or permitted tents operate.',
      },
      {
        question: 'Are hotel ratings verified?',
        answer:
          'No. Accommodation listings on ROAMORA are illustrative stay concepts for academic demonstration. We do not claim verified third-party star classifications, live hotel inventory, or commercial supplier partnerships.',
      },
    ],
  },
  {
    id: 'food',
    title: 'Food Questions',
    items: [
      {
        question: 'Can I request vegetarian food?',
        answer:
          'Yes. Vegetarian preferences are supported across all domestic and international destinations, and local food guides clearly distinguish vegetarian and non-vegetarian dishes.',
      },
      {
        question: 'Are vegan and Jain meals available?',
        answer:
          'Vegan options can be requested with advance notice. Jain meals and no-onion-no-garlic preparations are always subject to individual kitchen and provider confirmation before any trip is finalised.',
      },
      {
        question: 'Can I mention food allergies?',
        answer:
          'Yes. Please note any food allergies or medical dietary requirements in the special requests section of the Custom Trip Planning form.',
      },
      {
        question: 'Are meals included in every package?',
        answer:
          'Not automatically. Only meals explicitly listed under a package’s meal plan (e.g., daily breakfast) are included. Regional food recommendations shown on destination pages are curated dining guides separate from included package meals.',
      },
    ],
  },
  {
    id: 'enquiry',
    title: 'Enquiry Questions',
    items: [
      {
        question: 'How do I submit a travel enquiry?',
        answer:
          'Navigate to Custom Trip Planning (or click “Plan Your Journey” / “Enquire Now” on any destination or package), complete your travel preferences, and click “Send My Travel Enquiry.”',
      },
      {
        question: 'Does submitting an enquiry confirm my booking?',
        answer:
          'No. A travel enquiry is NOT a confirmed reservation, ticket, or paid booking. It records your preferences so a tailored itinerary and quote can be reviewed.',
      },
      {
        question: 'How will I receive a response?',
        answer:
          'In this demonstration version, submitted enquiries display an on-screen confirmation and are saved locally in your browser session for review. Before commercial launch, connect the form to an email or backend CRM workflow.',
      },
      {
        question: 'Can I change my travel dates?',
        answer:
          'Yes. Since an enquiry is not a locked reservation, you can mark your dates as flexible directly in the form or submit updated dates anytime.',
      },
    ],
  },
];

export const POLICIES: Record<PolicyType, { title: string; updated: string; paragraphs: string[] }> = {
  privacy: {
    title: 'Privacy Policy (Demonstration Template)',
    updated: 'Academic Prototype — 2026',
    paragraphs: [
      'This ROAMORA website is an academic MCA demonstration platform. Information entered into the Custom Trip Planning form, Contact Us form, or Newsletter box is stored only inside your local browser (localStorage) to demonstrate form submission and persistence.',
      'No personal data entered during a local preview is transmitted to third-party advertisers, payment processors, or external travel suppliers.',
      'Before deploying ROAMORA for live commercial operations, replace this placeholder notice with a legally reviewed privacy policy specifying your data controller details, retention periods, and consent procedures.',
    ],
  },
  terms: {
    title: 'Terms & Conditions (Demonstration Template)',
    updated: 'Academic Prototype — 2026',
    paragraphs: [
      'All destinations, itineraries, sample packages, accommodation concepts, and indicative INR prices displayed on ROAMORA are illustrative demonstration materials created for academic evaluation.',
      'Submitting a travel enquiry or contact message does not constitute a binding contract, confirmed reservation, live hotel availability guarantee, or fixed price quotation.',
      'Seasonal access, inner line permits (e.g., Nagaland and Arunachal Pradesh), international visas, weather advisories, and authorised adventure operator rules remain the traveller’s responsibility to verify prior to any real-world trip.',
    ],
  },
  cancellation: {
    title: 'Cancellation Policy (Demonstration Template)',
    updated: 'Academic Prototype — 2026',
    paragraphs: [
      'ROAMORA does not currently process live bookings or collect online payments. Consequently, no cancellation fees apply to submitted travel enquiries.',
      'For future commercial deployment, cancellation slabs, refund timelines, force-majeure clauses (such as mountain road closures or rough-sea ferry cancellations), and supplier terms must be published clearly prior to accepting deposits.',
    ],
  },
};

export const WHY_CHOOSE_ROAMORA = [
  {
    number: '01.',
    title: 'Domestic and international destinations',
    description: 'Curated coverage spanning India’s highlands, coasts, and cultural valleys alongside select international getaways.',
  },
  {
    number: '02.',
    title: 'Personalised travel planning',
    description: 'Shape your trip around your preferred dates, pacing, group size, and travel style through one structured enquiry.',
  },
  {
    number: '03.',
    title: 'Multiple accommodation preferences',
    description: 'Transparent 3-star, 4-star, and 5-star-style comfort concepts tailored honestly to what each destination actually supports.',
  },
  {
    number: '04.',
    title: 'Local food and cultural experiences',
    description: 'Authentic regional dish guides presented separately from package meal plans so you know what to expect.',
  },
  {
    number: '05.',
    title: 'Flexible travel preferences',
    description: 'Choose vegetarian, non-vegetarian, vegan, Jain (subject to confirmation), and room types without rigid templates.',
  },
  {
    number: '06.',
    title: 'Convenient enquiry process',
    description: 'Move seamlessly from browsing a destination or package straight into a pre-filled custom trip enquiry.',
  },
  {
    number: '07.',
    title: 'Clear package information',
    description: 'Plain-language inclusions, exclusions, seasonal notes, and honest distinction between sample prices and live quotes.',
  },
];

export const STAY_CATEGORIES_HOME = [
  { title: 'Budget and comfort stays', tier: '3-star-style' as const, summary: 'Clean, welcoming town hotels and practical hillside bases.' },
  { title: 'Premium hotels and resorts', tier: '4-star-style' as const, summary: 'Thoughtfully designed boutique properties with scenic views.' },
  { title: 'Luxury stays', tier: '5-star-style' as const, summary: 'Private estate suites and tranquil valley retreats where available.' },
  { title: 'Homestays', tier: '3-star-style' as const, summary: 'Family-hosted stays rooted in local hospitality and cooking.' },
  { title: 'Eco-lodges', tier: '3-star-style' as const, summary: 'Low-impact bamboo and timber stays surrounded by nature.' },
  { title: 'Cottages and villas', tier: '4-star-style' as const, summary: 'Independent spaces suited for couples, families, and slow stays.' },
  { title: 'Camps and trekking accommodation', tier: '3-star-style' as const, summary: 'Organised canyon camps and basic high-altitude valley shelters.' },
];
