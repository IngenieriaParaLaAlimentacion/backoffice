import { describe, expect, it } from "vitest";
import {
  apiQuantity,
  availableMillis,
  convertToBaseQuantity,
  quantityMillis,
} from "./foodMovementQuantity";
import conversionVectors from "./measure_conversion_vectors.json";
import { FoodStockUnit } from "@/types/establishment";

describe("food movement quantities", () => {
  it("parses exact thousandths without floating point rounding", () => {
    expect(quantityMillis("0.001")).toBe(BigInt(1));
    expect(quantityMillis("0,001")).toBe(BigInt(1));
    expect(quantityMillis("9999999.999")).toBe(BigInt("9999999999"));
    expect(availableMillis("0.000")).toBe(BigInt(0));
    expect(apiQuantity(" 0,001 ")).toBe("0.001");
  });

  it.each(["0", "0.000", "1.0001", "10000000", "1e2", "-1", "01", "1,2.3"])(
    "rejects %s",
    (value) => {
      expect(quantityMillis(value)).toBeNull();
    },
  );

  it.each(conversionVectors.vectors)(
    "matches backend conversion vector: $quantity × $base_per_measure ($base_unit) -> $expected",
    ({ base_per_measure, quantity, base_unit, expected }) => {
      const result = convertToBaseQuantity(
        quantity,
        base_per_measure,
        base_unit as FoodStockUnit,
      );
      if (
        expected === "rounds_to_zero" ||
        expected === "exceeds_max_quantity"
      ) {
        expect(result).toEqual({ ok: false, reason: expected });
      } else {
        expect(result.ok).toBe(true);
        if (result.ok) expect(result.quantity).toBe(expected);
      }
    },
  );

  it("accepts comma decimals and rejects non-positive inputs in conversion", () => {
    expect(convertToBaseQuantity("1,5", "0.2", "kilogramos")).toEqual({
      ok: true,
      quantity: "0.300",
      millis: BigInt(300),
    });
    expect(convertToBaseQuantity("0", "0.2", "kilogramos")).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(convertToBaseQuantity("-2", "0.2", "kilogramos")).toEqual({
      ok: false,
      reason: "invalid",
    });
  });
});
