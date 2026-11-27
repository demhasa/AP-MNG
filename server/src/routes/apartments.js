import { Router } from 'express';
import fs from 'fs/promises';
import path from 'path';
import prisma from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { apartmentUpload, UPLOADS_DIR } from '../middleware/upload.js';
import { cleanText, toPositiveInt, toPositiveNumber, toPage, PAGE_SIZE } from '../utils/validation.js';

const router = Router();
router.use(requireAdmin);

function validateApartment(body) {
  const data = {
    name: cleanText(body.name),
    address: cleanText(body.address),
    city: cleanText(body.city),
    rooms: toPositiveInt(body.rooms),
    bathrooms: toPositiveInt(body.bathrooms),
    area: toPositiveNumber(body.area),
    monthlyRent: toPositiveNumber(body.monthlyRent),
    description: cleanText(body.description),
  };

  if (!data.name || !data.address || !data.city) {
    return { error: 'Emri, adresa dhe qyteti janë fusha të detyrueshme.' };
  }
  if (!data.rooms || !data.bathrooms) {
    return { error: 'Numri i dhomave dhe i banjove duhet të jetë numër i plotë pozitiv.' };
  }
  if (!data.area) {
    return { error: 'Sipërfaqja duhet të jetë numër pozitiv.' };
  }
  if (!data.monthlyRent) {
    return { error: 'Qiraja mujore duhet të jetë një shumë pozitive.' };
  }
  return { data };
}

async function removeFile(fileName) {
  try {
    await fs.unlink(path.join(UPLOADS_DIR, 'apartments', fileName));
  } catch {
    // file already missing - nothing to do
  }
}

router.get('/', async (req, res) => {
  const page = toPage(req.query.page);
  const where = {};

  const search = cleanText(req.query.search);
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { address: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (['AVAILABLE', 'OCCUPIED', 'MAINTENANCE'].includes(req.query.status)) {
    where.status = req.query.status;
  }
  if (cleanText(req.query.city)) {
    where.city = cleanText(req.query.city);
  }

  let orderBy = { name: 'asc' };
  if (req.query.sort === 'price_asc') orderBy = { monthlyRent: 'asc' };
  if (req.query.sort === 'price_desc') orderBy = { monthlyRent: 'desc' };

  const [items, total, cities] = await Promise.all([
    prisma.apartment.findMany({
      where,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.apartment.count({ where }),
    prisma.apartment.findMany({ distinct: ['city'], select: { city: true }, orderBy: { city: 'asc' } }),
  ]);

  res.json({ items, total, page, pageSize: PAGE_SIZE, cities: cities.map((c) => c.city) });
});

// Short list used in the contract form
router.get('/options', async (req, res) => {
  const where = req.query.available === '1' ? { status: 'AVAILABLE' } : {};
  const items = await prisma.apartment.findMany({
    where,
    select: { id: true, name: true, city: true, monthlyRent: true, status: true },
    orderBy: { name: 'asc' },
  });
  res.json({ items });
});

router.get('/:id', async (req, res) => {
  const apartment = await prisma.apartment.findUnique({
    where: { id: Number(req.params.id) || 0 },
    include: {
      images: { orderBy: { id: 'asc' } },
      contracts: {
        include: { tenant: true },
        orderBy: { startDate: 'desc' },
      },
    },
  });
  if (!apartment) {
    return res.status(404).json({ error: 'Banesa nuk u gjet.' });
  }
  res.json({ apartment });
});

router.post('/', async (req, res) => {
  const { data, error } = validateApartment(req.body);
  if (error) return res.status(400).json({ error });

  const status = req.body.status === 'MAINTENANCE' ? 'MAINTENANCE' : 'AVAILABLE';
  const apartment = await prisma.apartment.create({ data: { ...data, status } });
  res.status(201).json({ apartment, message: 'Banesa u shtua me sukses.' });
});

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id) || 0;
  const { data, error } = validateApartment(req.body);
  if (error) return res.status(400).json({ error });

  const apartment = await prisma.apartment.findUnique({ where: { id } });
  if (!apartment) return res.status(404).json({ error: 'Banesa nuk u gjet.' });

  // "Occupied" is controlled by contracts. The admin can only switch a free
  // apartment between "available" and "under maintenance".
  if (apartment.status !== 'OCCUPIED' && ['AVAILABLE', 'MAINTENANCE'].includes(req.body.status)) {
    data.status = req.body.status;
  }

  const updated = await prisma.apartment.update({ where: { id }, data });
  res.json({ apartment: updated, message: 'Të dhënat e banesës u përditësuan.' });
});

router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id) || 0;
  const apartment = await prisma.apartment.findUnique({
    where: { id },
    include: { images: true, _count: { select: { contracts: true, maintenanceRequests: true } } },
  });
  if (!apartment) return res.status(404).json({ error: 'Banesa nuk u gjet.' });

  if (apartment._count.contracts > 0 || apartment._count.maintenanceRequests > 0) {
    return res.status(400).json({
      error: 'Banesa ka kontrata ose kërkesa mirëmbajtjeje të regjistruara dhe nuk mund të fshihet.',
    });
  }

  await prisma.apartment.delete({ where: { id } });
  for (const image of apartment.images) {
    await removeFile(image.fileName);
  }
  res.json({ message: 'Banesa u fshi me sukses.' });
});

router.post('/:id/images', apartmentUpload.array('photos', 10), async (req, res) => {
  const id = Number(req.params.id) || 0;
  const files = req.files || [];
  const apartment = await prisma.apartment.findUnique({ where: { id } });

  if (!apartment) {
    for (const file of files) await removeFile(file.filename);
    return res.status(404).json({ error: 'Banesa nuk u gjet.' });
  }
  if (files.length === 0) {
    return res.status(400).json({ error: 'Zgjidhni së paku një fotografi.' });
  }

  await prisma.apartmentImage.createMany({
    data: files.map((file) => ({ apartmentId: id, fileName: file.filename })),
  });
  res.status(201).json({ message: 'Fotografitë u ngarkuan me sukses.' });
});

router.delete('/:id/images/:imageId', async (req, res) => {
  const image = await prisma.apartmentImage.findFirst({
    where: { id: Number(req.params.imageId) || 0, apartmentId: Number(req.params.id) || 0 },
  });
  if (!image) return res.status(404).json({ error: 'Fotografia nuk u gjet.' });

  await prisma.apartmentImage.delete({ where: { id: image.id } });
  await removeFile(image.fileName);
  res.json({ message: 'Fotografia u fshi.' });
});

export default router;
