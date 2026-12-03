import { PrismaClient } from '@prisma/client';

// Photo bytes are left out of every query by default so that lists stay small.
// They are loaded only by the routes that send a photo to the browser.
const prisma = new PrismaClient({
  omit: {
    apartmentImage: { data: true },
    maintenanceRequest: { photoData: true },
  },
});

export default prisma;
