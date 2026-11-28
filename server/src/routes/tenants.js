import { Router } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { cleanText, isStrongPassword, isValidEmail, toPage, PAGE_SIZE } from '../utils/validation.js';
import { getTenantObligations } from '../utils/tenantData.js';

const router = Router();
router.use(requireAdmin);

function validateTenant(body) {
  const data = {
    firstName: cleanText(body.firstName),
    lastName: cleanText(body.lastName),
    phone: cleanText(body.phone),
    personalAddress: cleanText(body.personalAddress),
  };
  const email = cleanText(body.email).toLowerCase();

  if (!data.firstName || !data.lastName) {
    return { error: 'Emri dhe mbiemri janë fusha të detyrueshme.' };
  }
  if (!isValidEmail(email)) {
    return { error: 'Ju lutem shkruani një adresë email-i të vlefshme.' };
  }
  if (!/^\+?[0-9 ]{6,20}$/.test(data.phone)) {
    return { error: 'Numri i telefonit nuk është i vlefshëm.' };
  }
  return { data, email };
}

async function emailTaken(email, exceptUserId = 0) {
  const user = await prisma.user.findUnique({ where: { email } });
  return user && user.id !== exceptUserId;
}

router.get('/', async (req, res) => {
  const page = toPage(req.query.page);
  const where = {};

  const search = cleanText(req.query.search);
  if (search) {
    where.OR = [
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search } },
      { user: { email: { contains: search, mode: 'insensitive' } } },
    ];
  }
  if (req.query.status === 'active') where.user = { ...where.user, isActive: true };
  if (req.query.status === 'inactive') where.user = { ...where.user, isActive: false };

  const [tenants, total] = await Promise.all([
    prisma.tenant.findMany({
      where,
      include: {
        user: { select: { email: true, isActive: true } },
        contracts: {
          where: { status: 'ACTIVE' },
          include: { apartment: { select: { id: true, name: true } } },
        },
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.tenant.count({ where }),
  ]);

  const items = tenants.map((t) => ({
    id: t.id,
    firstName: t.firstName,
    lastName: t.lastName,
    phone: t.phone,
    email: t.user.email,
    isActive: t.user.isActive,
    activeContract: t.contracts[0] || null,
  }));
  res.json({ items, total, page, pageSize: PAGE_SIZE });
});

// Active tenants that do not have an active contract yet (for the contract form)
router.get('/options', async (req, res) => {
  const tenants = await prisma.tenant.findMany({
    where: {
      user: { isActive: true },
      contracts: { none: { status: 'ACTIVE' } },
    },
    select: { id: true, firstName: true, lastName: true },
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
  });
  res.json({ items: tenants });
});

router.get('/:id', async (req, res) => {
  const id = Number(req.params.id) || 0;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    include: {
      user: { select: { email: true, isActive: true, createdAt: true } },
      contracts: {
        include: { apartment: { select: { id: true, name: true, address: true, city: true } } },
        orderBy: { startDate: 'desc' },
      },
      maintenanceRequests: { orderBy: { createdAt: 'desc' }, take: 10 },
    },
  });
  if (!tenant) return res.status(404).json({ error: 'Qiramarrësi nuk u gjet.' });

  const obligations = await getTenantObligations(id);
  res.json({ tenant, obligations });
});

router.post('/', async (req, res) => {
  const { data, email, error } = validateTenant(req.body);
  if (error) return res.status(400).json({ error });
  if (!isStrongPassword(req.body.password)) {
    return res.status(400).json({ error: 'Fjalëkalimi duhet të ketë së paku 8 karaktere, me shkronja dhe numra.' });
  }
  if (await emailTaken(email)) {
    return res.status(400).json({ error: 'Ky email përdoret tashmë nga një llogari tjetër.' });
  }

  const passwordHash = await bcrypt.hash(req.body.password, 10);

  // User account and tenant profile are created together
  const tenant = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({ data: { email, passwordHash, role: 'TENANT' } });
    return tx.tenant.create({ data: { ...data, userId: user.id } });
  });
  res.status(201).json({ tenant, message: 'Qiramarrësi u regjistrua me sukses.' });
});

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id) || 0;
  const tenant = await prisma.tenant.findUnique({ where: { id } });
  if (!tenant) return res.status(404).json({ error: 'Qiramarrësi nuk u gjet.' });

  const { data, email, error } = validateTenant(req.body);
  if (error) return res.status(400).json({ error });
  if (await emailTaken(email, tenant.userId)) {
    return res.status(400).json({ error: 'Ky email përdoret tashmë nga një llogari tjetër.' });
  }

  const userData = { email };
  if (req.body.password) {
    if (!isStrongPassword(req.body.password)) {
      return res.status(400).json({ error: 'Fjalëkalimi duhet të ketë së paku 8 karaktere, me shkronja dhe numra.' });
    }
    userData.passwordHash = await bcrypt.hash(req.body.password, 10);
  }

  await prisma.$transaction([
    prisma.tenant.update({ where: { id }, data }),
    prisma.user.update({ where: { id: tenant.userId }, data: userData }),
  ]);
  res.json({ message: 'Të dhënat e qiramarrësit u përditësuan.' });
});

router.post('/:id/deactivate', async (req, res) => {
  const id = Number(req.params.id) || 0;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    include: { contracts: { where: { status: 'ACTIVE' } } },
  });
  if (!tenant) return res.status(404).json({ error: 'Qiramarrësi nuk u gjet.' });
  if (tenant.contracts.length > 0) {
    return res.status(400).json({
      error: 'Qiramarrësi ka një kontratë aktive. Përfundoni kontratën para çaktivizimit të llogarisë.',
    });
  }

  await prisma.user.update({ where: { id: tenant.userId }, data: { isActive: false } });
  res.json({ message: 'Llogaria e qiramarrësit u çaktivizua.' });
});

router.post('/:id/activate', async (req, res) => {
  const tenant = await prisma.tenant.findUnique({ where: { id: Number(req.params.id) || 0 } });
  if (!tenant) return res.status(404).json({ error: 'Qiramarrësi nuk u gjet.' });

  await prisma.user.update({ where: { id: tenant.userId }, data: { isActive: true } });
  res.json({ message: 'Llogaria e qiramarrësit u aktivizua.' });
});

export default router;
