import express from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import multer from 'multer';

import authRoutes from './routes/auth.js';
import apartmentRoutes from './routes/apartments.js';
import tenantRoutes from './routes/tenants.js';
import contractRoutes from './routes/contracts.js';
import paymentRoutes from './routes/payments.js';
import maintenanceRoutes from './routes/maintenance.js';
import dashboardRoutes from './routes/dashboard.js';
import reportRoutes from './routes/reports.js';
import portalRoutes from './routes/portal.js';
import imageRoutes from './routes/images.js';
import { ensureCurrentMonthObligations } from './utils/obligations.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === 'production';

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  throw new Error('SESSION_SECRET must be set and at least 32 characters long.');
}

const app = express();
const PgSession = connectPgSimple(session);

if (isProduction) {
  app.set('trust proxy', 1);
}

app.use(express.json({ limit: '100kb' }));
app.use(
  session({
    store: new PgSession({ conString: process.env.DATABASE_URL, tableName: 'session' }),
    name: 'rental.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      maxAge: 1000 * 60 * 60 * 8,
    },
  })
);

// The rent obligations of the new month are created on the first request of the month
app.use('/api', async (req, res, next) => {
  await ensureCurrentMonthObligations();
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/apartments', apartmentRoutes);
app.use('/api/tenants', tenantRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/portal', portalRoutes);
app.use('/api/images', imageRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Faqja e kërkuar nuk u gjet.' });
});

// In production the built React app is served by Express
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('/{*path}', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Fotografia është shumë e madhe (maksimumi 4 MB).'
      : 'Lejohen vetëm fotografi JPG, PNG ose WEBP.';
    return res.status(400).json({ error: message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Të dhënat e dërguara nuk janë të vlefshme.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Ndodhi një gabim në server. Ju lutem provoni përsëri.' });
});

export default app;
