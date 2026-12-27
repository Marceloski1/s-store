import { useState } from "react"
import type {
  NamedResourceGateway,
  NamedResourceInput,
} from "@/features/catalog/api/types"
import { usePagedList } from "@/features/admin/hooks/use-paged-list"
import { toErrorMessage } from "@/lib/api/errors"

export function useNamedResource(gateway: NamedResourceGateway) {
  const listing = usePagedList(gateway.list)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  async function mutate(action: () => Promise<unknown>): Promise<boolean> {
    setIsSaving(true)
    try {
      await action()
      setError(null)
      listing.reload()
      return true
    } catch (reason) {
      setError(toErrorMessage(reason))
      return false
    } finally {
      setIsSaving(false)
    }
  }

  return {
    ...listing,
    error: error ?? listing.listError,
    isSaving,
    create: (input: NamedResourceInput) => mutate(() => gateway.create(input)),
    update: (id: string, input: NamedResourceInput) =>
      mutate(() => gateway.update(id, input)),
    remove: (id: string) => mutate(() => gateway.remove(id)),
  }
}
