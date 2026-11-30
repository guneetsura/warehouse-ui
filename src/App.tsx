import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import { Layout } from "@/app/Layout"
import { RequireAuth, RequireRole } from "@/app/guards"
import { AuthProvider } from "@/features/auth/AuthProvider"
import { LoginPage } from "@/features/auth/LoginPage"
import { DashboardPage } from "@/features/dashboard/DashboardPage"
import { MapPage } from "@/features/map/MapPage"
import { ShuttlePage } from "@/features/shuttle/ShuttlePage"
import { UsersPage } from "@/features/users/UsersPage"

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
