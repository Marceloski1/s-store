import { brandService } from "@/services/catalogs-services/brand"
import { categoryService } from "@/services/catalogs-services/category"
import type { NamedResource, ResourcePage } from "@/features/catalog/api/types"

export type CatalogReferences = {
  brands: NamedResource[]
  categories: NamedResource[]
  brandName: (id: string) => string
  categoryName: (id: string) => string
}

async function allOptions(service: {
  list(page: number, size: number): Promise<ResourcePage>
}) {
  const first = await service.list(1, 100)
  const items = [...first.items]
  for (let page = 2; page <= first.pages; page++) {
    items.push(...(await service.list(page, 100)).items)
  }
  return items
}

export async function loadCatalogReferences(): Promise<CatalogReferences> {
  const [brands, categories] = await Promise.all([
    allOptions(brandService),
    allOptions(categoryService),
  ])
  return toCatalogReferences(brands, categories)
}

function nameLookup(items: NamedResource[]): (id: string) => string {
  const names = new Map(items.map((item) => [item.id, item.name]))
  return (id) => names.get(id) ?? ""
}

export function toCatalogReferences(
  brands: NamedResource[],
  categories: NamedResource[]
): CatalogReferences {
  return {
    brands,
    categories,
    brandName: nameLookup(brands),
    categoryName: nameLookup(categories),
  }
}
