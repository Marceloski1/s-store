import type { ReferenceSort } from "@/lib/api/schema"

export type ReferenceFilters = {
  q?: string
  sort?: ReferenceSort
  descending?: boolean
}

export type NamedResource = {
  id: string
  name: string
  slug: string
}

export type NamedResourceInput = {
  name: string
}

export type ResourcePage = {
  items: NamedResource[]
  total: number
  page: number
  size: number
  pages: number
}

export interface NamedResourceGateway {
  list(
    page: number,
    size: number,
    filters: ReferenceFilters
  ): Promise<ResourcePage>
  create(input: NamedResourceInput): Promise<NamedResource>
  update(id: string, input: NamedResourceInput): Promise<NamedResource>
  remove(id: string): Promise<void>
}
