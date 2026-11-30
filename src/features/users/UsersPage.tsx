import { useState } from "react"
import { ChevronDown, KeyRound, Plus, Power, PowerOff, Search } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

import { ApiError, type Role } from "@/api/client"
import { useCreateUser, useSetPassword, useUpdateUser, useUsers } from "@/api/queries"
import type { components } from "@/api/schema"
import { Spinner } from "@/components/Spinner"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { ErrorBanner, Field, Select, TextInput } from "@/components/ui/field"
import { useAuth } from "@/features/auth/session"
import { formatDateTime } from "@/lib/format"
import { cn } from "@/lib/utils"

type AdminUser = components["schemas"]["AdminUser"]

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "The change could not be saved."
}

const ROLE_PILL: Record<Role, string> = {
  ADMIN:
    "border-[#222730] bg-[#222730] text-white dark:border-[#3A4350] dark:bg-[#232730] dark:text-[#F8FAFC]",
  AUDITOR:
    "border-blue-500/40 bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
  TECHNICIAN:
    "border-[#FF5500]/45 bg-[#FFF3EB] text-[#C2410C] dark:bg-[#FF5500]/10 dark:text-[#FF7A33]",
}

const ROLE_SELECT =
  "h-11 w-auto min-w-[7.5rem] cursor-pointer appearance-none rounded-full border py-0 pr-8 pl-3 font-mono text-[10px] font-medium tracking-[0.06em] uppercase outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 sm:h-8"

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

function CreateUserDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (username: string) => void }) {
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
      onSuccess: () => {
        onCreated(values.username)
        onClose()
      },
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
        <div className="panel-inset flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          <span className="tech-label">OPERATOR RECORD // NEW</span>
          <span className="readout text-[10px] tracking-[0.06em] text-muted-foreground">
            SEC-01
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Username" htmlFor="user-username" error={errors.username?.message}>
            <TextInput
              id="user-username"
              autoFocus
              autoComplete="off"
              className="font-mono"
              {...register("username")}
            />
          </Field>
          <Field label="Role" htmlFor="user-role" error={errors.role?.message}>
            <Select id="user-role" {...register("role")}>
              <option value="TECHNICIAN">Technician</option>
              <option value="AUDITOR">Auditor</option>
            </Select>
          </Field>
        </div>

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
            className="font-mono"
            {...register("password")}
          />
        </Field>

        <ErrorBanner message={banner} />

        <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? <Spinner /> : null}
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

function SetPasswordDialog({
  user,
  onDone,
  onClose,
}: {
  user: AdminUser
  onDone: (username: string) => void
  onClose: () => void
}) {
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
            return
          }
          onDone(user.username)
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
        <div className="panel-inset grid grid-cols-2 gap-3 px-3 py-2.5">
          <div>
            <p className="tech-label">Target</p>
            <p className="readout mt-1 text-xs font-medium text-foreground">
              {user.username}
            </p>
          </div>
          <div>
            <p className="tech-label">Sessions</p>
            <p className="readout mt-1 text-xs text-muted-strong">Revoked on save</p>
          </div>
        </div>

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
            className="font-mono"
            {...register("password")}
          />
        </Field>

        <ErrorBanner message={banner} />

        <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={setPassword.isPending}>
            {setPassword.isPending ? <Spinner /> : null}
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
  const [notice, setNotice] = useState<string | null>(null)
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
    setNotice(null)
    update.mutate(
      { id: user.id, changes: { role: next } },
      {
        onSuccess: () =>
          setNotice(`${user.username} is now ${next === "AUDITOR" ? "an auditor" : "a technician"}.`),
        onError: (cause) => setBanner(messageOf(cause)),
      },
    )
  }

  const toggleActive = (user: AdminUser) => {
    setBanner(null)
    setNotice(null)
    update.mutate(
      { id: user.id, changes: { is_active: !user.is_active } },
      {
        onSuccess: () =>
          setNotice(
            `${user.username} was ${user.is_active ? "deactivated; their sessions ended" : "reactivated"}.`,
          ),
        onError: (cause) => setBanner(messageOf(cause)),
      },
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="tech-label">ACCESS CONTROL // DIRECTORY</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">Users</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Create auditors and technicians, change a role, reset a password or remove access
            by deactivating the account.
          </p>
        </div>
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" aria-hidden="true" /> New user
        </Button>
      </div>

      <ErrorBanner message={banner} />
      <ErrorBanner message={users.error ? "The directory could not be loaded." : null} />

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[10px] border border-border bg-card px-3.5 py-2.5 text-sm text-foreground"
        >
          <span className="live-dot" aria-hidden="true" />
          {notice}
        </div>
      ) : null}

      <div className="panel overflow-x-auto">
        <div className="flex flex-col gap-2 border-b border-border px-3 py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:px-4">
          <form
            className="flex w-full min-w-0 items-center gap-1.5 sm:flex-1"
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
              className="h-11 min-w-0 flex-1 text-xs sm:h-9"
            />
            <Button type="submit" variant="outline" size="sm">
              <Search className="size-3.5" aria-hidden="true" /> Search
            </Button>
          </form>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <span className="relative inline-flex flex-1 sm:flex-initial">
              <select
                aria-label="Role filter"
                value={role}
                onChange={(event) => {
                  setRole(event.target.value as typeof role)
                  setPage(1)
                }}
                className="h-11 w-full cursor-pointer appearance-none rounded-[10px] border border-border bg-card py-0 pr-9 pl-3 font-mono text-xs text-foreground outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-9 sm:w-auto"
              >
                <option value="ALL">Every role</option>
                <option value="ADMIN">Admin</option>
                <option value="AUDITOR">Auditor</option>
                <option value="TECHNICIAN">Technician</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
            </span>

            <span className="relative inline-flex flex-1 sm:flex-initial">
              <select
                aria-label="Active filter"
                value={active}
                onChange={(event) => {
                  setActive(event.target.value as typeof active)
                  setPage(1)
                }}
                className="h-11 w-full cursor-pointer appearance-none rounded-[10px] border border-border bg-card py-0 pr-9 pl-3 font-mono text-xs text-foreground outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-9 sm:w-auto"
              >
                <option value="ALL">Every status</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>

        <div className="sm:overflow-x-auto">
          <table className="block w-full text-sm sm:table sm:min-w-[44rem]">
            <thead className="hidden bg-background-raised text-left sm:table-header-group">
              <tr className="border-b border-border">
                {["Operator", "Role", "Status", "Joined", "Actions"].map((heading) => (
                  <th
                    key={heading}
                    className={cn(
                      "tech-label font-semibold whitespace-nowrap px-4 py-2.5",
                      heading === "Joined" && "hidden lg:table-cell",
                      heading === "Actions" && "text-right",
                    )}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="block sm:table-row-group">
              {users.isPending ? (
                <tr className="block sm:table-row">
                  <td colSpan={5} className="block px-4 py-6 text-sm text-muted-foreground sm:table-cell">
                    <span className="live-dot mr-2 align-middle" aria-hidden="true" />
                    Reading the directory…
                  </td>
                </tr>
              ) : null}

              {users.data && users.data.results.length === 0 ? (
                <tr className="block sm:table-row">
                  <td colSpan={5} className="block px-4 py-6 text-sm text-muted-foreground sm:table-cell">
                    No users match these filters.
                  </td>
                </tr>
              ) : null}

              {users.data?.results.map((user) => {
                const self = user.id === me?.id
                const initials =
                  user.username.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() ||
                  "OP"
                return (
                  <tr
                    key={user.id}
                    className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border-subtle p-4 transition-colors hover:bg-background-raised sm:table-row sm:p-0"
                  >
                    <td className="col-span-2 px-0 py-0 sm:table-cell sm:px-4 sm:py-2.5">
                      <span className="flex items-center gap-2.5">
                        <span
                          className="hardware-badge size-8 shrink-0 rounded-full bg-background-raised text-[10px] font-semibold tracking-[0.04em] text-muted-strong"
                          aria-hidden="true"
                        >
                          {initials}
                        </span>
                        <span className="readout text-xs font-medium text-foreground">
                          {user.username}
                        </span>
                        {self ? (
                          <span className="chip h-5 border-border bg-background-raised px-1.5 text-[9px] text-muted-strong">
                            YOU
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td className="px-0 py-0 sm:table-cell sm:px-4 sm:py-2.5">
                      {user.role === "ADMIN" ? (
                        <span
                          className={cn(
                            "inline-flex h-8 items-center rounded-full border px-3 font-mono text-[10px] font-medium tracking-[0.06em] uppercase",
                            ROLE_PILL.ADMIN,
                          )}
                        >
                          ADMIN
                        </span>
                      ) : (
                        <span className="relative inline-flex">
                          <select
                            aria-label={`Role for ${user.username}`}
                            value={user.role}
                            onChange={(event) =>
                              changeRole(user, event.target.value as "AUDITOR" | "TECHNICIAN")
                            }
                            disabled={update.isPending}
                            className={cn(ROLE_SELECT, ROLE_PILL[user.role])}
                          >
                            <option value="AUDITOR">Auditor</option>
                            <option value="TECHNICIAN">Technician</option>
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </span>
                      )}
                    </td>
                    <td className="px-0 py-0 sm:table-cell sm:px-4 sm:py-2.5">
                      <span className="inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap text-foreground">
                        <span className="tech-label mr-1 inline sm:hidden">Status</span>
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            user.is_active ? "bg-free-border" : "bg-muted-foreground",
                          )}
                          aria-hidden="true"
                        />
                        {user.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="readout col-span-2 px-0 py-0 text-[11px] whitespace-nowrap text-muted-foreground sm:hidden lg:table-cell lg:px-4 lg:py-2.5">
                      <span className="tech-label mr-2 inline lg:hidden">Joined</span>
                      {formatDateTime(user.date_joined)}
                    </td>
                    <td className="col-span-2 px-0 py-0 sm:table-cell sm:px-4 sm:py-2.5">
                      <div className="flex flex-wrap justify-start gap-2 sm:justify-end">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => setPasswordTarget(user)}
                        >
                          <KeyRound className="size-3.5" aria-hidden="true" /> Password
                        </Button>
                        <Button
                          variant={self ? "outline" : user.is_active ? "danger" : "success"}
                          size="xs"
                          onClick={() => toggleActive(user)}
                          disabled={self || update.isPending}
                          className={cn(
                            self && "border-border text-muted-foreground opacity-45",
                          )}
                          title={
                            self ? "You cannot deactivate your own account" : undefined
                          }
                        >
                          {update.isPending && update.variables?.id === user.id ? (
                            <Spinner />
                          ) : user.is_active ? (
                            <PowerOff className="size-3.5" aria-hidden="true" />
                          ) : (
                            <Power className="size-3.5" aria-hidden="true" />
                          )}
                          {user.is_active ? "Deactivate" : "Activate"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3">
          <span className="readout text-[10px] tracking-[0.06em] text-muted-foreground">
            {users.data
              ? `${users.data.count} OPERATORS · PAGE ${users.data.page}/${users.data.total_pages}`
              : "LOADING…"}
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
      </div>

      {createOpen ? (
        <CreateUserDialog
          onClose={() => setCreateOpen(false)}
          onCreated={(username) => setNotice(`${username} was created.`)}
        />
      ) : null}
      {passwordTarget ? (
        <SetPasswordDialog
          user={passwordTarget}
          onDone={(username) => {
            setPasswordTarget(null)
            setNotice(`Password updated for ${username}.`)
          }}
          onClose={() => setPasswordTarget(null)}
        />
      ) : null}
    </div>
  )
}
