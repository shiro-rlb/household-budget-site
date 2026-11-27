// Everyday Budget -- the built-in sample month and the reference figures.
// The sample household and its month are illustrative (a two-adult household,
// one income plus a part-time income); the reference table is real: U.S.
// Bureau of Labor Statistics, Consumer Expenditure Survey 2023, all
// consumer units, annual averages converted to monthly where noted.

export const CATEGORIES = [
  { key: 'housing', label: 'Housing', color: '#1f5fa6', group: 'needs' },
  { key: 'utilities', label: 'Utilities & bills', color: '#4a90c4', group: 'needs' },
  { key: 'food', label: 'Food & groceries', color: '#2e7d5b', group: 'needs' },
  { key: 'transport', label: 'Transport', color: '#7fb069', group: 'needs' },
  { key: 'health', label: 'Health & insurance', color: '#c9920e', group: 'needs' },
  { key: 'fun', label: 'Eating out & fun', color: '#d2691e', group: 'wants' },
  { key: 'shopping', label: 'Shopping', color: '#b03a2e', group: 'wants' },
  { key: 'other', label: 'Other', color: '#8a93a3', group: 'wants' },
];
export const catOf = (key) => CATEGORIES.find((c) => c.key === key) ?? CATEGORIES[CATEGORIES.length - 1];

/** The sample month: take-home income and the plan vs what was spent. */
export const SAMPLE = {
  monthLabel: 'November 2026',
  income: 4850,
  plan: { housing: 1450, utilities: 320, food: 780, transport: 340, health: 290, fun: 300, shopping: 240, other: 130 },
  spent: { housing: 1450, utilities: 347, food: 812, transport: 296, health: 290, fun: 358, shopping: 197, other: 96 },
};

/** Sample expense entries for the tracker (the same month). */
export const SAMPLE_EXPENSES = [
  { day: 1, what: 'Rent', cat: 'housing', amount: 1450 },
  { day: 2, what: 'Electricity bill', cat: 'utilities', amount: 96 },
  { day: 3, what: 'Supermarket — weekly shop', cat: 'food', amount: 164 },
  { day: 4, what: 'Fuel', cat: 'transport', amount: 58 },
  { day: 5, what: 'Internet bill', cat: 'utilities', amount: 45 },
  { day: 6, what: 'Coffee with friends', cat: 'fun', amount: 24 },
  { day: 7, what: 'Supermarket — top-up', cat: 'food', amount: 71 },
  { day: 8, what: 'Train pass', cat: 'transport', amount: 89 },
  { day: 9, what: 'Pharmacy', cat: 'health', amount: 32 },
  { day: 10, what: 'Supermarket — weekly shop', cat: 'food', amount: 171 },
  { day: 11, what: 'Cinema tickets', cat: 'fun', amount: 29 },
  { day: 12, what: 'Water bill', cat: 'utilities', amount: 38 },
  { day: 13, what: 'New shoes', cat: 'shopping', amount: 84 },
  { day: 14, what: 'Supermarket — weekly shop', cat: 'food', amount: 158 },
  { day: 15, what: 'Health insurance', cat: 'health', amount: 258 },
  { day: 16, what: 'Dinner out', cat: 'fun', amount: 67 },
  { day: 17, what: 'Supermarket — top-up', cat: 'food', amount: 66 },
  { day: 18, what: 'Fuel', cat: 'transport', amount: 61 },
  { day: 19, what: 'Phone bill', cat: 'utilities', amount: 52 },
  { day: 20, what: 'Books and a game', cat: 'fun', amount: 43 },
  { day: 21, what: 'Supermarket — weekly shop', cat: 'food', amount: 182 },
  { day: 22, what: 'Household supplies', cat: 'other', amount: 47 },
  { day: 23, what: 'Clothes', cat: 'shopping', amount: 113 },
  { day: 24, what: 'Car service (part)', cat: 'transport', amount: 88 },
  { day: 25, what: 'Broadband & phones', cat: 'utilities', amount: 116 },
  { day: 26, what: 'Lunch out ×3', cat: 'fun', amount: 41 },
  { day: 27, what: 'Gift for a friend', cat: 'other', amount: 49 },
  { day: 29, what: 'Concert tickets', cat: 'fun', amount: 96 },
  { day: 30, what: 'Board game night', cat: 'fun', amount: 58 },
];

/** Planner defaults: a starting point a visitor edits. */
export const PLANNER_DEFAULTS = {
  income: 4200,
  housing: 1300, utilities: 300, food: 700, transport: 320, health: 280, fun: 350, shopping: 250, other: 150,
};

/** Guideline shares of take-home pay used on the planner (rules of thumb). */
export const GUIDELINES = [
  ['Housing', '≤ 30%', 'The classic ceiling for rent or mortgage plus basic charges.'],
  ['Needs (all)', '≈ 50%', 'Housing, bills, food, transport, health — the 50/30/20 rule\'s first bucket.'],
  ['Wants', '≈ 30%', 'Eating out, fun and shopping — the second bucket.'],
  ['Savings & debt payoff', '≥ 20%', 'The third bucket: what is left becomes savings.'],
];

/** BLS Consumer Expenditure Survey 2023: average annual spending per household. */
export const REFERENCE = [
  ['All spending', 77280],
  ['Housing', 25436],
  ['Transportation', 13174],
  ['Food', 9985],
  ['Personal insurance & pensions', 9556],
  ['Healthcare', 6159],
  ['Entertainment', 3635],
  ['Apparel and services', 2041],
  ['Cash contributions', 2414],
  ['Education', 1521],
  ['All other', 3375],
];
export const REFERENCE_NOTE = 'U.S. Bureau of Labor Statistics, Consumer Expenditure Survey 2023 — average annual expenditures per consumer unit (household). Food splits into $6,053 at home and $3,933 away from home.';
