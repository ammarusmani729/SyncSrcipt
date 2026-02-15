import { apiFetch } from "./api"
import type {
  Paper,
  PaperListResponse,
  PaperResponse,
  Annotation,
  AnnotationListResponse,
  AnnotationResponse,
  CreateAnnotationDTO,
  UpdateAnnotationDTO,
  Citation,
  CitationListResponse
} from "../types/paper"

export const getPapersInVault = (vaultId: string): Promise<PaperListResponse> =>
  apiFetch<PaperListResponse>(`/vaults/${vaultId}/papers`)

export const getPaperById = (vaultId: string, paperId: string): Promise<PaperResponse> =>
  apiFetch<PaperResponse>(`/vaults/${vaultId}/papers/${paperId}`)

export const downloadPaper = (vaultId: string, paperId: string): string =>
  `/api/vaults/${vaultId}/papers/${paperId}/download`

export const updatePaper = (
  vaultId: string,
  paperId: string,
  data: Partial<Paper>
): Promise<PaperResponse> =>
  apiFetch<PaperResponse>(`/vaults/${vaultId}/papers/${paperId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  })

export const deletePaper = (vaultId: string, paperId: string): Promise<void> =>
  apiFetch<void>(`/vaults/${vaultId}/papers/${paperId}`, { method: "DELETE" })

export const uploadPaper = (vaultId: string, file: File): Promise<PaperResponse> => {
  const formData = new FormData()
  formData.append("pdf", file)

  return apiFetch<PaperResponse>(`/vaults/${vaultId}/upload`, {
    method: "POST",
    body: formData,
    headers: {}, // Let browser set Content-Type for FormData
  })
}

// Annotation services
export const getAnnotations = (
  vaultId: string,
  paperId: string
): Promise<AnnotationListResponse> =>
  apiFetch<AnnotationListResponse>(`/vaults/${vaultId}/papers/${paperId}/annotations`)

export const createAnnotation = (
  vaultId: string,
  paperId: string,
  annotation: CreateAnnotationDTO
): Promise<AnnotationResponse> =>
  apiFetch<AnnotationResponse>(`/vaults/${vaultId}/papers/${paperId}/annotations`, {
    method: "POST",
    body: JSON.stringify(annotation),
  })

export const updateAnnotation = (
  vaultId: string,
  paperId: string,
  annotationId: string,
  annotation: UpdateAnnotationDTO
): Promise<AnnotationResponse> =>
  apiFetch<AnnotationResponse>(`/vaults/${vaultId}/papers/${paperId}/annotations/${annotationId}`, {
    method: "PATCH",
    body: JSON.stringify(annotation),
  })

export const deleteAnnotation = (
  vaultId: string,
  paperId: string,
  annotationId: string
): Promise<void> =>
  apiFetch<void>(`/vaults/${vaultId}/papers/${paperId}/annotations/${annotationId}`, {
    method: "DELETE",
  })

// Citation services
export const getCitations = (
  vaultId: string,
  paperId: string
): Promise<CitationListResponse> =>
  apiFetch<CitationListResponse>(`/vaults/${vaultId}/papers/${paperId}/citations`)

export const generateCitations = (
  vaultId: string,
  paperId: string
): Promise<CitationListResponse> =>
  apiFetch<CitationListResponse>(`/vaults/${vaultId}/papers/${paperId}/citations`, {
    method: "POST",
  })
