import type { User } from "./auth"

export interface Vault {
  id: string
  name: string
  description: string
  owner: {
    name: string
    email: string
  }
  created_at: string
  updated_at?: string
  user_role?: string
}

export interface CreateVaultDTO {
  title: string
  description?: string
}

export interface UpdateVaultDTO {
  title?: string
  description?: string
}

export interface VaultListResponse {
  data: Vault[]
}

export interface VaultResponse {
  data: Vault
}
