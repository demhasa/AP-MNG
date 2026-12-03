// Integration tests for the API. They need a separate PostgreSQL database in
// TEST_DATABASE_URL, which is cleared and filled with demo data on every run.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

const testDatabase = process.env.TEST_DATABASE_URL;

describe('API', { skip: !testDatabase && 'TEST_DATABASE_URL is not set' }, () => {
  let server;
  let baseUrl;
  let prisma;

  // Minimal HTTP client that keeps the session cookie between requests
  function createClient() {
    let cookie = '';
    async function send(method, url, body) {
      const headers = {};
      if (cookie) headers.Cookie = cookie;
      if (body) headers['Content-Type'] = 'application/json';
      const res = await fetch(baseUrl + '/api' + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
      const setCookie = res.headers.getSetCookie();
      if (setCookie.length) cookie = setCookie[0].split(';')[0];
      const data = await res.json().catch(() => ({}));
      return { status: res.status, data };
    }
    return {
      get: (url) => send('GET', url),
      post: (url, body = {}) => send('POST', url, body),
      put: (url, body) => send('PUT', url, body),
      del: (url) => send('DELETE', url),
      login: (email, password) => send('POST', '/auth/login', { email, password }),
    };
  }

  function dateMonthsAgo(months) {
    const now = new Date();
    const date = new Date(Date.UTC(now.getFullYear(), now.getMonth() - months, 1));
    return date.toISOString().slice(0, 10);
  }

  const admin = createClient();
  const demoTenant = createClient();
  const newTenant = createClient();
  const ids = {};

  before(async () => {
    process.env.DATABASE_URL = testDatabase;
    process.env.SESSION_SECRET ||= 'test-secret-that-is-at-least-32-characters';
    execSync('npx prisma migrate deploy', { env: process.env, stdio: 'ignore' });

    const { seedDatabase } = await import('../prisma/seed.js');
    await seedDatabase();
    prisma = (await import('../src/db.js')).default;
    const app = (await import('../src/app.js')).default;

    await new Promise((resolve) => {
      server = app.listen(0, resolve);
    });
    baseUrl = 'http://localhost:' + server.address().port;
  });

  after(async () => {
    server?.close();
    await prisma?.$disconnect();
  });

  describe('authentication and permissions', () => {
    test('rejects a wrong password', async () => {
      const res = await createClient().login('admin@example.com', 'wrong-password');
      assert.equal(res.status, 401);
    });

    test('admin and tenant can log in', async () => {
      assert.equal((await admin.login('admin@example.com', 'Admin123!')).data.user.role, 'ADMIN');
      assert.equal((await demoTenant.login('tenant@example.com', 'Tenant123!')).data.user.role, 'TENANT');
    });

    test('the session is remembered after login and guests get no user', async () => {
      assert.equal((await admin.get('/auth/me')).data.user.role, 'ADMIN');
      assert.equal((await demoTenant.get('/auth/me')).data.user.email, 'tenant@example.com');
      assert.equal((await createClient().get('/auth/me')).data.user, null);
    });

    test('guests cannot use the API', async () => {
      assert.equal((await createClient().get('/apartments')).status, 401);
      assert.equal((await createClient().get('/portal/dashboard')).status, 401);
    });

    test('tenant cannot use administrator routes', async () => {
      assert.equal((await demoTenant.get('/dashboard')).status, 403);
      assert.equal((await demoTenant.get('/tenants')).status, 403);
      assert.equal((await demoTenant.post('/payments/generate', { year: 2026, month: 1 })).status, 403);
    });

    test('administrator cannot use tenant portal routes', async () => {
      assert.equal((await admin.get('/portal/dashboard')).status, 403);
    });
  });

  describe('apartments, tenants and contracts', () => {
    test('validates apartment data', async () => {
      const res = await admin.post('/apartments', { name: 'Test', address: 'Rr. Test', city: 'Prishtinë', rooms: 2, bathrooms: 1, area: 50, monthlyRent: -10 });
      assert.equal(res.status, 400);
    });

    test('adds an apartment', async () => {
      const res = await admin.post('/apartments', { name: 'Banesa Test', address: 'Rr. Test 1', city: 'Prishtinë', rooms: 2, bathrooms: 1, area: 55, monthlyRent: 400 });
      assert.equal(res.status, 201);
      assert.equal(res.data.apartment.status, 'AVAILABLE');
      ids.apartment = res.data.apartment.id;
    });

    test('registers a tenant and rejects invalid or duplicate email', async () => {
      const tenant = { firstName: 'Test', lastName: 'Përdorues', email: 'test.tenant@example.com', phone: '+383 44 000 000', password: 'Testim123' };
      assert.equal((await admin.post('/tenants', { ...tenant, email: 'jo-email' })).status, 400);
      const res = await admin.post('/tenants', tenant);
      assert.equal(res.status, 201);
      ids.tenant = res.data.tenant.id;
      assert.equal((await admin.post('/tenants', tenant)).status, 400);
    });

    test('rejects a contract with end date before start date', async () => {
      const res = await admin.post('/contracts', {
        tenantId: ids.tenant, apartmentId: ids.apartment, startDate: '2026-05-01', endDate: '2026-04-01', monthlyRent: 400, paymentDueDay: 5,
      });
      assert.equal(res.status, 400);
    });

    test('creates a contract, occupies the apartment and generates obligations', async () => {
      const res = await admin.post('/contracts', {
        tenantId: ids.tenant, apartmentId: ids.apartment, startDate: dateMonthsAgo(2), endDate: '2099-12-31',
        monthlyRent: 400, deposit: 400, paymentDueDay: 31,
      });
      assert.equal(res.status, 201);
      ids.contract = res.data.contract.id;

      const apartment = await admin.get('/apartments/' + ids.apartment);
      assert.equal(apartment.data.apartment.status, 'OCCUPIED');

      const details = await admin.get('/contracts/' + ids.contract);
      assert.equal(details.data.obligations.length, 3);
    });

    test('does not assign an occupied apartment to another tenant', async () => {
      const other = await admin.post('/tenants', { firstName: 'Tjetër', lastName: 'Test', email: 'other@example.com', phone: '+383 44 111 111', password: 'Testim123' });
      const res = await admin.post('/contracts', {
        tenantId: other.data.tenant.id, apartmentId: ids.apartment, startDate: dateMonthsAgo(0), endDate: '2099-12-31', monthlyRent: 400, paymentDueDay: 5,
      });
      assert.equal(res.status, 400);
    });
  });

  describe('rent obligations and payments', () => {
    test('generating the same month twice does not create duplicates', async () => {
      const now = new Date();
      const body = { year: now.getFullYear(), month: now.getMonth() + 1 };
      await admin.post('/payments/generate', body);
      const second = await admin.post('/payments/generate', body);
      assert.equal(second.data.created, 0);

      const count = await prisma.rentObligation.count({ where: { contractId: ids.contract, year: body.year, month: body.month } });
      assert.equal(count, 1);
    });

    test('a past unpaid month is overdue', async () => {
      const { data } = await admin.get('/contracts/' + ids.contract);
      const oldest = data.obligations[data.obligations.length - 1];
      assert.equal(oldest.status, 'OVERDUE');
    });

    test('records a partial payment, rejects overpayment and completes the payment', async () => {
      const { data } = await admin.get('/contracts/' + ids.contract);
      const current = data.obligations[0];
      ids.obligation = current.id;
      const today = new Date().toISOString().slice(0, 10);
      const url = `/payments/obligations/${current.id}/payments`;

      assert.equal((await admin.post(url, { amount: 200, paymentDate: today, method: 'CASH' })).status, 201);
      let obligation = (await admin.get('/payments/obligations/' + current.id)).data.obligation;
      assert.equal(obligation.amountPaid, 200);
      assert.equal(obligation.balance, 200);
      assert.equal(obligation.status, 'PARTIAL');

      assert.equal((await admin.post(url, { amount: 250, paymentDate: today, method: 'CASH' })).status, 400);

      assert.equal((await admin.post(url, { amount: 200, paymentDate: today, method: 'BANK_TRANSFER' })).status, 201);
      obligation = (await admin.get('/payments/obligations/' + current.id)).data.obligation;
      assert.equal(obligation.status, 'PAID');
      assert.equal(obligation.payments.length, 2);
    });

    test('rejects payments with a future date', async () => {
      const { data } = await admin.get('/contracts/' + ids.contract);
      const unpaid = data.obligations.find((o) => o.balance > 0);
      const res = await admin.post(`/payments/obligations/${unpaid.id}/payments`, { amount: 10, paymentDate: '2099-01-01', method: 'CASH' });
      assert.equal(res.status, 400);
    });
  });

  describe('maintenance requests', () => {
    test('tenant submits a request and the admin updates it', async () => {
      await newTenant.login('test.tenant@example.com', 'Testim123');
      const form = new FormData();
      form.append('title', 'Ngrohja nuk funksionon');
      form.append('description', 'Radiatori në sallon nuk ngrohet fare.');
      form.append('priority', 'HIGH');
      const login = await fetch(baseUrl + '/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'test.tenant@example.com', password: 'Testim123' }),
      });
      const cookie = login.headers.getSetCookie()[0].split(';')[0];
      const created = await fetch(baseUrl + '/api/portal/maintenance', { method: 'POST', headers: { Cookie: cookie }, body: form });
      assert.equal(created.status, 201);
      ids.request = (await created.json()).request.id;

      const update = await admin.post(`/maintenance/${ids.request}/updates`, { status: 'IN_PROGRESS', message: 'Teknikët vijnë nesër.' });
      assert.equal(update.status, 200);

      const seen = await newTenant.get('/portal/maintenance/' + ids.request);
      assert.equal(seen.data.request.status, 'IN_PROGRESS');
      assert.equal(seen.data.request.updates.length, 1);
      assert.equal(seen.data.request.updates[0].message, 'Teknikët vijnë nesër.');
    });

    test('another tenant cannot see the request', async () => {
      assert.equal((await demoTenant.get('/portal/maintenance/' + ids.request)).status, 404);
    });

    test('tenant sees only own payments', async () => {
      const { data } = await newTenant.get('/portal/payments');
      assert.ok(data.obligations.every((o) => o.contract.contractNumber === data.obligations[0].contract.contractNumber));
      assert.equal(data.obligations.length, 3);
    });
  });

  describe('dashboard and closing contracts', () => {
    test('dashboard statistics match the database', async () => {
      const { data } = await admin.get('/dashboard');
      assert.equal(data.stats.totalApartments, await prisma.apartment.count());
      assert.equal(data.stats.occupiedApartments, await prisma.apartment.count({ where: { status: 'OCCUPIED' } }));
      assert.equal(data.stats.openMaintenance, await prisma.maintenanceRequest.count({ where: { status: { not: 'RESOLVED' } } }));
    });

    test('tenant with active contract cannot be deactivated', async () => {
      assert.equal((await admin.post(`/tenants/${ids.tenant}/deactivate`)).status, 400);
    });

    test('ending a contract frees the apartment and keeps payment history', async () => {
      assert.equal((await admin.post(`/contracts/${ids.contract}/end`)).status, 200);
      const apartment = await admin.get('/apartments/' + ids.apartment);
      assert.equal(apartment.data.apartment.status, 'AVAILABLE');
      assert.equal(await prisma.payment.count({ where: { obligationId: ids.obligation } }), 2);
    });

    test('apartment with contract history cannot be deleted', async () => {
      const res = await admin.del('/apartments/' + ids.apartment);
      assert.equal(res.status, 400);
    });

    test('deactivated tenant loses access immediately and cannot log in', async () => {
      assert.equal((await admin.post(`/tenants/${ids.tenant}/deactivate`)).status, 200);
      assert.equal((await newTenant.get('/portal/dashboard')).status, 401);
      assert.equal((await createClient().login('test.tenant@example.com', 'Testim123')).status, 403);
    });
  });
});
