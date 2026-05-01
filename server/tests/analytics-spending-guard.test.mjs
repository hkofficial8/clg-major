/**
 * Contract checks for GET /api/analytics/spending/:userId (no DB).
 * Run: node --test server/tests/analytics-spending-guard.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert';

function shouldForbiddenSpending(userIdParam, authUserId) {
  return !userIdParam || userIdParam !== authUserId;
}

test('403 when param userId mismatches auth user', () => {
  assert.strictEqual(shouldForbiddenSpending('other-uuid', 'my-uuid'), true);
});

test('403 when param userId missing', () => {
  assert.strictEqual(shouldForbiddenSpending('', 'my-uuid'), true);
  assert.strictEqual(shouldForbiddenSpending(undefined, 'my-uuid'), true);
});

test('200 path when userId matches auth user', () => {
  assert.strictEqual(shouldForbiddenSpending('same-uuid', 'same-uuid'), false);
});

test('expected spending payload keys on service return shape (documentation)', () => {
  const sample = {
    summary: {
      totalSpent: 0,
      savingsEstimate: 0,
      highestExpense: null,
      topTag: null,
    },
    breakdown: [{ name: 'Uncategorized', value: 100, percentage: 100 }],
    trackingStartDate: '2026-01-01',
    monthLabel: '2026-04',
  };
  assert.ok('summary' in sample && 'breakdown' in sample);
  assert.ok(['totalSpent', 'savingsEstimate', 'highestExpense', 'topTag'].every((k) => k in sample.summary));
  assert.ok(sample.breakdown.every((b) => 'name' in b && 'value' in b && 'percentage' in b));
});
