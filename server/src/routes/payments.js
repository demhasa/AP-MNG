import { Router } from 'express';
import prisma from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { cleanText, toPositiveInt, toPositiveNumber, toPage, PAGE_SIZE } from '../utils/validation.js';
import { parseDate, todayUTC } from '../utils/dates.js';
import { roundMoney } from '../utils/money.js';
import { summarizeObligation } from '../utils/paymentStatus.js';
import { generateObligationsForMonth } from '../utils/obligations.js';

const router = Router();
router.use(requireAdmin);

const METHODS = ['CASH', 'BANK_TRANSFER', 'CARD'];
const STATUSES = ['PAID', 'PENDING', 'OVERDUE', 'PARTIAL'];

const contractInclude = {
  select: {
    id: true,
    contractNumber: true,
    tenant: { select: { id: true, firstName: true, lastName: true } },
    apartment: { select: { id: true, name: true } },
  },
};

function obligationFilters(query) {
  const where = {};
  const month = toPositiveInt(query.month);
  const year = toPositiveInt(query.year);
  if (month && month <= 12) where.month = month;
  if (year) where.year = year;

  const contract = {};
  if (toPositiveInt(query.tenantId)) contract.tenantId = toPositiveInt(query.tenantId);
  if (toPositiveInt(query.apartmentId)) contract.apartmentId = toPositiveInt(query.apartmentId);

  const search = cleanText(query.search);
  if (search) {
    contract.OR = [
      { contractNumber: { contains: search, mode: 'insensitive' } },
      { tenant: { firstName: { contains: search, mode: 'insensitive' } } },
      { tenant: { lastName: { contains: search, mode: 'insensitive' } } },
      { apartment: { name: { contains: search, mode: 'insensitive' } } },
    ];
  }
  if (Object.keys(contract).length > 0) where.contract = contract;
  return where;
}

// Monthly obligations. The status is calculated from the payments, so the
// status filter is applied after the records are loaded.
router.get('/obligations', async (req, res) => {
  const page = toPage(req.query.page);
  const obligations = await prisma.rentObligation.findMany({
    where: obligationFilters(req.query),
    include: { payments: true, contract: contractInclude },
    orderBy: [{ dueDate: 'desc' }, { id: 'desc' }],
  });

  let items = obligations.map((o) => summarizeObligation(o));
  if (STATUSES.includes(req.query.status)) {
    items = items.filter((o) => o.status === req.query.status);
  }

  const totals = {
    amountDue: roundMoney(items.reduce((s, o) => s + o.amountDue, 0)),
    amountPaid: roundMoney(items.reduce((s, o) => s + o.amountPaid, 0)),
    balance: roundMoney(items.reduce((s, o) => s + o.balance, 0)),
  };

  res.json({
    items: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: items.length,
    page,
    pageSize: PAGE_SIZE,
    totals,
  });
});

router.get('/obligations/:id', async (req, res) => {
  const obligation = await prisma.rentObligation.findUnique({
    where: { id: Number(req.params.id) || 0 },
    include: {
      payments: { include: { recordedBy: { select: { email: true } } }, orderBy: { paymentDate: 'asc' } },
      contract: contractInclude,
    },
  });
  if (!obligation) return res.status(404).json({ error: 'Detyrimi nuk u gjet.' });
  res.json({ obligation: summarizeObligation(obligation) });
});

router.post('/obligations/:id/payments', async (req, res) => {
  const id = Number(req.params.id) || 0;
  const amount = toPositiveNumber(req.body.amount);
  const paymentDate = parseDate(req.body.paymentDate);
  const method = req.body.method;

  if (!amount) return res.status(400).json({ error: 'Shuma e paguar duhet të jetë pozitive.' });
  if (!paymentDate) return res.status(400).json({ error: 'Data e pagesës nuk është e vlefshme.' });
  if (paymentDate > todayUTC()) return res.status(400).json({ error: 'Data e pagesës nuk mund të jetë në të ardhmen.' });
  if (!METHODS.includes(method)) return res.status(400).json({ error: 'Zgjidhni mënyrën e pagesës.' });

  const result = await prisma.$transaction(async (tx) => {
    // Lock the obligation so two payments recorded at the same time
    // cannot together exceed the amount due.
    await tx.$queryRaw`SELECT id FROM rent_obligations WHERE id = ${id} FOR UPDATE`;
    const obligation = await tx.rentObligation.findUnique({ where: { id }, include: { payments: true } });
    if (!obligation) return { status: 404, error: 'Detyrimi nuk u gjet.' };

    const { balance } = summarizeObligation(obligation);
    if (balance <= 0) return { status: 400, error: 'Ky detyrim është paguar plotësisht.' };
    if (roundMoney(amount) > balance) {
      return { status: 400, error: `Shuma e paguar nuk mund të jetë më e madhe se borxhi i mbetur (${balance.toFixed(2)} €).` };
    }

    await tx.payment.create({
      data: {
        obligationId: id,
        amount: roundMoney(amount),
        paymentDate,
        method,
        note: cleanText(req.body.note),
        recordedById: req.session.userId,
      },
    });
    return { status: 201 };
  });

  if (result.error) return res.status(result.status).json({ error: result.error });
  res.status(201).json({ message: 'Pagesa u regjistrua me sukses.' });
});

// Payment transactions (actual money received)
router.get('/transactions', async (req, res) => {
  const page = toPage(req.query.page);
  const where = {};
  const month = toPositiveInt(req.query.month);
  const year = toPositiveInt(req.query.year);

  if (year) {
    const from = new Date(Date.UTC(year, month && month <= 12 ? month - 1 : 0, 1));
    const to = month && month <= 12 ? new Date(Date.UTC(year, month, 1)) : new Date(Date.UTC(year + 1, 0, 1));
    where.paymentDate = { gte: from, lt: to };
  }
  if (METHODS.includes(req.query.method)) where.method = req.query.method;
  const obligationWhere = obligationFilters({ search: req.query.search, tenantId: req.query.tenantId });
  if (obligationWhere.contract) where.obligation = { contract: obligationWhere.contract };

  const [items, total, sum] = await Promise.all([
    prisma.payment.findMany({
      where,
      include: { obligation: { select: { id: true, month: true, year: true, contract: contractInclude } } },
      orderBy: [{ paymentDate: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.payment.count({ where }),
    prisma.payment.aggregate({ where, _sum: { amount: true } }),
  ]);

  res.json({ items, total, page, pageSize: PAGE_SIZE, totalAmount: Number(sum._sum.amount || 0) });
});

router.post('/generate', async (req, res) => {
  const year = toPositiveInt(req.body.year);
  const month = toPositiveInt(req.body.month);
  if (!year || year < 2000 || year > 2100 || !month || month > 12) {
    return res.status(400).json({ error: 'Zgjidhni një muaj dhe vit të vlefshëm.' });
  }

  const result = await generateObligationsForMonth(year, month);
  res.json({
    ...result,
    message: result.created > 0
      ? `U krijuan ${result.created} detyrime të reja për muajin ${month}/${year}.`
      : `Nuk u krijua asnjë detyrim i ri. Detyrimet për ${month}/${year} ekzistojnë tashmë.`,
  });
});

export default router;
