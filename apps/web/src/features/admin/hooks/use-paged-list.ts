import { useEffect, useState } from "react"
import { toErrorMessage } from "@/lib/api/errors"

type Page<T> = {
  items: T[]
  page: number
  size: number
  pages: number
  total: number
}

export function usePagedList<T, Filters extends object>(
  list: (page: number, size: number, filters: Filters) => Promise<Page<T>>,
  initial?: Page<T>
) {
  const [query, setQuery] = useState({
    page: initial?.page ?? 1,
    size: initial?.size ?? 10,
    filters: {} as Filters,
  })
  const [result, setResult] = useState<{
    query: typeof query
    data?: Page<T>
    error?: string
  }>({ query, data: initial })
  const pending = result.query !== query || (!result.data && !result.error)
  useEffect(() => {
    if (!pending) return
    let ignore = false
    list(query.page, query.size, query.filters).then(
      (data) => {
        if (ignore) return
        if (query.page > Math.max(1, data.pages)) {
          setQuery({ ...query, page: Math.max(1, data.pages) })
          return
        }
        setResult({ query, data })
      },
      (reason: unknown) => {
        if (!ignore) setResult({ query, error: toErrorMessage(reason) })
      }
    )
    return () => {
      ignore = true
    }
  }, [query, list, pending])
  return {
    data: pending ? undefined : result.data,
    listError: pending ? undefined : result.error,
    isLoading: pending,
    page: query.page,
    pageSize: query.size,
    setPage: (page: number) => setQuery((current) => ({ ...current, page })),
    setPageSize: (size: number) =>
      setQuery((current) => ({ ...current, page: 1, size })),
    setFilters: (filters: Filters) =>
      setQuery((current) => ({ ...current, page: 1, filters })),
    reload: () => setQuery((current) => ({ ...current })),
  }
}
