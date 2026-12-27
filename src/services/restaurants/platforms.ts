// Delivery platforms. Swiggy and Zomato have no public ordering API, so Sparkie links to
// their own search pages — prices, availability and delivery times are shown there, not here.
import type { OrderItem } from './order-catalog';

export type PlatformId = 'swiggy' | 'zomato' | 'google-maps';

export interface PlatformLink {
  platform: PlatformId;
  label: string;
  href: string;
  /** Extra guidance when the link can't land on an exact search (e.g. "search for X there"). */
  hint?: string;
}

export interface DeliveryPlatform {
  id: PlatformId;
  name: string;
  /** Tailwind classes for the brand-coloured button. */
  className: string;
}

export const DELIVERY_PLATFORMS: DeliveryPlatform[] = [
  { id: 'swiggy', name: 'Swiggy', className: 'bg-[#fc8019] text-[#1c1917] hover:bg-[#e8730f]' },
  { id: 'zomato', name: 'Zomato', className: 'bg-[#c92f3b] text-white hover:brightness-95' },
  { id: 'google-maps', name: 'Google Maps', className: 'bg-surface-2 text-fg hover:bg-surface-3 border border-border' },
];

/**
 * Zomato city slugs, checked on 2026-12-10 against zomato.com/<slug>/delivery/dish-biryani.
 * Keys are lower-case names people type.
 */
const ZOMATO_CITIES: Record<string, string> = {
  bengaluru: 'bangalore', bangalore: 'bangalore',
  mumbai: 'mumbai', bombay: 'mumbai', thane: 'mumbai', 'navi mumbai': 'mumbai',
  delhi: 'ncr', 'new delhi': 'ncr', gurgaon: 'ncr', gurugram: 'ncr', noida: 'ncr', ghaziabad: 'ncr', faridabad: 'ncr', ncr: 'ncr',
  hyderabad: 'hyderabad', secunderabad: 'hyderabad',
  chennai: 'chennai', madras: 'chennai',
  pune: 'pune', kolkata: 'kolkata', calcutta: 'kolkata', ahmedabad: 'ahmedabad',
  kochi: 'kochi', cochin: 'kochi', ernakulam: 'kochi',
  jaipur: 'jaipur', chandigarh: 'chandigarh', lucknow: 'lucknow', coimbatore: 'coimbatore', indore: 'indore',
  goa: 'goa', panaji: 'goa', mysore: 'mysore', mysuru: 'mysore', madurai: 'madurai',
  trivandrum: 'trivandrum', thiruvananthapuram: 'trivandrum', nagpur: 'nagpur', surat: 'surat', bhubaneswar: 'bhubaneswar',
};

/**
 * Zomato dish pages that exist, checked on 2026-12-10 against zomato.com/bangalore/delivery/dish-<slug>.
 * Order items without an entry open the city's delivery page instead.
 */
export const ZOMATO_DISH_SLUGS: Record<string, string> = {
  'o-masala-dosa': 'masala-dosa', 'o-idli-vada': 'idli', 'o-aloo-paratha': 'aloo-paratha', 'o-chole-bhature': 'chole-bhature',
  'o-chicken-biryani': 'biryani', 'o-mutton-biryani': 'biryani', 'o-veg-biryani': 'biryani',
  'o-butter-chicken': 'butter-chicken', 'o-paneer-butter-masala': 'paneer-butter-masala', 'o-dal-makhani': 'dal-makhani',
  'o-south-meals': 'meals', 'o-north-thali': 'thali',
  'o-veg-fried-rice': 'fried-rice', 'o-chicken-noodles': 'noodles', 'o-chilli-chicken': 'chilli-chicken',
  'o-veg-momos': 'momos', 'o-chicken-momos': 'momos', 'o-sushi': 'sushi', 'o-ramen': 'ramen',
  'o-margherita': 'pizza', 'o-chicken-pizza': 'pizza', 'o-alfredo': 'pasta', 'o-arrabbiata': 'pasta',
  'o-chicken-burger': 'burger', 'o-veg-burger': 'burger', 'o-club-sandwich': 'sandwich', 'o-shawarma': 'shawarma',
  'o-paneer-roll': 'rolls', 'o-pav-bhaji': 'pav-bhaji', 'o-pani-puri': 'chaat', 'o-sprouts-chaat': 'chaat',
  'o-samosa': 'samosa', 'o-vada-pav': 'vada-pav', 'o-maggi': 'maggi', 'o-croissant': 'croissant',
  'o-salad-bowl': 'salad', 'o-quinoa-bowl': 'salad', 'o-gulab-jamun': 'gulab-jamun', 'o-ice-cream': 'ice-cream',
  'o-cheesecake': 'cheesecake', 'o-cold-coffee': 'cold-coffee', 'o-masala-chai': 'tea', 'o-fresh-juice': 'juice',
};

/** Find a known Zomato city slug in free-text like "Koramangala, Bengaluru". */
export function zomatoCity(area: string): string | undefined {
  const text = area.toLowerCase();
  // Prefer the longest match so "navi mumbai" wins over "mumbai".
  const names = Object.keys(ZOMATO_CITIES).sort((a, b) => b.length - a.length);
  const hit = names.find((name) => new RegExp(`(^|[^a-z])${name}([^a-z]|$)`).test(text));
  return hit ? ZOMATO_CITIES[hit] : undefined;
}

export interface LinkContext {
  /** What the user typed as their area (never precise coordinates). */
  area: string;
  /** True when the user shared their device location for this session. */
  usingDeviceLocation: boolean;
}

export function platformLink(platform: PlatformId, item: OrderItem, ctx: LinkContext): PlatformLink {
  const q = item.search;
  switch (platform) {
    case 'swiggy':
      return {
        platform,
        label: 'Order on Swiggy',
        href: `https://www.swiggy.com/search?query=${encodeURIComponent(q)}`,
        hint: 'Swiggy uses the delivery address set in Swiggy.',
      };
    case 'zomato': {
      const city = ctx.area ? zomatoCity(ctx.area) : undefined;
      const dish = ZOMATO_DISH_SLUGS[item.id];
      if (city && dish) return { platform, label: 'Order on Zomato', href: `https://www.zomato.com/${city}/delivery/dish-${dish}` };
      if (city) return { platform, label: 'Open Zomato', href: `https://www.zomato.com/${city}/delivery`, hint: `Search for “${q}” in Zomato.` };
      return { platform, label: 'Open Zomato', href: 'https://www.zomato.com/', hint: `Set your city in Zomato, then search for “${q}”.` };
    }
    case 'google-maps': {
      const where = ctx.area.trim() ? ` in ${ctx.area.trim()}` : ctx.usingDeviceLocation ? ' near me' : '';
      return {
        platform,
        label: 'Find restaurants on Google Maps',
        href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${q} restaurant${where}`)}`,
      };
    }
  }
}
