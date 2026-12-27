import {
  DESCRIPTION_MAX_LENGTH,
  type AdminOption,
} from "@/features/admin/api/types"
import {
  fieldClass,
  invalidClass,
  labelClass,
  sectionClass,
  textareaClass,
} from "@/features/admin/components/editor-styles"
import { SneakerField } from "@/features/admin/components/form-fields"

type SneakerGeneralSectionProps = {
  brands: AdminOption[]
  categories: AdminOption[]
  genders: AdminOption[]
  currencies: readonly string[]
}

export function SneakerGeneralSection({
  brands,
  categories,
  genders,
  currencies,
}: SneakerGeneralSectionProps) {
  return (
    <section className={sectionClass}>
      <div className="border-b border-border px-6 py-4">
        <h2 className="text-[17px] font-extrabold">Datos generales</h2>
      </div>
      <div className="flex flex-col gap-5 px-6 py-5">
        <div className="grid min-w-0 gap-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <SneakerField
            name="name"
            id="name"
            label="Nombre del modelo *"
            labelClassName={labelClass}
            render={({ field, fieldState, control }) => (
              <input
                {...control}
                {...field}
                type="text"
                maxLength={40}
                className={invalidClass(fieldClass, fieldState.invalid)}
              />
            )}
          />
          <SneakerField
            name="reference"
            id="reference"
            label="Referencia"
            labelClassName={labelClass}
            render={({ field, fieldState, control }) => (
              <input
                {...control}
                {...field}
                type="text"
                placeholder="ALS-XXX-000"
                className={invalidClass(
                  `${fieldClass} uppercase`,
                  fieldState.invalid
                )}
              />
            )}
          />
        </div>

        <SneakerField
          name="description"
          id="description"
          label="Descripción"
          labelClassName={labelClass}
          render={({ field, fieldState, control }) => (
            <>
              <textarea
                {...control}
                {...field}
                rows={3}
                maxLength={DESCRIPTION_MAX_LENGTH}
                className={invalidClass(textareaClass, fieldState.invalid)}
              />
              <span className="text-[11px] text-muted-foreground">
                {field.value.length} / {DESCRIPTION_MAX_LENGTH} caracteres
              </span>
            </>
          )}
        />

        <div className="grid min-w-0 gap-4 sm:grid-cols-3">
          <SneakerField
            name="brandId"
            id="brand"
            label="Marca *"
            labelClassName={labelClass}
            render={({ field, fieldState, control }) => (
              <select
                {...control}
                {...field}
                className={invalidClass(fieldClass, fieldState.invalid)}
              >
                {brands.map((brand) => (
                  <option key={brand.value} value={brand.value}>
                    {brand.label}
                  </option>
                ))}
              </select>
            )}
          />
          <SneakerField
            name="categoryId"
            id="category"
            label="Categoría *"
            labelClassName={labelClass}
            render={({ field, fieldState, control }) => (
              <select
                {...control}
                {...field}
                className={invalidClass(fieldClass, fieldState.invalid)}
              >
                {categories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            )}
          />
          <SneakerField
            name="gender"
            id="gender"
            label="Para quién *"
            labelClassName={labelClass}
            render={({ field, control }) => (
              <select {...control} {...field} className={fieldClass}>
                {genders.map((gender) => (
                  <option key={gender.value} value={gender.value}>
                    {gender.label}
                  </option>
                ))}
              </select>
            )}
          />
        </div>

        <div className="grid min-w-0 gap-4 sm:grid-cols-[1fr_0.65fr_1.2fr]">
          <SneakerField
            name="price"
            id="price"
            label="Precio base *"
            labelClassName={labelClass}
            render={({ field, fieldState, control }) => (
              <input
                {...control}
                {...field}
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                className={invalidClass(fieldClass, fieldState.invalid)}
              />
            )}
          />
          <SneakerField
            name="currency"
            id="currency"
            label="Moneda *"
            labelClassName={labelClass}
            render={({ field, control }) => (
              <select {...control} {...field} className={fieldClass}>
                {currencies.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </select>
            )}
          />
          <SneakerField
            name="releaseDate"
            id="release"
            label="Fecha de lanzamiento"
            labelClassName={labelClass}
            render={({ field, control }) => (
              <input
                {...control}
                {...field}
                type="date"
                className={`${fieldClass} bg-muted/30 accent-primary dark:[color-scheme:dark]`}
              />
            )}
          />
        </div>
      </div>
    </section>
  )
}
