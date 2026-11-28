import { Router } from 'express';
import prisma from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { cleanText, toPositiveInt, toPositiveNumber, toPage, PAGE_SIZE } from '../utils/validation.js';
import { addDays, parseDate, todayUTC } from '../utils/dates.js';
import { generateObligationsForContract } from '../utils/obligations.js';
import { summarizeObligation } from '../utils/paymentStatus.js';

const router = Router();
router.use(requireAdmin);

const EXPIRING_DAYS = 30;

class ValidationError extends Error {}

function validateTerms(body) {
  const data = {
    endDate: parseDate(body.endDate),
    monthlyRent: toPositiveNumber(body.monthlyRent),
    deposit: Number(body.deposit || 0),
    paymentDueDay: toPositiveInt(body.paymentDueDay),
    notes: cleanText(body.notes),
  };
  if (!data.endDate) return { error: 'Data e përfundimit nuk është e vlefshme.' };
  if (!data.monthlyRent) return { error: 'Qiraja mujore duhet të jetë një shumë pozitive.' };
  if (!Number.isFinite(data.deposit) || data.deposit < 0) {
    return { error: 'Depozita nuk mund të jetë negative.' };
  }
  if (!data.paymentDueDay || data.paymentDueDay > 31) {
    return { error: 'Dita e pagesës duhet të jetë ndërmjet 1 dhe 31.' };
  }
  return { data };
}

async function nextContractNumber(tx, year) {
  const prefix = `KR-${year}-`;
  const last = await tx.contract.findFirst({
    where: { contractNumber: { startsWith: prefix } },
    orderBy: { contractNumber: 'desc' },
  });
  const nextNumber = last ? Number(last.contractNumber.slice(prefix.length)) + 1 : 1;
  return prefix + String(nextNumber).padStart(4, '0');
}

function addExpiryInfo(contract) {
  const today = todayUTC();
  const daysLeft = Math.round((contract.endDate - today) / 86400000);
  return {
    ...contract,
    daysLeft,
    isExpired: contract.status === 'ACTIVE' && daysLeft < 0,
    isExpiring: contract.status === 'ACTIVE' && daysLeft >= 0 && daysLeft <= EXPIRING_DAYS,
  };
}

router.get('/', async (req, res) => {
  const page = toPage(req.query.page);
  const where = {};

  const search = cleanText(req.query.search);
  if (search) {
    where.OR = [
      { contractNumber: { contains: search, mode: 'insensitive' } },
      { tenant: { firstName: { contains: search, mode: 'insensitive' } } },
      { tenant: { lastName: { contains: search, mode: 'insensitive' } } },
      { apartment: { name: { contains: search, mode: 'insensitive' } } },
    ];
  }
  if (['ACTIVE', 'ENDED', 'CANCELLED'].includes(req.query.status)) {
    where.status = req.query.status;
  }
  if (req.query.filter === 'expiring') {
    where.status = 'ACTIVE';
    where.endDate = { gte: todayUTC(), lte: addDays(todayUTC(), EXPIRING_DAYS) };
  }
  if (req.query.filter === 'expired') {
    // ended contracts plus active ones whose end date has already passed
    delete where.status;
    where.AND = [{ OR: [{ status: 'ENDED' }, { status: 'ACTIVE', endDate: { lt: todayUTC() } }] }];
  }

  const [contracts, total] = await Promise.all([
    prisma.contract.findMany({
      where,
      include: {
        tenant: { select: { id: true, firstName: true, lastName: true } },
        apartment: { select: { id: true, name: true, city: true } },
      },
      orderBy: [{ status: 'asc' }, { endDate: 'asc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.contract.count({ where }),
  ]);

  res.json({ items: contracts.map(addExpiryInfo), total, page, pageSize: PAGE_SIZE });
});

router.get('/:id', async (req, res) => {
  const contract = await prisma.contract.findUnique({
    where: { id: Number(req.params.id) || 0 },
    include: {
      tenant: { include: { user: { select: { email: true } } } },
      apartment: true,
      obligations: { include: { payments: true }, orderBy: [{ year: 'desc' }, { month: 'desc' }] },
    },
  });
  if (!contract) return res.status(404).json({ error: 'Kontrata nuk u gjet.' });

  const obligations = contract.obligations.map((o) => summarizeObligation(o));
  res.json({ contract: addExpiryInfo({ ...contract, obligations: undefined }), obligations });
});

router.post('/', async (req, res) => {
  const tenantId = toPositiveInt(req.body.tenantId);
  const apartmentId = toPositiveInt(req.body.apartmentId);
  const startDate = parseDate(req.body.startDate);
  const { data, error } = validateTerms(req.body);

  if (!tenantId || !apartmentId) return res.status(400).json({ error: 'Zgjidhni qiramarrësin dhe banesën.' });
  if (!startDate) return res.status(400).json({ error: 'Data e fillimit nuk është e vlefshme.' });
  if (error) return res.status(400).json({ error });
  if (data.endDate <= startDate) {
    return res.status(400).json({ error: 'Data e përfundimit duhet të jetë pas datës së fillimit.' });
  }

  try {
    const contract = await prisma.$transaction(async (tx) => {
      // Lock the apartment and tenant rows so two contracts cannot be
      // created for the same apartment at the same time.
      await tx.$queryRaw`SELECT id FROM apartments WHERE id = ${apartmentId} FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM tenants WHERE id = ${tenantId} FOR UPDATE`;

      const apartment = await tx.apartment.findUnique({ where: { id: apartmentId } });
      const tenant = await tx.tenant.findUnique({ where: { id: tenantId }, include: { user: true } });
      if (!apartment || !tenant) throw new ValidationError('Qiramarrësi ose banesa nuk u gjet.');
      if (!tenant.user.isActive) throw new ValidationError('Llogaria e qiramarrësit është e çaktivizuar.');

      const activeForApartment = await tx.contract.count({ where: { apartmentId, status: 'ACTIVE' } });
      if (activeForApartment > 0 || apartment.status === 'OCCUPIED') {
        throw new ValidationError('Kjo banesë është e zënë nga një qiramarrës tjetër.');
      }
      if (apartment.status === 'MAINTENANCE') {
        throw new ValidationError('Banesa është në mirëmbajtje dhe nuk mund të jepet me qira.');
      }
      const activeForTenant = await tx.contract.count({ where: { tenantId, status: 'ACTIVE' } });
      if (activeForTenant > 0) {
        throw new ValidationError('Ky qiramarrës ka tashmë një kontratë aktive.');
      }

      const created = await tx.contract.create({
        data: {
          ...data,
          tenantId,
          apartmentId,
          startDate,
          contractNumber: await nextContractNumber(tx, startDate.getUTCFullYear()),
        },
      });
      await tx.apartment.update({ where: { id: apartmentId }, data: { status: 'OCCUPIED' } });
      await generateObligationsForContract(created, tx);
      return created;
    });

    res.status(201).json({ contract, message: 'Kontrata u krijua dhe banesa u caktua me sukses.' });
  } catch (err) {
    if (err instanceof ValidationError) return res.status(400).json({ error: err.message });
    throw err;
  }
});

// Only the terms can be changed. A new rent applies to obligations that are
// generated after the change; existing obligations keep their amount.
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id) || 0;
  const contract = await prisma.contract.findUnique({ where: { id } });
  if (!contract) return res.status(404).json({ error: 'Kontrata nuk u gjet.' });
  if (contract.status !== 'ACTIVE') {
    return res.status(400).json({ error: 'Vetëm kontratat aktive mund të ndryshohen.' });
  }

  const { data, error } = validateTerms(req.body);
  if (error) return res.status(400).json({ error });
  if (data.endDate <= contract.startDate) {
    return res.status(400).json({ error: 'Data e përfundimit duhet të jetë pas datës së fillimit.' });
  }

  const updated = await prisma.contract.update({ where: { id }, data });
  res.json({ contract: updated, message: 'Kontrata u përditësua me sukses.' });
});

async function closeContract(req, res, newStatus) {
  const id = Number(req.params.id) || 0;
  const contract = await prisma.contract.findUnique({ where: { id } });
  if (!contract) return res.status(404).json({ error: 'Kontrata nuk u gjet.' });
  if (contract.status !== 'ACTIVE') {
    return res.status(400).json({ error: 'Kontrata nuk është aktive.' });
  }

  const today = todayUTC();
  await prisma.$transaction(async (tx) => {
    const data = { status: newStatus };
    if (newStatus === 'ENDED' && contract.endDate > today) {
      data.endDate = today;
    }
    await tx.contract.update({ where: { id }, data });
    await tx.apartment.update({ where: { id: contract.apartmentId }, data: { status: 'AVAILABLE' } });

    // A cancelled contract keeps every obligation that already has a payment
    // (financial history), but obligations without any payment are removed.
    if (newStatus === 'CANCELLED') {
      await tx.rentObligation.deleteMany({ where: { contractId: id, payments: { none: {} } } });
    }
  });

  const message = newStatus === 'ENDED' ? 'Kontrata u përfundua.' : 'Kontrata u anulua.';
  res.json({ message });
}

router.post('/:id/end', (req, res) => closeContract(req, res, 'ENDED'));
router.post('/:id/cancel', (req, res) => closeContract(req, res, 'CANCELLED'));

export default router;
