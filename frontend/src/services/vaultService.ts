import { apiFetch } from "./api"
import type {
  CreateVaultDTO,
  UpdateVaultDTO,
  VaultListResponse,
  VaultResponse,
} from "../types/vault"

export const getAll = (): Promise<VaultListResponse> =>
  apiFetch<VaultListResponse>("/vaults")

export const getById = (id: string): Promise<VaultResponse> =>
  apiFetch<VaultResponse>(`/vaults/${id}`)

export const create = (dto: CreateVaultDTO): Promise<VaultResponse> =>
  apiFetch<VaultResponse>("/vaults", {
    method: "POST",
    body: JSON.stringify(dto),
  })

export const update = (
  id: string,
  dto: UpdateVaultDTO
): Promise<VaultResponse> =>
  apiFetch<VaultResponse>(`/vaults/${id}`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  })

export const remove = (id: string): Promise<void> =>
  apiFetch<void>(`/vaults/${id}`, { method: "DELETE" })

export const getMembers = (vaultId: string): Promise<any> =>
  apiFetch<any>(`/vaults/${vaultId}/members`)

export const addMember = (vaultId: string, email: string, role: string): Promise<any> =>
  apiFetch<any>(`/vaults/${vaultId}/members`, {
    method: "POST",
    body: JSON.stringify({ userEmail: email, role }),
  })
