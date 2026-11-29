import { Router } from 'express';
import path from 'path';
import prisma from '../db.js';
import { requireAdmin, requireLogin } from '../middleware/auth.js';
import { UPLOADS_DIR } from '../middleware/upload.js';
import { cleanText, toPage, PAGE_SIZE } from '../utils/validation.js';

const router = Router();

export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
export const STATUSES = ['REPORTED', 'IN_PROGRESS', 'RESOLVED'];

export const updatesInclude = {
  orderBy: { createdAt: 'asc' },
  include: {
    user: { select: { role: true, tenant: { select: { firstName: true, lastName: true } } } },
  },
};

// The photo can be seen by the admin or by the tenant who reported the request
router.get('/:id/photo', requireLogin, async (req, res) => {
  const request = await prisma.maintenanceRequest.findUnique({ where: { id: Number(req.params.id) || 0 } });
  const isOwner = request && req.session.tenantId === request.tenantId;

  if (!request || !request.photoFileName || (req.session.role !== 'ADMIN' && !isOwner)) {
    return res.status(404).json({ error: 'Fotografia nuk u gjet.' });
  }
  res.sendFile(path.join(UPLOADS_DIR, 'maintenance', path.basename(request.photoFileName)));
});

router.use(requireAdmin);

router.get('/', async (req, res) => {
  const page = toPage(req.query.page);
  const where = {};
  if (STATUSES.includes(req.query.status)) where.status = req.query.status;
  if (req.query.status === 'OPEN') where.status = { not: 'RESOLVED' };
  if (PRIORITIES.includes(req.query.priority)) where.priority = req.query.priority;

  const search = cleanText(req.query.search);
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { apartment: { name: { contains: search, mode: 'insensitive' } } },
      { tenant: { lastName: { contains: search, mode: 'insensitive' } } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.maintenanceRequest.findMany({
      where,
      include: {
        tenant: { select: { id: true, firstName: true, lastName: true } },
        apartment: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.maintenanceRequest.count({ where }),
  ]);
  res.json({ items, total, page, pageSize: PAGE_SIZE });
});

router.get('/:id', async (req, res) => {
  const request = await prisma.maintenanceRequest.findUnique({
    where: { id: Number(req.params.id) || 0 },
    include: {
      tenant: { select: { id: true, firstName: true, lastName: true, phone: true } },
      apartment: { select: { id: true, name: true, address: true, city: true } },
      updates: updatesInclude,
    },
  });
  if (!request) return res.status(404).json({ error: 'Kërkesa nuk u gjet.' });
  res.json({ request });
});

// Changes status/priority and/or adds an administrator response.
// The request and its history entry are saved in one transaction.
router.post('/:id/updates', async (req, res) => {
  const id = Number(req.params.id) || 0;
  const request = await prisma.maintenanceRequest.findUnique({ where: { id } });
  if (!request) return res.status(404).json({ error: 'Kërkesa nuk u gjet.' });

  const message = cleanText(req.body.message);
  const newStatus = STATUSES.includes(req.body.status) ? req.body.status : request.status;
  const newPriority = PRIORITIES.includes(req.body.priority) ? req.body.priority : request.priority;
  const statusChanged = newStatus !== request.status;

  if (!statusChanged && newPriority === request.priority && !message) {
    return res.status(400).json({ error: 'Ndryshoni statusin ose shkruani një përgjigje.' });
  }

  await prisma.$transaction([
    prisma.maintenanceRequest.update({
      where: { id },
      data: {
        status: newStatus,
        priority: newPriority,
        resolvedAt: newStatus === 'RESOLVED' ? request.resolvedAt || new Date() : null,
      },
    }),
    prisma.maintenanceUpdate.create({
      data: {
        requestId: id,
        userId: req.session.userId,
        oldStatus: statusChanged ? request.status : null,
        newStatus: statusChanged ? newStatus : null,
        message: message || (statusChanged ? '' : 'Prioriteti u ndryshua.'),
      },
    }),
  ]);
  res.json({ message: 'Kërkesa u përditësua me sukses.' });
});

export default router;
