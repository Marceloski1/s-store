import { useState } from "react"
import { ShareIcon } from "@workspace/ui/components/icons/share"
import { WhatsappIcon } from "@workspace/ui/components/icons/whatsapp"
import { ColorwayPicker } from "@/features/storefront/components/colorway-picker"
import { SizePicker } from "@/features/storefront/components/size-picker"
import { useSneakerSelection } from "@/features/storefront/hooks/use-sneaker-selection"
import {
  formatMoney,
  SneakerBadge,
  type SneakerDetail,
} from "@/features/storefront/api/types"
import { STORE_NAME, whatsappLink } from "@/features/storefront/content/store"

export function SneakerPurchasePanel({ sneaker }: { sneaker: SneakerDetail }) {
  const { colorway, size, selectColorway, selectSize } = useSneakerSelection(
    sneaker.colorways
  )
  const [shareStatus, setShareStatus] = useState("")
  const reference = sneaker.reference || colorway?.sku
  const available = colorway?.sizes.some((variant) => variant.stock > 0)
  const stockLine = size
    ? `Talla ${size.size} · ${size.stock === 1 ? "Queda un par" : `Quedan ${size.stock} pares`}`
    : available
      ? "Elige tu talla para incluirla en la consulta."
      : sneaker.badge === SneakerBadge.SOLD_OUT
        ? "Modelo agotado. Puedes consultar cuándo volverá."
        : "Este color está agotado. Prueba con otro."
  const message = [
    `Hola ${STORE_NAME}, ${available ? "me interesa" : "quisiera saber cuándo volverá a estar disponible"} el modelo ${sneaker.name}`,
    colorway ? ` en ${colorway.name}` : "",
    size ? `, talla EU ${size.size}` : "",
    reference ? ` (ref. ${reference})` : "",
    colorway?.sku && colorway.sku !== reference ? ` [SKU ${colorway.sku}]` : "",
    ".",
  ].join("")

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({
          title: sneaker.name,
          url: window.location.href,
        })
        return
      }
      await navigator.clipboard.writeText(window.location.href)
      setShareStatus("Enlace copiado")
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return
      setShareStatus("Copia el enlace desde la barra de dirección.")
    }
    window.setTimeout(() => setShareStatus(""), 3500)
  }

  return (
    <div className="flex min-w-0 flex-col gap-5 wrap-anywhere">
      <div className="space-y-2">
        <h1 className="store-title text-4xl sm:text-5xl lg:text-6xl">
          {sneaker.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          {[
            sneaker.brand,
            sneaker.category,
            sneaker.gender,
            reference && `Ref. ${reference}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <p aria-live="polite" className="pt-2 text-2xl font-bold tabular-nums">
          {formatMoney(colorway?.price ?? sneaker.price)}
        </p>
      </div>
      {colorway && (
        <>
          <div className="space-y-3 border-t pt-4">
            <p className="text-sm font-bold">
              Color{" "}
              <span className="ml-2 font-medium text-muted-foreground">
                {colorway.name}
              </span>
            </p>
            {sneaker.colorways.length > 1 && (
              <ColorwayPicker
                colorways={sneaker.colorways}
                selectedId={colorway.id}
                onSelect={selectColorway}
              />
            )}
          </div>
          {colorway.sizes.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-bold">Talla (EU)</p>
              <SizePicker
                sizes={colorway.sizes}
                selected={size?.size ?? null}
                onSelect={selectSize}
              />
            </div>
          )}
        </>
      )}
      <p
        role="status"
        className={`text-sm font-medium ${available ? "text-primary" : "text-warning"}`}
      >
        {stockLine}
      </p>
      <div className="flex flex-wrap gap-2">
        <a
          href={whatsappLink(message)}
          className="flex min-h-13 grow items-center justify-center gap-2 rounded-control bg-primary px-4 text-[15px] font-bold text-primary-foreground hover:bg-primary/90"
        >
          <WhatsappIcon size={20} />{" "}
          {available ? "Consultar por WhatsApp" : "Consultar reposición"}
        </a>
        <button
          type="button"
          aria-label="Compartir modelo"
          title="Compartir modelo"
          onClick={share}
          className="grid size-13 place-items-center rounded-control border border-input hover:bg-muted"
        >
          <ShareIcon />
        </button>
        {shareStatus && (
          <span role="status" className="w-full text-sm">
            {shareStatus}
          </span>
        )}
      </div>
      <details className="border-t py-3 text-sm">
        <summary className="cursor-pointer font-semibold">
          ¿Cómo elijo mi talla?
        </summary>
        <p className="mt-2 leading-relaxed text-muted-foreground">
          Busca la talla EU en la etiqueta de un par que te quede bien. Si
          tienes dudas, envíanos la medida de tu pie en centímetros por
          WhatsApp.
        </p>
      </details>
    </div>
  )
}
