"use client";

import { useEffect, useMemo, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OVERLAY_CLASS } from "@/constants/theme";
import {
  ENTRY_MEASURE_META,
  FOOD_MOVEMENT_FORM as COPY,
  FOOD_OUTFLOW_CATEGORY_OPTIONS,
  MOVEMENT_DIRECTION_LABELS,
  FOOD_INTAKE_ORIGIN_OPTIONS,
  FOOD_INTAKE_RECURRENCE_LABELS,
} from "@/constants/establishments";
import {
  effectiveMeasure,
  foodMovementSchema,
  FoodMovementInput,
  outflowExceedsStockMessage,
  resolveLineBaseQuantity,
  selectedFoodId,
  selectedMeasures,
  selectedName,
  selectedUnit,
  validateMovement,
  wireMeasure,
} from "@/schemas/foodMovement.schema";
import { useMovementFoodOptions } from "@/hooks/useMovementFoodOptions";
import { useCreateFoodMovement } from "@/hooks/useCreateFoodMovement";
import { ApiError, ERROR_TYPES } from "@/lib/apiError";
import {
  argentineDayStartUtc,
  argentineToday,
  formatQuantity,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  EntryMeasure,
  FoodMovementDirection,
  FoodMovementSaveResult,
  FoodOutflowCategory,
  MovementRequest,
  FoodIntakeOriginType,
} from "@/types/establishment";
import MovementFoodPicker from "@/components/MovementFoodPicker";
import {
  apiQuantity,
  availableMillis,
  quantityMillis,
} from "@/lib/foodMovementQuantity";
import { SELECT_CLASS } from "@/constants/common";

const ERROR_CLASS = "text-sm text-destructive";

const initial = (direction: FoodMovementDirection): FoodMovementInput => ({
  direction,
  date: argentineToday(),
  category: "",
  comments: "",
  origin_type: "",
  is_recurring: "",
  lines: [{ food: null, quantity: "", measure: "" }],
});

export default function FoodMovementDialog({
  establishmentId,
  open,
  onOpenChange,
  onSaved,
}: {
  establishmentId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (result: FoodMovementSaveResult) => void;
}) {
  const [entryId, setEntryId] = useState(() => crypto.randomUUID());
  const [activeSearch, setActiveSearch] = useState("");
  const [activeLineId, setActiveLineId] = useState<string | null>(null);
  const [conflict, setConflict] = useState<string | null>(null);
  const {
    control,
    register,
    watch,
    getValues,
    setValue,
    setError,
    clearErrors,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<FoodMovementInput>({
    resolver: zodResolver(foodMovementSchema),
    defaultValues: initial("in"),
  });
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const direction = watch("direction");
  const category = watch("category");
  const lines = watch("lines");
  const {
    foods,
    stock,
    stockLoaded,
    hasMoreStock,
    loading: optionsLoading,
    error: optionsError,
    loadMoreStock,
    reload: reloadStock,
  } = useMovementFoodOptions(establishmentId, direction, open, activeSearch);
  const save = useCreateFoodMovement();
  const locked = save.saving || save.ambiguous;
  const availability = useMemo(
    () => new Map(stock.map((row) => [row.food.id, row.quantity])),
    [stock],
  );

  const startDraft = (next: FoodMovementDirection) => {
    setEntryId(crypto.randomUUID());
    reset(initial(next));
    save.reset();
    setConflict(null);
    setActiveSearch("");
    setActiveLineId(null);
  };

  useEffect(() => {
    if (open) startDraft("in");
    // A new draft belongs to each opening, not each stock response.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const unresolvedSelected =
    direction === "out" &&
    lines.some(
      (line) => line.food && !availability.has(selectedFoodId(line.food)),
    );
  useEffect(() => {
    if (
      conflict &&
      unresolvedSelected &&
      hasMoreStock &&
      !optionsLoading &&
      !optionsError
    )
      loadMoreStock();
  }, [
    conflict,
    unresolvedSelected,
    hasMoreStock,
    optionsLoading,
    optionsError,
    loadMoreStock,
  ]);

  const selectedLineState = lines
    .map(
      (line) =>
        `${line.food ? selectedFoodId(line.food) : ""}:${line.quantity}:${line.measure ?? ""}`,
    )
    .join("|");
  useEffect(() => {
    if (
      !conflict ||
      direction !== "out" ||
      !stockLoaded ||
      (hasMoreStock && unresolvedSelected) ||
      optionsLoading ||
      optionsError
    )
      return;
    getValues("lines").forEach((line, index) => {
      if (!line.food) return;
      const resolved = resolveLineBaseQuantity(
        line.food,
        line.quantity,
        line.measure,
      );
      const availableText = availability.get(selectedFoodId(line.food)) ?? "0";
      const available = availableMillis(availableText);
      const path = `lines.${index}.quantity` as const;
      if (resolved.ok && resolved.millis > available)
        setError(path, {
          message: outflowExceedsStockMessage(
            availableText,
            line.food,
            resolved.converted,
          ),
        });
      else clearErrors(path);
    });
  }, [
    conflict,
    direction,
    stockLoaded,
    hasMoreStock,
    unresolvedSelected,
    optionsLoading,
    optionsError,
    selectedLineState,
    availability,
    getValues,
    setError,
    clearErrors,
  ]);

  const finish = (result: FoodMovementSaveResult) => {
    onSaved(result);
    onOpenChange(false);
  };

  const reportConflict = (reason: unknown) => {
    if (!(reason instanceof ApiError)) return;
    if (reason.type === ERROR_TYPES.INSUFFICIENT_STOCK) {
      const foodId = reason.extensions.food_id;
      const selected = getValues("lines").find(
        (line) => line.food && selectedFoodId(line.food) === foodId,
      )?.food;
      setConflict(
        selected
          ? COPY.insufficient(selectedName(selected))
          : COPY.insufficientUnknown,
      );
      reloadStock();
      return;
    }
    if (reason.type === ERROR_TYPES.UNCONVERTIBLE_QUANTITY) {
      const foodId = reason.extensions.food_id;
      const measure = reason.extensions.measure;
      const failure = reason.extensions.reason;
      const currentLines = getValues("lines");
      const exactMatches = currentLines.reduce<number[]>((acc, line, index) => {
        if (
          line.food &&
          selectedFoodId(line.food) === foodId &&
          effectiveMeasure(line.food, line.measure) === measure
        )
          acc.push(index);
        return acc;
      }, []);
      const matches =
        exactMatches.length > 0
          ? exactMatches
          : currentLines.reduce<number[]>((acc, line, index) => {
              if (line.food && selectedFoodId(line.food) === foodId)
                acc.push(index);
              return acc;
            }, []);
      if (matches.length === 0) {
        setConflict(COPY.unconvertibleMeasure);
        return;
      }
      for (const index of matches) {
        const baseUnit = selectedUnit(currentLines[index].food!);
        const message =
          failure === "rounds_to_zero"
            ? COPY.roundsToZero(baseUnit)
            : failure === "exceeds_max_quantity"
              ? COPY.exceedsMaxQuantity(baseUnit)
              : COPY.unconvertibleMeasure;
        setError(`lines.${index}.quantity`, { message });
      }
    }
  };

  // An outflow is checked against the loaded stock, so it waits for it.
  const stockPending = direction === "out" && optionsLoading;

  const submit = handleSubmit(async (value) => {
    if (save.ambiguous || stockPending || optionsError) return;
    const today = argentineToday();
    const available = new Map(availability);
    if (direction === "out" && stockLoaded && !hasMoreStock) {
      for (const line of value.lines)
        if (line.food && !available.has(selectedFoodId(line.food)))
          available.set(selectedFoodId(line.food), "0");
    }
    const problems = validateMovement(value, today, available);
    if (Object.keys(problems).length) {
      for (const [path, message] of Object.entries(problems))
        setError(
          path as `lines.${number}.food` | `lines.${number}.quantity` | "date",
          { message },
        );
      return;
    }
    const common = {
      id: entryId,
      establishment_id: establishmentId,
      occurred_at:
        value.date === today
          ? new Date().toISOString()
          : argentineDayStartUtc(value.date)!,
      comments: value.comments.trim() || null,
      source: "manual" as const,
      items: value.lines.map((line) => {
        const measure = wireMeasure(line.food!, line.measure);
        return {
          food_id: selectedFoodId(line.food!),
          quantity: apiQuantity(line.quantity),
          ...(measure ? { measure } : {}),
        };
      }),
    };
    const request: MovementRequest =
      direction === "in"
        ? {
            direction: "in",
            body: {
              ...common,
              origin_type: value.origin_type as FoodIntakeOriginType,
              is_recurring: value.is_recurring === "true",
            },
          }
        : {
            direction: "out",
            body: {
              ...common,
              category: value.category as FoodOutflowCategory,
            },
          };
    try {
      const saved = await save.submit(request);
      if (saved) finish(saved);
    } catch (reason) {
      reportConflict(reason);
    }
  });

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!save.saving) onOpenChange(next);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className={cn("fixed inset-0 z-40", OVERLAY_CLASS)} />
        <Dialog.Popup className="fixed inset-0 z-50 m-auto h-fit max-h-[90vh] w-[min(95vw,44rem)] overflow-y-auto rounded-lg border border-border bg-background p-5 shadow-xl">
          <Dialog.Title className="text-xl font-semibold">
            {COPY.title}
          </Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground">
            {COPY.description}
          </Dialog.Description>
          <form
            noValidate
            onSubmit={submit}
            className="mt-4 flex flex-col gap-4"
          >
            <fieldset disabled={locked} className="flex gap-4">
              <label>
                <input
                  type="radio"
                  name="movement-direction"
                  checked={direction === "in"}
                  onChange={() => startDraft("in")}
                />{" "}
                {MOVEMENT_DIRECTION_LABELS.in}
              </label>
              <label>
                <input
                  type="radio"
                  name="movement-direction"
                  checked={direction === "out"}
                  onChange={() => startDraft("out")}
                />{" "}
                {MOVEMENT_DIRECTION_LABELS.out}
              </label>
            </fieldset>
            <label className="text-sm">
              {COPY.date}
              <Input
                type="date"
                max={argentineToday()}
                disabled={locked}
                {...register("date")}
              />
            </label>
            {errors.date && (
              <p role="alert" className={ERROR_CLASS}>
                {errors.date.message}
              </p>
            )}
            {direction === "out" && (
              <div className="flex flex-col gap-1 text-sm">
                <label htmlFor="outflow-category">{COPY.category}</label>
                <select
                  id="outflow-category"
                  className={SELECT_CLASS}
                  disabled={locked}
                  value={category}
                  onChange={(event) => {
                    setValue(
                      "category",
                      event.target.value as FoodMovementInput["category"],
                      { shouldValidate: true },
                    );
                    clearErrors("category");
                  }}
                >
                  <option value="">{COPY.chooseCategory}</option>
                  {FOOD_OUTFLOW_CATEGORY_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p role="alert" className={ERROR_CLASS}>
                    {errors.category.message}
                  </p>
                )}
              </div>
            )}
            {direction === "out" &&
              stockLoaded &&
              !optionsLoading &&
              !optionsError &&
              stock.length === 0 &&
              !hasMoreStock && <p>{COPY.emptyStock}</p>}
            {fields.map((field, index) => {
              const line = lines[index];
              const food = line?.food ?? null;
              const measures = food ? selectedMeasures(food) : [];
              const activeMeasure = food
                ? effectiveMeasure(food, line?.measure)
                : "";
              const baseUnit = food ? selectedUnit(food) : null;
              const isAlternativeMeasure =
                !!food && activeMeasure !== baseUnit && measures.length > 1;
              const quantityText = line?.quantity ?? "";
              const liveResolved =
                food &&
                isAlternativeMeasure &&
                quantityMillis(quantityText) !== null
                  ? resolveLineBaseQuantity(food, quantityText, activeMeasure)
                  : null;
              const conversionPreview =
                liveResolved?.ok && baseUnit
                  ? COPY.conversionPreview(
                      formatQuantity(liveResolved.quantity),
                      baseUnit,
                    )
                  : null;
              const liveConversionError =
                liveResolved && !liveResolved.ok ? liveResolved.error : null;
              const quantityError =
                errors.lines?.[index]?.quantity?.message ?? liveConversionError;
              return (
                <div
                  key={field.id}
                  className="grid grid-cols-1 gap-2 rounded-md border border-border p-2 sm:grid-cols-[1fr_18rem_auto] sm:items-start"
                >
                  <div>
                    <MovementFoodPicker
                      direction={direction}
                      value={food}
                      foods={activeLineId === field.id ? foods : []}
                      stock={stock}
                      excludedIds={
                        new Set(
                          lines
                            .filter((_, row) => row !== index)
                            .flatMap((rowLine) =>
                              rowLine.food
                                ? [selectedFoodId(rowLine.food)]
                                : [],
                            ),
                        )
                      }
                      onSearch={(text) => {
                        setActiveLineId(field.id);
                        setActiveSearch(text);
                      }}
                      loading={optionsLoading}
                      error={optionsError}
                      hasMoreStock={hasMoreStock}
                      onLoadMore={loadMoreStock}
                      onChange={(nextFood) => {
                        setValue(`lines.${index}.food`, nextFood, {
                          shouldValidate: true,
                        });
                        setValue(
                          `lines.${index}.measure`,
                          nextFood ? selectedUnit(nextFood) : "",
                        );
                        clearErrors(`lines.${index}.food`);
                        clearErrors(`lines.${index}.quantity`);
                      }}
                      disabled={locked}
                    />
                    {errors.lines?.[index]?.food && (
                      <p role="alert" className={ERROR_CLASS}>
                        {errors.lines[index]?.food?.message}
                      </p>
                    )}
                    {direction === "out" && food && (
                      <small className="text-muted-foreground">
                        {availability.has(selectedFoodId(food)) ||
                        !(hasMoreStock || !stockLoaded || optionsLoading)
                          ? formatQuantity(
                              availability.get(selectedFoodId(food)) ?? "0",
                            )
                          : COPY.availabilityUnknown}{" "}
                        {selectedUnit(food)}
                      </small>
                    )}
                  </div>
                  <div>
                    <span className="text-sm">{COPY.quantity}</span>
                    <div className="flex items-center gap-2">
                      <Input
                        aria-label={`${COPY.quantity} ${index + 1}`}
                        inputMode={
                          activeMeasure === "unidades" ? "numeric" : "decimal"
                        }
                        disabled={locked}
                        {...register(`lines.${index}.quantity`)}
                      />
                      {food && measures.length > 1 ? (
                        <select
                          aria-label={`${COPY.measure} ${index + 1}`}
                          className={cn(SELECT_CLASS, "w-auto shrink-0")}
                          disabled={locked}
                          value={activeMeasure}
                          onChange={(event) => {
                            setValue(
                              `lines.${index}.measure`,
                              event.target.value as EntryMeasure,
                            );
                            clearErrors(`lines.${index}.quantity`);
                          }}
                        >
                          {measures.map((option) => (
                            <option key={option.measure} value={option.measure}>
                              {ENTRY_MEASURE_META[option.measure].optionLabel}
                            </option>
                          ))}
                        </select>
                      ) : (
                        food && (
                          <span className="shrink-0 text-sm text-muted-foreground">
                            {selectedUnit(food)}
                          </span>
                        )
                      )}
                    </div>
                    {conversionPreview && (
                      <small className="block text-muted-foreground">
                        {conversionPreview}
                      </small>
                    )}
                    <small className="text-muted-foreground">
                      {COPY.quantityHint}
                    </small>
                    {quantityError && (
                      <p role="alert" className={ERROR_CLASS}>
                        {quantityError}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    className="sm:mt-5"
                    disabled={fields.length === 1 || locked}
                    onClick={() => remove(index)}
                  >
                    {COPY.removeLine}
                  </Button>
                </div>
              );
            })}
            <Button
              type="button"
              variant="outline"
              disabled={locked}
              onClick={() => append({ food: null, quantity: "", measure: "" })}
            >
              {COPY.addLine}
            </Button>
            {errors.lines?.message && (
              <p role="alert" className={ERROR_CLASS}>
                {errors.lines.message}
              </p>
            )}
            {direction === "in" && (
              <>
                <div className="flex flex-col gap-1">
                  <label className="text-sm" htmlFor="movement-origin">
                    {COPY.origin}
                  </label>
                  <select
                    id="movement-origin"
                    className={SELECT_CLASS}
                    disabled={locked}
                    aria-invalid={!!errors.origin_type}
                    aria-describedby={
                      errors.origin_type ? "movement-origin-error" : undefined
                    }
                    {...register("origin_type")}
                  >
                    <option value="">{COPY.chooseOrigin}</option>
                    {FOOD_INTAKE_ORIGIN_OPTIONS.map(({ value, label }) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  {errors.origin_type && (
                    <p
                      id="movement-origin-error"
                      role="alert"
                      className={ERROR_CLASS}
                    >
                      {errors.origin_type.message}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-sm" htmlFor="movement-recurrence">
                    {COPY.recurrence}
                  </label>
                  <select
                    id="movement-recurrence"
                    className={SELECT_CLASS}
                    disabled={locked}
                    aria-invalid={!!errors.is_recurring}
                    aria-describedby={
                      errors.is_recurring
                        ? "movement-recurrence-error"
                        : undefined
                    }
                    {...register("is_recurring")}
                  >
                    <option value="">{COPY.chooseRecurrence}</option>
                    <option value="false">
                      {FOOD_INTAKE_RECURRENCE_LABELS.false}
                    </option>
                    <option value="true">
                      {FOOD_INTAKE_RECURRENCE_LABELS.true}
                    </option>
                  </select>
                  {errors.is_recurring && (
                    <p
                      id="movement-recurrence-error"
                      role="alert"
                      className={ERROR_CLASS}
                    >
                      {errors.is_recurring.message}
                    </p>
                  )}
                </div>
              </>
            )}
            <label className="text-sm">
              {COPY.comments}
              <textarea
                aria-label={COPY.comments}
                className="w-full rounded-lg border border-input bg-background p-2"
                disabled={locked}
                {...register("comments")}
              />
            </label>
            {direction === "in" && (
              <small className="text-muted-foreground">
                {COPY.donorCommentHint}
              </small>
            )}
            {errors.comments && (
              <p role="alert" className={ERROR_CLASS}>
                {errors.comments.message}
              </p>
            )}
            {optionsError && (
              <p role="alert" className={ERROR_CLASS}>
                {optionsError}
              </p>
            )}
            {conflict && (
              <p role="alert" className={ERROR_CLASS}>
                {conflict}
              </p>
            )}
            {save.error && (
              <p role="alert" className={ERROR_CLASS}>
                {save.error}
              </p>
            )}
            {save.ambiguous && (
              <Button
                type="button"
                onClick={async () => {
                  try {
                    const saved = await save.retryFrozen();
                    if (saved) finish(saved);
                  } catch (reason) {
                    reportConflict(reason);
                  }
                }}
              >
                {COPY.retrySame}
              </Button>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={save.saving}
                onClick={() => onOpenChange(false)}
              >
                {COPY.cancel}
              </Button>
              <Button
                type="submit"
                disabled={
                  locked ||
                  stockPending ||
                  !!optionsError ||
                  (direction === "out" && stock.length === 0)
                }
              >
                {COPY.save}
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
