// Recipes from TheMealDB (themealdb.com), fetched live through Sparkie's server. Their text is
// TheMealDB's, shown with a credit; it is never copied into Sparkie's own catalog.

export interface MealSummary {
  /** TheMealDB's idMeal, digits only. */
  id: string;
  name: string;
  category: string | null;
  area: string | null;
  /** Photo on www.themealdb.com, or null. */
  photo: string | null;
}

export interface Meal extends MealSummary {
  ingredients: { name: string; measure: string }[];
  steps: string[];
  /** http(s) links only. */
  youtube: string | null;
  source: string | null;
}

export const mealPageUrl = (id: string) => `https://www.themealdb.com/meal/${id}`;
