import { useState } from "react"

import { PlusIcon } from "@workspace/ui/components/icons/plus"
import { CopyIcon } from "@workspace/ui/components/icons/copy"
import { TrashIcon } from "@workspace/ui/components/icons/trash"
import { Form } from "@workspace/ui/components/form"

import { colorwayFormSchema } from "@/features/admin/api/schemas"
import {
  colorwayStock,
  colorwayToInput,
  formatSize,
  type AdminMoney,
  type ColorwayInput,
} from "@/features/admin/api/types"
import {
  fieldClass,
  invalidClass,
  sectionClass,
  smallLabelClass,
} from "@/features/admin/components/editor-styles"
import { ColorwayField } from "@/features/admin/components/form-fields"
import type { ApiColorway } from "@/lib/api/types"

type ColorwaysSectionProps = {
  colorways: ApiColorway[]
  basePrice: AdminMoney
  totalStock: number
  disabled: boolean
  onAdd: (input: ColorwayInput) => Promise<unknown>
  onUpdate: (colorwayId: string, input: ColorwayInput) => Promise<unknown>
  onRemove: (colorwayId: string) => Promise<unknown>
  onSetStock: (colorwayId: string, size: string, stock: number) => void
  onRemoveSize: (colorwayId: string, size: string) => void
}

const EMPTY_COLORWAY: ColorwayInput = {
  name: "",
  colorCode: "#1B4FC0",
  sku: "",
  priceOverride: "",
}

export function ColorwaysSection({
  colorways,
  basePrice,
  totalStock,
  disabled,
  onAdd,
  onUpdate,
  onRemove,
  onSetStock,
  onRemoveSize,
}: ColorwaysSectionProps) {
  const [expandedId, setExpandedId] = useState<string | null>(
    colorways[0]?.id ?? null
  )
  const [newColorway, setNewColorway] = useState<ColorwayInput | null>(null)

  const expanded =
    colorways.find((colorway) => colorway.id === expandedId) ?? colorways[0]
  const others = colorways.filter((colorway) => colorway !== expanded)

  async function submitNewColorway(input: ColorwayInput) {
    const result = await onAdd(input)
    if (result) setNewColorway(null)
  }

  return (
    <section className={sectionClass}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2 className="text-[17px] font-extrabold">Colores y tallas</h2>
          <span className="text-[13px] text-muted-foreground">
            {colorways.length} colores · {totalStock} pares en total
          </span>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setNewColorway(EMPTY_COLORWAY)}
          className="flex h-10 items-center gap-2 rounded-control border border-primary px-3.5 text-sm font-semibold text-primary hover:bg-accent disabled:opacity-60"
        >
          <PlusIcon size={14} strokeWidth={2.3} />
          Añadir color
        </button>
      </div>

      <div className="flex flex-col gap-3.5 px-6 py-5">
        {newColorway && (
          <ColorwayForm
            initial={newColorway}
            basePrice={basePrice}
            disabled={disabled}
            onSubmit={submitNewColorway}
            onCancel={() => setNewColorway(null)}
          />
        )}

        {colorways.length === 0 && !newColorway && (
          <p className="rounded-lg border border-dashed border-warning bg-warning/10 p-3 text-[13px] font-semibold text-warning">
            Este modelo todavía no tiene colores. Añade al menos uno con tallas
            para poder publicarlo.
          </p>
        )}

        {expanded && (
          <ColorwayCard
            key={`${expanded.id}-${expanded.name}-${expanded.sku}-${expanded.color_code}-${expanded.price_override?.amount ?? ""}`}
            colorway={expanded}
            basePrice={basePrice}
            disabled={disabled}
            onUpdate={(input) => onUpdate(expanded.id, input)}
            onRemove={() => onRemove(expanded.id)}
            onDuplicate={() =>
              setNewColorway({
                ...colorwayToInput(expanded),
                name: `${expanded.name} (copia)`,
                sku: `${expanded.sku}-2`,
              })
            }
            onSetStock={(size, stock) => onSetStock(expanded.id, size, stock)}
            onRemoveSize={(size) => onRemoveSize(expanded.id, size)}
          />
        )}

        {others.map((colorway) => (
          <div
            key={colorway.id}
            className="flex flex-wrap items-center gap-3.5 rounded-lg border border-border bg-card p-4"
          >
            <span
              className="size-9 shrink-0 rounded-full border border-input"
              style={{ backgroundColor: colorway.color_code }}
              aria-hidden="true"
            />
            <div className="flex min-w-0 grow flex-col gap-0.5">
              <span className="text-sm font-bold">{colorway.name}</span>
              <span className="text-xs text-muted-foreground">
                {colorway.sku} · {colorway.sizes.length} tallas ·{" "}
                {colorwayStock(colorway)} pares ·{" "}
                {colorway.price_override
                  ? `${colorway.price_override.amount.replace(".", ",")} ${basePrice.currency} propio`
                  : "precio heredado"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setExpandedId(colorway.id)}
              className="h-10 rounded-control border border-input px-3.5 text-sm font-semibold hover:bg-muted"
            >
              Editar tallas
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}

type ColorwayFieldsProps = {
  idPrefix: string
  basePrice: AdminMoney
  onCommit?: () => void
}

function ColorwayFields({
  idPrefix,
  basePrice,
  onCommit,
}: ColorwayFieldsProps) {
  return (
    <>
      <ColorwayField
        name="colorCode"
        id={`${idPrefix}-color`}
        label="Color"
        labelClassName={smallLabelClass}
        render={({ field, control }) => (
          <input
            {...control}
            {...field}
            type="color"
            value={field.value.toLowerCase()}
            onChange={(event) =>
              field.onChange(event.target.value.toUpperCase())
            }
            onBlur={() => {
              field.onBlur()
              onCommit?.()
            }}
            className="h-11 w-14 cursor-pointer rounded-control border border-input bg-background p-1"
          />
        )}
      />
      <ColorwayField
        name="name"
        id={`${idPrefix}-name`}
        label="Nombre del color"
        labelClassName={smallLabelClass}
        render={({ field, fieldState, control }) => (
          <input
            {...control}
            {...field}
            type="text"
            onBlur={() => {
              field.onBlur()
              onCommit?.()
            }}
            className={invalidClass(fieldClass, fieldState.invalid)}
          />
        )}
      />
      <ColorwayField
        name="sku"
        id={`${idPrefix}-sku`}
        label="SKU (único)"
        labelClassName={smallLabelClass}
        render={({ field, fieldState, control }) => (
          <input
            {...control}
            {...field}
            type="text"
            onBlur={() => {
              field.onBlur()
              onCommit?.()
            }}
            className={invalidClass(
              `${fieldClass} uppercase`,
              fieldState.invalid
            )}
          />
        )}
      />
      <ColorwayField
        name="priceOverride"
        id={`${idPrefix}-price`}
        label="Precio propio"
        labelClassName={smallLabelClass}
        render={({ field, fieldState, control }) => (
          <input
            {...control}
            {...field}
            type="text"
            inputMode="decimal"
            placeholder={`${basePrice.amount} heredado`}
            onBlur={() => {
              field.onBlur()
              onCommit?.()
            }}
            className={invalidClass(fieldClass, fieldState.invalid)}
          />
        )}
      />
    </>
  )
}

type ColorwayFormProps = {
  initial: ColorwayInput
  basePrice: AdminMoney
  disabled: boolean
  onSubmit: (input: ColorwayInput) => Promise<void>
  onCancel: () => void
}

function ColorwayForm({
  initial,
  basePrice,
  disabled,
  onSubmit,
  onCancel,
}: ColorwayFormProps) {
  return (
    <Form
      schema={colorwayFormSchema}
      defaultValues={initial}
      disabled={disabled}
      onSubmit={onSubmit}
      className="rounded-lg border border-primary bg-accent/40"
    >
      <div className="grid items-start gap-3.5 p-4 sm:grid-cols-[56px_1fr_1fr_1fr] [&>div:last-child]:sm:col-span-full">
        <ColorwayFields idPrefix="new-cw" basePrice={basePrice} />
        <div className="flex gap-1.5 sm:pt-[22px]">
          <button
            type="submit"
            disabled={disabled}
            className="h-11 rounded-control bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            Añadir
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="h-11 rounded-control border border-input bg-card px-3 text-sm font-semibold hover:bg-muted"
          >
            Cancelar
          </button>
        </div>
      </div>
    </Form>
  )
}

type ColorwayCardProps = {
  colorway: ApiColorway
  basePrice: AdminMoney
  disabled: boolean
  onUpdate: (input: ColorwayInput) => Promise<unknown>
  onRemove: () => Promise<unknown>
  onDuplicate: () => void
  onSetStock: (size: string, stock: number) => void
  onRemoveSize: (size: string) => void
}

function isSameColorway(left: ColorwayInput, right: ColorwayInput): boolean {
  return (
    left.name.trim() === right.name.trim() &&
    left.colorCode.toUpperCase() === right.colorCode.toUpperCase() &&
    left.sku.trim().toUpperCase() === right.sku.trim().toUpperCase() &&
    left.priceOverride.trim() === right.priceOverride.trim()
  )
}

function ColorwayCard({
  colorway,
  basePrice,
  disabled,
  onUpdate,
  onRemove,
  onDuplicate,
  onSetStock,
  onRemoveSize,
}: ColorwayCardProps) {
  const saved = colorwayToInput(colorway)
  const [newSize, setNewSize] = useState<string | null>(null)

  const duplicateSize =
    newSize &&
    colorway.sizes.some((variant) => Number(variant.size) === Number(newSize))
  const validSize =
    Number(newSize) > 0 &&
    Number(newSize) <= 99.5 &&
    Number.isInteger(Number(newSize) * 2)
  async function commit(input: ColorwayInput) {
    if (!isSameColorway(input, saved)) await onUpdate(input)
  }

  function submitNewSize() {
    if (disabled || duplicateSize || !validSize) return
    onSetStock(String(Number(newSize)), 0)
    setNewSize(null)
  }

  return (
    <div className="rounded-lg border border-input bg-muted/40">
      <Form
        schema={colorwayFormSchema}
        defaultValues={saved}
        disabled={disabled}
        onSubmit={commit}
        className="grid items-start gap-3.5 p-4 sm:grid-cols-[56px_1.3fr_1fr_1fr_84px]"
      >
        {(form) => (
          <>
            <ColorwayFields
              idPrefix={`cw-${colorway.id}`}
              basePrice={basePrice}
              onCommit={() => void form.handleSubmit(commit)()}
            />
            <div className="flex justify-end gap-1.5 sm:pt-[22px]">
              <button
                type="button"
                aria-label="Duplicar este color"
                disabled={disabled}
                onClick={onDuplicate}
                className="flex h-11 w-9 items-center justify-center rounded-control border border-input bg-card hover:bg-muted disabled:opacity-60"
              >
                <CopyIcon />
              </button>
              <button
                type="button"
                aria-label="Eliminar este color"
                disabled={disabled}
                onClick={() => {
                  if (
                    window.confirm(`¿Eliminar el color «${colorway.name}»?`)
                  ) {
                    void onRemove()
                  }
                }}
                className="flex h-11 w-9 items-center justify-center rounded-control border border-input bg-card text-destructive hover:bg-muted disabled:opacity-60"
              >
                <TrashIcon />
              </button>
            </div>
          </>
        )}
      </Form>

      <div className="flex flex-col gap-3 border-t border-dashed border-input p-4">
        <span className="text-[10px] font-extrabold tracking-[0.12em] text-muted-foreground uppercase">
          Stock por talla (EU)
        </span>
        {colorway.sizes.length > 0 && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(58px,1fr))] gap-2">
            {colorway.sizes.map((variant) => {
              const inputId = `size-${colorway.id}-${variant.size}`
              return (
                <div key={variant.size} className="flex flex-col gap-1">
                  <div className="flex items-center justify-center gap-1">
                    <label
                      htmlFor={inputId}
                      className="text-center text-xs font-extrabold"
                    >
                      {formatSize(variant.size)}
                    </label>
                    <button
                      type="button"
                      aria-label={`Quitar la talla ${formatSize(variant.size)}`}
                      disabled={disabled}
                      onClick={() => onRemoveSize(variant.size)}
                      className="text-[11px] leading-none text-muted-foreground hover:text-destructive disabled:opacity-60"
                    >
                      ×
                    </button>
                  </div>
                  <input
                    key={`${variant.size}-${variant.stock}`}
                    id={inputId}
                    type="number"
                    min="0"
                    step="1"
                    defaultValue={variant.stock}
                    disabled={disabled}
                    onBlur={(event) => {
                      if (!event.target.value || !event.target.validity.valid) {
                        event.target.value = String(variant.stock)
                        return
                      }
                      const stock = Number(event.target.value)
                      if (stock !== variant.stock) {
                        onSetStock(variant.size, stock)
                      }
                    }}
                    className={
                      variant.stock === 0
                        ? "h-11 min-w-0 rounded-control border border-input bg-muted text-center text-sm font-semibold text-muted-foreground outline-none focus-visible:border-ring"
                        : "h-11 min-w-0 rounded-control border border-input bg-background text-center text-sm font-semibold text-foreground outline-none focus-visible:border-ring"
                    }
                  />
                </div>
              )
            })}
          </div>
        )}
        {newSize === null ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setNewSize("")}
            className="flex h-10 w-fit items-center gap-2 rounded-control border border-dashed border-muted-foreground px-3 text-sm font-semibold text-muted-foreground hover:text-foreground disabled:opacity-60"
          >
            <PlusIcon size={13} strokeWidth={2.3} />
            Añadir talla
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={`new-size-${colorway.id}`} className="sr-only">
              Nueva talla EU
            </label>
            <input
              id={`new-size-${colorway.id}`}
              type="number"
              min="0.5"
              max="99.5"
              step="0.5"
              autoFocus
              placeholder="Talla EU"
              value={newSize}
              aria-invalid={!!newSize && (!validSize || !!duplicateSize)}
              aria-describedby={`size-help-${colorway.id}`}
              onChange={(event) => setNewSize(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault()
                  submitNewSize()
                }
              }}
              className={`${fieldClass} w-28`}
            />
            <button
              type="button"
              disabled={disabled || !!duplicateSize || !validSize}
              onClick={submitNewSize}
              className="h-11 rounded-control bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              Añadir
            </button>
            <button
              type="button"
              onClick={() => setNewSize(null)}
              className="h-11 rounded-control border border-input bg-card px-3 text-sm font-semibold hover:bg-muted"
            >
              Cancelar
            </button>
            <p
              role="status"
              id={`size-help-${colorway.id}`}
              className="w-full text-sm text-muted-foreground"
            >
              {duplicateSize
                ? "Esa talla ya existe. Edita su stock arriba."
                : "Usa tallas enteras o medias, hasta 99,5."}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
