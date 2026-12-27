import type { ColorwayInput, SneakerForm } from "@/features/admin/api/schemas"
import {
  Currency,
  Gender,
  SneakerStatus,
  type ApiColorway,
  type ApiSneaker,
} from "@/lib/api/types"
import { toEnum } from "@/lib/enums"

export { SneakerStatus }

export type AdminMoney = {
  amount: string
  currency: string
}

export type AdminSneakerRow = {
  id: string
  slug: string
  name: string
  sku: string
  brand: string
  category: string
  price: AdminMoney
  colorways: number
  stock: number
  status: SneakerStatus
  updatedAt: string
  imageUrl: string | null
  warning: string | null
}

export type AdminSneakerPage = {
  rows: AdminSneakerRow[]
  total: number
  page: number
  pages: number
}

export type AdminStats = {
  total: number
  published: number
  drafts: number
  archived: number
  outOfStock: number
}

export type AdminOption = {
  value: string
  label: string
}

export function toAdminOptions(
  items: { id: string; name: string }[]
): AdminOption[] {
  return items.map((item) => ({ value: item.id, label: item.name }))
}

export type { ColorwayInput, SneakerForm } from "@/features/admin/api/schemas"

export { SNEAKER_STATUS_LABELS as STATUS_LABELS } from "@/lib/i18n/labels"

export const STATUS_ACTIONS = {
  [SneakerStatus.DRAFT]: {
    label: "Publicar",
    message: "El modelo será visible en la tienda.",
    method: "publish",
    success: "Modelo publicado",
  },
  [SneakerStatus.ACTIVE]: {
    label: "Archivar",
    message: "El modelo dejará de aparecer en la tienda.",
    method: "archive",
    success: "Modelo archivado",
  },
  [SneakerStatus.ARCHIVED]: {
    label: "Volver a borrador",
    message: "Podrás editarlo antes de publicarlo de nuevo.",
    method: "unarchive",
    success: "Modelo devuelto a borrador",
  },
} as const

export const MAX_IMAGES = 4
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const NAME_MAX_LENGTH = 40
export const DESCRIPTION_MAX_LENGTH = 200

export function formatAdminMoney(price: AdminMoney): string {
  return `${price.amount.replace(".", ",")} ${price.currency}`
}

export function formatAdminDate(isoDate: string): string {
  const date =
    isoDate.length === 10 ? new Date(`${isoDate}T00:00:00`) : new Date(isoDate)
  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)
}

export function formatSize(size: string): string {
  return size.endsWith(".0") ? size.slice(0, -2) : size
}

export function colorwayStock(colorway: ApiColorway): number {
  return colorway.sizes.reduce((total, variant) => total + variant.stock, 0)
}

export function sneakerStock(sneaker: ApiSneaker): number {
  return sneaker.colorways.reduce(
    (total, colorway) => total + colorwayStock(colorway),
    0
  )
}

export function primaryImageUrl(sneaker: ApiSneaker): string | null {
  return sneaker.images.find((image) => image.is_primary)?.url ?? null
}

export function publicationWarning(sneaker: ApiSneaker): string | null {
  if (sneaker.status !== SneakerStatus.DRAFT) return null
  const missing = []
  if (!primaryImageUrl(sneaker)) missing.push("una foto principal")
  if (!sneaker.colorways.some((colorway) => colorway.sizes.length))
    missing.push("un color con tallas")
  return missing.length ? `Añade ${missing.join(" y ")} para publicar.` : null
}

export function emptySneakerForm(
  brandId: string,
  categoryId: string
): SneakerForm {
  return {
    name: "",
    slug: "",
    reference: "",
    description: "",
    brandId,
    categoryId,
    gender: Gender.UNISEX,
    price: "",
    currency: Currency.USD,
    releaseDate: "",
    material: "",
    technology: "",
    weight: "",
    cushioning: "",
    usage: "",
    testimonialQuote: "",
    testimonialAuthor: "",
  }
}

export function sneakerToForm(sneaker: ApiSneaker): SneakerForm {
  return {
    name: sneaker.name,
    slug: sneaker.slug,
    reference: sneaker.reference ?? "",
    description: sneaker.description,
    brandId: sneaker.brand_id,
    categoryId: sneaker.category_id,
    gender: sneaker.gender,
    price: sneaker.base_price.amount,
    currency: toEnum(Currency, sneaker.base_price.currency) ?? Currency.USD,
    releaseDate: sneaker.release_date ?? "",
    material: sneaker.specs.material,
    technology: sneaker.specs.technology,
    weight: sneaker.specs.weight,
    cushioning: sneaker.specs.cushioning,
    usage: sneaker.usage,
    testimonialQuote: sneaker.testimonial?.quote ?? "",
    testimonialAuthor: sneaker.testimonial?.author ?? "",
  }
}

export function colorwayToInput(colorway: ApiColorway): ColorwayInput {
  return {
    name: colorway.name,
    colorCode: colorway.color_code,
    sku: colorway.sku,
    priceOverride: colorway.price_override?.amount ?? "",
  }
}
