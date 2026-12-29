import { Form } from "@workspace/ui/components/form"

import { sneakerFormSchema } from "@/features/admin/api/schemas"
import {
  sneakerStock,
  type AdminOption,
  type SneakerForm,
} from "@/features/admin/api/types"
import { ColorwaysSection } from "@/features/admin/components/colorways-section"
import { PhotosPanel } from "@/features/admin/components/photos-panel"
import { SneakerContentSection } from "@/features/admin/components/sneaker-content-section"
import { SneakerEditorHeader } from "@/features/admin/components/sneaker-editor-header"
import { SneakerGeneralSection } from "@/features/admin/components/sneaker-general-section"
import { useSneakerEditor } from "@/features/admin/hooks/use-sneaker-editor"
import type { ApiSneaker } from "@/lib/api/types"

const SNEAKER_FORM_ID = "sneaker-form"

type SneakerEditorProps = {
  initialSneaker: ApiSneaker | null
  initialForm: SneakerForm
  brands: AdminOption[]
  categories: AdminOption[]
  genders: AdminOption[]
  currencies: readonly string[]
}

export function SneakerEditor({
  initialSneaker,
  initialForm,
  brands,
  categories,
  genders,
  currencies,
}: SneakerEditorProps) {
  const editor = useSneakerEditor(initialSneaker)
  const { sneaker, isSaving } = editor

  return (
    <div className="flex flex-col gap-5">
      <SneakerEditorHeader
        sneaker={sneaker}
        isSaving={isSaving}
        onChangeStatus={() => void editor.changeStatus()}
      />

      {(editor.error || editor.notice) && (
        <p
          role={editor.error ? "alert" : "status"}
          className={
            editor.error
              ? "sticky top-2 z-10 rounded-lg border border-destructive/40 bg-card px-4 py-3 text-[13px] font-semibold text-destructive"
              : "sticky top-2 z-10 rounded-lg border border-success/40 bg-card px-4 py-3 text-[13px] font-semibold text-success"
          }
        >
          {editor.error ?? editor.notice}
        </p>
      )}

      <p className="text-xs text-muted-foreground">
        Los campos marcados con * son obligatorios.
      </p>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Form
            id={SNEAKER_FORM_ID}
            schema={sneakerFormSchema}
            defaultValues={initialForm}
            disabled={isSaving}
            onSubmit={editor.save}
            className="flex flex-col gap-5"
          >
            <SneakerGeneralSection
              brands={brands}
              categories={categories}
              genders={genders}
              currencies={currencies}
            />
            <SneakerContentSection />
            <button
              type="submit"
              disabled={isSaving}
              className="h-11 rounded-control bg-primary px-6 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 sm:self-end"
            >
              {isSaving
                ? "Guardando…"
                : sneaker
                  ? "Guardar cambios"
                  : "Guardar borrador"}
            </button>
          </Form>
          {sneaker && (
            <ColorwaysSection
              colorways={sneaker.colorways}
              basePrice={sneaker.base_price}
              totalStock={sneakerStock(sneaker)}
              disabled={isSaving}
              onAdd={editor.addColorway}
              onUpdate={editor.updateColorway}
              onRemove={editor.removeColorway}
              onSetStock={(colorwayId, size, stock) =>
                void editor.setSizeStock(colorwayId, size, stock)
              }
              onRemoveSize={(colorwayId, size) =>
                void editor.removeSize(colorwayId, size)
              }
            />
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {sneaker ? (
            <PhotosPanel
              images={sneaker.images}
              disabled={isSaving}
              onUpload={(files) => void editor.uploadImages(files)}
              onMakePrimary={(imageId) => void editor.markPrimaryImage(imageId)}
              onRemove={(imageId) => void editor.removeImage(imageId)}
              onMove={(imageId, index) => void editor.moveImage(imageId, index)}
            />
          ) : (
            <section className="flex flex-col gap-2 rounded-xl border border-dashed border-border bg-card p-5">
              <h2 className="text-[15px] font-extrabold">
                Colores, tallas y fotos
              </h2>
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                Guarda el borrador para añadir colores, stock por talla y fotos.
                Después podrás publicarlo.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
