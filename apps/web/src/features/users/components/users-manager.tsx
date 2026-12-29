import { SelectField } from "@workspace/ui/components/select"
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
        <SelectField
          name="role"
          aria-label="Filtrar por rol"
          options={[
            { value: "", label: "Todos los roles" },
            { value: Role.ADMIN, label: "Administrador" },
            { value: Role.SUPER_ADMIN, label: "Superadministrador" },
          ]}
        />
        <SelectField
          name="active"
          aria-label="Filtrar por estado"
          options={[
            { value: "", label: "Todos los estados" },
            { value: "true", label: "Activos" },
            { value: "false", label: "Inactivos" },
          ]}
        />
        <SelectField
          name="order"
          aria-label="Ordenar usuarios"
          options={[
            { value: "NAME", label: "Nombre A–Z" },
            { value: "NAME-desc", label: "Nombre Z–A" },
            { value: "EMAIL", label: "Correo A–Z" },
            { value: "ROLE", label: "Rol" },
            { value: "CREATED_AT-desc", label: "Más recientes" },
            { value: "CREATED_AT", label: "Más antiguos" },
          ]}
        />
        <button
          className="h-11 rounded-control bg-accent px-5 text-sm font-semibold text-accent-foreground hover:bg-primary hover:text-primary-foreground"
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
