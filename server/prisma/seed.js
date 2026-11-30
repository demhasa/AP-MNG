import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import prisma from '../src/db.js';
import { generateObligationsForContract } from '../src/utils/obligations.js';
import { addDays, todayUTC } from '../src/utils/dates.js';
import { summarizeObligation } from '../src/utils/paymentStatus.js';
import { UPLOADS_DIR } from '../src/middleware/upload.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_IMAGES_DIR = path.join(__dirname, '..', 'seed-images');

const apartmentsData = [
  { name: 'Banesa A-101', address: 'Rr. Agim Ramadani, Nr. 12', city: 'Prishtinë', rooms: 2, bathrooms: 1, area: 64, monthlyRent: 380, description: 'Banesë e ndriçuar në katin e parë, afër qendrës. E mobiluar plotësisht, me ngrohje qendrore.' },
  { name: 'Banesa A-204', address: 'Rr. Agim Ramadani, Nr. 12', city: 'Prishtinë', rooms: 3, bathrooms: 1, area: 82, monthlyRent: 450, description: 'Banesë me tri dhoma në katin e dytë, me ballkon të madh dhe pamje nga parku.' },
  { name: 'Banesa B-12', address: 'Bulevardi Bill Klinton, Nr. 45', city: 'Prishtinë', rooms: 2, bathrooms: 1, area: 58, monthlyRent: 420, description: 'Banesë moderne në objekt të ri, me ashensor dhe parking nëntokësor.' },
  { name: 'Banesa B-31', address: 'Bulevardi Bill Klinton, Nr. 45', city: 'Prishtinë', rooms: 4, bathrooms: 2, area: 118, monthlyRent: 650, description: 'Banesë e madhe familjare me dy banjo dhe kuzhinë të veçantë.' },
  { name: 'Banesa Dardania 7', address: 'Lagjja Dardania, Blloku 3', city: 'Prishtinë', rooms: 1, bathrooms: 1, area: 41, monthlyRent: 290, description: 'Garsonierë e përshtatshme për studentë, afër fakulteteve.' },
  { name: 'Banesa Shadërvani', address: 'Rr. Shën Spasi, Nr. 8', city: 'Prizren', rooms: 2, bathrooms: 1, area: 70, monthlyRent: 340, description: 'Banesë në qendrën historike të Prizrenit, e renovuar së fundmi.' },
  { name: 'Banesa Marash 3', address: 'Rr. Remzi Ademaj, Nr. 21', city: 'Prizren', rooms: 3, bathrooms: 1, area: 88, monthlyRent: 360, description: 'Banesë e qetë pranë lumit Lumbardh, me ngrohje me dru dhe rrymë.' },
  { name: 'Banesa Karagaq 5', address: 'Rr. Mbretëresha Teutë, Nr. 33', city: 'Pejë', rooms: 2, bathrooms: 1, area: 66, monthlyRent: 300, description: 'Banesë afër parkut Karagaq, me ballkon dhe depo në bodrum.' },
  { name: 'Banesa Qendra 14', address: 'Rr. Wesley Clark, Nr. 9', city: 'Pejë', rooms: 3, bathrooms: 2, area: 95, monthlyRent: 400, description: 'Banesë e gjerë në qendër të qytetit, e mobiluar pjesërisht.' },
  { name: 'Banesa Çarshia 2', address: 'Rr. Ismail Qemali, Nr. 4', city: 'Gjakovë', rooms: 2, bathrooms: 1, area: 60, monthlyRent: 280, description: 'Banesë afër Çarshisë së Madhe, e përshtatshme për çift të ri.' },
  { name: 'Banesa Ferizaj 21', address: 'Rr. Dëshmorët e Kombit, Nr. 56', city: 'Ferizaj', rooms: 3, bathrooms: 1, area: 79, monthlyRent: 330, description: 'Banesë në katin e katërt me ashensor, afër stacionit të trenit.' },
  { name: 'Banesa Ferizaj 22', address: 'Rr. Dëshmorët e Kombit, Nr. 56', city: 'Ferizaj', rooms: 2, bathrooms: 1, area: 62, monthlyRent: 300, description: 'Banesë me dy dhoma, kuzhinë e hapur dhe ngrohje qendrore.' },
  { name: 'Banesa Mitrovica 8', address: 'Rr. Mbretëreshë Teuta, Nr. 18', city: 'Mitrovicë', rooms: 2, bathrooms: 1, area: 57, monthlyRent: 260, description: 'Banesë e rinovuar me dritare të reja dhe dysheme laminat.' },
  { name: 'Banesa Gjilan 11', address: 'Rr. Adem Jashari, Nr. 77', city: 'Gjilan', rooms: 3, bathrooms: 1, area: 84, monthlyRent: 320, description: 'Banesë familjare me tri dhoma gjumi dhe ballkon nga oborri.' },
];

// paymentProfile decides how the generated obligations are paid:
// good    - every month paid on time
// demo    - previous month paid partially, current month not yet paid
// late    - last two months not paid
// partial - current month paid partially
const tenantsData = [
  { email: 'tenant@example.com', password: 'Tenant123!', firstName: 'Arta', lastName: 'Krasniqi', phone: '+383 44 123 456', personalAddress: 'Rr. Nëna Terezë, Nr. 5, Prishtinë', apartment: 1, months: 10, length: 24, dueDay: 5, profile: 'demo' },
  { email: 'blerim.gashi@example.com', firstName: 'Blerim', lastName: 'Gashi', phone: '+383 45 234 567', personalAddress: 'Fshati Llukar, Prishtinë', apartment: 0, months: 14, length: 24, dueDay: 10, profile: 'good' },
  { email: 'drita.berisha@example.com', firstName: 'Drita', lastName: 'Berisha', phone: '+383 49 345 678', personalAddress: 'Rr. Fehmi Agani, Nr. 3, Prishtinë', apartment: 2, months: 7, length: 12, dueDay: 5, profile: 'late' },
  { email: 'fatmir.hoxha@example.com', firstName: 'Fatmir', lastName: 'Hoxha', phone: '+383 44 456 789', personalAddress: 'Rr. Iliria, Nr. 14, Podujevë', apartment: 3, months: 11, length: 12, dueDay: 1, profile: 'good', endsSoon: 18 },
  { email: 'gentiana.shala@example.com', firstName: 'Gentiana', lastName: 'Shala', phone: '+383 45 567 890', personalAddress: 'Rr. Skënderbeu, Nr. 20, Prizren', apartment: 5, months: 9, length: 12, dueDay: 5, profile: 'partial' },
  { email: 'ilir.morina@example.com', firstName: 'Ilir', lastName: 'Morina', phone: '+383 49 678 901', personalAddress: 'Rr. Dukagjini, Nr. 2, Pejë', apartment: 7, months: 13, length: 24, dueDay: 10, profile: 'good' },
  { email: 'kaltrina.rexhepi@example.com', firstName: 'Kaltrina', lastName: 'Rexhepi', phone: '+383 44 789 012', personalAddress: 'Rr. Nëna Terezë, Nr. 40, Pejë', apartment: 8, months: 5, length: 12, dueDay: 5, profile: 'late' },
  { email: 'luan.bytyqi@example.com', firstName: 'Luan', lastName: 'Bytyqi', phone: '+383 45 890 123', personalAddress: 'Rr. Hadër Kryeziu, Nr. 6, Gjakovë', apartment: 9, months: 8, length: 12, dueDay: 15, profile: 'good', endsSoon: 26 },
  { email: 'merita.ahmeti@example.com', firstName: 'Merita', lastName: 'Ahmeti', phone: '+383 49 901 234', personalAddress: 'Rr. Ahmet Kaçiku, Nr. 11, Ferizaj', apartment: 10, months: 6, length: 12, dueDay: 5, profile: 'good' },
  { email: 'naim.kelmendi@example.com', firstName: 'Naim', lastName: 'Kelmendi', phone: '+383 44 112 233', personalAddress: 'Rr. Ulpiana, Nr. 9, Gjilan', apartment: 13, months: 4, length: 12, dueDay: 10, profile: 'late' },
  // tenants with ended contracts only
  { email: 'petrit.osmani@example.com', firstName: 'Petrit', lastName: 'Osmani', phone: '+383 45 223 344', personalAddress: 'Rr. Rexhep Luci, Nr. 1, Prishtinë', apartment: 4, months: 20, length: 12, dueDay: 5, profile: 'good', ended: true },
  { email: 'shpresa.dervishi@example.com', firstName: 'Shpresa', lastName: 'Dervishi', phone: '+383 49 334 455', personalAddress: 'Rr. Zahir Pajaziti, Nr. 7, Mitrovicë', apartment: 12, months: 16, length: 12, dueDay: 5, profile: 'good', ended: true, inactive: true },
];

const maintenanceData = [
  { tenant: 0, title: 'Ngrohja nuk funksionon', description: 'Radiatorët në dhomën e gjumit janë të ftohtë që nga dje në mbrëmje.', priority: 'HIGH', status: 'IN_PROGRESS', daysAgo: 3, response: 'Teknikët do të vijnë nesër ndërmjet orës 10:00 dhe 12:00.' },
  { tenant: 0, title: 'Dera e hyrjes është dëmtuar', description: 'Brava e derës së hyrjes mbyllet me vështirësi dhe çelësi ngec.', priority: 'MEDIUM', status: 'RESOLVED', daysAgo: 40, response: 'Brava u ndërrua me një të re.' },
  { tenant: 2, title: 'Ka rrjedhje të ujit në banjo', description: 'Nën lavaman rrjedh ujë dhe dyshemeja lagët vazhdimisht.', priority: 'URGENT', status: 'REPORTED', daysAgo: 1 },
  { tenant: 4, title: 'Problemi me energjinë elektrike', description: 'Siguresa e kuzhinës bie sa herë që ndizet furra.', priority: 'HIGH', status: 'REPORTED', daysAgo: 2 },
  { tenant: 5, title: 'Problemi me instalimet sanitare', description: 'Uji në tualet nuk ndalet pas shkarkimit.', priority: 'LOW', status: 'RESOLVED', daysAgo: 25, response: 'Mekanizmi i rezervuarit u riparua.' },
  { tenant: 8, title: 'Dritarja e ballkonit nuk mbyllet', description: 'Doreza e dritares së ballkonit është thyer dhe dritarja nuk mbyllet mirë.', priority: 'MEDIUM', status: 'IN_PROGRESS', daysAgo: 6, response: 'Doreza e re është porositur.' },
];

const METHODS = ['BANK_TRANSFER', 'CASH', 'BANK_TRANSFER', 'CARD'];

function monthsAgo(date, months) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - months, 1));
}

// Empties all tables and restarts the id counters from 1
async function clearDatabase() {
  await prisma.$executeRawUnsafe(`
    TRUNCATE maintenance_updates, maintenance_requests, payments, rent_obligations, contracts,
      apartment_images, apartments, tenants, users, session RESTART IDENTITY CASCADE`);
}

function copySeedImage(index) {
  const files = fs.readdirSync(SEED_IMAGES_DIR).filter((f) => f.endsWith('.jpg')).sort();
  const source = files[index % files.length];
  const target = 'seed-' + source;
  fs.mkdirSync(path.join(UPLOADS_DIR, 'apartments'), { recursive: true });
  fs.copyFileSync(path.join(SEED_IMAGES_DIR, source), path.join(UPLOADS_DIR, 'apartments', target));
  return target;
}

async function payObligations(obligations, profile, adminId, index) {
  const today = todayUTC();
  const sorted = [...obligations].sort((a, b) => a.dueDate - b.dueDate);
  const lastIndex = sorted.length - 1;

  for (let i = 0; i < sorted.length; i++) {
    const o = sorted[i];
    const amount = Number(o.amountDue);
    const isCurrent = i === lastIndex;
    let paid = amount;

    if (profile === 'demo' && i === lastIndex - 1) paid = Math.round(amount / 2);
    if (profile === 'demo' && isCurrent) paid = 0;
    if (profile === 'late' && i >= lastIndex - 1) paid = 0;
    if (profile === 'partial' && isCurrent) paid = 150;
    if (profile === 'good' && isCurrent && o.dueDate >= today) paid = 0;

    if (paid > 0) {
      let paymentDate = addDays(o.dueDate, -((i + index) % 5));
      if (paymentDate > today) paymentDate = today;
      await prisma.payment.create({
        data: {
          obligationId: o.id,
          amount: paid,
          paymentDate,
          method: METHODS[(i + index) % METHODS.length],
          recordedById: adminId,
          note: paid < amount ? 'Pagesë e pjesshme, pjesa tjetër u premtua më vonë.' : '',
        },
      });
    }
  }
}

export async function seedDatabase() {
  const today = todayUTC();
  await clearDatabase();

  const admin = await prisma.user.create({
    data: { email: 'admin@example.com', passwordHash: await bcrypt.hash('Admin123!', 10), role: 'ADMIN' },
  });

  const apartments = [];
  for (let i = 0; i < apartmentsData.length; i++) {
    const apartment = await prisma.apartment.create({
      data: {
        ...apartmentsData[i],
        status: i === 11 ? 'MAINTENANCE' : 'AVAILABLE',
        images: { create: [{ fileName: copySeedImage(i) }, { fileName: copySeedImage(i + 14) }] },
      },
    });
    apartments.push(apartment);
  }

  const defaultPassword = await bcrypt.hash('Qiramarres123!', 10);
  const tenants = [];
  let contractCounter = 0;

  for (let i = 0; i < tenantsData.length; i++) {
    const t = tenantsData[i];
    const user = await prisma.user.create({
      data: {
        email: t.email,
        passwordHash: t.password ? await bcrypt.hash(t.password, 10) : defaultPassword,
        role: 'TENANT',
        isActive: !t.inactive,
      },
    });
    const tenant = await prisma.tenant.create({
      data: { userId: user.id, firstName: t.firstName, lastName: t.lastName, phone: t.phone, personalAddress: t.personalAddress },
    });
    tenants.push(tenant);

    const apartment = apartments[t.apartment];
    const startDate = monthsAgo(today, t.months);
    let endDate = addDays(monthsAgo(startDate, -t.length), -1);
    if (t.endsSoon) endDate = addDays(today, t.endsSoon);

    contractCounter++;
    const contract = await prisma.contract.create({
      data: {
        contractNumber: `KR-${startDate.getUTCFullYear()}-${String(contractCounter).padStart(4, '0')}`,
        tenantId: tenant.id,
        apartmentId: apartment.id,
        startDate,
        endDate,
        monthlyRent: apartment.monthlyRent,
        deposit: apartment.monthlyRent,
        paymentDueDay: t.dueDay,
        status: t.ended ? 'ENDED' : 'ACTIVE',
      },
    });

    // Obligations up to the contract end (ended) or the current month (active)
    await generateObligationsForContract(contract, prisma, t.ended ? endDate : today);
    if (!t.ended) {
      await prisma.apartment.update({ where: { id: apartment.id }, data: { status: 'OCCUPIED' } });
    }

    const obligations = await prisma.rentObligation.findMany({ where: { contractId: contract.id } });
    await payObligations(obligations, t.profile, admin.id, i);
  }

  for (const m of maintenanceData) {
    const tenant = tenants[m.tenant];
    const contract = await prisma.contract.findFirst({ where: { tenantId: tenant.id, status: 'ACTIVE' } });
    const createdAt = addDays(new Date(), -m.daysAgo);
    const request = await prisma.maintenanceRequest.create({
      data: {
        tenantId: tenant.id,
        apartmentId: contract.apartmentId,
        title: m.title,
        description: m.description,
        priority: m.priority,
        status: m.status,
        createdAt,
        resolvedAt: m.status === 'RESOLVED' ? addDays(createdAt, 2) : null,
      },
    });
    if (m.status !== 'REPORTED') {
      await prisma.maintenanceUpdate.create({
        data: { requestId: request.id, userId: admin.id, oldStatus: 'REPORTED', newStatus: 'IN_PROGRESS', message: m.status === 'IN_PROGRESS' ? m.response : 'Kërkesa u pranua.', createdAt: addDays(createdAt, 1) },
      });
    }
    if (m.status === 'RESOLVED') {
      await prisma.maintenanceUpdate.create({
        data: { requestId: request.id, userId: admin.id, oldStatus: 'IN_PROGRESS', newStatus: 'RESOLVED', message: m.response, createdAt: addDays(createdAt, 2) },
      });
    }
  }

  const all = await prisma.rentObligation.findMany({ include: { payments: true } });
  const overdue = all.map((o) => summarizeObligation(o)).filter((o) => o.status === 'OVERDUE').length;
  return { apartments: apartments.length, tenants: tenants.length, obligations: all.length, overdue };
}

// Run only when started directly with "npm run db:seed"
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedDatabase()
    .then((summary) => {
      console.log('Të dhënat demonstruese u krijuan:', summary);
      return prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error(err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
