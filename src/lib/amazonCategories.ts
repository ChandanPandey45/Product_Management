// Groups Amazon orders for the page filter. Amazon gives no category and no per-item price,
// so an order is matched on the words in its item names and can fall in several groups.

export const AMAZON_CATEGORIES = [
  {
    key: 'groceries',
    label: 'Groceries',
    match: /\b(tea|chai|coffee(?! maker| mug)|sugar|milk|eggs?|ginger|adrak|salt|pepper|peanut butter|biscuits?|cookies?|snacks?|namkeen|atta|rice|dal|pulses|cooking oil|ghee|masala|spices?|honey|juice|bread|butter|cheese|paneer|curd|fruits?|vegetables?|dry fruits?|almonds?|cashews?|noodles|oats|cornflakes|jam|ketchup|sauce)\b/i,
  },
  {
    key: 'cleaning',
    label: 'Cleaning',
    // Not "MX-Cleaner" (comes with thermal paste) or "vacuum cleaner" (an appliance).
    match: /\b((?<!mx-|vacuum )cleaner|detergent|dish ?wash\w*|hand ?wash|soap|sanitizer|air freshener|room spray|phenyl|mop|broom|tissues?|napkins?|wipes|garbage|dustbin|scrub\w*|harpic|lizol|colin|vim)\b/i,
  },
  {
    key: 'appliances',
    label: 'Appliances',
    match: /\b(microwave oven|oven toaster|otg|air fryer|mixer grinder|juicer mixer|kettle|toaster|induction|refrigerator|water purifier|water dispenser|coffee maker|vacuum cleaner|geyser|heater|steam iron|dry iron|massager)\b/i,
  },
  {
    key: 'electronics',
    label: 'Electronics',
    match: /\b(laptop|monitor|keyboard|mouse|cable|charger|adapter|usb|hdmi|router|ssd|memory card|microsd\w*|pen ?drive|webcam|headphones?|earbuds|speaker|soundbar|projector|smart ?watch|camera|selfie stick|tripod|thermal paste|toner|ink cartridge)\b/i,
  },
  {
    key: 'luggage',
    label: 'Luggage',
    match: /\b(trolley bags?|luggage|suitcase|backpack|duffle)\b/i,
  },
] as const;

export type AmazonCategoryKey = (typeof AMAZON_CATEGORIES)[number]['key'] | 'other';

/** Every group an order's items fall in; ['other'] when none match. */
export function amazonCategories(items: string): AmazonCategoryKey[] {
  const found: AmazonCategoryKey[] = AMAZON_CATEGORIES.filter(c => c.match.test(items)).map(c => c.key);
  return found.length ? found : ['other'];
}
