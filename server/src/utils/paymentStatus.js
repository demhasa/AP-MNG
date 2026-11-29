import { roundMoney, toNumber } from './money.js';
import { todayUTC } from './dates.js';

export const PAYMENT_STATUS = {
  PAID: 'PAID',
  PENDING: 'PENDING',
  OVERDUE: 'OVERDUE',
  PARTIAL: 'PARTIAL',
};

// Status rules:
// 1. Everything paid                      -> PAID
// 2. Something remains and due date passed -> OVERDUE
// 3. Part of the amount paid               -> PARTIAL
// 4. Nothing paid yet, not due yet         -> PENDING
export function calculatePaymentStatus(amountDue, amountPaid, dueDate, today = todayUTC()) {
  if (amountPaid >= amountDue) {
    return PAYMENT_STATUS.PAID;
  }
  if (dueDate < today) {
    return PAYMENT_STATUS.OVERDUE;
  }
  if (amountPaid > 0) {
    return PAYMENT_STATUS.PARTIAL;
  }
  return PAYMENT_STATUS.PENDING;
}

// Adds amountPaid, balance and status to an obligation loaded with its payments.
export function summarizeObligation(obligation, today = todayUTC()) {
  const amountDue = toNumber(obligation.amountDue);
  const amountPaid = roundMoney(
    (obligation.payments || []).reduce((sum, p) => sum + toNumber(p.amount), 0)
  );
  const lastPayment = (obligation.payments || [])
    .map((p) => p.paymentDate)
    .sort((a, b) => b - a)[0];

  return {
    ...obligation,
    amountDue,
    amountPaid,
    balance: roundMoney(Math.max(amountDue - amountPaid, 0)),
    lastPaymentDate: lastPayment || null,
    status: calculatePaymentStatus(amountDue, amountPaid, obligation.dueDate, today),
  };
}
