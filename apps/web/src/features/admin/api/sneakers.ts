import {
  primaryImageUrl,
  publicationWarning,
  sneakerStock,
  SneakerStatus,
  type AdminSneakerPage,
  type AdminSneakerRow,
  type AdminStats,
  type ColorwayInput,
  type SneakerForm,
} from "@/features/admin/api/types"
import { SneakerSort } from "@/lib/api/types"
import {
  loadCatalogReferences,
  type CatalogReferences,
} from "@/features/catalog/api/references"
import type {
  ApiColorwayRequest,
  ApiSneaker,
  ApiSneakerRequest,
} from "@/lib/api/types"
import { sneakerService } from "@/services/admin-services/sneaker"

function toRow(
  sneaker: ApiSneaker,
  references: CatalogReferences
): AdminSneakerRow {
  return {
    id: sneaker.id,
    slug: sneaker.slug,
    name: sneaker.name,
    sku: sneaker.reference ?? sneaker.colorways[0]?.sku ?? "Sin referencia",
    brand: references.brandName(sneaker.brand_id),
    category: references.categoryName(sneaker.category_id),
    price: sneaker.base_price,
    colorways: sneaker.colorways.length,
    stock: sneakerStock(sneaker),
    status: sneaker.status,
    updatedAt: sneaker.updated_at,
    imageUrl: primaryImageUrl(sneaker),
    warning: publicationWarning(sneaker),
  }
}

type ListFilters = {
  q?: string
  brand_id?: string[]
  category_id?: string[]
  sort?: SneakerSort
  descending?: boolean
}

export async function listAdminSneakers(
  status: SneakerStatus | null,
  page: number,
  size: number,
  filters: ListFilters
) {
  const listing = sneakerService.list({
    ...filters,
    status,
    page,
    size,
    sort: filters.sort ?? SneakerSort.CREATED_AT,
    descending: filters.descending ?? true,
  })
  // Reuse the current page's total and request only one item for each other count.
  function count(state: SneakerStatus) {
    return state === status
      ? listing
      : sneakerService.list({ ...filters, page: 1, size: 1, status: state })
  }
  const [result, references, published, drafts, archived, inStock] =
    await Promise.all([
      listing,
      loadCatalogReferences(),
      count(SneakerStatus.ACTIVE),
      count(SneakerStatus.DRAFT),
      count(SneakerStatus.ARCHIVED),
      sneakerService.list({ ...filters, page: 1, size: 1, in_stock: true }),
    ])
  const total = published.total + drafts.total + archived.total
  const stats: AdminStats = {
    total,
    published: published.total,
    drafts: drafts.total,
    archived: archived.total,
    outOfStock: Math.max(0, total - inStock.total),
  }
  const catalog: AdminSneakerPage = {
    rows: result.items.map((item) => toRow(item, references)),
    total: result.total,
    page: result.page,
    pages: Math.max(1, result.pages),
  }
  return { catalog, stats, references }
}

function blankToNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed === "" ? null : trimmed
}

export function formToRequest(form: SneakerForm): ApiSneakerRequest {
  const quote = form.testimonialQuote.trim()
  const author = form.testimonialAuthor.trim()
  return {
    name: form.name,
    slug: blankToNull(form.slug),
    reference: blankToNull(form.reference),
    description: form.description,
    brand_id: form.brandId,
    category_id: form.categoryId,
    gender: form.gender,
    price: form.price,
    currency: form.currency,
    release_date: blankToNull(form.releaseDate),
    specs: {
      material: form.material,
      technology: form.technology,
      weight: form.weight,
      cushioning: form.cushioning,
    },
    usage: form.usage,
    testimonial: quote && author ? { quote, author } : null,
  }
}

export function colorwayRequest(input: ColorwayInput): ApiColorwayRequest {
  return {
    name: input.name,
    color_code: input.colorCode,
    sku: input.sku,
    price_override: blankToNull(input.priceOverride),
  }
}
