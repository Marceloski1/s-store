import { ReferenceSort } from "@/lib/api/schema"
import { Button } from "@workspace/ui/components/button"
import { fieldClass } from "@/features/admin/components/editor-styles"
import { useState } from "react"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import type {
  NamedResourceGateway,
  NamedResourceInput,
} from "@/features/catalog/api/types"
import { NamedResourceForm } from "@/features/catalog/components/named-resource-form"
import { NamedResourceTable } from "@/features/catalog/components/named-resource-table"
import { PaginationControls } from "@/features/catalog/components/pagination-controls"
import { useNamedResource } from "@/features/catalog/hooks/use-named-resource"

type NamedResourceManagerProps = {
  title: string
  gateway: NamedResourceGateway
}

export function NamedResourceManager({
  title,
  gateway,
}: NamedResourceManagerProps) {
  const resource = useNamedResource(gateway)
  const [editingId, setEditingId] = useState<string | null>(null)

  async function handleUpdate(id: string, input: NamedResourceInput) {
    const updated = await resource.update(id, input)
    if (updated) setEditingId(null)
    return updated
  }

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <NamedResourceForm
          submitLabel="Crear"
          isSaving={resource.isSaving}
          onSubmit={resource.create}
        />
        <form
          aria-label={`Buscar en ${title}`}
          className="grid grid-cols-[1fr_auto] gap-2 border-t pt-4 lg:grid-cols-[1fr_auto_auto]"
          onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            const order = String(data.get("order"))
            setEditingId(null)
            resource.setFilters({
              q: String(data.get("q")).trim() || undefined,
              sort: order.startsWith("slug")
                ? ReferenceSort.SLUG
                : ReferenceSort.NAME,
              descending: order.endsWith("-desc"),
            })
          }}
        >
          <input
            type="search"
            name="q"
            maxLength={100}
            placeholder="Nombre o URL"
            aria-label={`Buscar ${title.toLowerCase()}`}
            className={`${fieldClass} col-span-2 lg:col-span-1`}
          />
          <select
            aria-label={`Ordenar ${title.toLowerCase()}`}
            name="order"
            className="h-11 grow rounded-lg border border-input bg-background px-2 text-sm"
          >
            <option value="name">Nombre A–Z</option>
            <option value="name-desc">Nombre Z–A</option>
            <option value="slug">URL A–Z</option>
            <option value="slug-desc">URL Z–A</option>
          </select>
          <Button variant="outline" type="submit">
            Filtrar
          </Button>
        </form>
        {resource.error && (
          <p role="alert" className="text-xs text-destructive">
            {resource.error}
          </p>
        )}
        {resource.isLoading && (
          <p className="text-sm text-muted-foreground">Cargando…</p>
        )}
        {resource.data && (
          <>
            <NamedResourceTable
              items={resource.data.items}
              editingId={editingId}
              isSaving={resource.isSaving}
              onEdit={setEditingId}
              onCancelEdit={() => setEditingId(null)}
              onUpdate={handleUpdate}
              onDelete={(id) => void resource.remove(id)}
            />
            {resource.data.pages > 1 && (
              <PaginationControls
                page={resource.page}
                pages={resource.data.pages}
                total={resource.data.total}
                onPageChange={resource.setPage}
              />
            )}
            {(resource.data.total > 10 || resource.pageSize !== 10) && (
              <label className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
                Ver por página
                <select
                  value={resource.pageSize}
                  onChange={(event) =>
                    resource.setPageSize(Number(event.target.value))
                  }
                  className="h-10 rounded-lg border border-input bg-background px-2 font-semibold text-foreground"
                >
                  {[10, 20, 50].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
