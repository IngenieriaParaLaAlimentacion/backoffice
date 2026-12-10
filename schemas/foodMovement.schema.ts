import { z } from "zod";
import { FoodListItem } from "@/types/foodCatalog";
import {
  EntryMeasure,
  FoodIntakeOriginType,
  FoodMeasureOption,
  FoodStockItem,
} from "@/types/establishment";
import {
  apiQuantity,
  availableMillis,
  convertToBaseQuantity,
  quantityMillis,
} from "@/lib/foodMovementQuantity";
import { formatQuantity } from "@/lib/format";
import {
  ENTRY_MEASURE_VALUES,
  FOOD_INTAKE_ORIGIN_LABELS,
  FOOD_MOVEMENT_FORM,
} from "@/constants/establishments";

export type MovementFood = FoodListItem | FoodStockItem;
export const OUTFLOW_EXCEEDS_STOCK = "La cantidad supera el stock disponible";
const INVALID_QUANTITY_MESSAGE =
  "Ingresá una cantidad mayor a cero, con hasta tres decimales (coma o punto) y siete enteros";
const WHOLE_UNITS_MESSAGE = "Las unidades deben ser enteras";
const KNOWN_MEASURES = new Set<string>(ENTRY_MEASURE_VALUES);

const foodMovementLineSchema = z.object({
  food: z.custom<MovementFood | null>((value) => typeof value === "object"),
  quantity: z.string(),
  measure: z.union([z.literal(""), z.enum(ENTRY_MEASURE_VALUES)]).optional(),
});
// Derived from the labels so a new origin only needs adding in one place.
export const FOOD_INTAKE_ORIGIN_VALUES = Object.keys(
  FOOD_INTAKE_ORIGIN_LABELS,
) as [FoodIntakeOriginType, ...FoodIntakeOriginType[]];
export const foodMovementSchema = z
  .object({
    direction: z.enum(["in", "out"]),
    date: z.iso.date({ error: FOOD_MOVEMENT_FORM.invalidDate }),
    category: z.union([
      z.literal(""),
      z.enum(["family_delivery", "kitchen", "discard", "other"]),
    ]),
    comments: z.string().max(500, "Máximo 500 caracteres"),
    origin_type: z.union([z.enum(FOOD_INTAKE_ORIGIN_VALUES), z.literal("")]),
    is_recurring: z.union([
      z.literal(""),
      z.literal("true"),
      z.literal("false"),
    ]),
    lines: z.array(foodMovementLineSchema).min(1, "Agregá un alimento"),
  })
  .superRefine((value, ctx) => {
    if (value.direction === "out" && !value.category)
      ctx.addIssue({
        code: "custom",
        path: ["category"],
        message: FOOD_MOVEMENT_FORM.categoryRequired,
      });
    if (value.direction === "in" && !value.origin_type)
      ctx.addIssue({
        code: "custom",
        path: ["origin_type"],
        message: FOOD_MOVEMENT_FORM.originRequired,
      });
    if (value.direction === "in" && !value.is_recurring)
      ctx.addIssue({
        code: "custom",
        path: ["is_recurring"],
        message: FOOD_MOVEMENT_FORM.recurrenceRequired,
      });
  });
export type FoodMovementInput = z.infer<typeof foodMovementSchema>;

export const selectedFoodId = (food: MovementFood) =>
  "food" in food ? food.food.id : food.id;
export const selectedUnit = (food: MovementFood) =>
  "food" in food ? food.unit : food.base_unit;
export const selectedName = (food: MovementFood) =>
  "food" in food ? food.food.name : food.name;

/** Recognized measures advertised by the backend for `food` (empty on older servers). */
export const selectedMeasures = (food: MovementFood): FoodMeasureOption[] =>
  (food.measures ?? []).filter((option) => KNOWN_MEASURES.has(option.measure));

/** Effective entry measure for a line: chosen measure if offered, else base unit. */
export function effectiveMeasure(
  food: MovementFood,
  measure?: EntryMeasure | "",
): EntryMeasure {
  const baseUnit = selectedUnit(food);
  if (!measure || measure === baseUnit) return baseUnit;
  const offered = selectedMeasures(food);
  return offered.some((option) => option.measure === measure)
    ? measure
    : baseUnit;
}

/**
 * Measure sent on the wire: omitted when the line is in its base unit or when
 * the backend did not advertise alternative measures for the food.
 */
export function wireMeasure(
  food: MovementFood,
  measure?: EntryMeasure | "",
): EntryMeasure | undefined {
  const offered = selectedMeasures(food);
  if (offered.length <= 1) return undefined;
  const active = effectiveMeasure(food, measure);
  return active === selectedUnit(food) ? undefined : active;
}

export type ResolvedLineQuantity =
  | { ok: true; millis: bigint; quantity: string; converted: boolean }
  | { ok: false; error: string };

/** Validate a line's quantity and convert it to its food's base unit when needed. */
export function resolveLineBaseQuantity(
  food: MovementFood,
  quantity: string,
  measure?: EntryMeasure | "",
): ResolvedLineQuantity {
  const parsed = quantityMillis(quantity);
  if (parsed === null) return { ok: false, error: INVALID_QUANTITY_MESSAGE };

  const baseUnit = selectedUnit(food);
  const active = effectiveMeasure(food, measure);

  if (active === "unidades" && parsed % BigInt("1000") !== BigInt("0"))
    return { ok: false, error: WHOLE_UNITS_MESSAGE };

  if (active === baseUnit) {
    return {
      ok: true,
      millis: parsed,
      quantity: apiQuantity(quantity),
      converted: false,
    };
  }

  const option = selectedMeasures(food).find((item) => item.measure === active);
  if (!option)
    return { ok: false, error: FOOD_MOVEMENT_FORM.unconvertibleMeasure };

  const converted = convertToBaseQuantity(
    quantity,
    option.base_per_measure,
    baseUnit,
  );
  if (!converted.ok) {
    if (converted.reason === "rounds_to_zero")
      return { ok: false, error: FOOD_MOVEMENT_FORM.roundsToZero(baseUnit) };
    if (converted.reason === "exceeds_max_quantity")
      return {
        ok: false,
        error: FOOD_MOVEMENT_FORM.exceedsMaxQuantity(baseUnit),
      };
    return { ok: false, error: INVALID_QUANTITY_MESSAGE };
  }

  return {
    ok: true,
    millis: converted.millis,
    quantity: converted.quantity,
    converted: true,
  };
}

export function outflowExceedsStockMessage(
  available: string,
  food: MovementFood,
  converted: boolean,
): string {
  return converted
    ? FOOD_MOVEMENT_FORM.outflowExceedsStockWithAvailable(
        formatQuantity(available),
        selectedUnit(food),
      )
    : OUTFLOW_EXCEEDS_STOCK;
}

export function validateMovement(
  value: FoodMovementInput,
  today: string,
  availableByFood: Map<string, string>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (value.date > today) errors.date = "La fecha no puede ser futura";
  const selectedIds = new Set<string>();
  value.lines.forEach((line, index) => {
    if (!line.food) {
      errors[`lines.${index}.food`] = "Elegí un alimento";
      return;
    }
    const foodId = selectedFoodId(line.food);
    if (selectedIds.has(foodId))
      errors[`lines.${index}.food`] = "Este alimento ya está en otra línea";
    selectedIds.add(foodId);
    const resolved = resolveLineBaseQuantity(
      line.food,
      line.quantity,
      line.measure,
    );
    if (!resolved.ok) {
      errors[`lines.${index}.quantity`] = resolved.error;
      return;
    }
    if (value.direction === "out") {
      const available = availableByFood.get(foodId);
      if (available === undefined)
        errors[`lines.${index}.food`] = "Actualizá el stock antes de guardar";
      else if (resolved.millis > availableMillis(available))
        errors[`lines.${index}.quantity`] = outflowExceedsStockMessage(
          available,
          line.food,
          resolved.converted,
        );
    }
  });
  return errors;
}
