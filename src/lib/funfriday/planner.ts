// Fun Friday budget and combo logic, ported from the CrewCrave 0.1.8 desktop app. Pure code:
// the browser plans with it and the server uses its types.

export type Platform = 'zomato' | 'swiggy';

export interface Dish {
  variantId: string;
  name: string;
  price: number;
  isVeg: boolean;
}

export interface Restaurant {
  platform: Platform;
  resId: string;
  name: string;
  rating: number;
  votes: number;
  distanceKm: number;
  eta: string;
  offer: string | null;
  image: string | null;
  dishes: Dish[];
}

export interface Settings {
  monthlyBudget: number;
  headcount: number;
  vegCount: number;
  minPerPerson: number;
  maxPerPerson: number;
  chargesBufferPct: number;
  minRating: number;
  separateOutlets: boolean;
  /** A lower budget set by hand for one Friday, keyed by its date. */
  budgetOverrides: Record<string, number>;
}

export const DEFAULT_SETTINGS: Settings = {
  monthlyBudget: 35000,
  headcount: 58,
  vegCount: 20,
  minPerPerson: 125,
  maxPerPerson: 150,
  chargesBufferPct: 10,
  minRating: 3.8,
  separateOutlets: true,
  budgetOverrides: {},
};

export const DISH_TYPES: { key: string; emoji: string }[] = [
  { key: 'snacks', emoji: '🍟' }, { key: 'burger', emoji: '🍔' }, { key: 'pizza', emoji: '🍕' },
  { key: 'biryani', emoji: '🍛' }, { key: 'roll', emoji: '🌯' }, { key: 'momos', emoji: '🥟' },
  { key: 'sandwich', emoji: '🥪' }, { key: 'pasta', emoji: '🍝' }, { key: 'shawarma', emoji: '🥙' },
  { key: 'dosa', emoji: '🫓' }, { key: 'pav bhaji', emoji: '🍲' }, { key: 'tacos', emoji: '🌮' },
  { key: 'hot dog', emoji: '🌭' }, { key: 'rice bowl', emoji: '🍚' }, { key: 'chaat', emoji: '🥗' },
  { key: 'kathi roll', emoji: '🌯' },
];

export const dishEmoji = (key: string) => DISH_TYPES.find(d => d.key === key)?.emoji ?? '🍽️';

export const FUN_FRIDAY_PREFIX = 'FUNFRI-';

/** Ledger entries that count against the Fun Friday budget, including ones typed by hand. */
export const isFunFriday = (t: { title?: string; invoiceNo?: string | null }) =>
  !!t.invoiceNo?.startsWith(FUN_FRIDAY_PREFIX) || /fun\s*friday/i.test(t.title || '');

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function fridaysInMonth(d: Date) {
  const out: string[] = [];
  const cur = new Date(d.getFullYear(), d.getMonth(), 1);
  while (cur.getMonth() === d.getMonth()) {
    if (cur.getDay() === 5) out.push(isoDate(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

export function upcomingFriday(d: Date) {
  const f = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  f.setDate(f.getDate() + ((5 - f.getDay() + 7) % 7));
  return isoDate(f);
}

/**
 * What is left in the month of the coming Friday, split over that month's Fridays still to come.
 * Unspent money rolls over. After a month's last Friday this is already the next month.
 */
export function weekBudget(settings: Settings, spends: { date: string; amount: number }[], today = new Date()) {
  const friday = upcomingFriday(today);
  const month = friday.slice(0, 7);
  const fridays = fridaysInMonth(new Date(`${friday}T00:00:00`));
  const pastFridays = fridays.filter(f => f < isoDate(today)).length;
  const fridaysRemaining = Math.max(1, fridays.length - pastFridays);
  const spentThisMonth = spends.filter(e => e.date.startsWith(month)).reduce((s, e) => s + e.amount, 0);
  const remainingThisMonth = Math.max(0, settings.monthlyBudget - spentThisMonth);
  const splitThisWeek = Math.floor(remainingThisMonth / fridaysRemaining);
  const override = settings.budgetOverrides[friday];
  const thisWeek = override != null ? Math.min(override, splitThisWeek) : splitThisWeek;
  const perPersonCap = settings.headcount > 0 ? Math.floor(thisWeek / settings.headcount) : 0;
  return {
    month, friday, fridaysTotal: fridays.length, fridaysRemaining, spentThisMonth, remainingThisMonth,
    thisWeek, perPersonCap, overridden: override != null,
  };
}

const DISH_KEYWORDS: Record<string, string[]> = {
  burger: ['burger'],
  pizza: ['pizza', 'margherita', 'farmhouse', 'pepperoni'],
  biryani: ['biryani', 'biriyani', 'pulao'],
  roll: ['roll', 'wrap', 'kathi', 'frankie'],
  momos: ['momo'],
  sandwich: ['sandwich', 'sub'],
  pasta: ['pasta', 'penne', 'spaghetti', 'macaroni'],
  shawarma: ['shawarma'],
  dosa: ['dosa', 'uttapam'],
  'pav bhaji': ['pav bhaji'],
  tacos: ['taco'],
  'hot dog': ['hot dog', 'hotdog'],
  'rice bowl': ['rice bowl', 'bowl'],
  chaat: ['chaat', 'papdi', 'bhel', 'golgappa', 'pani puri', 'dahi puri'],
  'kathi roll': ['kathi'],
  snacks: [
    'samosa', 'kachori', 'pakora', 'pakoda', 'bhajia', 'vada pav', 'vada', 'cutlet', 'tikki', 'puff',
    'dhokla', 'khaman', 'spring roll', 'nachos', 'fries', 'nuggets', 'popcorn', 'wings', 'fingers',
    'strips', 'cheese balls', 'chilli potato', 'honey chilli', 'manchurian', 'chilli chicken',
    'chilli paneer', 'garlic bread', 'bruschetta', 'crispy corn', 'chaat',
  ],
  // Not offered as buttons, but used when typed.
  thali: ['thali', 'meal', 'combo'],
  noodles: ['noodle', 'chowmein', 'hakka'],
  'fried rice': ['fried rice'],
  'chole bhature': ['chole bhature', 'chole bhatura', 'chhole bhature', 'chole kulche'],
  paratha: ['paratha'],
  kebab: ['kebab', 'kabab', 'tikka', 'seekh'],
  salad: ['salad'],
  khichdi: ['khichdi', 'khichri'],
  pulao: ['pulao', 'pulav'],
};

const EXCLUDE = /\b(fries|dip|sauce|coke|pepsi|drink|beverage|dessert|add[- ]?on|extra|cheese slice|family|party|bucket|combo of|pack of)\b/i;
const EXCLUDE_SNACKS = /\b(dip|sauce|coke|pepsi|drink|beverage|add[- ]?on|extra|bucket|party)\b/i;
const SWEET = /\b(chocolate|choco|nutella|brownie|cake|pastry|ice[- ]?cream|cream roll|sundae|kunafa|knafeh|baklava|gulab jamun|rasgulla|rasmalai|ras malai|jalebi|halwa|kheer|ladoo|laddu|barfi|waffle|pancake|donut|doughnut|mousse|tiramisu|caramel|butterscotch|strawberry|blueberry|milkshake|shake|falooda|custard|pudding|cookie|muffin|cupcake|swiss roll|cinnamon|jam roll|date roll|dry fruit|kaju|malpua|rabri|rabdi|meetha|mithai|sweet|dessert|honey cake|oreo|kitkat|lotus biscoff|biscoff)\b/i;
const NOT_SWEET = /\b(sweet corn|sweet chilli|sweet chili|sweet potato|sweet (and|&|n) sour)\b/gi;

const isSweet = (name: string) => SWEET.test(name.replace(NOT_SWEET, ''));

export function matchesDishType(name: string, dishType: string) {
  const n = name.toLowerCase();
  const type = dishType.toLowerCase();
  if ((type === 'snacks' ? EXCLUDE_SNACKS : EXCLUDE).test(n)) return false;
  if (!isSweet(dishType) && isSweet(n)) return false;
  const known = DISH_KEYWORDS[type];
  if (known) return known.some(w => n.includes(w));
  return type.split(/\s+/).filter(Boolean).every(w => n.includes(w));
}

const MAX_PIECES = 6;

/** How many of a dish make one person's share: one if it is big enough, several if it is cheap. */
function servingFor(dish: Dish, min: number, max: number) {
  if (dish.price <= 0 || dish.price > max) return null;
  if (dish.price >= min) return { dish, perPerson: 1 };
  const reach = Math.ceil(min / dish.price);
  const k = Math.min(MAX_PIECES, reach * dish.price <= max ? reach : Math.floor(max / dish.price));
  return k * dish.price >= min * 0.8 ? { dish, perPerson: k } : null;
}

function bestServing(r: Restaurant, dishType: string, veg: boolean, s: Settings, perPersonCap: number) {
  const max = Math.min(s.maxPerPerson, perPersonCap);
  const target = (s.minPerPerson + max) / 2;
  const candidates = r.dishes
    .filter(d => d.isVeg === veg && matchesDishType(d.name, dishType))
    .map(d => servingFor(d, s.minPerPerson, max))
    .filter((x): x is { dish: Dish; perPerson: number } => x !== null);
  candidates.sort((a, b) => a.perPerson - b.perPerson
    || Math.abs(a.dish.price * a.perPerson - target) - Math.abs(b.dish.price * b.perPerson - target));
  return candidates[0] ?? null;
}

const restaurantScore = (r: Restaurant) => r.rating * 20 + Math.log10(r.votes + 1) * 4 - r.distanceKm * 1.5;

export interface Pick {
  restaurant: Restaurant;
  dish: Dish;
  perPerson: number;
  quantity: number;
  subtotal: number;
}

export interface Suggestion {
  id: string;
  veg: Pick;
  nonVeg: Pick | null;
  estimatedTotal: number;
  score: number;
}

function makePick(restaurant: Restaurant, s: { dish: Dish; perPerson: number }, people: number): Pick {
  const quantity = s.perPerson * people;
  return { restaurant, dish: s.dish, perPerson: s.perPerson, quantity, subtotal: s.dish.price * quantity };
}

const outletKey = (r: Restaurant) => `${r.platform}:${r.resId}`;

/** Shows every outlet once before any outlet appears a second time. */
function diversify(list: Suggestion[]) {
  const seen = new Map<string, number>();
  const ordered: Suggestion[] = [];
  let rest = list;
  for (let round = 1; rest.length; round++) {
    const next: Suggestion[] = [];
    for (const s of rest) {
      const ids = [outletKey(s.veg.restaurant), ...(s.nonVeg ? [outletKey(s.nonVeg.restaurant)] : [])];
      if (ids.some(id => (seen.get(id) ?? 0) >= round)) { next.push(s); continue; }
      ids.forEach(id => seen.set(id, (seen.get(id) ?? 0) + 1));
      ordered.push(s);
    }
    rest = next;
  }
  return ordered;
}

/** Combos for one dish that fit this week's budget, best first. */
export function suggest(
  restaurants: Restaurant[], dishType: string, settings: Settings,
  budget: { thisWeek: number; perPersonCap: number }, vegOnly = false,
) {
  const perPersonCap = Math.max(budget.perPersonCap, settings.minPerPerson);
  const headcount = Math.max(0, settings.headcount);
  const vegCount = Math.max(0, Math.min(settings.vegCount, headcount));
  const nonVegCount = headcount - vegCount;
  const eligible = restaurants.filter(r => r.rating >= settings.minRating);
  const buffer = 1 + settings.chargesBufferPct / 100;
  const matchedCount = eligible.flatMap(r => r.dishes.filter(d => matchesDishType(d.name, dishType))).length;

  const picks = (veg: boolean) => eligible
    .map(r => ({ r, s: bestServing(r, dishType, veg, settings, perPersonCap) }))
    .filter((x): x is { r: Restaurant; s: { dish: Dish; perPerson: number } } => x.s !== null);
  const vegPicks = picks(true);
  const fits = (total: number) => total <= budget.thisWeek;
  const utilisation = (total: number) => (budget.thisWeek > 0 ? total / budget.thisWeek : 0);

  const vegOnlyResult = () => {
    const out: Suggestion[] = [];
    for (const v of vegPicks) {
      const veg = makePick(v.r, v.s, headcount);
      const estimatedTotal = Math.round(veg.subtotal * buffer);
      if (!fits(estimatedTotal)) continue;
      out.push({
        id: `${outletKey(v.r)}:${v.s.dish.variantId}`, veg, nonVeg: null, estimatedTotal,
        score: restaurantScore(v.r) * 2 + utilisation(estimatedTotal) * 10,
      });
    }
    out.sort((a, b) => b.score - a.score);
    return { suggestions: diversify(out), vegOnly: true, matchedCount };
  };

  if (vegOnly || nonVegCount === 0) return vegOnlyResult();

  const nonVegPicks = picks(false);
  const out: Suggestion[] = [];
  for (const v of vegPicks) {
    for (const nv of nonVegPicks) {
      const same = outletKey(v.r) === outletKey(nv.r);
      if (settings.separateOutlets && same) continue;
      // Swiggy holds one outlet per cart, so two different Swiggy outlets cannot be ordered together.
      if (!same && v.r.platform === 'swiggy' && nv.r.platform === 'swiggy') continue;
      const veg = makePick(v.r, v.s, vegCount);
      const nonVeg = makePick(nv.r, nv.s, nonVegCount);
      const estimatedTotal = Math.round((veg.subtotal + nonVeg.subtotal) * buffer);
      if (!fits(estimatedTotal)) continue;
      out.push({
        id: `${outletKey(v.r)}:${v.s.dish.variantId}:${outletKey(nv.r)}:${nv.s.dish.variantId}`,
        veg, nonVeg, estimatedTotal,
        score: restaurantScore(v.r) + restaurantScore(nv.r) + utilisation(estimatedTotal) * 10,
      });
    }
  }
  if (!out.length && !nonVegPicks.length) return vegOnlyResult();
  out.sort((a, b) => b.score - a.score);
  return { suggestions: diversify(out), vegOnly: false, matchedCount };
}
