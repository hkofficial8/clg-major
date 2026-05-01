/**
 * Canonical broad categories — keep in sync with client/src/lib/broadCategories.js
 * (alphabetical, same labels as transaction <select>).
 */
const BROAD_CATEGORIES = [
  'Bills',
  'Education',
  'Entertainment',
  'Food',
  'Health',
  'Investment',
  'Other',
  'Rent',
  'Salary',
  'Shopping',
  'Transfer',
  'Transport',
  'Uncategorized',
];

const BROAD_SET = new Set(BROAD_CATEGORIES.map((c) => c.toLowerCase()));

module.exports = {
  BROAD_CATEGORIES,
  BROAD_SET,
};
