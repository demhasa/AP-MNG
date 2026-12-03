import prisma from '../db.js';
import { dueDateFor, firstDayOfMonth, lastDayOfMonth, todayUTC } from './dates.js';

function contractCoversMonth(contract, year, month) {
  return contract.startDate <= lastDayOfMonth(year, month)
    && contract.endDate >= firstDayOfMonth(year, month);
}

function buildObligation(contract, year, month) {
  return {
    contractId: contract.id,
    year,
    month,
    amountDue: contract.monthlyRent,
    dueDate: dueDateFor(year, month, contract.paymentDueDay),
  };
}

// Creates the rent obligation of one month for every active contract.
// The unique index (contract_id, year, month) together with skipDuplicates
// guarantees that running this many times never creates a second record.
export async function generateObligationsForMonth(year, month, db = prisma) {
  const contracts = await db.contract.findMany({
    where: {
      status: 'ACTIVE',
      startDate: { lte: lastDayOfMonth(year, month) },
      endDate: { gte: firstDayOfMonth(year, month) },
    },
  });

  const result = await db.rentObligation.createMany({
    data: contracts.map((c) => buildObligation(c, year, month)),
    skipDuplicates: true,
  });

  return { contractsChecked: contracts.length, created: result.count };
}

// Creates the obligations of a contract from its first month up to the given
// month (current month by default). Used right after a contract is created.
export async function generateObligationsForContract(contract, db = prisma, untilDate = todayUTC()) {
  const data = [];
  let year = contract.startDate.getUTCFullYear();
  let month = contract.startDate.getUTCMonth() + 1;
  const lastYear = untilDate.getUTCFullYear();
  const lastMonth = untilDate.getUTCMonth() + 1;

  while (year < lastYear || (year === lastYear && month <= lastMonth)) {
    if (contractCoversMonth(contract, year, month)) {
      data.push(buildObligation(contract, year, month));
    }
    month++;
    if (month > 12) {
      month = 1;
      year++;
    }
  }

  if (data.length === 0) {
    return 0;
  }
  const result = await db.rentObligation.createMany({ data, skipDuplicates: true });
  return result.count;
}

// Makes sure the obligations of the current month exist. It runs at most once
// per month for each running server instance (the result is remembered).
let lastCheckedMonth = '';

export async function ensureCurrentMonthObligations() {
  const today = todayUTC();
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth() + 1;
  const key = `${year}-${month}`;
  if (key === lastCheckedMonth) return;

  await generateObligationsForMonth(year, month);
  lastCheckedMonth = key;
}
