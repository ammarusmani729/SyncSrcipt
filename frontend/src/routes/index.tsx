import { Routes, Route, Navigate } from "react-router-dom"
import { ProtectedRoute } from "../components/ProtectedRoute"
import { Layout } from "../components/Layout"
import Login from "../Pages/Login"
import Register from "../Pages/Register"
import Dashboard from "../Pages/Dashboard"
import VaultPage from "../Pages/Vault"
import PaperVaultPage from "../Pages/PaperVault"

export const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route
      element={
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      }
    >
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/vault/:id" element={<VaultPage />} />
      <Route path="/vault/:id/papers" element={<PaperVaultPage />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
)
