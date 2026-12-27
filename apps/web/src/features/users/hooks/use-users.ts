import { useState } from "react"
import { usePagedList } from "@/features/admin/hooks/use-paged-list"
import type {
  CreateUserValues,
  ResetPasswordValues,
} from "@/features/auth/api/schemas"
import { toErrorMessage } from "@/lib/api/errors"
import type { ApiUser } from "@/lib/api/types"
import { userService, type UserPage } from "@/services/admin-services/user"

export function useUsers(initialPage: UserPage) {
  const listing = usePagedList(userService.list, initialPage)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function mutate(
    action: () => Promise<unknown>,
    successMessage: string
  ): Promise<boolean> {
    setIsSaving(true)
    setNotice(null)
    try {
      await action()
      listing.reload()
      setError(null)
      setNotice(successMessage)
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
    isSaving,
    error: error ?? listing.listError,
    notice,
    create: (values: CreateUserValues) =>
      mutate(
        () => userService.create(values),
        `Administrador ${values.name} creado`
      ),
    toggleActive: (user: ApiUser) =>
      mutate(
        () => userService.update(user.id, { is_active: !user.is_active }),
        user.is_active ? `${user.name} desactivado` : `${user.name} activado`
      ),
    resetPassword: (user: ApiUser, values: ResetPasswordValues) =>
      mutate(
        () => userService.update(user.id, { password: values.password }),
        `Contraseña de ${user.name} actualizada`
      ),
    remove: (user: ApiUser) =>
      mutate(() => userService.remove(user.id), `${user.name} eliminado`),
  }
}
