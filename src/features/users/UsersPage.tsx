import { useState } from "react"
import { KeyRound, Plus, Power, PowerOff, Search } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

import { ApiError, type Role } from "@/api/client"
import { useCreateUser, useSetPassword, useUpdateUser, useUsers } from "@/api/queries"
import type { components } from "@/api/schema"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { ErrorBanner, Field, Select, TextInput } from "@/components/ui/field"
import { useAuth } from "@/features/auth/AuthProvider"
import { formatDateTime } from "@/lib/format"

type AdminUser = components["schemas"]["AdminUser"]

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "The change could not be saved."
}

const createSchema = z.object({
  username: z
    .string()
    .regex(
      /^[A-Za-z0-9._-]{3,64}$/,
      "3-64 characters: letters, digits, dot, dash, underscore",
    ),
  password: z.string().min(12, "At least 12 characters").max(128, "At most 128 characters"),
  role: z.enum(["AUDITOR", "TECHNICIAN"]),
})

type CreateValues = z.infer<typeof createSchema>

function CreateUserDialog({ onClose }: { onClose: () => void }) {
  const create = useCreateUser()
  const [banner, setBanner] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { username: "", password: "", role: "TECHNICIAN" },
  })

  const onSubmit = handleSubmit((values) => {
    setBanner(null)
    create.mutate(values, {
      onSuccess: onClose,
      onError: (cause) => {
        if (cause instanceof ApiError) {
          if (cause.fields) {
            for (const field of ["username", "password", "role"] as const) {
              const message = cause.fields[field]
              if (message) {
                setError(field, { message })
              }
            }
          }
          setBanner(cause.message)
          return
        }
        setBanner("The account could not be created.")
      },
    })
  })

  return (
    <Dialog
      open
      onClose={onClose}
      title="Create a user"
      description="Auditors read the dashboard and inventory; technicians operate the map. Admin accounts are not created through the API."
    >
      <form className="space-y-4" onSubmit={onSubmit}>
        <Field label="Username" htmlFor="user-username" error={errors.username?.message}>
          <TextInput id="user-username" autoFocus autoComplete="off" {...register("username")} />
        </Field>
        <Field
          label="Password"
          htmlFor="user-password"
          error={errors.password?.message}
          hint="12-128 characters, spaces allowed"
        >
          <TextInput
            id="user-password"
            type="password"
            autoComplete="new-password"
            {...register("password")}
          />
        </Field>
        <Field label="Role" htmlFor="user-role" error={errors.role?.message}>
          <Select id="user-role" {...register("role")}>
            <option value="TECHNICIAN">Technician</option>
            <option value="AUDITOR">Auditor</option>
          </Select>
        </Field>

        <ErrorBanner message={banner} />

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? "Creating…" : "Create user"}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

const passwordSchema = z.object({
  password: z.string().min(12, "At least 12 characters").max(128, "At most 128 characters"),
})

type PasswordValues = z.infer<typeof passwordSchema>

function SetPasswordDialog({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const { user: me, logout } = useAuth()
  const setPassword = useSetPassword()
  const [banner, setBanner] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: "" },
  })

  const onSubmit = handleSubmit((values) => {
    setBanner(null)
    setPassword.mutate(
      { id: user.id, password: values.password },
      {
        onSuccess: async () => {
          const self = me?.id === user.id
          onClose()
          if (self) {
            // The API just revoked the token used for this call.
            await logout()
          }
        },
        onError: (cause) => {
          if (cause instanceof ApiError) {
            if (cause.fields?.password) {
              setError("password", { message: cause.fields.password })
            }
            setBanner(cause.message)
            return
          }
          setBanner("The password could not be changed.")
        },
      },
    )
  })

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Set a password for ${user.username}`}
      description="Every session this user holds is revoked immediately."
    >
      <form className="space-y-4" onSubmit={onSubmit}>
        <Field
          label="New password"
          htmlFor="set-password"
          error={errors.password?.message}
          hint="12-128 characters, spaces allowed"
        >
          <TextInput
            id="set-password"
            type="password"
            autoComplete="new-password"
            autoFocus
            {...register("password")}
          />
        </Field>

        <ErrorBanner message={banner} />

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={setPassword.isPending}>
            {setPassword.isPending ? "Saving…" : "Set password"}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

export function UsersPage() {
  const { user: me } = useAuth()
  const update = useUpdateUser()
  const [banner, setBanner] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [passwordTarget, setPasswordTarget] = useState<AdminUser | null>(null)

  const [search, setSearch] = useState("")
  const [submitted, setSubmitted] = useState("")
  const [role, setRole] = useState<"ALL" | Role>("ALL")
  const [active, setActive] = useState<"ALL" | "true" | "false">("ALL")
  const [page, setPage] = useState(1)

  const users = useUsers({
    search: submitted,
    role,
    is_active: active,
    page,
    page_size: 25,
  })

  const changeRole = (user: AdminUser, next: "AUDITOR" | "TECHNICIAN") => {
    setBanner(null)
    update.mutate(
      { id: user.id, changes: { role: next } },
      { onError: (cause) => setBanner(messageOf(cause)) },
    )
  }

  const toggleActive = (user: AdminUser) => {
    setBanner(null)
    update.mutate(
      { id: user.id, changes: { is_active: !user.is_active } },
      { onError: (cause) => setBanner(messageOf(cause)) },
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Users</h1>
          <p className="text-sm text-muted-foreground">
            Create auditors and technicians, change a role, reset a password or remove access
            by deactivating the account.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" /> New user
        </Button>
      </div>

      <ErrorBanner message={banner} />

      <div className="flex flex-wrap items-center gap-2">
        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            setSubmitted(search.trim())
            setPage(1)
          }}
        >
          <TextInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search usernames"
            aria-label="Search users"
            className="h-8 w-48 sm:w-64"
          />
          <Button type="submit" variant="outline" size="sm">
            <Search className="size-4" /> Search
          </Button>
        </form>

        <Select
          aria-label="Role filter"
          value={role}
          onChange={(event) => {
            setRole(event.target.value as typeof role)
            setPage(1)
          }}
          className="h-8 w-auto"
        >
          <option value="ALL">Every role</option>
          <option value="ADMIN">Admin</option>
          <option value="AUDITOR">Auditor</option>
          <option value="TECHNICIAN">Technician</option>
        </Select>

        <Select
          aria-label="Active filter"
          value={active}
          onChange={(event) => {
            setActive(event.target.value as typeof active)
            setPage(1)
          }}
          className="h-8 w-auto"
        >
          <option value="ALL">Every status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[44rem] text-sm">
          <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Username</th>
              <th className="px-3 py-2 font-medium">Role</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Joined</th>
              <th className="px-3 py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.data?.results.map((user) => {
              const self = user.id === me?.id
              return (
                <tr key={user.id} className="border-t border-border">
                  <td className="px-3 py-2 font-medium">
                    {user.username}
                    {self ? (
                      <span className="ml-2 rounded-full border border-border px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">
                        you
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2">
                    {user.role === "ADMIN" ? (
                      <span className="text-xs font-medium">ADMIN</span>
                    ) : (
                      <Select
                        aria-label={`Role for ${user.username}`}
                        value={user.role}
                        onChange={(event) =>
                          changeRole(user, event.target.value as "AUDITOR" | "TECHNICIAN")
                        }
                        disabled={update.isPending}
                        className="h-8 w-auto"
                      >
                        <option value="AUDITOR">Auditor</option>
                        <option value="TECHNICIAN">Technician</option>
                      </Select>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={
                        user.is_active
                          ? "rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-900"
                          : "rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                      }
                    >
                      {user.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {formatDateTime(user.date_joined)}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPasswordTarget(user)}
                      >
                        <KeyRound className="size-3.5" /> Password
                      </Button>
                      <Button
                        variant={user.is_active ? "destructive" : "secondary"}
                        size="sm"
                        onClick={() => toggleActive(user)}
                        disabled={self || update.isPending}
                        title={self ? "You cannot deactivate your own account" : undefined}
                      >
                        {user.is_active ? (
                          <>
                            <PowerOff className="size-3.5" /> Deactivate
                          </>
                        ) : (
                          <>
                            <Power className="size-3.5" /> Activate
                          </>
                        )}
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {users.data && users.data.results.length === 0 ? (
        <p className="text-sm text-muted-foreground">No users match these filters.</p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {users.data
            ? `${users.data.count} users · page ${users.data.page} of ${users.data.total_pages}`
            : "Loading…"}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!users.data || users.data.page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!users.data || users.data.page >= users.data.total_pages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      {createOpen ? <CreateUserDialog onClose={() => setCreateOpen(false)} /> : null}
      {passwordTarget ? (
        <SetPasswordDialog user={passwordTarget} onClose={() => setPasswordTarget(null)} />
      ) : null}
    </div>
  )
}
