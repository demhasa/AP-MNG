import { Router } from 'express';
import prisma from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { todayUTC, toDateString } from '../utils/dates.js';
import { roundMoney } from '../utils/money.js';
import { getObligationsInPeriod, groupByMonth, groupByTenant } from '../utils/reportData.js';

const router = Router();
router.use(requireAdmin);

const METHOD_LABELS = { CASH: 'Para në dorë', BANK_TRANSFER: 'Transfertë bankare', CARD: 'Kartë' };

// Reads "from" and "to" in format YYYY-MM. Default: January to the current month.
function readPeriod(query) {
  const today = todayUTC();
  const parse = (value) => {
    const match = /^(\d{4})-(\d{2})$/.exec(value || '');
    if (!match || Number(match[2]) < 1 || Number(match[2]) > 12) return null;
    return { year: Number(match[1]), month: Number(match[2]) };
  };
  let from = parse(query.from) || { year: today.getUTCFullYear(), month: 1 };
  let to = parse(query.to) || { year: today.getUTCFullYear(), month: today.getUTCMonth() + 1 };
  if (from.year * 12 + from.month > to.year * 12 + to.month) [from, to] = [to, from];
  return { from, to };
}

function csvValue(value) {
  const text = String(value ?? '');
  return /[",;\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function sendCsv(res, fileName, header, rows) {
  const lines = [header, ...rows].map((row) => row.map(csvValue).join(';'));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  // BOM so that Excel shows the Albanian letters correctly
  res.send('﻿' + lines.join('\r\n'));
}

router.get('/', async (req, res) => {
  const { from, to } = readPeriod(req.query);
  const obligations = await getObligationsInPeriod(from.year, from.month, to.year, to.month);
  const periodStart = new Date(Date.UTC(from.year, from.month - 1, 1));
  const periodEnd = new Date(Date.UTC(to.year, to.month, 1));

  const [annualIncome, apartmentGroups, maintenanceByStatus, maintenanceByPriority] = await Promise.all([
    prisma.$queryRaw`
      SELECT EXTRACT(YEAR FROM payment_date)::int AS year, SUM(amount)::float AS total, COUNT(*)::int AS count
      FROM payments GROUP BY 1 ORDER BY 1`,
    prisma.apartment.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.maintenanceRequest.groupBy({
      by: ['status'],
      where: { createdAt: { gte: periodStart, lt: periodEnd } },
      _count: { _all: true },
    }),
    prisma.maintenanceRequest.groupBy({
      by: ['priority'],
      where: { createdAt: { gte: periodStart, lt: periodEnd } },
      _count: { _all: true },
    }),
  ]);

  const apartments = { AVAILABLE: 0, OCCUPIED: 0, MAINTENANCE: 0 };
  for (const g of apartmentGroups) apartments[g.status] = g._count._all;
  const totalApartments = apartments.AVAILABLE + apartments.OCCUPIED + apartments.MAINTENANCE;

  const monthly = groupByMonth(obligations, from.year, from.month, to.year, to.month);
  const outstanding = obligations.filter((o) => o.balance > 0);

  res.json({
    period: { from, to },
    totals: {
      expected: roundMoney(monthly.reduce((s, m) => s + m.expected, 0)),
      collected: roundMoney(monthly.reduce((s, m) => s + m.collected, 0)),
      outstanding: roundMoney(monthly.reduce((s, m) => s + m.outstanding, 0)),
    },
    monthly,
    annualIncome,
    outstanding,
    byTenant: groupByTenant(obligations),
    occupancy: {
      ...apartments,
      total: totalApartments,
      occupancyRate: totalApartments ? roundMoney((apartments.OCCUPIED / totalApartments) * 100) : 0,
    },
    maintenance: {
      byStatus: Object.fromEntries(maintenanceByStatus.map((g) => [g.status, g._count._all])),
      byPriority: Object.fromEntries(maintenanceByPriority.map((g) => [g.priority, g._count._all])),
    },
  });
});

router.get('/payments.csv', async (req, res) => {
  const { from, to } = readPeriod(req.query);
  const payments = await prisma.payment.findMany({
    where: {
      paymentDate: {
        gte: new Date(Date.UTC(from.year, from.month - 1, 1)),
        lt: new Date(Date.UTC(to.year, to.month, 1)),
      },
    },
    include: {
      obligation: {
        include: { contract: { include: { tenant: true, apartment: true } } },
      },
    },
    orderBy: { paymentDate: 'asc' },
  });

  const rows = payments.map((p) => [
    p.id,
    toDateString(p.paymentDate),
    `${p.obligation.contract.tenant.firstName} ${p.obligation.contract.tenant.lastName}`,
    p.obligation.contract.apartment.name,
    p.obligation.contract.contractNumber,
    `${String(p.obligation.month).padStart(2, '0')}/${p.obligation.year}`,
    Number(p.amount).toFixed(2),
    METHOD_LABELS[p.method],
    p.note,
  ]);
  sendCsv(res, 'raporti-pagesave.csv',
    ['ID', 'Data e pagesës', 'Qiramarrësi', 'Banesa', 'Kontrata', 'Muaji', 'Shuma (€)', 'Mënyra', 'Shënim'], rows);
});

router.get('/tenants.csv', async (req, res) => {
  const { from, to } = readPeriod(req.query);
  const obligations = await getObligationsInPeriod(from.year, from.month, to.year, to.month);
  const rows = groupByTenant(obligations).map((t) => [
    t.name, t.apartment, t.expected.toFixed(2), t.paid.toFixed(2), t.balance.toFixed(2), t.overdueCount,
  ]);
  sendCsv(res, 'raporti-qiramarresve.csv',
    ['Qiramarrësi', 'Banesa', 'Detyrimi (€)', 'Paguar (€)', 'Borxhi (€)', 'Pagesa me vonesë'], rows);
});

export default router;
