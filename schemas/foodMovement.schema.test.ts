import { describe, expect, it } from "vitest";
import { MOCK_FOODS } from "@/mocks/fixtures/foodCatalog";
import {
  foodMovementSchema,
  validateMovement,
  wireMeasure,
} from "./foodMovement.schema";
import { FOOD_MOVEMENT_FORM } from "@/constants/establishments";

describe("food movement form", () => {
  const food = MOCK_FOODS[0];
  it("explains an invalid date in Spanish", () => {
    const result = foodMovementSchema.safeParse({
      direction: "in",
      category: "",
      date: "2026-02-30",
      comments: "",
      origin_type: "foundation",
      is_recurring: "false",
      lines: [{ food, quantity: "1" }],
    });
    expect(result.error?.issues[0].message).toBe("Ingresá una fecha válida");
  });

  it("rejects future dates and duplicate foods", () => {
    const value = foodMovementSchema.parse({
      direction: "in",
      category: "",
      date: "2026-10-01",
      comments: "",
      origin_type: "foundation",
      is_recurring: "true",
      lines: [
        { food, quantity: "1" },
        { food, quantity: "2" },
      ],
    });
    expect(validateMovement(value, "2026-09-30", new Map())).toMatchObject({
      date: "La fecha no puede ser futura",
      "lines.1.food": "Este alimento ya está en otra línea",
    });
  });

  it("compares outflows in thousandths", () => {
    const value = foodMovementSchema.parse({
      direction: "out",
      category: "kitchen",
      date: "2026-09-30",
      comments: "",
      origin_type: "",
      is_recurring: "",
      lines: [{ food, quantity: "0.301" }],
    });
    expect(
      validateMovement(value, "2026-09-30", new Map([[food.id, "0.300"]]))[
        "lines.0.quantity"
      ],
    ).toBe("La cantidad supera el stock disponible");
  });

  it("requires whole units", () => {
    const unitFood = { ...food, base_unit: "unidades" as const };
    const value = foodMovementSchema.parse({
      direction: "in",
      category: "",
      date: "2026-09-30",
      comments: "",
      origin_type: "foundation",
      is_recurring: "false",
      lines: [{ food: unitFood, quantity: "1.5" }],
    });
    expect(
      validateMovement(value, "2026-09-30", new Map())["lines.0.quantity"],
    ).toBe("Las unidades deben ser enteras");
  });

  it("requires an outflow category but leaves intake uncategorized", () => {
    const base = {
      date: "2026-09-30",
      comments: "",
      origin_type: "",
      is_recurring: "",
      lines: [{ food, quantity: "1" }],
    };
    const missing = foodMovementSchema.safeParse({
      ...base,
      direction: "out",
      category: "",
    });
    expect(missing.error?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: ["category"],
          message: FOOD_MOVEMENT_FORM.categoryRequired,
        }),
      ]),
    );
    expect(
      foodMovementSchema.safeParse({
        ...base,
        direction: "in",
        category: "",
        origin_type: "foundation",
        is_recurring: "false",
      }).success,
    ).toBe(true);
    expect(
      foodMovementSchema.safeParse({
        ...base,
        direction: "out",
        category: "other",
      }).success,
    ).toBe(true);
    expect(
      foodMovementSchema.safeParse({
        ...base,
        direction: "out",
        category: "other",
        comments: "x".repeat(501),
      }).success,
    ).toBe(false);
  });

  it.each([
    ["private_donation", true],
    ["collection_event", true],
    ["social_organization", false],
  ])("origin %s is valid: %s", (origin_type, valid) => {
    const result = foodMovementSchema.safeParse({
      direction: "in",
      category: "",
      date: "2026-09-30",
      comments: "",
      origin_type,
      is_recurring: "false",
      lines: [{ food, quantity: "1" }],
    });
    expect(result.success).toBe(valid);
  });

  it("requires explicit origin and recurrence for an intake", () => {
    const draft = {
      direction: "in",
      category: "",
      date: "2026-09-30",
      comments: "",
      lines: [{ food, quantity: "1" }],
    };
    const missing = foodMovementSchema.safeParse({
      ...draft,
      origin_type: "",
      is_recurring: "",
    });
    expect(missing.success).toBe(false);
    expect(missing.error?.issues.map((issue) => issue.path[0])).toEqual([
      "origin_type",
      "is_recurring",
    ]);
    expect(
      foodMovementSchema.safeParse({
        ...draft,
        origin_type: "foundation",
        is_recurring: "false",
      }).success,
    ).toBe(true);
    expect(
      foodMovementSchema.safeParse({
        ...draft,
        origin_type: "foundation",
        is_recurring: "true",
      }).success,
    ).toBe(true);
    expect(
      foodMovementSchema.safeParse({
        ...draft,
        origin_type: "invalid",
        is_recurring: "true",
      }).success,
    ).toBe(false);
    expect(
      foodMovementSchema.safeParse({
        ...draft,
        direction: "out",
        origin_type: "",
        is_recurring: "",
        category: "kitchen",
      }).success,
    ).toBe(true);
  });

  it("omits measure on the wire for base units or single-measure foods", () => {
    expect(wireMeasure(food, "kilogramos")).toBeUndefined();
    expect(wireMeasure(food, "")).toBeUndefined();
    expect(wireMeasure(food, "gramos")).toBe("gramos");
    expect(
      wireMeasure({ ...food, measures: undefined }, "gramos"),
    ).toBeUndefined();
    expect(
      wireMeasure(
        {
          ...food,
          base_unit: "unidades",
          measures: [{ measure: "unidades", base_per_measure: "1" }],
        },
        "unidades",
      ),
    ).toBeUndefined();
  });

  it("validates converted outflow quantities against stock in the base unit", () => {
    const value = foodMovementSchema.parse({
      direction: "out",
      category: "kitchen",
      date: "2026-09-30",
      comments: "",
      origin_type: "",
      is_recurring: "",
      lines: [{ food, quantity: "600", measure: "gramos" }],
    });
    expect(
      validateMovement(value, "2026-09-30", new Map([[food.id, "0.500"]]))[
        "lines.0.quantity"
      ],
    ).toBe(
      "La cantidad supera el stock disponible (disponible: 0,5 kilogramos)",
    );
    expect(
      validateMovement(value, "2026-09-30", new Map([[food.id, "0.600"]])),
    ).toEqual({});
  });

  it("rejects fractional unidades, rounds-to-zero, and over-max conversions", () => {
    const potato = {
      ...food,
      measures: [
        { measure: "kilogramos" as const, base_per_measure: "1" },
        { measure: "gramos" as const, base_per_measure: "0.001" },
        { measure: "unidades" as const, base_per_measure: "0.2" },
      ],
    };
    const base = {
      direction: "in" as const,
      category: "" as const,
      date: "2026-09-30",
      comments: "",
      origin_type: "foundation" as const,
      is_recurring: "false" as const,
    };

    const fractionalUnits = foodMovementSchema.parse({
      ...base,
      lines: [{ food: potato, quantity: "1.5", measure: "unidades" }],
    });
    expect(
      validateMovement(fractionalUnits, "2026-09-30", new Map())[
        "lines.0.quantity"
      ],
    ).toBe("Las unidades deben ser enteras");

    const roundsToZero = foodMovementSchema.parse({
      ...base,
      lines: [{ food: potato, quantity: "0.4", measure: "gramos" }],
    });
    expect(
      validateMovement(roundsToZero, "2026-09-30", new Map())[
        "lines.0.quantity"
      ],
    ).toContain("Equivale a menos de 0,001 kg");

    const eggs = {
      ...food,
      base_unit: "unidades" as const,
      measures: [
        { measure: "unidades" as const, base_per_measure: "1" },
        { measure: "kilogramos" as const, base_per_measure: "20" },
      ],
    };
    const overMax = foodMovementSchema.parse({
      ...base,
      lines: [{ food: eggs, quantity: "500000", measure: "kilogramos" }],
    });
    expect(
      validateMovement(overMax, "2026-09-30", new Map())["lines.0.quantity"],
    ).toContain("Equivale a más de 9.999.999 unidades");
  });
});
