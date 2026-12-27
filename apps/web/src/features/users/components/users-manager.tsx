import { UserCreateForm } from "@/features/users/components/user-create-form"
import { UsersTable } from "@/features/users/components/users-table"
import { useUsers } from "@/features/users/hooks/use-users"
import { Role, UserSort } from "@/lib/api/schema"
import { toEnum } from "@/lib/enums"
import type { UserPage } from "@/services/admin-services/user"
import { PaginationControls } from "@/features/catalog/components/pagination-controls"
import { fieldClass } from "@/features/admin/components/editor-styles"

type UsersManagerProps = {
  initialPage: UserPage
  currentUserId: string
}

export function UsersManager({
  initialPage,
  currentUserId,
}: UsersManagerProps) {
  const users = useUsers(initialPage)

  return (
    <div className="flex flex-col gap-5">
      {(users.error || users.notice) && (
        <p
          role={users.error ? "alert" : "status"}
          className={
            users.error
              ? "rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-[13px] font-semibold text-destructive"
              : "rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-[13px] font-semibold text-success"
          }
        >
          {users.error ?? users.notice}
        </p>
      )}
      <UserCreateForm disabled={users.isSaving} onSubmit={users.create} />
      <form
        aria-label="Filtrar usuarios"
        className="grid grid-cols-2 gap-3 xl:grid-cols-[minmax(0,1.5fr)_1fr_1fr_1fr_auto]"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          const order = String(data.get("order"))
          const active = data.get("active")
          users.setFilters({
            q: String(data.get("q")).trim() || undefined,
            is_active: active ? active === "true" : undefined,
            role: toEnum(Role, String(data.get("role"))) ?? undefined,
            sort: toEnum(UserSort, order.replace("-desc", "")) ?? UserSort.NAME,
            descending: order.endsWith("-desc"),
          })
        }}
      >
        <input
          className={`${fieldClass} col-span-2 xl:col-span-1`}
          name="q"
          maxLength={100}
          type="search"
          aria-label="Buscar usuarios"
          placeholder="Nombre o correo"
        />
        <select name="role" className={fieldClass} aria-label="Filtrar por rol">
          <option value="">Todos los roles</option>
          <option value={Role.ADMIN}>Administrador</option>
          <option value={Role.SUPER_ADMIN}>Superadministrador</option>
        </select>
        <select
          name="active"
          className={fieldClass}
          aria-label="Filtrar por estado"
        >
          <option value="">Todos los estados</option>
          <option value="true">Activos</option>
          <option value="false">Inactivos</option>
        </select>
        <select
          name="order"
          className={fieldClass}
          aria-label="Ordenar usuarios"
        >
          <option value="NAME">Nombre A–Z</option>
          <option value="NAME-desc">Nombre Z–A</option>
          <option value="EMAIL">Correo A–Z</option>
          <option value="ROLE">Rol</option>
          <option value="CREATED_AT-desc">Más recientes</option>
          <option value="CREATED_AT">Más antiguos</option>
        </select>
        <button
          className="h-11 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground hover:bg-primary hover:text-primary-foreground"
          type="submit"
        >
          Filtrar
        </button>
      </form>
      {users.isLoading && <p role="status">Cargando usuarios…</p>}
      {users.data &&
        (users.data.total === 0 ? (
          <p
            role="status"
            className="rounded-xl bg-card p-6 text-center text-sm"
          >
            No hay usuarios con estos filtros.
          </p>
        ) : (
          <UsersTable
            users={users.data.items}
            currentUserId={currentUserId}
            disabled={users.isSaving}
            onToggleActive={(user) => void users.toggleActive(user)}
            onResetPassword={users.resetPassword}
            onRemove={(user) => void users.remove(user)}
          />
        ))}
      {users.data && users.data.pages > 1 && (
        <PaginationControls
          page={users.page}
          pages={users.data.pages}
          total={users.data.total}
          onPageChange={users.setPage}
        />
      )}
    </div>
  )
}
