import type { ThemeId } from "./schema";

/** Wording a demo uses for the business's offer: a menu for food places, services otherwise. */
export interface NicheWords {
  /** Nav link and section label: "Menu" or "Services". */
  offer: string;
  /** Hero link to the offer section. */
  seeOffer: string;
  /** Default section heading. */
  offerTitle: string;
  /** Opening line of the contact section. */
  contactAsk: string;
}

const FOOD: NicheWords = {
  offer: "Menu",
  seeOffer: "See the menu",
  offerTitle: "On the menu",
  contactAsk: "Questions about the menu, a large order or anything else?",
};

const SERVICE: NicheWords = {
  offer: "Services",
  seeOffer: "Our services",
  offerTitle: "What we offer",
  contactAsk: "Have a question or want to book?",
};

interface Niche {
  label: string;
  /** Overture Maps `basic_category` values (see docs.overturemaps.org, basic categories). */
  overtureCategories: readonly string[];
  /** Food places get theme rules by cuisine; other niches use this theme. */
  theme?: ThemeId;
  words: NicheWords;
}

/** Business types the finder can search for. */
export const NICHES = {
  restaurant: {
    label: "Restaurants & cafés",
    overtureCategories: ["restaurant", "casual_eatery", "cafe", "coffee_shop", "bakery", "food_truck_stand"],
    words: FOOD,
  },
  bar: {
    label: "Bars, breweries & wineries",
    overtureCategories: ["bar", "brewery", "winery", "lounge"],
    theme: "elegant-bistro",
    words: { ...FOOD, offerTitle: "Drinks & food", contactAsk: "Planning a party or have a question?" },
  },
  salon: {
    label: "Hair, nail & beauty salons",
    overtureCategories: ["personal_or_beauty_service"],
    theme: "elegant-bistro",
    words: SERVICE,
  },
  spa: {
    label: "Spas & massage",
    overtureCategories: ["wellness_service"],
    theme: "elegant-bistro",
    words: SERVICE,
  },
  fitness: {
    label: "Gyms & fitness studios",
    overtureCategories: ["gym", "fitness_studio"],
    theme: "bold-diner",
    words: { ...SERVICE, offerTitle: "Classes & memberships", contactAsk: "Want to try a class or ask about memberships?" },
  },
  dentist: {
    label: "Dentists",
    overtureCategories: ["dental_clinic"],
    theme: "warm-local",
    words: { ...SERVICE, contactAsk: "Want to book a visit or have a question?" },
  },
  therapy: {
    label: "Chiropractors & physical therapy",
    overtureCategories: ["complementary_and_alternative_medicine", "physical_medicine_and_rehabilitation"],
    theme: "warm-local",
    words: { ...SERVICE, contactAsk: "Want to book a visit or have a question?" },
  },
  pet: {
    label: "Vets & pet services",
    overtureCategories: ["animal_or_pet_service"],
    theme: "warm-local",
    words: SERVICE,
  },
  auto: {
    label: "Auto repair",
    overtureCategories: ["automotive_service"],
    theme: "bold-diner",
    words: { ...SERVICE, contactAsk: "Need a quote or want to book your car in?" },
  },
  home: {
    label: "Home services & trades (plumbers, electricians, roofers…)",
    overtureCategories: ["building_or_construction_service", "home_service"],
    theme: "bold-diner",
    words: { ...SERVICE, contactAsk: "Need a quote or have a question?" },
  },
  florist: {
    label: "Florists & gift shops",
    overtureCategories: ["flowers_and_gifts_store"],
    theme: "warm-local",
    words: { ...SERVICE, offer: "Shop", seeOffer: "What we make", contactAsk: "Planning an order or an event?" },
  },
  legal: {
    label: "Law firms",
    overtureCategories: ["attorney_or_law_firm", "legal_service"],
    theme: "elegant-bistro",
    words: { ...SERVICE, offer: "Practice areas", seeOffer: "Practice areas", offerTitle: "How we can help", contactAsk: "Need advice? Tell us briefly what it's about." },
  },
  realEstate: {
    label: "Real estate agents",
    overtureCategories: ["real_estate_service"],
    theme: "elegant-bistro",
    words: { ...SERVICE, contactAsk: "Buying, selling or renting? Tell us what you're looking for." },
  },
} as const satisfies Record<string, Niche>;

export type NicheId = keyof typeof NICHES;
export const NICHE_IDS = Object.keys(NICHES) as NicheId[];

const isNiche = (id: string): id is NicheId => id in NICHES;

export function nicheWords(niche: string): NicheWords {
  return isNiche(niche) ? NICHES[niche].words : FOOD;
}

export function nicheTheme(niche: string): ThemeId | undefined {
  return isNiche(niche) ? (NICHES[niche] as Niche).theme : undefined;
}

export function isFoodNiche(niche: string): boolean {
  return nicheWords(niche) === FOOD || niche === "bar";
}
