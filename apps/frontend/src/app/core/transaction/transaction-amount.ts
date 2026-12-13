const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function normalizeAmount(input: string): string | null {
  const value = input.trim().replace(/^R\$\s*/, '');
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(value)) return null;

  const [integer, fraction = ''] = value.replaceAll('.', '').split(',');
  const whole = integer.replace(/^0+(?=\d)/, '');
  const canonical = `${whole}.${fraction.padEnd(2, '0')}`;
  return whole.length <= 13 && canonical !== '0.00' ? canonical : null;
}

export function toCents(amount: string): bigint {
  return BigInt(amount.replace('.', ''));
}

export function formatCents(cents: bigint): string {
  const magnitude = cents < 0n ? -cents : cents;
  const whole = magnitude / 100n;
  const signedWhole = cents < 0n ? (whole === 0n ? -0 : -whole) : whole;
  return currency
    .formatToParts(signedWhole)
    .map((part) =>
      part.type === 'fraction' ? String(magnitude % 100n).padStart(2, '0') : part.value,
    )
    .join('');
}
