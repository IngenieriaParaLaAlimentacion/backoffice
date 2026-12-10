import { FoodStockUnit } from "@/types/establishment";

const MAX_QUANTITY_MILLIS = BigInt("9999999999");
const MAX_UNIT_QUANTITY = BigInt("9999999");
const THOUSAND = BigInt("1000");
const TEN = BigInt("10");
const TWO = BigInt("2");
const ZERO = BigInt("0");
const ONE = BigInt("1");

export type ConversionFailureReason =
  | "invalid"
  | "rounds_to_zero"
  | "exceeds_max_quantity";

export type BaseQuantityConversion =
  | { ok: true; quantity: string; millis: bigint }
  | { ok: false; reason: ConversionFailureReason };

export function quantityMillis(value: string): bigint | null {
  const text = value.trim();
  if (!/^(?:0|[1-9]\d{0,6})(?:[.,]\d{1,3})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(/[.,]/);
  const result =
    BigInt(whole) * THOUSAND + BigInt(fraction.padEnd(3, "0") || "0");
  return result > ZERO && result <= MAX_QUANTITY_MILLIS ? result : null;
}

export function apiQuantity(value: string): string {
  return value.trim().replace(",", ".");
}

export function availableMillis(value: string): bigint {
  return quantityMillis(value) ?? ZERO;
}

type ScaledDecimal = {
  digits: bigint;
  scale: number;
};

function parsePositiveDecimal(value: string): ScaledDecimal | null {
  const text = value.trim().replace(",", ".");
  if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  const digits = BigInt(whole + fraction);
  if (digits <= ZERO) return null;
  return { digits, scale: fraction.length };
}

function pow10(exponent: number): bigint {
  let result = ONE;
  for (let i = 0; i < exponent; i += 1) result *= TEN;
  return result;
}

function divideRoundHalfEven(numerator: bigint, denominator: bigint): bigint {
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  const doubled = remainder * TWO;
  if (doubled > denominator) return quotient + ONE;
  if (doubled < denominator) return quotient;
  return quotient % TWO === ZERO ? quotient : quotient + ONE;
}

/**
 * Exact decimal conversion matching backend `unit_conversion.to_base_unit`:
 * multiplies `quantity * basePerMeasure` exactly, rounds once half-to-even to
 * `0.001` (`kilogramos`/`litros`) or `1` (`unidades`), and enforces line bounds.
 */
export function convertToBaseQuantity(
  quantity: string,
  basePerMeasure: string,
  baseUnit: FoodStockUnit,
): BaseQuantityConversion {
  const qty = parsePositiveDecimal(quantity);
  const factor = parsePositiveDecimal(basePerMeasure);
  if (!qty || !factor) return { ok: false, reason: "invalid" };

  const product = qty.digits * factor.digits;
  const totalScale = qty.scale + factor.scale;
  const targetScale = baseUnit === "unidades" ? 0 : 3;

  const scaled =
    totalScale <= targetScale
      ? product * pow10(targetScale - totalScale)
      : divideRoundHalfEven(product, pow10(totalScale - targetScale));

  if (scaled <= ZERO) return { ok: false, reason: "rounds_to_zero" };

  const maxAllowed =
    baseUnit === "unidades" ? MAX_UNIT_QUANTITY : MAX_QUANTITY_MILLIS;
  if (scaled > maxAllowed) return { ok: false, reason: "exceeds_max_quantity" };

  if (baseUnit === "unidades") {
    return {
      ok: true,
      quantity: scaled.toString(),
      millis: scaled * THOUSAND,
    };
  }

  const whole = scaled / THOUSAND;
  const fraction = (scaled % THOUSAND).toString().padStart(3, "0");
  return {
    ok: true,
    quantity: `${whole}.${fraction}`,
    millis: scaled,
  };
}
