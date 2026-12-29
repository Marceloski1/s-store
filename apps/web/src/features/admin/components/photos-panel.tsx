import { useRef, useState } from "react"

import { ChevronLeftIcon } from "@workspace/ui/components/icons/chevron-left"
import { ChevronRightIcon } from "@workspace/ui/components/icons/chevron-right"
import { CloseIcon } from "@workspace/ui/components/icons/close"
import { UploadIcon } from "@workspace/ui/components/icons/upload"
import { SurfaceTone } from "@workspace/ui/lib/tones"

import { MAX_IMAGES } from "@/features/admin/api/types"
import { MAX_IMAGE_MB } from "@/lib/image-upload"
import { AdminPhoto } from "@/features/admin/components/admin-photo"
import { sectionClass } from "@/features/admin/components/editor-styles"
import type { ApiImage } from "@/lib/api/types"

type PhotosPanelProps = {
  images: ApiImage[]
  disabled: boolean
  onUpload: (files: File[]) => void
  onMakePrimary: (imageId: string) => void
  onRemove: (imageId: string) => void
  onMove: (imageId: string, targetIndex: number) => void
}

const smallButtonClass =
  "flex size-9 items-center justify-center rounded-control border border-input bg-background hover:bg-muted disabled:opacity-40"

export function PhotosPanel({
  images,
  disabled,
  onUpload,
  onMakePrimary,
  onRemove,
  onMove,
}: PhotosPanelProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const isFull = images.length >= MAX_IMAGES

  return (
    <section className={sectionClass}>
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h2 className="text-[15px] font-extrabold">Fotos</h2>
        <span className="text-xs text-muted-foreground">
          {images.length} de {MAX_IMAGES}
        </span>
      </div>
      <div className="flex flex-col gap-3.5 px-5 py-4">
        {images.length > 0 ? (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(112px,1fr))] gap-3">
            {images.map((image, index) => (
              <div
                key={image.id}
                draggable={!disabled}
                onDragStart={() => setDraggedId(image.id)}
                onDragEnd={() => setDraggedId(null)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault()
                  if (draggedId && draggedId !== image.id) {
                    onMove(draggedId, index)
                  }
                  setDraggedId(null)
                }}
                className={
                  draggedId === image.id ? "relative opacity-50" : "relative"
                }
              >
                <AdminPhoto
                  url={image.url}
                  alt={image.alt || `Foto ${index + 1}`}
                  tone={image.is_primary ? SurfaceTone.TINT : SurfaceTone.SOFT}
                  className={
                    image.is_primary
                      ? "h-[122px] w-full rounded-control border-2 border-primary"
                      : "h-[122px] w-full rounded-control border border-border"
                  }
                  glyphClassName="w-[62%]"
                />
                {image.is_primary ? (
                  <span className="flex min-h-10 items-center justify-center rounded-control bg-accent text-xs font-semibold text-accent-foreground">
                    Principal
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onMakePrimary(image.id)}
                    className="min-h-10 w-full text-xs font-semibold text-primary underline hover:bg-muted disabled:opacity-60"
                  >
                    Hacer principal
                  </button>
                )}
                <button
                  type="button"
                  aria-label={`Quitar la foto ${index + 1}`}
                  disabled={disabled}
                  onClick={() => {
                    if (
                      window.confirm("¿Eliminar esta foto de forma permanente?")
                    ) {
                      onRemove(image.id)
                    }
                  }}
                  className="absolute top-1.5 right-1.5 flex size-9 items-center justify-center rounded-control border border-input bg-background text-destructive hover:bg-muted disabled:opacity-60"
                >
                  <CloseIcon />
                </button>
                <div className="mt-1 flex justify-center gap-2">
                  <button
                    type="button"
                    aria-label={`Mover la foto ${index + 1} antes`}
                    disabled={disabled || index === 0}
                    onClick={() => onMove(image.id, index - 1)}
                    className={smallButtonClass}
                  >
                    <ChevronLeftIcon size={12} strokeWidth={2.4} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Mover la foto ${index + 1} después`}
                    disabled={disabled || index === images.length - 1}
                    onClick={() => onMove(image.id, index + 1)}
                    className={smallButtonClass}
                  >
                    <ChevronRightIcon size={12} strokeWidth={2.4} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-warning bg-warning/10 p-3 text-[13px] font-semibold text-warning">
            Este modelo no tiene fotos. Sube al menos una para poder publicarlo.
          </p>
        )}

        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            onUpload(Array.from(event.target.files ?? []))
            event.target.value = ""
          }}
        />
        <button
          type="button"
          disabled={disabled || isFull}
          onClick={() => fileInput.current?.click()}
          className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-control border-[1.5px] border-dashed border-muted-foreground bg-muted/40 hover:bg-muted disabled:opacity-60"
        >
          <UploadIcon className="text-primary" />
          <span className="text-xs font-extrabold tracking-[0.06em] text-primary uppercase">
            Subir fotos
          </span>
          <span className="text-[11px] text-muted-foreground">
            JPG o PNG · hasta {MAX_IMAGE_MB} MB por foto
          </span>
        </button>

        <span className="text-[11px] leading-relaxed text-muted-foreground">
          Arrastra las fotos o usa las flechas para cambiar el orden.
        </span>
      </div>
    </section>
  )
}
