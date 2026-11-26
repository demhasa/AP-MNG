import prisma from '../db.js';

// Checks the session and also that the account still exists and is active,
// so a deactivated tenant loses access immediately.
async function checkSession(req, res, allowedRole) {
  if (!req.session.userId) {
    res.status(401).json({ error: 'Ju duhet të identifikoheni për të vazhduar.' });
    return false;
  }

  const user = await prisma.user.findUnique({
    where: { id: req.session.userId },
    select: { id: true, role: true, isActive: true },
  });
  if (!user || !user.isActive) {
    req.session.destroy(() => {});
    res.status(401).json({ error: 'Sesioni ka përfunduar. Ju lutem identifikohuni përsëri.' });
    return false;
  }

  if (allowedRole && user.role !== allowedRole) {
    res.status(403).json({ error: 'Nuk keni leje për këtë veprim.' });
    return false;
  }
  return true;
}

export async function requireLogin(req, res, next) {
  if (await checkSession(req, res, null)) next();
}

export async function requireAdmin(req, res, next) {
  if (await checkSession(req, res, 'ADMIN')) next();
}

export async function requireTenant(req, res, next) {
  if (await checkSession(req, res, 'TENANT')) {
    if (!req.session.tenantId) {
      return res.status(403).json({ error: 'Nuk keni leje për këtë veprim.' });
    }
    next();
  }
}
