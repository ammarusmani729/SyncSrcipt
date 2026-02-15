import { apiFetch } from "./api"
import type { AuthResponse } from "../types/auth"
import type { LoginDTO, RegisterDTO } from "../types/auth"

export const login = (dto: LoginDTO): Promise<AuthResponse> =>
  apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(dto),
  })

export const register = (dto: RegisterDTO): Promise<AuthResponse> =>
  apiFetch<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(dto),
  })

const TOKEN_KEY = "token"
const USER_KEY = "user"

export const logout = (): void => {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export const saveAuth = (authResponse: AuthResponse): void => {
  localStorage.setItem(TOKEN_KEY, authResponse.data.token)
  localStorage.setItem(USER_KEY, JSON.stringify(authResponse.data.user))
}

export const getToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY)
}

export const getUser = (): any | null => {
  const userStr = localStorage.getItem(USER_KEY)
  return userStr ? JSON.parse(userStr) : null
}

export const isAuthenticated = (): boolean => {
  return !!getToken()
}
