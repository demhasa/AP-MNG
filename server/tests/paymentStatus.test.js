import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculatePaymentStatus, summarizeObligation } from '../src/utils/paymentStatus.js';
import { dueDateFor, parseDate } from '../src/utils/dates.js';

const today = new Date('2026-03-15T00:00:00Z');
const futureDue = new Date('2026-03-20T00:00:00Z');
const pastDue = new Date('2026-03-05T00:00:00Z');

test('fully paid obligation is PAID', () => {
  assert.equal(calculatePaymentStatus(400, 400, pastDue, today), 'PAID');
});

test('unpaid obligation before due date is PENDING', () => {
  assert.equal(calculatePaymentStatus(400, 0, futureDue, today), 'PENDING');
});

test('partly paid obligation before due date is PARTIAL', () => {
  assert.equal(calculatePaymentStatus(400, 200, futureDue, today), 'PARTIAL');
});

test('unpaid or partly paid obligation after due date is OVERDUE', () => {
  assert.equal(calculatePaymentStatus(400, 0, pastDue, today), 'OVERDUE');
  assert.equal(calculatePaymentStatus(400, 200, pastDue, today), 'OVERDUE');
});

test('obligation due today is not overdue yet', () => {
  assert.equal(calculatePaymentStatus(400, 0, today, today), 'PENDING');
});

test('summarizeObligation calculates paid amount and balance', () => {
  const result = summarizeObligation({
    amountDue: '400.00',
    dueDate: futureDue,
    payments: [{ amount: '150.50', paymentDate: pastDue }, { amount: '49.50', paymentDate: today }],
  }, today);
  assert.equal(result.amountPaid, 200);
  assert.equal(result.balance, 200);
  assert.equal(result.status, 'PARTIAL');
  assert.equal(result.lastPaymentDate, today);
});

test('due day 31 uses the last day of shorter months', () => {
  assert.equal(dueDateFor(2026, 2, 31).toISOString().slice(0, 10), '2026-02-28');
  assert.equal(dueDateFor(2028, 2, 31).toISOString().slice(0, 10), '2028-02-29');
  assert.equal(dueDateFor(2026, 4, 5).toISOString().slice(0, 10), '2026-04-05');
});

test('parseDate accepts only real YYYY-MM-DD dates', () => {
  assert.ok(parseDate('2026-01-31'));
  assert.equal(parseDate('2026-02-30'), null);
  assert.equal(parseDate('31.01.2026'), null);
  assert.equal(parseDate(undefined), null);
});
