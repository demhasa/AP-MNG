import { Router } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../db.js';
import { requireLogin } from '../middleware/auth.js';
import { cleanText, isStrongPassword } from '../utils/validation.js';

const router = Router();

// Simple protection against password guessing: max 10 failed attempts
// per email in 15 minutes (kept in memory).
const failedLogins = new Map();
const MAX_ATTEMPTS = 10;
const BLOCK_TIME = 15 * 60 * 1000;

function isBlocked(email) {
  const entry = failedLogins.get(email);
  if (!entry) return false;
  if (Date.now() - entry.firstAttempt > BLOCK_TIME) {
    failedLogins.delete(email);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

function registerFailure(email) {
  const entry = failedLogins.get(email) || { count: 0, firstAttempt: Date.now() };
  entry.count++;
  failedLogins.set(email, entry);
}

async function loadCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { tenant: true },
  });
  if (!user || !user.isActive) return null;
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    tenantId: user.tenant ? user.tenant.id : null,
    firstName: user.tenant ? user.tenant.firstName : 'Administratori',
    lastName: user.tenant ? user.tenant.lastName : '',
  };
}

router.post('/login', async (req, res) => {
  const email = cleanText(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return res.status(400).json({ error: 'Ju lutem plotësoni email-in dhe fjalëkalimin.' });
  }
  if (isBlocked(email)) {
    return res.status(429).json({ error: 'Shumë përpjekje të pasuksesshme. Provoni përsëri pas 15 minutash.' });
  }

  const user = await prisma.user.findUnique({ where: { email }, include: { tenant: true } });
  const passwordOk = user ? await bcrypt.compare(password, user.passwordHash) : false;

  if (!user || !passwordOk) {
    registerFailure(email);
    return res.status(401).json({ error: 'Email-i ose fjalëkalimi është i pasaktë.' });
  }
  if (!user.isActive) {
    return res.status(403).json({ error: 'Llogaria juaj është çaktivizuar. Kontaktoni administratorin.' });
  }

  failedLogins.delete(email);

  // A new session id after login prevents session fixation
  req.session.regenerate((err) => {
    if (err) {
      return res.status(500).json({ error: 'Identifikimi dështoi. Provoni përsëri.' });
    }
    req.session.userId = user.id;
    req.session.role = user.role;
    req.session.tenantId = user.tenant ? user.tenant.id : null;
    req.session.save(async () => {
      res.json({ user: await loadCurrentUser(user.id) });
    });
  });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('rental.sid');
    res.json({ message: 'Dolët me sukses nga llogaria.' });
  });
});

// Returns the logged in user, or null for guests (used when the page loads)
router.get('/me', async (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  res.json({ user: await loadCurrentUser(req.session.userId) });
});

router.put('/password', requireLogin, async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;

  const user = await prisma.user.findUnique({ where: { id: req.session.userId } });
  if (!(await bcrypt.compare(String(currentPassword || ''), user.passwordHash))) {
    return res.status(400).json({ error: 'Fjalëkalimi aktual është i pasaktë.' });
  }
  if (!isStrongPassword(newPassword)) {
    return res.status(400).json({ error: 'Fjalëkalimi i ri duhet të ketë së paku 8 karaktere, me shkronja dhe numra.' });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: 'Fjalëkalimet nuk përputhen.' });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(newPassword, 10) },
  });
  res.json({ message: 'Fjalëkalimi u ndryshua me sukses.' });
});

export default router;
