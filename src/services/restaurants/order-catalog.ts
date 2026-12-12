// Dishes to order. This is curated sample content bundled with the app. Prices are rough
// per-person estimates of what Indian delivery apps typically charge (₹, 2026) — NOT live
// quotes. Actual prices, availability and delivery times come from the delivery app.
import type { Diet, SpiceLevel } from '@/types/food';
import type { CuisineId } from '@/services/recipes/cuisines';

export const ORDER_CATEGORIES = [
  'breakfast', 'lunch', 'dinner', 'snacks', 'street-food', 'fast-food',
  'desserts', 'drinks', 'healthy', 'party', 'late-night',
] as const;
export type OrderCategory = (typeof ORDER_CATEGORIES)[number];

export const ORDER_SNACK_TYPES = [
  'tea-time', 'evening', 'street', 'healthy', 'sweet', 'savoury', 'fried', 'quick-bites', 'bakery',
] as const;
export type OrderSnackType = (typeof ORDER_SNACK_TYPES)[number];

export const ADD_ON_TAGS = [
  'tiffin', 'biryani', 'curry', 'indo-chinese', 'burger', 'pizza', 'pasta', 'sandwich', 'roll',
  'momo', 'tex-mex', 'street-snack', 'fried-snack', 'tea-snack', 'bowl', 'asian', 'meal',
] as const;
export type AddOnTag = (typeof ADD_ON_TAGS)[number];

export type PriceRange = readonly [low: number, high: number];

export interface OrderItem {
  id: string;
  name: string;
  emoji: string;
  wiki?: string;
  description: string;
  categories: OrderCategory[];
  snackTypes: OrderSnackType[];
  cuisine: CuisineId;
  diet: Diet;
  /** Typical price per person in ₹ — an estimate, not a quote. */
  price: PriceRange;
  size: 'light' | 'full';
  healthy: boolean;
  spice: SpiceLevel;
  taste: 'sweet' | 'savoury';
  /** Works well as a shared order for a group. */
  shareable: boolean;
  /** Only sensible as a group order (platters, buckets). */
  groupOnly: boolean;
  /** Usually quick for a restaurant to prepare. Says nothing about actual delivery time. */
  quickPrep: boolean;
  /** What to type into a delivery app's search box. */
  search: string;
  addOnTags: AddOnTag[];
}

export interface AddOn {
  id: string;
  name: string;
  emoji: string;
  kind: 'side' | 'drink' | 'dessert';
  diet: Diet;
  price: PriceRange;
  /** Why it goes with mains carrying this tag. */
  goesWith: Partial<Record<AddOnTag, string>>;
}

type Defaulted = 'snackTypes' | 'healthy' | 'spice' | 'taste' | 'shareable' | 'groupOnly' | 'quickPrep' | 'size' | 'addOnTags' | 'search';
type ItemInput = Omit<OrderItem, Defaulted> & Partial<Pick<OrderItem, Defaulted>>;

function o(input: ItemInput): OrderItem {
  return {
    snackTypes: [],
    healthy: false,
    spice: 1,
    taste: 'savoury',
    shareable: false,
    groupOnly: false,
    quickPrep: false,
    size: 'full',
    addOnTags: ['meal'],
    search: input.name,
    ...input,
  };
}

export const ORDER_ITEMS: OrderItem[] = [
  // Breakfast & tiffin
  o({ id: 'o-masala-dosa', name: 'Masala Dosa', emoji: '🫓', wiki: 'Masala dosa', description: 'Crisp dosa with potato masala, sambar and chutneys.', categories: ['breakfast', 'dinner'], cuisine: 'south-indian', diet: 'vegan', price: [90, 180], size: 'light', healthy: true, quickPrep: true, addOnTags: ['tiffin', 'meal'] }),
  o({ id: 'o-idli-vada', name: 'Idli Vada', emoji: '🍚', wiki: 'Idli', description: 'Steamed idlis with a crisp medu vada, sambar and chutney.', categories: ['breakfast'], cuisine: 'south-indian', diet: 'vegan', price: [70, 150], size: 'light', healthy: true, spice: 0, quickPrep: true, addOnTags: ['tiffin', 'meal'] }),
  o({ id: 'o-poha', name: 'Kanda Poha', emoji: '🍛', wiki: 'Poha (rice)', description: 'Light flattened-rice breakfast with onion, peanuts and lemon.', categories: ['breakfast', 'healthy'], cuisine: 'maharashtrian', diet: 'vegan', price: [60, 120], size: 'light', healthy: true, quickPrep: true, addOnTags: ['tea-snack', 'meal'] }),
  o({ id: 'o-aloo-paratha', name: 'Aloo Paratha with Curd', emoji: '🥙', wiki: 'Aloo paratha', description: 'Two stuffed parathas with butter, curd and pickle.', categories: ['breakfast', 'lunch'], cuisine: 'north-indian', diet: 'vegetarian', price: [120, 220] }),
  o({ id: 'o-chole-bhature', name: 'Chole Bhature', emoji: '🫓', wiki: 'Chole bhature', description: 'Fluffy fried bhature with spicy Punjabi chickpea curry.', categories: ['breakfast', 'lunch'], cuisine: 'north-indian', diet: 'vegan', price: [150, 260], spice: 2 }),
  o({ id: 'o-appam-stew', name: 'Appam with Veg Stew', emoji: '🥥', wiki: 'Appam', description: 'Lacy Kerala appams with a mild coconut-milk vegetable stew.', categories: ['breakfast', 'dinner'], cuisine: 'kerala', diet: 'vegan', price: [160, 280], spice: 0, healthy: true }),
  o({ id: 'o-pongal', name: 'Ven Pongal', emoji: '🍲', wiki: 'Pongal (dish)', description: 'Peppery rice-and-moong-dal porridge tempered with ghee.', categories: ['breakfast'], cuisine: 'tamil', diet: 'vegetarian', price: [80, 150], size: 'light', quickPrep: true, addOnTags: ['tiffin', 'meal'] }),

  // Lunch & dinner — Indian
  o({ id: 'o-chicken-biryani', name: 'Chicken Biryani', emoji: '🍗', wiki: 'Hyderabadi biryani', description: 'Dum-cooked basmati rice layered with spiced chicken.', categories: ['lunch', 'dinner', 'party'], cuisine: 'hyderabadi', diet: 'nonveg', price: [220, 400], spice: 2, shareable: true, addOnTags: ['biryani', 'meal'] }),
  o({ id: 'o-mutton-biryani', name: 'Mutton Biryani', emoji: '🍖', wiki: 'Biryani', description: 'Slow-cooked mutton biryani — a weekend treat.', categories: ['lunch', 'dinner', 'party'], cuisine: 'hyderabadi', diet: 'nonveg', price: [320, 520], spice: 2, shareable: true, addOnTags: ['biryani', 'meal'] }),
  o({ id: 'o-veg-biryani', name: 'Veg Biryani', emoji: '🍛', wiki: 'Biryani', description: 'Fragrant rice layered with vegetables, mint and fried onions.', categories: ['lunch', 'dinner'], cuisine: 'hyderabadi', diet: 'vegetarian', price: [180, 320], spice: 2, shareable: true, addOnTags: ['biryani', 'meal'] }),
  o({ id: 'o-butter-chicken', name: 'Butter Chicken with Naan', emoji: '🍗', wiki: 'Butter chicken', description: 'Creamy tomato-butter chicken curry with butter naan.', categories: ['lunch', 'dinner', 'party'], cuisine: 'north-indian', diet: 'nonveg', price: [300, 480], addOnTags: ['curry', 'meal'] }),
  o({ id: 'o-paneer-butter-masala', name: 'Paneer Butter Masala with Naan', emoji: '🧀', wiki: 'Paneer makhani', description: 'Paneer in a rich tomato-cashew gravy with naan.', categories: ['lunch', 'dinner', 'party'], cuisine: 'north-indian', diet: 'vegetarian', price: [260, 420], addOnTags: ['curry', 'meal'] }),
  o({ id: 'o-dal-makhani', name: 'Dal Makhani with Rice', emoji: '🥣', wiki: 'Dal makhani', description: 'Slow-cooked black lentils with butter and cream, served with rice.', categories: ['lunch', 'dinner'], cuisine: 'north-indian', diet: 'vegetarian', price: [220, 360], addOnTags: ['curry', 'meal'] }),
  o({ id: 'o-south-meals', name: 'South Indian Meals', emoji: '🍽️', wiki: 'Sadya', description: 'Rice with sambar, rasam, poriyal, kootu, curd and papad.', categories: ['lunch'], cuisine: 'south-indian', diet: 'vegetarian', price: [150, 300], healthy: true }),
  o({ id: 'o-north-thali', name: 'North Indian Thali', emoji: '🍱', wiki: 'Thali', description: 'Dal, two sabzis, rotis, rice, raita and a sweet.', categories: ['lunch', 'dinner'], cuisine: 'north-indian', diet: 'vegetarian', price: [200, 350] }),
  o({ id: 'o-curd-rice', name: 'Curd Rice', emoji: '🍚', wiki: 'Curd rice', description: 'Cooling tempered curd rice with pickle.', categories: ['lunch', 'healthy'], cuisine: 'tamil', diet: 'vegetarian', price: [100, 180], size: 'light', spice: 0, healthy: true, quickPrep: true }),
  o({ id: 'o-parotta-chicken', name: 'Kerala Parotta & Chicken Curry', emoji: '🫓', wiki: 'Kerala parotta', description: 'Flaky layered parottas with a spicy Kerala chicken curry.', categories: ['dinner', 'late-night'], cuisine: 'kerala', diet: 'nonveg', price: [200, 350], spice: 2 }),
  o({ id: 'o-fish-meals', name: 'Fish Curry Meals', emoji: '🐟', wiki: 'Fish curry', description: 'Rice with tangy fish curry, fry and sides.', categories: ['lunch'], cuisine: 'kerala', diet: 'nonveg', price: [250, 420], spice: 2 }),
  o({ id: 'o-chicken-65', name: 'Chicken 65', emoji: '🍗', wiki: 'Chicken 65', description: 'Spicy, crisp fried chicken bites with curry leaves.', categories: ['snacks', 'party', 'late-night'], snackTypes: ['evening', 'fried', 'savoury'], cuisine: 'tamil', diet: 'nonveg', price: [220, 340], size: 'light', spice: 3, shareable: true, addOnTags: ['fried-snack', 'meal'] }),
  o({ id: 'o-egg-bhurji-pav', name: 'Egg Bhurji Pav', emoji: '🍳', wiki: 'Anda bhurji', description: 'Spicy scrambled eggs with buttered pav.', categories: ['breakfast', 'late-night', 'street-food', 'snacks'], snackTypes: ['street', 'quick-bites', 'savoury'], cuisine: 'maharashtrian', diet: 'eggetarian', price: [100, 180], size: 'light', spice: 2, quickPrep: true, addOnTags: ['street-snack', 'meal'] }),

  // Indo-Chinese & Asian
  o({ id: 'o-veg-fried-rice', name: 'Veg Fried Rice', emoji: '🍚', wiki: 'Fried rice', description: 'Wok-tossed rice with vegetables and soy.', categories: ['lunch', 'dinner'], cuisine: 'indo-chinese', diet: 'vegan', price: [160, 260], quickPrep: true, addOnTags: ['indo-chinese', 'meal'] }),
  o({ id: 'o-chicken-noodles', name: 'Chicken Hakka Noodles', emoji: '🍜', wiki: 'Hakka noodles', description: 'Stir-fried noodles with chicken and vegetables.', categories: ['lunch', 'dinner', 'late-night'], cuisine: 'indo-chinese', diet: 'nonveg', price: [180, 300], quickPrep: true, addOnTags: ['indo-chinese', 'meal'] }),
  o({ id: 'o-chilli-chicken', name: 'Chilli Chicken', emoji: '🌶️', wiki: 'Chilli chicken', description: 'Crisp chicken tossed with peppers in a spicy soy-chilli sauce.', categories: ['dinner', 'party'], cuisine: 'indo-chinese', diet: 'nonveg', price: [220, 340], spice: 3, shareable: true, addOnTags: ['indo-chinese', 'meal'] }),
  o({ id: 'o-veg-momos', name: 'Veg Momos', emoji: '🥟', wiki: 'Momo (food)', description: 'Steamed vegetable dumplings with fiery red chutney.', categories: ['snacks', 'street-food', 'late-night'], snackTypes: ['evening', 'street', 'savoury', 'quick-bites'], cuisine: 'indo-chinese', diet: 'vegan', price: [100, 180], size: 'light', healthy: true, spice: 2, quickPrep: true, addOnTags: ['momo', 'meal'] }),
  o({ id: 'o-chicken-momos', name: 'Chicken Momos', emoji: '🥟', wiki: 'Momo (food)', description: 'Juicy chicken dumplings, steamed or fried.', categories: ['snacks', 'street-food', 'late-night'], snackTypes: ['evening', 'street', 'savoury', 'quick-bites'], cuisine: 'indo-chinese', diet: 'nonveg', price: [140, 220], size: 'light', spice: 2, quickPrep: true, addOnTags: ['momo', 'meal'] }),
  o({ id: 'o-sushi', name: 'Sushi Platter', emoji: '🍣', wiki: 'Sushi', description: 'Assorted maki and nigiri with soy, wasabi and ginger.', categories: ['dinner', 'party', 'healthy'], cuisine: 'japanese', diet: 'nonveg', price: [600, 1200], healthy: true, spice: 0, shareable: true, groupOnly: true, addOnTags: ['asian'] }),
  o({ id: 'o-ramen', name: 'Chicken Ramen', emoji: '🍜', wiki: 'Ramen', description: 'Noodles in a rich broth with egg, greens and chicken.', categories: ['dinner', 'late-night'], cuisine: 'japanese', diet: 'nonveg', price: [350, 600], addOnTags: ['asian'] }),
  o({ id: 'o-thai-curry', name: 'Thai Green Curry with Rice', emoji: '🥥', wiki: 'Green curry', description: 'Fragrant coconut green curry with jasmine rice.', categories: ['lunch', 'dinner'], cuisine: 'thai', diet: 'vegan', price: [300, 480], spice: 2, addOnTags: ['asian'] }),
  o({ id: 'o-korean-bowl', name: 'Korean Bibimbap Bowl', emoji: '🥗', wiki: 'Bibimbap', description: 'Rice bowl with vegetables, egg and gochujang.', categories: ['lunch', 'healthy'], cuisine: 'korean', diet: 'eggetarian', price: [320, 520], healthy: true, spice: 2, addOnTags: ['bowl', 'asian'] }),

  // Italian, American, Mexican, Middle Eastern
  o({ id: 'o-margherita', name: 'Margherita Pizza', emoji: '🍕', wiki: 'Pizza Margherita', description: 'Tomato, mozzarella and basil — the classic.', categories: ['lunch', 'dinner', 'fast-food', 'party', 'late-night'], cuisine: 'italian', diet: 'vegetarian', price: [200, 350], spice: 0, shareable: true, addOnTags: ['pizza', 'meal'] }),
  o({ id: 'o-chicken-pizza', name: 'Chicken Tikka Pizza', emoji: '🍕', wiki: 'Pizza', description: 'Pizza loaded with tandoori chicken, onion and peppers.', categories: ['dinner', 'fast-food', 'party', 'late-night'], cuisine: 'italian', diet: 'nonveg', price: [280, 450], shareable: true, addOnTags: ['pizza', 'meal'] }),
  o({ id: 'o-alfredo', name: 'Penne Alfredo', emoji: '🍝', wiki: 'Fettuccine Alfredo', description: 'Pasta in a creamy parmesan white sauce.', categories: ['lunch', 'dinner'], cuisine: 'italian', diet: 'vegetarian', price: [250, 400], spice: 0, addOnTags: ['pasta', 'meal'] }),
  o({ id: 'o-arrabbiata', name: 'Penne Arrabbiata', emoji: '🍝', wiki: 'Arrabbiata sauce', description: 'Pasta in a spicy tomato-garlic sauce.', categories: ['lunch', 'dinner'], cuisine: 'italian', diet: 'vegan', price: [230, 380], spice: 2, addOnTags: ['pasta', 'meal'] }),
  o({ id: 'o-chicken-burger', name: 'Crispy Chicken Burger', emoji: '🍔', wiki: 'Chicken sandwich', description: 'Fried chicken fillet, lettuce and mayo in a soft bun.', categories: ['lunch', 'dinner', 'fast-food', 'late-night'], cuisine: 'american', diet: 'nonveg', price: [150, 300], size: 'light', quickPrep: true, addOnTags: ['burger', 'meal'] }),
  o({ id: 'o-veg-burger', name: 'Aloo Tikki Burger', emoji: '🍔', wiki: 'Aloo tikki', description: 'Spiced potato patty burger with tangy sauces.', categories: ['lunch', 'snacks', 'fast-food'], snackTypes: ['evening', 'quick-bites', 'savoury'], cuisine: 'american', diet: 'vegetarian', price: [100, 220], size: 'light', quickPrep: true, addOnTags: ['burger', 'meal'] }),
  o({ id: 'o-fried-chicken', name: 'Fried Chicken Bucket', emoji: '🍗', wiki: 'Fried chicken', description: 'Crunchy fried chicken pieces — great for sharing.', categories: ['dinner', 'fast-food', 'party', 'late-night'], cuisine: 'american', diet: 'nonveg', price: [250, 400], shareable: true, groupOnly: true, addOnTags: ['burger', 'meal'] }),
  o({ id: 'o-club-sandwich', name: 'Club Sandwich', emoji: '🥪', wiki: 'Club sandwich', description: 'Triple-decker toasted sandwich with fries.', categories: ['lunch', 'snacks', 'fast-food'], snackTypes: ['evening', 'savoury'], cuisine: 'american', diet: 'nonveg', price: [150, 280], size: 'light', spice: 0, addOnTags: ['sandwich', 'meal'] }),
  o({ id: 'o-burrito-bowl', name: 'Burrito Bowl', emoji: '🌯', wiki: 'Burrito', description: 'Rice, beans, salsa, veggies and sour cream in a bowl.', categories: ['lunch', 'dinner', 'healthy'], cuisine: 'mexican', diet: 'vegetarian', price: [250, 400], healthy: true, addOnTags: ['tex-mex', 'bowl'] }),
  o({ id: 'o-tacos', name: 'Chicken Tacos', emoji: '🌮', wiki: 'Taco', description: 'Soft tacos with spiced chicken, salsa and lime.', categories: ['dinner', 'party'], cuisine: 'mexican', diet: 'nonveg', price: [220, 380], spice: 2, shareable: true, addOnTags: ['tex-mex', 'meal'] }),
  o({ id: 'o-loaded-nachos', name: 'Loaded Nachos', emoji: '🧀', wiki: 'Nachos', description: 'Tortilla chips with cheese sauce, beans, jalapeños and salsa.', categories: ['snacks', 'party', 'late-night'], snackTypes: ['evening', 'savoury'], cuisine: 'mexican', diet: 'vegetarian', price: [180, 320], shareable: true, quickPrep: true, addOnTags: ['tex-mex', 'meal'] }),
  o({ id: 'o-shawarma', name: 'Chicken Shawarma Roll', emoji: '🌯', wiki: 'Shawarma', description: 'Spit-roasted chicken wrapped with garlic toum and pickles.', categories: ['dinner', 'street-food', 'late-night', 'fast-food', 'snacks'], snackTypes: ['street', 'quick-bites', 'savoury'], cuisine: 'middle-eastern', diet: 'nonveg', price: [120, 220], size: 'light', quickPrep: true, addOnTags: ['roll', 'meal'] }),

  // Street food & snacks
  o({ id: 'o-paneer-roll', name: 'Paneer Kathi Roll', emoji: '🌯', wiki: 'Kati roll', description: 'Paratha roll stuffed with spicy paneer tikka and onions.', categories: ['snacks', 'street-food', 'late-night'], snackTypes: ['street', 'quick-bites', 'savoury'], cuisine: 'north-indian', diet: 'vegetarian', price: [130, 220], size: 'light', spice: 2, quickPrep: true, addOnTags: ['roll', 'meal'] }),
  o({ id: 'o-pav-bhaji', name: 'Pav Bhaji', emoji: '🍞', wiki: 'Pav bhaji', description: 'Buttery mashed-vegetable curry with toasted pav.', categories: ['snacks', 'street-food', 'dinner'], snackTypes: ['evening', 'street', 'savoury'], cuisine: 'maharashtrian', diet: 'vegetarian', price: [120, 220], spice: 2, quickPrep: true, addOnTags: ['street-snack', 'meal'] }),
  o({ id: 'o-pani-puri', name: 'Pani Puri', emoji: '🥙', wiki: 'Panipuri', description: 'Crisp puris filled with spicy-tangy mint water.', categories: ['snacks', 'street-food'], snackTypes: ['evening', 'street', 'savoury', 'quick-bites'], cuisine: 'indian', diet: 'vegan', price: [60, 120], size: 'light', spice: 2, quickPrep: true, addOnTags: ['street-snack'] }),
  o({ id: 'o-samosa', name: 'Samosa (2 pcs)', emoji: '🥟', wiki: 'Samosa', description: 'Flaky pastry with spiced potato and peas, with chutneys.', categories: ['snacks', 'street-food'], snackTypes: ['tea-time', 'evening', 'fried', 'savoury', 'street'], cuisine: 'north-indian', diet: 'vegan', price: [40, 90], size: 'light', quickPrep: true, search: 'Samosa', addOnTags: ['tea-snack', 'fried-snack'] }),
  o({ id: 'o-vada-pav', name: 'Vada Pav', emoji: '🍔', wiki: 'Vada pav', description: "Mumbai's spiced potato fritter in a pav with chutneys.", categories: ['snacks', 'street-food'], snackTypes: ['tea-time', 'evening', 'street', 'fried', 'savoury', 'quick-bites'], cuisine: 'maharashtrian', diet: 'vegan', price: [40, 90], size: 'light', spice: 2, quickPrep: true, addOnTags: ['tea-snack', 'street-snack'] }),
  o({ id: 'o-onion-pakoda', name: 'Onion Pakoda', emoji: '🧅', wiki: 'Pakora', description: 'Crunchy onion fritters — monsoon and chai essential.', categories: ['snacks'], snackTypes: ['tea-time', 'evening', 'fried', 'savoury'], cuisine: 'indian', diet: 'vegan', price: [60, 120], size: 'light', quickPrep: true, addOnTags: ['tea-snack', 'fried-snack'] }),
  o({ id: 'o-maggi', name: 'Masala Maggi', emoji: '🍜', wiki: 'Maggi', description: 'Late-night instant noodles, café-style with veggies.', categories: ['late-night', 'snacks'], snackTypes: ['quick-bites', 'savoury', 'evening'], cuisine: 'indian', diet: 'vegetarian', price: [70, 140], size: 'light', quickPrep: true, search: 'Maggi', addOnTags: ['tea-snack'] }),
  o({ id: 'o-sprouts-chaat', name: 'Sprouts Chaat', emoji: '🌱', wiki: 'Chaat', description: 'Protein-rich sprouts with onion, tomato and lemon.', categories: ['snacks', 'healthy'], snackTypes: ['healthy', 'savoury', 'evening'], cuisine: 'indian', diet: 'vegan', price: [80, 150], size: 'light', healthy: true, quickPrep: true, addOnTags: ['tea-snack'] }),

  // Bakery
  o({ id: 'o-veg-puff', name: 'Veg Puff', emoji: '🥐', wiki: 'Puff pastry', description: 'Flaky bakery puff with spiced vegetable filling.', categories: ['snacks'], snackTypes: ['tea-time', 'bakery', 'savoury', 'quick-bites'], cuisine: 'indian', diet: 'vegetarian', price: [30, 70], size: 'light', quickPrep: true, addOnTags: ['tea-snack'] }),
  o({ id: 'o-croissant', name: 'Butter Croissant', emoji: '🥐', wiki: 'Croissant', description: 'Buttery, flaky French pastry.', categories: ['breakfast', 'snacks'], snackTypes: ['tea-time', 'bakery'], cuisine: 'international', diet: 'vegetarian', price: [120, 220], size: 'light', spice: 0, quickPrep: true, addOnTags: ['tea-snack'] }),
  o({ id: 'o-donut', name: 'Glazed Donuts', emoji: '🍩', wiki: 'Doughnut', description: 'Soft ring donuts with a sweet glaze.', categories: ['snacks', 'desserts'], snackTypes: ['sweet', 'bakery', 'tea-time'], cuisine: 'american', diet: 'eggetarian', price: [80, 160], size: 'light', spice: 0, taste: 'sweet', quickPrep: true, addOnTags: ['tea-snack'] }),

  // Healthy
  o({ id: 'o-salad-bowl', name: 'Grilled Chicken Salad Bowl', emoji: '🥗', wiki: 'Salad', description: 'Greens, grilled chicken, veggies and a light dressing.', categories: ['lunch', 'dinner', 'healthy'], cuisine: 'international', diet: 'nonveg', price: [280, 420], size: 'light', healthy: true, spice: 0, addOnTags: ['bowl'] }),
  o({ id: 'o-quinoa-bowl', name: 'Paneer Quinoa Bowl', emoji: '🥗', wiki: 'Quinoa', description: 'Quinoa with grilled paneer, roasted veg and mint yoghurt.', categories: ['lunch', 'healthy'], cuisine: 'international', diet: 'vegetarian', price: [250, 400], size: 'light', healthy: true, addOnTags: ['bowl'] }),
  o({ id: 'o-fruit-bowl', name: 'Fresh Fruit Bowl', emoji: '🍉', wiki: 'Fruit salad', description: 'Seasonal cut fruit.', categories: ['breakfast', 'snacks', 'healthy'], snackTypes: ['healthy', 'sweet'], cuisine: 'international', diet: 'vegan', price: [120, 220], size: 'light', healthy: true, spice: 0, taste: 'sweet', quickPrep: true, addOnTags: [] }),

  // Desserts
  o({ id: 'o-gulab-jamun', name: 'Gulab Jamun', emoji: '🟤', wiki: 'Gulab jamun', description: 'Warm milk dumplings in rose-cardamom syrup.', categories: ['desserts'], cuisine: 'north-indian', diet: 'vegetarian', price: [60, 120], size: 'light', spice: 0, taste: 'sweet', quickPrep: true, addOnTags: [] }),
  o({ id: 'o-rasmalai', name: 'Rasmalai', emoji: '🍮', wiki: 'Ras malai', description: 'Soft paneer discs soaked in saffron milk.', categories: ['desserts'], cuisine: 'indian', diet: 'vegetarian', price: [100, 180], size: 'light', spice: 0, taste: 'sweet', quickPrep: true, addOnTags: [] }),
  o({ id: 'o-brownie-sundae', name: 'Brownie Sundae', emoji: '🍫', wiki: 'Sundae', description: 'Warm brownie with ice cream and chocolate sauce.', categories: ['desserts', 'late-night'], cuisine: 'american', diet: 'eggetarian', price: [150, 280], size: 'light', spice: 0, taste: 'sweet', addOnTags: [] }),
  o({ id: 'o-ice-cream', name: 'Ice Cream Tub', emoji: '🍨', wiki: 'Ice cream', description: 'A tub of your favourite flavour.', categories: ['desserts', 'late-night', 'party'], cuisine: 'international', diet: 'vegetarian', price: [120, 250], size: 'light', spice: 0, taste: 'sweet', shareable: true, quickPrep: true, addOnTags: [] }),
  o({ id: 'o-cheesecake', name: 'Blueberry Cheesecake', emoji: '🍰', wiki: 'Cheesecake', description: 'Creamy baked cheesecake slice with blueberry topping.', categories: ['desserts'], cuisine: 'american', diet: 'eggetarian', price: [200, 350], size: 'light', spice: 0, taste: 'sweet', quickPrep: true, addOnTags: [] }),

  // Drinks
  o({ id: 'o-cold-coffee', name: 'Cold Coffee', emoji: '🧋', wiki: 'Iced coffee', description: 'Thick, chilled coffee shake.', categories: ['drinks'], cuisine: 'indian', diet: 'vegetarian', price: [120, 220], size: 'light', spice: 0, taste: 'sweet', quickPrep: true, addOnTags: ['tea-snack'] }),
  o({ id: 'o-masala-chai', name: 'Masala Chai', emoji: '☕', wiki: 'Masala chai', description: 'Spiced milky tea — order a flask for the group.', categories: ['drinks'], cuisine: 'indian', diet: 'vegetarian', price: [30, 80], size: 'light', spice: 0, taste: 'sweet', quickPrep: true, shareable: true, addOnTags: ['tea-snack'] }),
  o({ id: 'o-mango-lassi', name: 'Mango Lassi', emoji: '🥭', wiki: 'Lassi', description: 'Sweet mango-yoghurt drink.', categories: ['drinks'], cuisine: 'north-indian', diet: 'vegetarian', price: [80, 150], size: 'light', spice: 0, taste: 'sweet', quickPrep: true, addOnTags: [] }),
  o({ id: 'o-bubble-tea', name: 'Bubble Tea', emoji: '🧋', wiki: 'Bubble tea', description: 'Milk tea with chewy tapioca pearls.', categories: ['drinks'], cuisine: 'chinese', diet: 'vegetarian', price: [200, 320], size: 'light', spice: 0, taste: 'sweet', addOnTags: [] }),
  o({ id: 'o-fresh-juice', name: 'Fresh Juice', emoji: '🧃', wiki: 'Juice', description: 'Freshly pressed seasonal juice.', categories: ['drinks', 'healthy'], cuisine: 'international', diet: 'vegan', price: [100, 180], size: 'light', healthy: true, spice: 0, taste: 'sweet', quickPrep: true, addOnTags: [] }),
];

export const ADD_ONS: AddOn[] = [
  { id: 'a-raita', name: 'Onion Raita', emoji: '🥣', kind: 'side', diet: 'vegetarian', price: [40, 80], goesWith: { biryani: 'Cool curd balances the spice of the biryani.' } },
  { id: 'a-salan', name: 'Mirchi ka Salan', emoji: '🌶️', kind: 'side', diet: 'vegan', price: [60, 120], goesWith: { biryani: 'The classic tangy, nutty Hyderabadi gravy for biryani.' } },
  { id: 'a-egg', name: 'Boiled Eggs (2)', emoji: '🥚', kind: 'side', diet: 'eggetarian', price: [30, 60], goesWith: { biryani: 'A common add-on that makes biryani more filling.' } },
  { id: 'a-vada', name: 'Medu Vada', emoji: '🍩', kind: 'side', diet: 'vegan', price: [40, 80], goesWith: { tiffin: 'A crisp vada rounds out a tiffin order.' } },
  { id: 'a-extra-sambar', name: 'Extra Sambar & Chutney', emoji: '🥥', kind: 'side', diet: 'vegan', price: [30, 60], goesWith: { tiffin: 'There is never enough sambar and chutney.' } },
  { id: 'a-filter-coffee', name: 'Filter Coffee', emoji: '☕', kind: 'drink', diet: 'vegetarian', price: [40, 90], goesWith: { tiffin: 'The traditional finish to a South Indian tiffin.' } },
  { id: 'a-butter-naan', name: 'Butter Naan', emoji: '🫓', kind: 'side', diet: 'vegetarian', price: [50, 90], goesWith: { curry: 'Soft naan to mop up the gravy.' } },
  { id: 'a-jeera-rice', name: 'Jeera Rice', emoji: '🍚', kind: 'side', diet: 'vegan', price: [120, 200], goesWith: { curry: 'Cumin-scented rice goes with any North Indian curry.' } },
  { id: 'a-gulab-jamun', name: 'Gulab Jamun (2)', emoji: '🟤', kind: 'dessert', diet: 'vegetarian', price: [60, 120], goesWith: { curry: 'A sweet end to a rich North Indian meal.', biryani: 'A classic sweet after biryani.' } },
  { id: 'a-manchurian', name: 'Veg Manchurian (dry)', emoji: '🥦', kind: 'side', diet: 'vegan', price: [160, 260], goesWith: { 'indo-chinese': 'A saucy starter that completes fried rice or noodles.' } },
  { id: 'a-chilli-paneer', name: 'Chilli Paneer', emoji: '🧀', kind: 'side', diet: 'vegetarian', price: [200, 320], goesWith: { 'indo-chinese': 'A spicy, saucy partner for fried rice or noodles.' } },
  { id: 'a-spring-rolls', name: 'Veg Spring Rolls', emoji: '🥢', kind: 'side', diet: 'vegan', price: [140, 240], goesWith: { 'indo-chinese': 'Crunchy rolls for a fuller Chinese order.', asian: 'Crunchy rolls go with most Asian mains.' } },
  { id: 'a-fries', name: 'French Fries', emoji: '🍟', kind: 'side', diet: 'vegan', price: [90, 160], goesWith: { burger: 'Burger and fries — the default combo.', sandwich: 'Crisp fries with a toasted sandwich.', roll: 'Fries turn a roll into a full meal.' } },
  { id: 'a-peri-fries', name: 'Peri Peri Fries', emoji: '🍟', kind: 'side', diet: 'vegan', price: [110, 180], goesWith: { burger: 'Spicier fries for a burger combo.', roll: 'Peri peri fries with a shawarma or roll.' } },
  { id: 'a-soft-drink', name: 'Soft Drink', emoji: '🥤', kind: 'drink', diet: 'vegan', price: [40, 90], goesWith: { burger: 'A chilled fizzy drink completes the combo.', pizza: 'Pizza and a cold drink.', roll: 'Something cold with a roll.', 'tex-mex': 'Fizzy and cold against the spice.', meal: 'A chilled drink with your meal.' } },
  { id: 'a-garlic-bread', name: 'Garlic Bread', emoji: '🥖', kind: 'side', diet: 'vegetarian', price: [120, 220], goesWith: { pizza: 'The classic pizza-order side.', pasta: 'Garlic bread to wipe up the pasta sauce.' } },
  { id: 'a-lava-cake', name: 'Choco Lava Cake', emoji: '🍫', kind: 'dessert', diet: 'eggetarian', price: [100, 160], goesWith: { pizza: 'Molten chocolate after pizza.', burger: 'A sweet finish to a burger meal.' } },
  { id: 'a-dip', name: 'Cheesy Dip', emoji: '🧀', kind: 'side', diet: 'vegetarian', price: [30, 60], goesWith: { pizza: 'For the crusts.', 'fried-snack': 'A creamy dip for fried bites.' } },
  { id: 'a-salad', name: 'Side Salad', emoji: '🥗', kind: 'side', diet: 'vegan', price: [120, 220], goesWith: { pasta: 'Something fresh beside rich pasta.', bowl: 'Extra greens for a lighter meal.' } },
  { id: 'a-iced-tea', name: 'Iced Tea', emoji: '🧊', kind: 'drink', diet: 'vegan', price: [90, 160], goesWith: { bowl: 'A light drink with a bowl.', sandwich: 'Iced tea with a sandwich.', asian: 'A cool drink with spicy Asian food.' } },
  { id: 'a-cold-coffee', name: 'Cold Coffee', emoji: '🧋', kind: 'drink', diet: 'vegetarian', price: [120, 220], goesWith: { sandwich: 'Sandwich and cold coffee — a café classic.', 'tea-snack': 'Cold coffee with a snack.' } },
  { id: 'a-chai', name: 'Masala Chai', emoji: '☕', kind: 'drink', diet: 'vegetarian', price: [30, 80], goesWith: { 'tea-snack': 'Chai is what tea-time snacks are for.', 'fried-snack': 'Hot chai cuts through fried snacks.', 'street-snack': 'Cutting chai with street food.' } },
  { id: 'a-thukpa', name: 'Thukpa (noodle soup)', emoji: '🍲', kind: 'side', diet: 'vegan', price: [120, 220], goesWith: { momo: 'A warm Himalayan noodle soup to go with momos.' } },
  { id: 'a-momo-chutney', name: 'Extra Momo Chutney', emoji: '🌶️', kind: 'side', diet: 'vegan', price: [20, 40], goesWith: { momo: 'The fiery tomato-chilli chutney is half the fun.' } },
  { id: 'a-guac', name: 'Guacamole & Salsa', emoji: '🥑', kind: 'side', diet: 'vegan', price: [120, 220], goesWith: { 'tex-mex': 'Fresh avocado and salsa for anything Mexican.' } },
  { id: 'a-lime-soda', name: 'Fresh Lime Soda', emoji: '🍋', kind: 'drink', diet: 'vegan', price: [60, 120], goesWith: { 'street-snack': 'Sweet-salty lime soda with chaat.', biryani: 'Lime soda cuts through rich biryani.', curry: 'A zingy drink with a heavy meal.' } },
  { id: 'a-extra-pav', name: 'Extra Butter Pav', emoji: '🍞', kind: 'side', diet: 'vegetarian', price: [20, 50], goesWith: { 'street-snack': 'One more pav is always needed.' } },
];

const BY_ID = new Map(ORDER_ITEMS.map((i) => [i.id, i]));
export function getOrderItem(id: string): OrderItem | undefined {
  return BY_ID.get(id);
}

const ADD_ON_BY_ID = new Map(ADD_ONS.map((a) => [a.id, a]));
export function getAddOn(id: string): AddOn | undefined {
  return ADD_ON_BY_ID.get(id);
}
