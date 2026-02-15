const API_BASE = "/api"

function getToken(): string | null {
  return localStorage.getItem("token")
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}))
  console.log("API Response:", response.status, data)
  if (!response.ok) {
    const errorMessage = (data as { message?: string; error?: string }).message ?? 
                         (data as { message?: string; error?: string }).error ?? 
                         `Request failed: ${response.status}`
    throw new Error(errorMessage)
  }
  return data as T
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken()
  
  // Don't set Content-Type for FormData (browser handles it with boundary)
  const shouldSetContentType = !(options.body instanceof FormData)
  
  const headers: HeadersInit = shouldSetContentType ? {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  } : {
    ...(options.headers as Record<string, string>),
  }
  
  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`
  }
  
  const url = `${API_BASE}${path}`
  console.log("API Request:", url, options.method || "GET", "FormData:", options.body instanceof FormData)
  
  const response = await fetch(url, {
    ...options,
    headers,
  })
  return handleResponse<T>(response)
}
