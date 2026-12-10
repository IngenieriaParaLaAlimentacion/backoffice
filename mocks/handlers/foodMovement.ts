import { http, HttpResponse } from "msw";
import { FOOD_INTAKES_ENDPOINT, FOOD_OUTFLOWS_ENDPOINT } from "@/constants/api";
import {
  availableMillis,
  convertToBaseQuantity,
  quantityMillis,
} from "@/lib/foodMovementQuantity";
import { MOCK_FOODS } from "@/mocks/fixtures/foodCatalog";
import { FOOD_INTAKE_ORIGIN_VALUES } from "@/schemas/foodMovement.schema";
import {
  currentMovements,
  currentStock,
  createdMovement,
  MOCK_ESTABLISHMENTS,
  MOCK_FOOD_MOVEMENT_DETAILS,
  RESPONSIBLE,
  storeCreatedMovement,
} from "@/mocks/fixtures/establishment";
import {
  CreateFoodMovementRequest,
  CreateFoodIntakeRequest,
  CreatedFoodMovement,
  FoodMovementDirection,
  FoodOutflowCategory,
} from "@/types/establishment";

function isIntakeRequest(
  body: CreateFoodMovementRequest,
): body is CreateFoodIntakeRequest {
  return (
    typeof body.origin_type === "string" &&
    (FOOD_INTAKE_ORIGIN_VALUES as readonly string[]).includes(
      body.origin_type,
    ) &&
    typeof body.is_recurring === "boolean"
  );
}

function quantityDisplay(value: bigint): string {
  const whole = value / BigInt("1000");
  const fraction = (value % BigInt("1000"))
    .toString()
    .padStart(3, "0")
    .replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : String(whole);
}

function problem(
  slug: string,
  title: string,
  status: number,
  instance: string,
  extensions: Record<string, string> = {},
) {
  return HttpResponse.json(
    {
      type: `/errors/${slug}`,
      title,
      status,
      detail: title,
      instance,
      ...extensions,
    },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
}

function makeHandler(direction: FoodMovementDirection) {
  return http.post(
    direction === "in" ? FOOD_INTAKES_ENDPOINT : FOOD_OUTFLOWS_ENDPOINT,
    async ({ request }) => {
      const body = (await request.json()) as CreateFoodMovementRequest;
      const path = new URL(request.url).pathname;
      const category: FoodOutflowCategory =
        direction === "out" && "category" in body
          ? (body.category as FoodOutflowCategory)
          : "other";
      if (
        direction === "out" &&
        !(
          ["family_delivery", "kitchen", "discard", "other"] as string[]
        ).includes(category)
      )
        return problem("validation-failed", "Validation failed", 422, path);
      if (direction === "in" && !isIntakeRequest(body))
        return problem("validation-failed", "Validation failed", 422, path);
      const existing = createdMovement(body.id);
      if (existing) return HttpResponse.json(existing, { status: 200 });
      if (
        !MOCK_ESTABLISHMENTS.some((item) => item.id === body.establishment_id)
      )
        return problem(
          "establishment-not-found",
          "Establishment not found",
          404,
          path,
        );

      const stock = currentStock(body.establishment_id);
      const resolvedLines: {
        food: (typeof MOCK_FOODS)[number];
        baseMillis: bigint;
        baseQuantity: string;
        entered: {
          quantity: string;
          measure: NonNullable<(typeof body.items)[number]["measure"]>;
        } | null;
      }[] = [];
      for (const line of body.items) {
        const food = MOCK_FOODS.find((item) => item.id === line.food_id);
        if (!food)
          return problem("food-not-found", "Food not found", 404, path);
        const rawQuantity = quantityMillis(line.quantity);
        if (rawQuantity === null)
          return problem("validation-failed", "Validation failed", 422, path);

        let baseMillis = rawQuantity;
        let baseQuantity = line.quantity;
        let entered: (typeof resolvedLines)[number]["entered"] = null;

        if (line.measure) {
          const option = food.measures?.find(
            (item) => item.measure === line.measure,
          );
          if (!option)
            return problem(
              "unconvertible-quantity",
              "Unconvertible quantity",
              422,
              path,
              {
                food_id: food.id,
                measure: line.measure,
                reason: "missing_measure_weight",
              },
            );
          const converted = convertToBaseQuantity(
            line.quantity,
            option.base_per_measure,
            food.base_unit,
          );
          if (!converted.ok)
            return problem(
              "unconvertible-quantity",
              "Unconvertible quantity",
              422,
              path,
              {
                food_id: food.id,
                measure: line.measure,
                reason: converted.reason,
              },
            );
          baseMillis = converted.millis;
          baseQuantity = converted.quantity;
          entered = { quantity: line.quantity, measure: line.measure };
        }

        const row = stock.find((item) => item.food.id === food.id);
        if (
          direction === "out" &&
          baseMillis > availableMillis(row?.quantity ?? "0")
        )
          return problem(
            "insufficient-stock",
            "Insufficient stock",
            409,
            path,
            {
              food_id: food.id,
              requested: baseQuantity,
              available: row?.quantity ?? "0",
            },
          );
        resolvedLines.push({ food, baseMillis, baseQuantity, entered });
      }

      const now = new Date().toISOString();
      const items = resolvedLines.map(
        ({ food, baseMillis, baseQuantity, entered }) => {
          const row = stock.find((item) => item.food.id === food.id);
          const next =
            availableMillis(row?.quantity ?? "0") +
            (direction === "in" ? baseMillis : -baseMillis);
          if (row) {
            row.quantity = quantityDisplay(next);
            row.updated_at = now;
          } else
            stock.push({
              food: { id: food.id, name: food.name },
              category: food.category,
              unit: food.base_unit,
              quantity: quantityDisplay(next),
              updated_at: now,
              measures: food.measures,
            });
          return {
            food: { id: food.id, name: food.name },
            unit: food.base_unit,
            quantity: baseQuantity,
            entered,
          };
        },
      );
      const movement: CreatedFoodMovement = {
        id: body.id,
        establishment_id: body.establishment_id,
        responsible_id: RESPONSIBLE.id,
        occurred_at: body.occurred_at,
        comments: body.comments ?? null,
        ...(direction === "out" ? { category } : {}),
        source: "manual",
        created_at: now,
        items,
        ...(direction === "in" && isIntakeRequest(body)
          ? { origin_type: body.origin_type, is_recurring: body.is_recurring }
          : {}),
      };
      storeCreatedMovement(movement);
      const metadata =
        direction === "in" && isIntakeRequest(body)
          ? {
              direction: "in" as const,
              origin_type: body.origin_type,
              is_recurring: body.is_recurring,
            }
          : {
              direction: "out" as const,
              origin_type: null,
              is_recurring: null,
            };
      currentMovements(body.establishment_id).push({
        id: movement.id,
        ...metadata,
        occurred_at: movement.occurred_at,
        responsible: RESPONSIBLE,
        food_count: items.length,
        category: direction === "out" ? category : null,
      });
      MOCK_FOOD_MOVEMENT_DETAILS[movement.id] = {
        id: movement.id,
        ...metadata,
        occurred_at: movement.occurred_at,
        source: "manual",
        comments: movement.comments,
        category: direction === "out" ? category : null,
        responsible: RESPONSIBLE,
        items,
      };
      return HttpResponse.json(movement, { status: 201 });
    },
  );
}

export const makeFoodIntakeHandler = () => makeHandler("in");
export const makeFoodOutflowHandler = () => makeHandler("out");
