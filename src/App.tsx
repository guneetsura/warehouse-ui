import { lazy } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import { Layout } from "@/app/Layout"
import { RequireAuth, RequireRole } from "@/app/guards"
import { AuthProvider } from "@/features/auth/AuthProvider"
import { LoginPage } from "@/features/auth/LoginPage"

// Route-level splits keep Recharts and the admin screens out of the first load.
const MapPage = lazy(() =>
  import("@/features/map/MapPage").then((module) => ({ default: module.MapPage })),
)
const ShuttlePage = lazy(() =>
  import("@/features/shuttle/ShuttlePage").then((module) => ({ default: module.ShuttlePage })),
)
const DashboardPage = lazy(() =>
  import("@/features/dashboard/DashboardPage").then((module) => ({
    default: module.DashboardPage,
  })),
)
const UsersPage = lazy(() =>
  import("@/features/users/UsersPage").then((module) => ({ default: module.UsersPage })),
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route element={<RequireAuth />}>
              <Route element={<Layout />}>
                <Route index element={<MapPage />} />
                <Route path="shuttle" element={<ShuttlePage />} />

                <Route element={<RequireRole roles={["ADMIN", "AUDITOR"]} />}>
                  <Route path="dashboard" element={<DashboardPage />} />
                </Route>

                <Route element={<RequireRole roles={["ADMIN"]} />}>
                  <Route path="users" element={<UsersPage />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
