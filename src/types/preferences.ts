export interface Exclusions {
  dishes: string[];
  ingredients: string[];
  cuisines: string[];
  genres: string[];
}

export const EMPTY_EXCLUSIONS: Exclusions = { dishes: [], ingredients: [], cuisines: [], genres: [] };
