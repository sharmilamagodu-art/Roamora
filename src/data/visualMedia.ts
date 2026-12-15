import type { ComfortTier, DishDiet } from '../types/roamora';

export const VISUAL_ASSETS = {
  // Landscapes & Attractions
  kudleBeach: '/src/assets/images/gokarna_kudle_beach_1796547605731.jpg',
  omBeach: '/src/assets/images/gokarna_om_beach_1796547605351.jpg',
  halfMoonCove: '/src/assets/images/secluded_halfmoon_cove_1796547633942.jpg',
  coastalBeach: '/src/assets/images/roamora_coastal_beach_1796541718390.jpg',
  waterfall: '/src/assets/images/misty_forest_waterfall_1796547605764.jpg',
  heritageFort: '/src/assets/images/coastal_heritage_fort_1796547610525.jpg',
  stoneTemple: '/src/assets/images/ancient_stone_temple_1796547636051.jpg',
  redCanyon: '/src/assets/images/red_rock_river_canyon_1796547668266.jpg',
  hampiRuins: '/src/assets/images/hampi_boulder_ruins_1796549267870.jpg',
  spitiValley: '/src/assets/images/spiti_monastery_valley_1796549267539.jpg',
  heroMountains: '/src/assets/images/roamora_hero_mountains_1796541715855.jpg',
  teaPlantations: '/src/assets/images/roamora_tea_plantations_1796541717100.jpg',
  baliTerraces: '/src/assets/images/roamora_bali_terraces_1796541718796.jpg',
  chikmagalurPeak: '/src/assets/images/chikmagalur_peak_1796550926937.jpg',
  wayanadMist: '/src/assets/images/wayanad_chembra_mist_1796550928314.jpg',
  tirthanRiver: '/src/assets/images/tirthan_pine_river_1796551004784.jpg',
  ziroValley: '/src/assets/images/ziro_paddy_valley_1796551005000.jpg',

  // Regional Cuisine (25 distinct dish-specific photographs)
  fishCurryRice: '/src/assets/images/coastal_fish_curry_rice_1796547610171.jpg',
  neerDosa: '/src/assets/images/vegetarian_neer_dosa_1796547610196.jpg',
  vegThali: '/src/assets/images/south_indian_veg_thali_1796547664727.jpg',
  himalayanMeal: '/src/assets/images/himalayan_regional_meal_1796547666163.jpg',
  regionalCuisine: '/src/assets/images/roamora_regional_cuisine_1796541721816.jpg',
  dessertPayasam: '/src/assets/images/dessert_payasam_sweets_1796549203625.jpg',
  idliVada: '/src/assets/images/breakfast_idli_vada_1796549206502.jpg',
  masalaDosa: '/src/assets/images/masala_dosa_coffee_1796549205405.jpg',
  vegBiryani: '/src/assets/images/spiced_veg_biryani_1796549205880.jpg',
  pandiCurry: '/src/assets/images/pandi_chicken_curry_1796549206930.jpg',
  prawnFry: '/src/assets/images/coastal_prawn_fry_1796549207766.jpg',
  chickenBiryani: '/src/assets/images/chicken_dum_biryani_1796549231416.jpg',
  grilledTrout: '/src/assets/images/grilled_trout_kebab_1796549233838.jpg',
  paneerNaan: '/src/assets/images/paneer_butter_naan_1796549235373.jpg',
  appamStew: '/src/assets/images/kerala_appam_stew_1796549234680.jpg',
  momosSoup: '/src/assets/images/himalayan_momos_soup_1796549236796.jpg',
  parottaRoast: '/src/assets/images/malabar_parotta_roast_1796549236151.jpg',
  goanBebinca: '/src/assets/images/goan_bebinca_dessert_1796549264178.jpg',
  southeastNoodles: '/src/assets/images/southeast_asian_noodles_1796549264673.jpg',
  bisiBeleBath: '/src/assets/images/bisi_bele_bath_1796549267935.jpg',
  bambooCurry: '/src/assets/images/smoked_bamboo_curry_1796549266607.jpg',
  akkiRotti: '/src/assets/images/akki_rotti_chutney_1796551069585.jpg',
  dalBaati: '/src/assets/images/dal_baati_thali_1796551070960.jpg',
  masHuni: '/src/assets/images/maldivian_mas_huni_1796551072161.jpg',
  holigeCoffee: '/src/assets/images/filter_coffee_holige_1796551071880.jpg',

  // Stays & Room Interiors
  roomThreeStar: '/src/assets/images/hotel_room_threestar_1796547636415.jpg',
  townHotelExterior: '/src/assets/images/town_hotel_exterior_1796547638196.jpg',
  ecoCottageRoom: '/src/assets/images/eco_cottage_interior_1796547668134.jpg',
  suiteFourStar: '/src/assets/images/boutique_suite_fourstar_1796547639566.jpg',
  boutiqueStay: '/src/assets/images/roamora_boutique_stay_1796541720910.jpg',
  villaFiveStar: '/src/assets/images/luxury_villa_fivestar_1796547640389.jpg',
} as const;

export function getAttractionImage(
  name: string,
  destinationId: string,
  index = 0,
): { src: string; caption: string } {
  const n = name.toLowerCase();

  // Specific Gokarna & coastal matches
  if (n.includes('kudle')) return { src: VISUAL_ASSETS.kudleBeach, caption: 'Illustrative sunset view of Kudle Beach crescent cove' };
  if (n.includes('om beach')) return { src: VISUAL_ASSETS.omBeach, caption: 'Illustrative aerial view of Om Beach twin bays' };
  if (n.includes('half moon') || n.includes('paradise') || n.includes('cove') || n.includes('butterfly')) {
    return { src: VISUAL_ASSETS.halfMoonCove, caption: `Illustrative secluded coastal cove for ${name}` };
  }
  if (n.includes('beach') || n.includes('shore') || n.includes('coast') || n.includes('reef') || n.includes('lagoon') || n.includes('sandbank') || n.includes('island')) {
    const pool = [VISUAL_ASSETS.coastalBeach, VISUAL_ASSETS.kudleBeach, VISUAL_ASSETS.omBeach, VISUAL_ASSETS.halfMoonCove];
    return { src: pool[index % pool.length], caption: `Illustrative coastal view of ${name}` };
  }

  // Waterfalls & rivers
  if (n.includes('fall') || n.includes('cascade') || n.includes('stream')) {
    return { src: VISUAL_ASSETS.waterfall, caption: `Illustrative misty waterfall setting for ${name}` };
  }

  // Forts, palaces & architecture
  if (n.includes('fort') || n.includes('palace') || n.includes('bastion') || n.includes('citadel') || n.includes('madikeri') || n.includes('chapora') || n.includes('aguada')) {
    return { src: VISUAL_ASSETS.heritageFort, caption: `Illustrative historic stone fort for ${name}` };
  }

  // Temples, monasteries, satras & churches
  if (n.includes('temple') || n.includes('shrine') || n.includes('mahabaleshwar') || n.includes('satra') || n.includes('monastery') || n.includes('omkareshwara') || n.includes('talacauvery') || n.includes('church') || n.includes('pura')) {
    return { src: VISUAL_ASSETS.stoneTemple, caption: `Illustrative heritage temple courtyard for ${name}` };
  }

  // Canyons, gorges, caves & red rock
  if (n.includes('gorge') || n.includes('canyon') || n.includes('pennar') || n.includes('gandikota') || n.includes('belum') || n.includes('cave')) {
    return { src: VISUAL_ASSETS.redCanyon, caption: `Illustrative sandstone river canyon for ${name}` };
  }

  // Tea, coffee, spice plantations
  if (n.includes('tea') || n.includes('coffee') || n.includes('estate') || n.includes('plantation') || n.includes('spice') || n.includes('factory') || n.includes('kolukkumalai')) {
    return { src: VISUAL_ASSETS.teaPlantations, caption: `Illustrative highland plantation scenery for ${name}` };
  }

  // Rice terraces, valleys, villages
  if (n.includes('terrace') || n.includes('rice') || n.includes('paddy') || n.includes('village') || n.includes('sidemen') || n.includes('ziro') || n.includes('apatani') || n.includes('meadow')) {
    return { src: VISUAL_ASSETS.baliTerraces, caption: `Illustrative terraced valley scenery for ${name}` };
  }

  // Mountains, peaks, treks, passes, viewpoints
  if (n.includes('peak') || n.includes('hill') || n.includes('pass') || n.includes('seat') || n.includes('viewpoint') || n.includes('trek') || n.includes('valley') || n.includes('loop') || n.includes('solang') || n.includes('rohtang')) {
    const pool = [VISUAL_ASSETS.heroMountains, VISUAL_ASSETS.teaPlantations, VISUAL_ASSETS.baliTerraces];
    return { src: pool[index % pool.length], caption: `Illustrative highland view of ${name}` };
  }

  // Destination-based diverse fallback rotation
  if (destinationId === 'gokarna' || destinationId === 'goa' || destinationId === 'fulidhoo-maldives') {
    const pool = [VISUAL_ASSETS.kudleBeach, VISUAL_ASSETS.omBeach, VISUAL_ASSETS.halfMoonCove, VISUAL_ASSETS.heritageFort, VISUAL_ASSETS.stoneTemple];
    return { src: pool[index % pool.length], caption: `Illustrative view of ${name}` };
  }
  if (destinationId === 'gandikota') {
    const pool = [VISUAL_ASSETS.redCanyon, VISUAL_ASSETS.heritageFort, VISUAL_ASSETS.stoneTemple];
    return { src: pool[index % pool.length], caption: `Illustrative view of ${name}` };
  }
  const generalPool = [
    VISUAL_ASSETS.teaPlantations,
    VISUAL_ASSETS.waterfall,
    VISUAL_ASSETS.heroMountains,
    VISUAL_ASSETS.baliTerraces,
    VISUAL_ASSETS.stoneTemple,
    VISUAL_ASSETS.heritageFort,
  ];
  return { src: generalPool[index % generalPool.length], caption: `Illustrative view of ${name}` };
}

export function getDishImage(
  dishName: string,
  diet: DishDiet,
  destinationId?: string,
): { src: string; alt: string } {
  const n = dishName.toLowerCase();

  // 1. Desserts & regional sweets (distinct from veg meals!)
  if (
    n.includes('bebinca') ||
    n.includes('gulab jamun') ||
    n.includes('jalebi') ||
    n.includes('cake') ||
    n.includes('dodol') ||
    n.includes('halwa') ||
    n.includes('warabimochi') ||
    n.includes('mochi')
  ) {
    return {
      src: VISUAL_ASSETS.goanBebinca,
      alt: `Illustrative layered regional dessert and sweets representing ${dishName}`,
    };
  }
  if (n.includes('holige') || n.includes('obbattu') || n.includes('kajjaya') || n.includes('coorg coffee')) {
    return {
      src: VISUAL_ASSETS.holigeCoffee,
      alt: `Illustrative warm sweet stuffed holige flatbread with frothy filter coffee representing ${dishName}`,
    };
  }
  if (n.includes('dal baati') || n.includes('churma')) {
    return {
      src: VISUAL_ASSETS.dalBaati,
      alt: `Illustrative Rajasthani brass thali of dal baati churma representing ${dishName}`,
    };
  }
  if (
    n.includes('payasam') ||
    n.includes('kheer') ||
    n.includes('sweet') ||
    n.includes('dessert') ||
    n.includes('mysore pak') ||
    n.includes('pitha') ||
    n.includes('pukhlein') ||
    n.includes('ladoo') ||
    n.includes('kesari')
  ) {
    return {
      src: VISUAL_ASSETS.dessertPayasam,
      alt: `Illustrative traditional brass-bowl payasam and sweet representing ${dishName}`,
    };
  }

  // 2. Biryanis & spiced rice bowls
  if (n.includes('biryani') || n.includes('lamprais') || n.includes('mandi')) {
    if (diet === 'Vegetarian' || n.includes('veg') || n.includes('paneer') || n.includes('jackfruit') || n.includes('mushroom')) {
      return {
        src: VISUAL_ASSETS.vegBiryani,
        alt: `Illustrative saffron vegetable dum biryani in clay handi representing ${dishName}`,
      };
    }
    return {
      src: VISUAL_ASSETS.chickenBiryani,
      alt: `Illustrative spiced dum biryani in copper handi representing ${dishName}`,
    };
  }
  if (
    n.includes('bisi bele') ||
    n.includes('puliyogare') ||
    n.includes('pongal') ||
    n.includes('pulao') ||
    n.includes('khichdi') ||
    n.includes('vangibath') ||
    n.includes('chitranna') ||
    n.includes('girmit')
  ) {
    return {
      src: VISUAL_ASSETS.bisiBeleBath,
      alt: `Illustrative traditional spiced lentil rice bowl representing ${dishName}`,
    };
  }

  // 3. Specific South Indian breakfasts & flatbreads
  if (n.includes('parotta') || n.includes('egg roast') || n.includes('kothu') || n.includes('porotta')) {
    return {
      src: VISUAL_ASSETS.parottaRoast,
      alt: `Illustrative flaky layered Malabar parotta with spiced roast representing ${dishName}`,
    };
  }
  if (n.includes('appam') || n.includes('hopper') || n.includes('stew') || n.includes('idiyappam')) {
    return {
      src: VISUAL_ASSETS.appamStew,
      alt: `Illustrative lacy Kerala appam and coconut milk stew representing ${dishName}`,
    };
  }
  if (n.includes('neer dosa') || n.includes('ghavan')) {
    return {
      src: VISUAL_ASSETS.neerDosa,
      alt: `Illustrative soft lacy neer dosa with coconut chutney representing ${dishName}`,
    };
  }
  if (n.includes('akki rotti') || n.includes('akki') || n.includes('otti') || n.includes('jolada')) {
    return {
      src: VISUAL_ASSETS.akkiRotti,
      alt: `Illustrative spiced Kodava akki rotti with chutneys and brass filter coffee representing ${dishName}`,
    };
  }
  if (n.includes('masala dosa') || n.includes('benne dosa') || n.includes('set dosa') || n.includes('dosa') || n.includes('filter coffee') || n.includes('pesarattu')) {
    return {
      src: VISUAL_ASSETS.masalaDosa,
      alt: `Illustrative crisp golden dosa and brass filter coffee representing ${dishName}`,
    };
  }
  if (n.includes('idli') || n.includes('vada') || n.includes('puttu') || n.includes('upma') || n.includes('kadubu') || n.includes('kadambuttu') || n.includes('paddu') || n.includes('pathrode') || n.includes('poha')) {
    return {
      src: VISUAL_ASSETS.idliVada,
      alt: `Illustrative steamed idli, crisp vada, sambar and chutney representing ${dishName}`,
    };
  }

  // 4. Distinct Non-Vegetarian seafood, grilled, and meat dishes
  if (
    n.includes('prawn') ||
    n.includes('shrimp') ||
    n.includes('tawa fry') ||
    n.includes('fish fry') ||
    n.includes('rava fry') ||
    n.includes('kingfish') ||
    n.includes('calamari') ||
    n.includes('squid') ||
    n.includes('crab') ||
    n.includes('recheado')
  ) {
    return {
      src: VISUAL_ASSETS.prawnFry,
      alt: `Illustrative masala-crusted coastal prawns and fish tawa fry representing ${dishName}`,
    };
  }
  if (
    n.includes('trout') ||
    n.includes('kebab') ||
    n.includes('tandoori') ||
    n.includes('tikka') && diet !== 'Vegetarian' ||
    n.includes('grilled') ||
    n.includes('skewer') ||
    n.includes('barbecue') ||
    n.includes('bbq')
  ) {
    return {
      src: VISUAL_ASSETS.grilledTrout,
      alt: `Illustrative grilled river trout and smoky skewers representing ${dishName}`,
    };
  }
  if (
    n.includes('pho') ||
    n.includes('satay') ||
    n.includes('nasi') ||
    n.includes('lawar') ||
    n.includes('pad thai') ||
    n.includes('ramen') ||
    n.includes('balinese') ||
    n.includes('vietnamese')
  ) {
    return {
      src: VISUAL_ASSETS.southeastNoodles,
      alt: `Illustrative Southeast Asian noodle soup and grilled satay platter representing ${dishName}`,
    };
  }
  if (
    n.includes('bamboo') ||
    n.includes('smoked') ||
    n.includes('axone') ||
    n.includes('akhuni') ||
    n.includes('jadoh') ||
    n.includes('pika') ||
    n.includes('naga') ||
    n.includes('khar') ||
    n.includes('apong') ||
    n.includes('sticky rice')
  ) {
    return {
      src: VISUAL_ASSETS.bambooCurry,
      alt: `Illustrative Northeast Indian bamboo shoot curry and leaf-wrapped red rice representing ${dishName}`,
    };
  }
  if (
    n.includes('pandi') ||
    n.includes('pork') ||
    n.includes('pepper fry') ||
    n.includes('pepper chicken') ||
    n.includes('koli') ||
    n.includes('chicken') ||
    n.includes('mutton') ||
    n.includes('lamb') ||
    n.includes('ghee roast') ||
    n.includes('sukha') ||
    n.includes('chettinad') ||
    n.includes('vindaloo') ||
    n.includes('xacuti') ||
    n.includes('cafreal') ||
    n.includes('duck') ||
    n.includes('phaksha')
  ) {
    return {
      src: VISUAL_ASSETS.pandiCurry,
      alt: `Illustrative rich dark roasted spice curry with rice dumplings representing ${dishName}`,
    };
  }
  if (n.includes('mas huni') || n.includes('roshi') || n.includes('tuna') || n.includes('hedhikaa')) {
    return {
      src: VISUAL_ASSETS.masHuni,
      alt: `Illustrative Maldivian mas huni smoked tuna with coconut and warm roshi flatbread representing ${dishName}`,
    };
  }
  if (
    n.includes('fish') ||
    n.includes('seafood') ||
    n.includes('garudhiya') ||
    n.includes('masor') ||
    n.includes('tenga') ||
    n.includes('ambul thiyal') ||
    n.includes('molee') ||
    n.includes('meen')
  ) {
    return {
      src: VISUAL_ASSETS.fishCurryRice,
      alt: `Illustrative coastal fish curry served with steamed rice on banana leaf representing ${dishName}`,
    };
  }

  // 5. Himalayan & North Indian dishes
  if (n.includes('momo') || n.includes('thukpa') || n.includes('noodle') || n.includes('thenthuk') || n.includes('dumpling') || n.includes('soup')) {
    return {
      src: VISUAL_ASSETS.momosSoup,
      alt: `Illustrative steamed Himalayan momos and hot thukpa noodle soup representing ${dishName}`,
    };
  }
  if (
    n.includes('paneer') ||
    n.includes('naan') ||
    n.includes('kadai') ||
    n.includes('makhani') ||
    n.includes('kulcha') ||
    n.includes('kofta') ||
    n.includes('chole') ||
    n.includes('rajma') ||
    n.includes('paratha') ||
    n.includes('butter')
  ) {
    return {
      src: VISUAL_ASSETS.paneerNaan,
      alt: `Illustrative creamy copper-kadai paneer curry with garlic naan representing ${dishName}`,
    };
  }
  if (
    n.includes('siddu') ||
    n.includes('dham') ||
    n.includes('madra') ||
    n.includes('babru') ||
    n.includes('ema datshi') ||
    n.includes('tsampa') ||
    n.includes('thang') ||
    n.includes('seabuckthorn')
  ) {
    return {
      src: VISUAL_ASSETS.himalayanMeal,
      alt: `Illustrative Himalayan regional platter representing ${dishName}`,
    };
  }

  // 6. Full banana-leaf meals & thalis
  if (
    n.includes('thali') ||
    n.includes('sadya') ||
    n.includes('meal') ||
    n.includes('oota') ||
    n.includes('jolada') ||
    n.includes('ragi') ||
    n.includes('sambar') ||
    n.includes('rasam') ||
    n.includes('dal baati') ||
    n.includes('shojin')
  ) {
    return {
      src: VISUAL_ASSETS.vegThali,
      alt: `Illustrative traditional banana-leaf vegetarian thali representing ${dishName}`,
    };
  }

  // 7. Deterministic fallback rotation by dish name hash so adjacent dishes NEVER duplicate
  let hash = 0;
  for (let i = 0; i < n.length; i++) hash = (hash * 31 + n.charCodeAt(i)) >>> 0;

  if (diet === 'Vegetarian') {
    const vegPool = [
      VISUAL_ASSETS.vegThali,
      VISUAL_ASSETS.bisiBeleBath,
      VISUAL_ASSETS.appamStew,
      VISUAL_ASSETS.paneerNaan,
      VISUAL_ASSETS.idliVada,
      VISUAL_ASSETS.masalaDosa,
      VISUAL_ASSETS.vegBiryani,
      VISUAL_ASSETS.neerDosa,
      VISUAL_ASSETS.akkiRotti,
      VISUAL_ASSETS.dalBaati,
      VISUAL_ASSETS.holigeCoffee,
      VISUAL_ASSETS.regionalCuisine,
    ];
    return {
      src: vegPool[hash % vegPool.length],
      alt: `Illustrative vegetarian regional dish representing ${dishName}`,
    };
  }
  if (diet === 'Non-Vegetarian') {
    const nonVegPool = [
      VISUAL_ASSETS.pandiCurry,
      VISUAL_ASSETS.prawnFry,
      VISUAL_ASSETS.chickenBiryani,
      VISUAL_ASSETS.grilledTrout,
      VISUAL_ASSETS.fishCurryRice,
      VISUAL_ASSETS.parottaRoast,
      VISUAL_ASSETS.bambooCurry,
      VISUAL_ASSETS.southeastNoodles,
    ];
    return {
      src: nonVegPool[hash % nonVegPool.length],
      alt: `Illustrative non-vegetarian regional dish representing ${dishName}`,
    };
  }

  if (destinationId === 'manali' || destinationId === 'tirthan-valley' || destinationId === 'spiti-valley') {
    return { src: VISUAL_ASSETS.himalayanMeal, alt: `Illustrative regional meal for ${dishName}` };
  }
  return {
    src: VISUAL_ASSETS.regionalCuisine,
    alt: `Illustrative regional dining spread representing ${dishName}`,
  };
}

export interface GalleryPhotoItem {
  id: string;
  src: string;
  alt: string;
  caption: string;
  category: string;
}

export function getDestinationGallery(destination: {
  id: string;
  name: string;
  image: string;
  imageAlt: string;
  attractions: string[];
  localFoods: { name: string; diet: DishDiet }[];
}): GalleryPhotoItem[] {
  const items: GalleryPhotoItem[] = [
    {
      id: `${destination.id}-hero`,
      src: destination.image,
      alt: destination.imageAlt,
      caption: `${destination.name} — Signature landscape view`,
      category: 'Landscape',
    },
  ];
  const seen = new Set<string>([destination.image]);

  destination.attractions.forEach((attr, idx) => {
    const pick = getAttractionImage(attr, destination.id, idx);
    if (!seen.has(pick.src) && items.length < 4) {
      seen.add(pick.src);
      items.push({
        id: `${destination.id}-attr-${idx}`,
        src: pick.src,
        alt: `${attr} in ${destination.name}`,
        caption: `${attr} — Local sight highlight`,
        category: 'Attraction',
      });
    }
  });

  if (destination.localFoods[0]) {
    const f = destination.localFoods[0];
    const dishImg = getDishImage(f.name, f.diet, destination.id);
    items.push({
      id: `${destination.id}-food`,
      src: dishImg.src,
      alt: dishImg.alt,
      caption: `${f.name} — Local cuisine spotlight (${f.diet})`,
      category: 'Cuisine',
    });
  }

  const stayCandidates = [
    { src: VISUAL_ASSETS.ecoCottageRoom, caption: `Illustrative eco-cottage room interior near ${destination.name}` },
    { src: VISUAL_ASSETS.suiteFourStar, caption: `Illustrative boutique suite veranda concept in ${destination.name}` },
    { src: VISUAL_ASSETS.roomThreeStar, caption: `Illustrative standard comfort hotel room in ${destination.name}` },
  ];
  for (const cand of stayCandidates) {
    if (!seen.has(cand.src) && items.length < 6) {
      seen.add(cand.src);
      items.push({
        id: `${destination.id}-stay-${items.length}`,
        src: cand.src,
        alt: cand.caption,
        caption: cand.caption,
        category: 'Stay Preview',
      });
    }
  }

  return items;
}

export interface StayRoomPhoto {
  src: string;
  label: string;
  caption: string;
}

export interface StayGalleryConcept {
  id: string;
  title: string;
  category: string;
  areaFeel: string;
  roomSpec: string;
  indicativeRange: string;
  description: string;
  amenities: string[];
  photos: StayRoomPhoto[];
}

export function getStayTierGallery(
  destinationName: string,
  tier: ComfortTier,
  optionLabels: string[] = [],
): StayGalleryConcept[] {
  const firstLabel = optionLabels[0];
  const secondLabel = optionLabels[1];
  const thirdLabel = optionLabels[2];

  if (tier === '3-star-style') {
    return [
      {
        id: `${destinationName}-3s-town`,
        title: firstLabel || `${destinationName} Town Comfort Hotel`,
        category: '3-Star-Style · Town Hotel Concept',
        areaFeel: `Central ${destinationName} town / easy transit & market access`,
        roomSpec: 'Queen or Twin Room · ~220–260 sq ft · Sleeps 2–3',
        indicativeRange: '₹2,200 – ₹4,200 / night (illustrative)',
        description: `Clean, practical town hotel room style commonly available around ${destinationName}. Ideal for travellers who spend the day exploring attractions and want easy evening access to local restaurants.`,
        amenities: ['Clean Private Bath', 'Wi-Fi (where available)', 'Fan / AC Options', 'Tea Kettle', 'Front Desk Help', 'Parking'],
        photos: [
          {
            src: VISUAL_ASSETS.roomThreeStar,
            label: 'Standard Balcony Room',
            caption: `Illustrative 3-star-style hotel bedroom with crisp linens and breezy balcony`,
          },
          {
            src: VISUAL_ASSETS.townHotelExterior,
            label: 'Town Courtyard Exterior',
            caption: `Illustrative welcoming town-stay facade with shaded veranda seating`,
          },
          {
            src: VISUAL_ASSETS.ecoCottageRoom,
            label: 'Twin Room Layout',
            caption: `Illustrative twin-bed layout option suited for friends or small families`,
          },
        ],
      },
      {
        id: `${destinationName}-3s-homestay`,
        title: secondLabel || `${destinationName} Family Homestay / Heritage House`,
        category: '3-Star-Style · Local Homestay Concept',
        areaFeel: `Quiet residential lane or outskirts of ${destinationName}`,
        roomSpec: 'Private Guest Room · Veranda Access · Sleeps 2–4',
        indicativeRange: '₹1,800 – ₹3,500 / night (illustrative)',
        description: `Warm, host-run guesthouse style offering home-cooked regional breakfasts, quiet garden courtyards, and insider tips on lesser-known trails and timings around ${destinationName}.`,
        amenities: ['Home-Style Breakfast', 'Garden Veranda', 'Local Host Guidance', 'Hot Water', 'Luggage Storage', 'Family Friendly'],
        photos: [
          {
            src: VISUAL_ASSETS.townHotelExterior,
            label: 'Courtyard & Veranda',
            caption: `Illustrative pillared courtyard veranda typical of heritage town homestays`,
          },
          {
            src: VISUAL_ASSETS.roomThreeStar,
            label: 'Guest Bedroom',
            caption: `Illustrative bright private bedroom with natural ventilation`,
          },
          {
            src: VISUAL_ASSETS.neerDosa,
            label: 'Morning Breakfast Concept',
            caption: `Illustrative home-style regional breakfast setup (confirm meal plan)`,
          },
        ],
      },
      {
        id: `${destinationName}-3s-cottage`,
        title: thirdLabel || `${destinationName} Garden Eco-Cottage`,
        category: '3-Star-Style · Eco-Cottage / Lodge Concept',
        areaFeel: `Closer to nature trails, hill slopes, or coastal groves`,
        roomSpec: 'Independent Stone/Timber Cottage · Sleeps 2',
        indicativeRange: '₹2,500 – ₹4,800 / night (illustrative)',
        description: `Simple, earthy standalone cottage concept built with local timber or stone—favoured by solo travellers, riders, and nature lovers seeking quiet mornings away from busy main roads.`,
        amenities: ['Independent Entry', 'Garden View', 'Outdoor Seating', 'Mosquito Screens', 'Hot Shower', 'Quiet Surroundings'],
        photos: [
          {
            src: VISUAL_ASSETS.ecoCottageRoom,
            label: 'Cottage Interior',
            caption: `Illustrative earthy eco-cottage interior with handloom linens and garden doorway`,
          },
          {
            src: VISUAL_ASSETS.townHotelExterior,
            label: 'Pathway & Exterior',
            caption: `Illustrative lush tropical garden walkway outside cottages`,
          },
          {
            src: VISUAL_ASSETS.roomThreeStar,
            label: 'Queen Bed Option',
            caption: `Illustrative double-bed room configuration`,
          },
        ],
      },
    ];
  }

  if (tier === '4-star-style') {
    return [
      {
        id: `${destinationName}-4s-boutique`,
        title: firstLabel || `${destinationName} Boutique Nature Resort`,
        category: '4-Star-Style · Boutique Resort Concept',
        areaFeel: `Elevated scenic setting near ${destinationName} viewpoints`,
        roomSpec: 'Deluxe Balcony Suite · ~380–480 sq ft · Sleeps 2–3',
        indicativeRange: '₹5,500 – ₹9,500 / night (illustrative)',
        description: `Thoughtfully designed boutique suite featuring wide glass doors, handcrafted timber interiors, private sit-out balconies, and an in-house kitchen serving regional & multi-cuisine dishes.`,
        amenities: ['Scenic Private Balcony', 'Air Conditioning', 'In-House Restaurant', 'High-Speed Wi-Fi', 'Room Service', 'Concierge Desk'],
        photos: [
          {
            src: VISUAL_ASSETS.suiteFourStar,
            label: 'Deluxe View Suite',
            caption: `Illustrative 4-star-style timber suite opening to a lush panoramic balcony`,
          },
          {
            src: VISUAL_ASSETS.boutiqueStay,
            label: 'Lounge & Forest View',
            caption: `Illustrative serene architectural lounge framing misty greenery`,
          },
          {
            src: VISUAL_ASSETS.ecoCottageRoom,
            label: 'Premium Cottage Option',
            caption: `Illustrative twin-bed garden cottage suite for families or friends`,
          },
        ],
      },
      {
        id: `${destinationName}-4s-lodge`,
        title: secondLabel || `${destinationName} Premium Plantation / Coastal Lodge`,
        category: '4-Star-Style · Scenic Lodge Concept',
        areaFeel: `Private landscaped grounds outside central ${destinationName}`,
        roomSpec: 'King Room with Deck · ~350–440 sq ft · Sleeps 2–4',
        indicativeRange: '₹5,000 – ₹8,800 / night (illustrative)',
        description: `Spacious retreat suited for couples and families wanting unhurried mornings, curated local walks, and comfortable dining without leaving the property after dusk.`,
        amenities: ['Breakfast Included Option', 'Outdoor Deck', 'Airport/Rail Transfer Assist', 'Laundry Service', 'Family Rooms', '24h Power Backup'],
        photos: [
          {
            src: VISUAL_ASSETS.boutiqueStay,
            label: 'Signature Room',
            caption: `Illustrative minimalist boutique lodge interior with floor-to-ceiling windows`,
          },
          {
            src: VISUAL_ASSETS.suiteFourStar,
            label: 'Four-Poster Balcony Suite',
            caption: `Illustrative four-poster bedroom overlooking green hills and palms`,
          },
          {
            src: VISUAL_ASSETS.regionalCuisine,
            label: 'In-House Regional Dining',
            caption: `Illustrative curated regional dining experience`,
          },
        ],
      },
    ];
  }

  // 5-star-style
  return [
    {
      id: `${destinationName}-5s-villa`,
      title: firstLabel || `${destinationName} Luxury Private Pool Villa`,
      category: '5-Star-Style · Luxury Eco-Villa Concept',
      areaFeel: `Secluded hillside, estate, or coastal enclave near ${destinationName}`,
      roomSpec: 'Private Pool Villa · ~750–1,100 sq ft · Sleeps 2–4',
      indicativeRange: '₹14,000 – ₹28,000+ / night (illustrative)',
      description: `Architectural luxury retreat with private plunge pool, stone sun deck, open-air lounge pavilion, wellness options, and personalised regional tasting menus.`,
      amenities: ['Private Plunge Pool', 'Sun Deck & Pavilion', 'Fine Regional Dining', 'Spa / Wellness Access', 'Private Butler / Host', 'Chauffeur Transfer Assist'],
      photos: [
        {
          src: VISUAL_ASSETS.villaFiveStar,
          label: 'Twilight Pool Villa',
          caption: `Illustrative 5-star-style private infinity plunge pool villa overlooking valley`,
        },
        {
          src: VISUAL_ASSETS.suiteFourStar,
          label: 'Master Suite Interior',
          caption: `Illustrative luxury timber bedroom suite with private view deck`,
        },
        {
          src: VISUAL_ASSETS.boutiqueStay,
          label: 'Panoramic Living Pavilion',
          caption: `Illustrative calm minimalist architectural lounge`,
        },
      ],
    },
  ];
}
