/** Business types the finder can search for, mapped to Overture Maps categories. */
export const NICHES = {
  restaurant: {
    label: "Restaurants & cafés",
    overtureCategories: ["restaurant", "casual_eatery", "coffee_shop", "bakery", "food_truck_stand"],
  },
} as const;

export type NicheId = keyof typeof NICHES;
export const NICHE_IDS = Object.keys(NICHES) as NicheId[];
