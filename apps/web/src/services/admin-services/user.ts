import { apiClient } from "@/lib/api/client"
import { ensureOk, unwrap } from "@/lib/api/result"
import type {
  ApiCreateUserRequest,
  ApiUpdateUserRequest,
} from "@/lib/api/types"

import type { UserSort, Role, components } from "@/lib/api/schema"
export type UserFilters = {
  q?: string
  role?: Role
  is_active?: boolean
  sort?: UserSort
  descending?: boolean
}
export type UserPage = components["schemas"]["PageResponse_UserResponse_"]

function userPath(userId: string) {
  return { params: { path: { user_id: userId } } }
}

export const userService = {
  async list(page: number, size: number, filters: UserFilters = {}) {
    return unwrap(
      await apiClient.GET("/users", {
        params: { query: { page, size, ...filters } },
      })
    )
  },
  async create(body: ApiCreateUserRequest) {
    return unwrap(await apiClient.POST("/users", { body }))
  },
  async update(userId: string, body: ApiUpdateUserRequest) {
    return unwrap(
      await apiClient.PATCH("/users/{user_id}", { ...userPath(userId), body })
    )
  },
  async remove(userId: string) {
    ensureOk(await apiClient.DELETE("/users/{user_id}", userPath(userId)))
  },
}
