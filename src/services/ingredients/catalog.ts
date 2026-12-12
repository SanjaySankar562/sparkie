// Ingredient registry shared by the app and the API server (keep this file dependency-free).

export type Aisle = 'produce' | 'dairy' | 'meat' | 'grains' | 'pulses' | 'spices' | 'pantry' | 'bakery';
export type DietFlag = 'meat' | 'egg' | 'dairy' | 'gluten' | 'honey';

export interface IngredientInfo {
  id: string;
  name: string;
  aisle: Aisle;
  flags: DietFlag[];
  aliases: string[];
  /** Assumed to be in every kitchen (never reported as missing). */
  staple: boolean;
}

type Row = [id: string, name: string, aisle: Aisle, flags?: DietFlag[] | null, aliases?: string[]];

const ROWS: Row[] = [
  // produce
  ['onion', 'Onion', 'produce', null, ['onions', 'red onion', 'white onion', 'pyaz']],
  ['tomato', 'Tomato', 'produce', null, ['tomatoes', 'cherry tomatoes', 'tamatar']],
  ['potato', 'Potato', 'produce', null, ['potatoes', 'aloo']],
  ['green-chilli', 'Green chilli', 'produce', null, ['green chillies', 'green chili', 'green chilies', 'chili pepper', 'chilli', 'hari mirch']],
  ['bajji-chilli', 'Large mild chilli', 'produce', null, ['banana pepper', 'bajji mirchi', 'long green pepper']],
  ['ginger', 'Ginger', 'produce', null, ['adrak', 'ginger root']],
  ['garlic', 'Garlic', 'produce', null, ['garlic cloves', 'lehsun', 'garlic bulb']],
  ['ginger-garlic-paste', 'Ginger-garlic paste', 'pantry', null, []],
  ['curry-leaves', 'Curry leaves', 'produce', null, ['kadi patta', 'curry leaf']],
  ['coriander-leaves', 'Coriander leaves', 'produce', null, ['cilantro', 'coriander', 'dhania', 'fresh coriander']],
  ['mint-leaves', 'Mint leaves', 'produce', null, ['mint', 'pudina']],
  ['parsley', 'Parsley', 'produce', null, []],
  ['basil', 'Basil', 'produce', null, ['basil leaves']],
  ['lemon', 'Lemon', 'produce', null, ['lemons', 'lime', 'limes', 'nimbu']],
  ['carrot', 'Carrot', 'produce', null, ['carrots', 'gajar']],
  ['beans', 'Green beans', 'produce', null, ['french beans', 'string beans']],
  ['capsicum', 'Capsicum', 'produce', null, ['bell pepper', 'bell peppers', 'green bell pepper', 'red bell pepper', 'shimla mirch']],
  ['cabbage', 'Cabbage', 'produce', null, ['green cabbage']],
  ['spring-onion', 'Spring onion', 'produce', null, ['spring onions', 'scallion', 'scallions', 'green onion', 'green onions']],
  ['shallots', 'Shallots', 'produce', null, ['small onions', 'sambar onion', 'pearl onions']],
  ['cauliflower', 'Cauliflower', 'produce', null, ['gobi']],
  ['green-peas', 'Green peas', 'produce', null, ['peas', 'matar', 'frozen peas']],
  ['spinach', 'Spinach', 'produce', null, ['palak']],
  ['mushrooms', 'Mushrooms', 'produce', null, ['mushroom', 'button mushrooms']],
  ['cucumber', 'Cucumber', 'produce', null, ['cucumbers', 'kheera']],
  ['lettuce', 'Lettuce', 'produce', null, ['salad leaves', 'iceberg lettuce', 'romaine']],
  ['bean-sprouts', 'Bean sprouts', 'produce', null, ['mung bean sprouts']],
  ['moong-sprouts', 'Moong sprouts', 'produce', null, ['sprouts', 'sprouted moong']],
  ['mixed-vegetables', 'Mixed vegetables', 'produce', null, ['vegetables', 'mixed veg', 'frozen mixed vegetables']],
  ['sweet-corn', 'Sweet corn', 'produce', null, ['corn', 'corn kernels', 'maize']],
  ['jalapenos', 'Jalapeños', 'produce', null, ['jalapeno', 'jalapenos', 'pickled jalapenos']],
  ['olives', 'Olives', 'produce', null, ['black olives', 'green olives']],
  ['grated-coconut', 'Coconut (grated)', 'produce', null, ['coconut', 'fresh coconut', 'desiccated coconut']],
  ['avocado', 'Avocado', 'produce', null, ['avocados']],
  ['banana', 'Banana', 'produce', null, ['bananas']],
  ['ripe-plantain', 'Ripe plantain', 'produce', null, ['plantain', 'nendran banana', 'nendran']],
  ['apple', 'Apple', 'produce', null, ['apples']],
  ['papaya', 'Papaya', 'produce', null, []],
  ['pomegranate', 'Pomegranate', 'produce', null, ['pomegranate seeds', 'anar']],
  ['mango', 'Mango', 'produce', null, ['mangoes', 'mango pulp']],
  ['raw-mango', 'Raw mango', 'produce', null, ['green mango', 'kairi', 'kacha aam']],
  ['raw-banana', 'Raw banana', 'produce', null, ['green banana', 'vazhakkai', 'kachha kela']],
  ['eggplant', 'Eggplant', 'produce', null, ['brinjal', 'baingan', 'aubergine', 'eggplants']],
  // dairy & eggs
  ['milk', 'Milk', 'dairy', ['dairy'], ['whole milk', 'doodh']],
  ['curd', 'Curd (yogurt)', 'dairy', ['dairy'], ['yogurt', 'yoghurt', 'dahi', 'greek yogurt', 'hung curd']],
  ['paneer', 'Paneer', 'dairy', ['dairy'], ['cottage cheese']],
  ['butter', 'Butter', 'dairy', ['dairy'], []],
  ['ghee', 'Ghee', 'dairy', ['dairy'], ['clarified butter']],
  ['fresh-cream', 'Fresh cream', 'dairy', ['dairy'], ['cream', 'heavy cream', 'malai']],
  ['cheddar', 'Cheese (cheddar/processed)', 'dairy', ['dairy'], ['cheese', 'cheddar cheese', 'processed cheese', 'cheese slices']],
  ['mozzarella', 'Mozzarella', 'dairy', ['dairy'], ['mozzarella cheese']],
  ['parmesan', 'Parmesan', 'dairy', ['dairy'], ['parmesan cheese', 'parmigiano']],
  ['feta', 'Feta', 'dairy', ['dairy'], ['feta cheese']],
  ['milk-powder', 'Milk powder', 'dairy', ['dairy'], ['powdered milk']],
  ['eggless-mayonnaise', 'Eggless mayonnaise', 'pantry', ['dairy'], ['veg mayonnaise', 'veg mayo']],
  ['mayonnaise', 'Mayonnaise', 'pantry', ['egg'], ['mayo']],
  ['egg', 'Eggs', 'dairy', ['egg'], ['eggs', 'egg']],
  // meat & fish
  ['chicken', 'Chicken', 'meat', ['meat'], ['chicken breast', 'chicken thighs', 'chicken pieces']],
  ['fish', 'Fish', 'meat', ['meat'], ['fish fillet', 'seer fish', 'pomfret', 'kingfish']],
  ['mutton', 'Mutton', 'meat', ['meat'], ['goat meat', 'lamb', 'minced mutton', 'keema']],
  ['prawns', 'Prawns', 'meat', ['meat'], ['prawn', 'shrimp', 'shrimps', 'jhinga']],
  // grains, flours, breads
  ['idli-rice', 'Idli rice', 'grains', null, ['parboiled rice', 'dosa rice']],
  ['raw-rice', 'Rice', 'grains', null, ['rice', 'white rice', 'sona masoori', 'ponni rice', 'jasmine rice']],
  ['basmati-rice', 'Basmati rice', 'grains', null, ['basmati']],
  ['cooked-rice', 'Cooked rice', 'grains', null, ['leftover rice', 'steamed rice']],
  ['arborio-rice', 'Arborio rice', 'grains', null, ['risotto rice']],
  ['flattened-rice', 'Poha (flattened rice)', 'grains', null, ['poha', 'beaten rice', 'aval']],
  ['sabudana', 'Sabudana (sago)', 'grains', null, ['sago', 'tapioca pearls', 'javvarisi']],
  ['jowar-flour', 'Jowar flour (sorghum millet)', 'grains', null, ['sorghum flour', 'jwari atta']],
  ['bajra-flour', 'Bajra flour (pearl millet)', 'grains', null, ['pearl millet flour', 'bajri atta']],
  ['puffed-rice', 'Puffed rice', 'grains', null, ['murmura', 'kurmura', 'pori']],
  ['semolina', 'Semolina (rava)', 'grains', ['gluten'], ['rava', 'sooji', 'suji']],
  ['wheat-flour', 'Whole-wheat flour (atta)', 'grains', ['gluten'], ['atta', 'whole wheat flour', 'chapati flour']],
  ['all-purpose-flour', 'All-purpose flour (maida)', 'grains', ['gluten'], ['maida', 'flour', 'plain flour', 'white flour']],
  ['rice-flour', 'Rice flour', 'grains', null, []],
  ['besan', 'Gram flour (besan)', 'grains', null, ['gram flour', 'chickpea flour']],
  ['cornflour', 'Cornflour', 'grains', null, ['cornstarch', 'corn starch']],
  ['spaghetti', 'Spaghetti', 'grains', ['gluten'], []],
  ['penne', 'Penne', 'grains', ['gluten'], ['pasta', 'penne pasta']],
  ['hakka-noodles', 'Hakka noodles', 'grains', ['gluten'], ['noodles', 'chow mein noodles']],
  ['rice-noodles', 'Rice noodles', 'grains', null, ['flat rice noodles']],
  ['vermicelli', 'Vermicelli (semiya)', 'grains', ['gluten'], ['semiya', 'seviyan']],
  ['bread', 'Bread', 'bakery', ['gluten'], ['bread slices', 'white bread', 'brown bread', 'sandwich bread']],
  ['pav', 'Pav buns', 'bakery', ['gluten'], ['pav', 'ladi pav', 'dinner rolls']],
  ['burger-buns', 'Burger buns', 'bakery', ['gluten', 'dairy'], ['burger bun', 'buns']],
  ['baguette', 'Baguette', 'bakery', ['gluten'], ['french bread']],
  ['tortillas', 'Flour tortillas', 'bakery', ['gluten'], ['tortilla', 'wraps']],
  ['pita-bread', 'Pita bread', 'bakery', ['gluten'], ['pita']],
  ['breadcrumbs', 'Breadcrumbs', 'bakery', ['gluten'], ['panko']],
  ['tortilla-chips', 'Tortilla chips', 'pantry', null, ['nacho chips', 'corn chips']],
  ['popcorn-kernels', 'Popcorn kernels', 'pantry', null, ['popcorn', 'corn for popcorn']],
  ['sev', 'Sev', 'pantry', null, ['bhujia']],
  // pulses, nuts, seeds, tofu
  ['urad-dal', 'Urad dal', 'pulses', null, ['urad', 'black gram', 'split black gram']],
  ['moong-dal', 'Moong dal (yellow)', 'pulses', null, ['yellow moong dal', 'split moong']],
  ['whole-urad', 'Whole black urad', 'pulses', null, ['sabut urad', 'whole urad dal', 'kaali dal']],
  ['toor-dal', 'Toor dal', 'pulses', null, ['arhar dal', 'tuvar dal', 'pigeon peas', 'dal', 'lentils']],
  ['chana-dal', 'Chana dal', 'pulses', null, ['split chickpeas', 'bengal gram']],
  ['roasted-chana-dal', 'Roasted chana dal', 'pulses', null, ['pottukadalai', 'dalia', 'fried gram']],
  ['green-moong', 'Whole green moong', 'pulses', null, ['whole moong', 'mung beans', 'green gram']],
  ['kidney-beans', 'Kidney beans (rajma)', 'pulses', null, ['rajma', 'red kidney beans']],
  ['chickpeas', 'Chickpeas (kabuli chana)', 'pulses', null, ['chana', 'kabuli chana', 'garbanzo beans', 'chole']],
  ['black-beans', 'Black beans', 'pulses', null, []],
  ['peanuts', 'Peanuts', 'pulses', null, ['groundnuts']],
  ['cashews', 'Cashews', 'pulses', null, ['cashew nuts', 'kaju']],
  ['raisins', 'Raisins', 'pulses', null, ['kishmish', 'sultanas']],
  ['walnuts', 'Walnuts', 'pulses', null, ['akhrot']],
  ['sesame-seeds', 'Sesame seeds', 'pulses', null, ['til']],
  ['tofu', 'Tofu', 'pulses', null, ['bean curd']],
  // spices & masalas
  ['salt', 'Salt', 'spices', null, []],
  ['turmeric', 'Turmeric', 'spices', null, ['haldi', 'turmeric powder']],
  ['mustard-seeds', 'Mustard seeds', 'spices', null, ['rai', 'kadugu']],
  ['cumin-seeds', 'Cumin seeds', 'spices', null, ['jeera', 'cumin']],
  ['cumin-powder', 'Cumin powder', 'spices', null, ['ground cumin']],
  ['roasted-cumin-powder', 'Roasted cumin powder', 'spices', null, []],
  ['fenugreek-seeds', 'Fenugreek seeds', 'spices', null, ['methi seeds']],
  ['kasuri-methi', 'Kasuri methi', 'spices', null, ['dried fenugreek leaves']],
  ['black-pepper', 'Black pepper', 'spices', null, ['pepper', 'peppercorns']],
  ['asafoetida', 'Asafoetida (hing)', 'spices', null, ['hing']],
  ['red-chilli-powder', 'Red chilli powder', 'spices', null, ['chilli powder', 'lal mirch']],
  ['kashmiri-chilli-powder', 'Kashmiri chilli powder', 'spices', null, []],
  ['dry-red-chilli', 'Dried red chillies', 'spices', null, ['dry red chilli', 'red chillies']],
  ['chilli-flakes', 'Chilli flakes', 'spices', null, ['red pepper flakes']],
  ['coriander-powder', 'Coriander powder', 'spices', null, ['dhania powder']],
  ['coriander-seeds', 'Coriander seeds', 'spices', null, []],
  ['fennel-seeds', 'Fennel seeds', 'spices', null, ['saunf']],
  ['ajwain', 'Ajwain (carom seeds)', 'spices', null, ['carom seeds']],
  ['cardamom', 'Cardamom', 'spices', null, ['elaichi', 'cardamom powder']],
  ['saffron', 'Saffron', 'spices', null, ['kesar']],
  ['whole-spices', 'Whole spices (bay leaf, cinnamon, cloves)', 'spices', null, ['bay leaf', 'cinnamon', 'cloves']],
  ['garam-masala', 'Garam masala', 'spices', null, []],
  ['amchur', 'Dry mango powder (amchur)', 'spices', null, ['amchur', 'mango powder']],
  ['biryani-masala', 'Biryani masala', 'spices', null, []],
  ['chana-masala-powder', 'Chana masala powder', 'spices', null, ['chole masala']],
  ['pav-bhaji-masala', 'Pav bhaji masala', 'spices', null, []],
  ['sambar-powder', 'Sambar powder', 'spices', null, []],
  ['chaat-masala', 'Chaat masala', 'spices', null, []],
  ['black-salt', 'Black salt', 'spices', null, ['kala namak']],
  ['nigella-seeds', 'Nigella seeds', 'spices', null, ['kalonji', 'kalo jeere', 'onion seeds']],
  ['kokum', 'Kokum', 'spices', null, ['kokum petals', 'amsul']],
  ['paprika', 'Paprika', 'spices', null, ['smoked paprika']],
  ['oregano', 'Oregano', 'spices', null, ['dried oregano', 'italian seasoning']],
  ['cocoa-powder', 'Cocoa powder', 'pantry', null, ['cocoa']],
  // pantry
  ['oil', 'Cooking oil', 'pantry', null, ['vegetable oil', 'sunflower oil', 'refined oil', 'groundnut oil']],
  ['olive-oil', 'Olive oil', 'pantry', null, ['extra virgin olive oil']],
  ['mustard-oil', 'Mustard oil', 'pantry', null, ['sarson ka tel', 'kachi ghani oil']],
  ['coconut-oil', 'Coconut oil', 'pantry', null, []],
  ['sesame-oil', 'Sesame oil', 'pantry', null, ['gingelly oil', 'til oil']],
  ['sugar', 'Sugar', 'pantry', null, ['white sugar', 'powdered sugar']],
  ['jaggery', 'Jaggery', 'pantry', null, ['gur', 'vellam']],
  ['honey', 'Honey', 'pantry', ['honey'], []],
  ['water', 'Water', 'pantry', null, []],
  ['ice-cubes', 'Ice cubes', 'pantry', null, ['ice']],
  ['tamarind', 'Tamarind', 'pantry', null, ['imli', 'tamarind paste']],
  ['coconut-milk', 'Coconut milk', 'pantry', null, []],
  ['soy-sauce', 'Soy sauce', 'pantry', ['gluten'], ['soya sauce']],
  ['vinegar', 'Vinegar', 'pantry', null, ['white vinegar', 'rice vinegar']],
  ['chilli-sauce', 'Chilli sauce', 'pantry', null, ['red chilli sauce', 'hot sauce']],
  ['ketchup', 'Tomato ketchup', 'pantry', null, ['ketchup', 'tomato sauce']],
  ['gochujang', 'Gochujang', 'pantry', ['gluten'], ['korean chilli paste']],
  ['green-curry-paste', 'Thai green curry paste (vegetarian)', 'pantry', null, ['green curry paste']],
  ['tahini', 'Tahini', 'pantry', null, ['sesame paste']],
  ['green-chutney', 'Green chutney', 'pantry', null, []],
  ['tamarind-chutney', 'Tamarind chutney', 'pantry', null, ['imli chutney', 'saunth']],
  ['instant-yeast', 'Instant yeast', 'pantry', null, ['yeast', 'dry yeast']],
  ['baking-powder', 'Baking powder', 'pantry', null, []],
  ['baking-soda', 'Baking soda', 'pantry', null, ['bicarbonate of soda']],
  ['fruit-salt', 'Fruit salt (Eno)', 'pantry', null, ['eno']],
  ['vanilla-extract', 'Vanilla extract', 'pantry', null, ['vanilla essence']],
  ['dark-chocolate', 'Dark chocolate', 'pantry', null, ['chocolate', 'cooking chocolate']],
  ['vegetable-stock', 'Vegetable stock', 'pantry', null, ['stock', 'stock cube', 'broth']],
  ['tea-leaves', 'Tea leaves', 'pantry', null, ['tea', 'chai patti', 'tea powder']],
  ['coffee-powder', 'Filter coffee powder', 'pantry', null, ['filter coffee', 'ground coffee']],
  ['instant-coffee', 'Instant coffee', 'pantry', null, ['nescafe', 'coffee']],
];

const STAPLES = new Set(['salt', 'water', 'oil', 'sugar', 'ice-cubes']);

export const INGREDIENTS: IngredientInfo[] = ROWS.map(([id, name, aisle, flags, aliases]) => ({
  id,
  name,
  aisle,
  flags: flags ?? [],
  aliases: aliases ?? [],
  staple: STAPLES.has(id),
}));

const BY_ID = new Map(INGREDIENTS.map((i) => [i.id, i]));

export function ingredientInfo(id: string): IngredientInfo | undefined {
  return BY_ID.get(id);
}

/** Lower-case, trim, drop punctuation and plural endings so "Tomatoes" ≈ "tomato". */
export function normalizeName(raw: string): string {
  const s = raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s ? s.split(' ').map(singular).join(' ') : '';
}

function singular(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith('oes')) return word.slice(0, -2);
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.endsWith('ss') || word.endsWith('us')) return word;
  if (word.endsWith('s')) return word.slice(0, -1);
  return word;
}

const NAME_INDEX = (() => {
  const m = new Map<string, string>();
  for (const ing of INGREDIENTS) {
    for (const n of [ing.id.replace(/-/g, ' '), ing.name, ...ing.aliases]) {
      const key = normalizeName(n);
      if (key && !m.has(key)) m.set(key, ing.id);
    }
  }
  return m;
})();

/** Every normalized name (name, id and aliases) of an ingredient, e.g. curd → ["curd", "yogurt", "dahi"]. */
export function ingredientNames(id: string): string[] {
  return [...NAME_INDEX].flatMap(([name, owner]) => (owner === id ? [name] : []));
}

// Words that describe an ingredient without changing what it is ("fresh", "a bunch of", "red").
const FILLER_WORDS = new Set(['a', 'an', 'some', 'few', 'of', 'bunch', 'handful', 'bag', 'box', 'pack', 'packet', 'fresh', 'raw', 'ripe', 'whole', 'organic', 'large', 'small', 'big', 'chopped', 'sliced', 'diced', 'peeled', 'red', 'green', 'yellow', 'white']);

/**
 * Map free text ("Red Onions", "dahi") to a known ingredient id, if any. Only describing words
 * are dropped, never part of a name: "almond milk" is not milk and "sweet potato" is not potato.
 */
export function matchIngredient(raw: string): string | undefined {
  const key = normalizeName(raw);
  if (!key) return undefined;
  return NAME_INDEX.get(key) ?? NAME_INDEX.get(key.split(' ').filter((w) => !FILLER_WORDS.has(w)).join(' '));
}

