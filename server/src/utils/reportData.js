import prisma from '../db.js';
import { summarizeObligation } from './paymentStatus.js';
import { roundMoney } from './money.js';

// Loads obligations of a period (inclusive, by year/month) with their status
export async function getObligationsInPeriod(fromYear, fromMonth, toYear, toMonth) {
  const fromKey = fromYear * 12 + fromMonth;
  const toKey = toYear * 12 + toMonth;
  const obligations = await prisma.rentObligation.findMany({
    where: { year: { gte: fromYear, lte: toYear } },
    include: {
      payments: true,
      contract: {
        select: {
          contractNumber: true,
          tenant: { select: { id: true, firstName: true, lastName: true } },
          apartment: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: [{ year: 'asc' }, { month: 'asc' }],
  });
  return obligations
    .filter((o) => o.year * 12 + o.month >= fromKey && o.year * 12 + o.month <= toKey)
    .map((o) => summarizeObligation(o));
}

// Groups obligations by month: expected, collected and remaining amount
export function groupByMonth(obligations, fromYear, fromMonth, toYear, toMonth) {
  const rows = [];
  let year = fromYear;
  let month = fromMonth;
  while (year * 12 + month <= toYear * 12 + toMonth) {
    const list = obligations.filter((o) => o.year === year && o.month === month);
    rows.push({
      year,
      month,
      expected: roundMoney(list.reduce((s, o) => s + o.amountDue, 0)),
      collected: roundMoney(list.reduce((s, o) => s + o.amountPaid, 0)),
      outstanding: roundMoney(list.reduce((s, o) => s + o.balance, 0)),
    });
    month++;
    if (month > 12) {
      month = 1;
      year++;
    }
  }
  return rows;
}

export function groupByTenant(obligations) {
  const map = new Map();
  for (const o of obligations) {
    const tenant = o.contract.tenant;
    if (!map.has(tenant.id)) {
      map.set(tenant.id, {
        tenantId: tenant.id,
        name: `${tenant.firstName} ${tenant.lastName}`,
        apartment: o.contract.apartment.name,
        expected: 0,
        paid: 0,
        balance: 0,
        overdueCount: 0,
      });
    }
    const row = map.get(tenant.id);
    row.expected = roundMoney(row.expected + o.amountDue);
    row.paid = roundMoney(row.paid + o.amountPaid);
    row.balance = roundMoney(row.balance + o.balance);
    if (o.status === 'OVERDUE') row.overdueCount++;
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'sq'));
}
