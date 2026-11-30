import { Router } from 'express';
import prisma from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { addDays, todayUTC } from '../utils/dates.js';
import { roundMoney, toNumber } from '../utils/money.js';
import { summarizeObligation } from '../utils/paymentStatus.js';
import { getObligationsInPeriod, groupByMonth } from '../utils/reportData.js';

const router = Router();
router.use(requireAdmin);

router.get('/', async (req, res) => {
  const today = todayUTC();
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth() + 1;
  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const nextMonthStart = new Date(Date.UTC(year, month, 1));

  const [apartmentGroups, tenantCount, activeContracts, paymentsThisMonth, openRequests] = await Promise.all([
    prisma.apartment.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.tenant.count({ where: { user: { isActive: true } } }),
    prisma.contract.findMany({ where: { status: 'ACTIVE' }, select: { monthlyRent: true } }),
    prisma.payment.aggregate({
      where: { paymentDate: { gte: monthStart, lt: nextMonthStart } },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.maintenanceRequest.count({ where: { status: { not: 'RESOLVED' } } }),
  ]);

  const apartments = { AVAILABLE: 0, OCCUPIED: 0, MAINTENANCE: 0 };
  for (const group of apartmentGroups) apartments[group.status] = group._count._all;

  // Overdue = past due date and not fully paid
  const pastObligations = await prisma.rentObligation.findMany({
    where: { dueDate: { lt: today } },
    include: {
      payments: true,
      contract: {
        select: {
          id: true,
          tenant: { select: { id: true, firstName: true, lastName: true } },
          apartment: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: { dueDate: 'asc' },
  });
  const overdue = pastObligations.map((o) => summarizeObligation(o)).filter((o) => o.status === 'OVERDUE');

  // Chart data: last 12 months
  const chartStart = new Date(Date.UTC(year, month - 12, 1));
  const chartObligations = await getObligationsInPeriod(
    chartStart.getUTCFullYear(), chartStart.getUTCMonth() + 1, year, month
  );
  const chart = groupByMonth(chartObligations, chartStart.getUTCFullYear(), chartStart.getUTCMonth() + 1, year, month);

  const [recentPayments, recentRequests, expiringContracts] = await Promise.all([
    prisma.payment.findMany({
      include: {
        obligation: {
          select: {
            month: true,
            year: true,
            contract: { select: { tenant: { select: { firstName: true, lastName: true } }, apartment: { select: { name: true } } } },
          },
        },
      },
      orderBy: [{ paymentDate: 'desc' }, { id: 'desc' }],
      take: 8,
    }),
    prisma.maintenanceRequest.findMany({
      include: { apartment: { select: { name: true } }, tenant: { select: { firstName: true, lastName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    prisma.contract.findMany({
      where: { status: 'ACTIVE', endDate: { lte: addDays(today, 30) } },
      include: { tenant: { select: { firstName: true, lastName: true } }, apartment: { select: { name: true } } },
      orderBy: { endDate: 'asc' },
    }),
  ]);

  res.json({
    stats: {
      totalApartments: apartments.AVAILABLE + apartments.OCCUPIED + apartments.MAINTENANCE,
      occupiedApartments: apartments.OCCUPIED,
      availableApartments: apartments.AVAILABLE,
      maintenanceApartments: apartments.MAINTENANCE,
      totalTenants: tenantCount,
      expectedMonthlyIncome: roundMoney(activeContracts.reduce((s, c) => s + toNumber(c.monthlyRent), 0)),
      collectedThisMonth: toNumber(paymentsThisMonth._sum.amount),
      paymentsThisMonth: paymentsThisMonth._count._all,
      overduePayments: overdue.length,
      overdueAmount: roundMoney(overdue.reduce((s, o) => s + o.balance, 0)),
      openMaintenance: openRequests,
    },
    chart,
    recentPayments,
    overdue: overdue.slice(0, 8),
    recentRequests,
    expiringContracts,
  });
});

export default router;
