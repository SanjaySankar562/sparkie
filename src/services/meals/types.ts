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

export interface WorldCuisine {
  label: string;
  /** What TheMealDB's cuisine filter takes: "India" finds dishes, "Indian" finds none. */
  country: string;
}

// shortcut: the 63 of TheMealDB's 195 cuisines that had dishes on 2026-12-27; a cuisine it adds later
// stays hidden until it's added here.
export const WORLD_CUISINES: readonly WorldCuisine[] = [
  ['Afghan', 'Afghanistan'], ['Albanian', 'Albania'], ['Algerian', 'Algeria'], ['American', 'United States'],
  ['Andorran', 'Andorra'], ['Angolan', 'Angola'], ['Antiguan', 'Antigua and Barbuda'], ['Argentine', 'Argentina'],
  ['Armenian', 'Armenia'], ['Aruban', 'Aruba'], ['Australian', 'Australia'], ['Austrian', 'Austria'],
  ['Azerbaijani', 'Azerbaijan'], ['Bahamian', 'Bahamas'], ['Bangladeshi', 'Bangladesh'], ['Barbadian', 'Barbados'],
  ['Belgian', 'Belgium'], ['Botswanan', 'Botswana'], ['Brazilian', 'Brazil'], ['British', 'United Kingdom'],
  ['Bulgarian', 'Bulgaria'], ['Cambodian', 'Cambodia'], ['Canadian', 'Canada'], ['Caymanian', 'Cayman Islands'],
  ['Chilean', 'Chile'], ['Chinese', 'China'], ['Colombian', 'Colombia'], ['Costa Rican', 'Costa Rica'],
  ['Croatian', 'Croatia'], ['Cuban', 'Cuba'], ['Danish', 'Denmark'], ['Dominican', 'Dominica'],
  ['Dutch', 'Netherlands'], ['Egyptian', 'Egypt'], ['Estonian', 'Estonia'], ['Filipino', 'Philippines'],
  ['French', 'France'], ['Greek', 'Greece'], ['Indian', 'India'], ['Irish', 'Ireland'],
  ['Italian', 'Italy'], ['Jamaican', 'Jamaica'], ['Japanese', 'Japan'], ['Kenyan', 'Kenya'],
  ['Laotian', 'Laos'], ['Malaysian', 'Malaysia'], ['Mexican', 'Mexico'], ['Moroccan', 'Morocco'],
  ['Norwegian', 'Norway'], ['Polish', 'Poland'], ['Portuguese', 'Portugal'], ['Russian', 'Russia'],
  ['Saudi Arabian', 'Saudi Arabia'], ['Slovak', 'Slovakia'], ['Spanish', 'Spain'], ['Syrian', 'Syria'],
  ['Thai', 'Thailand'], ['Tunisian', 'Tunisia'], ['Turkish', 'Turkey'], ['Ukrainian', 'Ukraine'],
  ['Uruguayan', 'Uruguay'], ['Venezuelan', 'Venezuela'], ['Vietnamese', 'Vietnam'],
].map(([label, country]) => ({ label, country }));
