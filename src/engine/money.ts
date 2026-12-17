// One unit is 10^-12 USD. Five decimal places per million leave an
// exact factor of ten for the optional 20% commitment discount.
export type PicoUsd = bigint;
export const zero = BigInt(0);

export function price(tokens: bigint, perMillion: string): PicoUsd {
  if (tokens < zero || !/^\d+(\.\d{1,5})?$/.test(perMillion)) {
    throw new RangeError("Invalid token count or USD rate");
  }
  const [whole, fraction = ""] = perMillion.split(".");
  return tokens * BigInt(whole + fraction.padEnd(6, "0"));
}

// Decimal output only at the display boundary, half up in magnitude.
export function formatUsd(value: PicoUsd, digits = 2) {
  if (!Number.isInteger(digits) || digits < 0 || digits > 12) {
    throw new RangeError("USD precision must be between 0 and 12");
  }
  const divisor = BigInt(10) ** BigInt(12 - digits);
  const magnitude = value < zero ? -value : value;
  const rounded = (magnitude + divisor / BigInt(2)) / divisor;
  const raw = rounded.toString().padStart(digits + 1, "0");
  const sign = value < zero && rounded !== zero ? "-" : "";
  return sign + (digits ? raw.slice(0, -digits) + "." + raw.slice(-digits) : raw);
}

// Schema-validated percentages have at most two decimal places.
export function share(count: bigint, percent: number) {
  const [whole, fraction = ""] = String(percent).split(".");
  const basisPoints = BigInt(whole + fraction.padEnd(2, "0"));
  return count * basisPoints / BigInt(10_000);
}

export function savings(baseline: PicoUsd, optimized: PicoUsd) {
  if (optimized < zero || optimized > baseline) throw new RangeError("Invalid savings scenario");
  const monthly = baseline - optimized;
  const additional = optimized / BigInt(5);
  return {
    baseline, optimized, monthly, annual: monthly * BigInt(12),
    meterline: {
      assumedPercent: 20,
      additionalMonthly: additional,
      additionalAnnual: additional * BigInt(12),
      committedMonthlyCost: optimized - additional,
    },
  };
}
