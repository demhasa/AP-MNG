import { Router } from 'express';
import fs from 'fs/promises';
import prisma from '../db.js';
import { requireTenant } from '../middleware/auth.js';
import { maintenanceUpload } from '../middleware/upload.js';
import { cleanText, toPage, PAGE_SIZE } from '../utils/validation.js';
import { getActiveContract, getTenantObligations } from '../utils/tenantData.js';
import { roundMoney } from '../utils/money.js';
import { PRIORITIES, updatesInclude } from './maintenance.js';

// Routes for the logged in tenant. The tenant id always comes from the
// session, never from the request, so a tenant can only see own data.
const router = Router();
router.use(requireTenant);

router.get('/dashboard', async (req, res) => {
  const tenantId = req.session.tenantId;
  const [tenant, contract, obligations, requests] = await Promise.all([
    prisma.tenant.findUnique({ where: { id: tenantId } }),
    getActiveContract(tenantId),
    getTenantObligations(tenantId),
    prisma.maintenanceRequest.findMany({ where: { tenantId }, orderBy: { createdAt: 'desc' }, take: 5 }),
  ]);

  const unpaid = obligations.filter((o) => o.balance > 0).sort((a, b) => a.dueDate - b.dueDate);
  const overdue = unpaid.filter((o) => o.status === 'OVERDUE');

  res.json({
    tenant,
    contract,
    nextObligation: unpaid[0] || null,
    outstandingBalance: roundMoney(unpaid.reduce((s, o) => s + o.balance, 0)),
    overdueCount: overdue.length,
    recentObligations: obligations.slice(0, 6),
    recentRequests: requests,
  });
});

router.get('/apartment', async (req, res) => {
  const contract = await getActiveContract(req.session.tenantId);
  if (!contract) return res.json({ apartment: null });
  res.json({ apartment: contract.apartment, contract });
});

router.get('/contracts', async (req, res) => {
  const contracts = await prisma.contract.findMany({
    where: { tenantId: req.session.tenantId },
    include: { apartment: { select: { name: true, address: true, city: true } } },
    orderBy: { startDate: 'desc' },
  });
  res.json({ contracts });
});

router.get('/payments', async (req, res) => {
  const obligations = await getTenantObligations(req.session.tenantId);
  res.json({ obligations });
});

router.get('/maintenance', async (req, res) => {
  const page = toPage(req.query.page);
  const where = { tenantId: req.session.tenantId };
  const [items, total] = await Promise.all([
    prisma.maintenanceRequest.findMany({
      where,
      include: { apartment: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.maintenanceRequest.count({ where }),
  ]);
  res.json({ items, total, page, pageSize: PAGE_SIZE });
});

router.get('/maintenance/:id', async (req, res) => {
  const request = await prisma.maintenanceRequest.findFirst({
    where: { id: Number(req.params.id) || 0, tenantId: req.session.tenantId },
    include: { apartment: { select: { name: true } }, updates: updatesInclude },
  });
  if (!request) return res.status(404).json({ error: 'Kërkesa nuk u gjet.' });
  res.json({ request });
});

router.post('/maintenance', maintenanceUpload.single('photo'), async (req, res) => {
  const removeUpload = () => (req.file ? fs.unlink(req.file.path).catch(() => {}) : null);
  const title = cleanText(req.body.title);
  const description = cleanText(req.body.description);
  const priority = PRIORITIES.includes(req.body.priority) ? req.body.priority : 'MEDIUM';

  if (!title || title.length > 150) {
    await removeUpload();
    return res.status(400).json({ error: 'Titulli është i detyrueshëm (maksimumi 150 karaktere).' });
  }
  if (description.length < 10) {
    await removeUpload();
    return res.status(400).json({ error: 'Përshkrimi duhet të ketë së paku 10 karaktere.' });
  }

  const contract = await getActiveContract(req.session.tenantId);
  if (!contract) {
    await removeUpload();
    return res.status(400).json({ error: 'Nuk keni një banesë aktive për të raportuar problem.' });
  }

  const request = await prisma.maintenanceRequest.create({
    data: {
      tenantId: req.session.tenantId,
      apartmentId: contract.apartmentId,
      title,
      description,
      priority,
      photoFileName: req.file ? req.file.filename : null,
    },
  });
  res.status(201).json({ request, message: 'Kërkesa u dërgua me sukses.' });
});

router.get('/profile', async (req, res) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: req.session.tenantId },
    include: { user: { select: { email: true } } },
  });
  res.json({ tenant });
});

// Tenants can only change their phone number and personal address
router.put('/profile', async (req, res) => {
  const phone = cleanText(req.body.phone);
  const personalAddress = cleanText(req.body.personalAddress);
  if (!/^\+?[0-9 ]{6,20}$/.test(phone)) {
    return res.status(400).json({ error: 'Numri i telefonit nuk është i vlefshëm.' });
  }

  await prisma.tenant.update({ where: { id: req.session.tenantId }, data: { phone, personalAddress } });
  res.json({ message: 'Profili u përditësua me sukses.' });
});

export default router;
