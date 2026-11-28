import prisma from '../db.js';
import { summarizeObligation } from './paymentStatus.js';

export async function getActiveContract(tenantId) {
  return prisma.contract.findFirst({
    where: { tenantId, status: 'ACTIVE' },
    include: { apartment: { include: { images: { orderBy: { id: 'asc' } } } } },
  });
}

// All monthly obligations of a tenant (from every contract) with their payments
export async function getTenantObligations(tenantId) {
  const obligations = await prisma.rentObligation.findMany({
    where: { contract: { tenantId } },
    include: {
      payments: { orderBy: { paymentDate: 'asc' } },
      contract: { select: { contractNumber: true, apartment: { select: { id: true, name: true } } } },
    },
    orderBy: [{ year: 'desc' }, { month: 'desc' }],
  });
  return obligations.map((o) => summarizeObligation(o));
}
