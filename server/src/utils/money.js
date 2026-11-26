export function toNumber(value) {
  return value === null || value === undefined ? 0 : Number(value);
}

export function roundMoney(value) {
  return Math.round(value * 100) / 100;
}
