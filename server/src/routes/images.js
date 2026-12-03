import { Router } from 'express';
import prisma from '../db.js';

const router = Router();

// Apartment photos are public, like the photos of a rental listing
router.get('/:id', async (req, res) => {
  const image = await prisma.apartmentImage.findUnique({
    where: { id: Number(req.params.id) || 0 },
    omit: { data: false },
  });
  if (!image) return res.status(404).json({ error: 'Fotografia nuk u gjet.' });

  res.set('Content-Type', image.mimeType);
  res.set('Cache-Control', 'public, max-age=86400');
  res.send(Buffer.from(image.data));
});

export default router;
