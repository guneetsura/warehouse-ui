import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { QueryClient } from "@tanstack/react-query"

import {
  ApiError,
  api,
  apiErrorFrom,
  clearMapCache,
  expireSession,
  fetchMap,
  unwrap,
  type Cell,
  type LoadBody,
  type MapResponse,
  type MutationResponse,
  type Role,
  type UnloadBody,
} from "./client"
import type { components, paths } from "./schema"

type InventoryQuery = NonNullable<
  paths["/api/v1/pallets/"]["get"]["parameters"]["query"]
>
type UsersQuery = NonNullable<paths["/api/v1/users/"]["get"]["parameters"]["query"]>

export type InventoryParams = {
  search: string
  status: "STORED" | "UNLOADED" | "ALL"
  ordering: NonNullable<InventoryQuery["ordering"]>
  page: number
  page_size: number
}

export type UsersParams = {
  search: string
  role: "ALL" | Role
  is_active: "ALL" | "true" | "false"
  page: number
  page_size: number
}

export const keys = {
  map: ["map"] as const,
  summary: ["summary"] as const,
  history: ["history"] as const,
  inventory: (params: InventoryParams) => ["inventory", params] as const,
  shuttle: ["shuttle"] as const,
  users: (params: UsersParams) => ["users", params] as const,
}

export function useMap() {
  return useQuery({
    queryKey: keys.map,
    queryFn: fetchMap,
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: 1000,
  })
}

export function useSummary() {
  return useQuery({
    queryKey: keys.summary,
    queryFn: () => unwrap(api.GET("/api/v1/dashboard/summary/")),
    staleTime: 10_000,
  })
}

export function useHistory() {
  return useQuery({
    queryKey: keys.history,
    queryFn: () => unwrap(api.GET("/api/v1/dashboard/occupancy-history/")),
    staleTime: 60_000,
  })
}

export function useInventory(params: InventoryParams) {
  return useQuery({
    queryKey: keys.inventory(params),
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/pallets/", {
          params: { query: { ...params } },
        }),
      ),
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  })
}

export function useShuttle() {
  return useQuery({
    queryKey: keys.shuttle,
    queryFn: () => unwrap(api.GET("/api/v1/shuttle/")),
    staleTime: 15_000,
  })
}

export function useUsers(params: UsersParams) {
  const query: {
    search?: string
    role?: Role
    is_active?: boolean
    ordering: NonNullable<UsersQuery["ordering"]>
    page: number
    page_size: number
  } = { ordering: "username", page: params.page, page_size: params.page_size }

  if (params.search) {
    query.search = params.search
  }
  if (params.role !== "ALL") {
    query.role = params.role
  }
  if (params.is_active !== "ALL") {
    query.is_active = params.is_active === "true"
  }

  return useQuery({
    queryKey: keys.users(params),
    queryFn: () =>
      unwrap(api.GET("/api/v1/users/", { params: { query } })),
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  })
}

function writeMutation(queryClient: QueryClient, result: MutationResponse) {
  // The returned cell is authoritative for that location; the revision changes,
  // so the ETag cache must not be trusted until a fresh full read.
  clearMapCache()
  queryClient.setQueryData<MapResponse>(keys.map, (current) =>
    current
      ? {
          ...current,
          revision: result.revision,
          cells: current.cells.map((cell) =>
            cell.code === result.cell.code ? result.cell : cell,
          ),
        }
      : current,
  )
  void queryClient.invalidateQueries({ queryKey: keys.summary })
  void queryClient.invalidateQueries({ queryKey: keys.history })
  void queryClient.invalidateQueries({ queryKey: ["inventory"] })
}

export function useLoadPallet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: LoadBody) =>
      unwrap(api.POST("/api/v1/operations/load/", { body })),
    retry: 0,
    onSuccess: (result) => writeMutation(queryClient, result),
  })
}

export function useUnloadPallet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UnloadBody) =>
      unwrap(api.POST("/api/v1/operations/unload/", { body })),
    retry: 0,
    onSuccess: (result) => writeMutation(queryClient, result),
    onError: (error) => {
      // Someone else changed this cell since the screen was drawn. Drop the
      // ETag and refetch so the next view cannot repeat the stale action.
      if (error instanceof ApiError && error.code === "STALE_PALLET") {
        clearMapCache()
        void queryClient.invalidateQueries({ queryKey: keys.map })
      }
    },
  })
}

export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: components["schemas"]["UserCreateRequestRequest"]) =>
      unwrap(api.POST("/api/v1/users/", { body })),
    retry: 0,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  })
}

export function useUpdateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      id: number
      changes: components["schemas"]["PatchedUserUpdateRequestRequest"]
    }) =>
      unwrap(
        api.PATCH("/api/v1/users/{id}/", {
          params: { path: { id: input.id } },
          body: input.changes,
        }),
      ),
    retry: 0,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  })
}

export function useSetPassword() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { id: number; password: string }) => {
      // 204 No Content, so this stays outside unwrap: there is no body to
      // return, but a 401 must still end the session like every other call.
      const result = await api.POST("/api/v1/users/{id}/set-password/", {
        params: { path: { id: input.id } },
        body: { password: input.password },
      })
      if (result.error !== undefined) {
        if (result.response.status === 401) {
          expireSession()
        }
        throw apiErrorFrom(result.response.status, result.error)
      }
      if (!result.response.ok) {
        throw new ApiError(result.response.status, {
          code: "UNEXPECTED",
          message: "Unexpected response from the server.",
        })
      }
      return result.response
    },
    retry: 0,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  })
}

export function cellFromMap(data: MapResponse | undefined, code: string): Cell | undefined {
  return data?.cells.find((cell) => cell.code === code)
}
