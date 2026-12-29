import { ChevronLeftIcon } from "@workspace/ui/components/icons/chevron-left"
import {
  formatAdminDate,
  publicationWarning,
  STATUS_ACTIONS,
} from "@/features/admin/api/types"
import { StatusPill } from "@/features/admin/components/status-pill"
import type { ApiSneaker } from "@/lib/api/types"

type SneakerEditorHeaderProps = {
  sneaker: ApiSneaker | null
  isSaving: boolean
  onChangeStatus: () => void
}

export function SneakerEditorHeader({
  sneaker,
  isSaving,
  onChangeStatus,
}: SneakerEditorHeaderProps) {
  const warning = sneaker && publicationWarning(sneaker)
  const action = sneaker && STATUS_ACTIONS[sneaker.status]
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col items-start gap-2">
        <a
          href="/admin"
          className="flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-primary"
        >
          <ChevronLeftIcon size={15} /> Modelos
        </a>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight wrap-anywhere sm:text-4xl">
            {sneaker?.name ?? "Nuevo modelo"}
          </h1>
          {sneaker && <StatusPill status={sneaker.status} />}
        </div>
        {sneaker && (
          <span className="text-xs text-muted-foreground">
            Actualizado el {formatAdminDate(sneaker.updated_at)}
          </span>
        )}
      </div>
      {warning ? (
        <p className="text-sm font-medium text-warning">{warning}</p>
      ) : (
        action && (
          <button
            type="button"
            disabled={isSaving}
            onClick={() => {
              if (
                window.confirm(
                  `¿${action.label} «${sneaker.name}»? ${action.message} Se usará la última versión guardada.`
                )
              )
                onChangeStatus()
            }}
            className="h-11 rounded-control border border-input bg-card px-4 text-sm font-bold hover:border-primary hover:text-primary disabled:opacity-60"
          >
            {action.label}
          </button>
        )
      )}
    </div>
  )
}
