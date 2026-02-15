import type { User } from "./auth"

export interface Paper {
  id: string
  title: string
  authors?: string
  publication_year?: number
  journal?: string
  doi?: string
  abstract?: string
  file_name: string
  file_size: number
  uploaded_at: string
  metadata?: any
  uploaded_by?: User
}

export interface PaperListResponse {
  data: Paper[]
}

export interface PaperResponse {
  data: Paper
}

export interface Annotation {
  id: string
  page_number: number
  x_position?: number
  y_position?: number
  width?: number
  height?: number
  annotation_text: string
  annotation_type: 'note' | 'highlight' | 'comment'
  created_at: string
  updated_at?: string
  user: User
}

export interface AnnotationListResponse {
  data: Annotation[]
}

export interface AnnotationResponse {
  data: Annotation
}

export interface CreateAnnotationDTO {
  page_number: number
  x_position?: number
  y_position?: number
  width?: number
  height?: number
  annotation_text: string
  annotation_type?: 'note' | 'highlight' | 'comment'
}

export interface UpdateAnnotationDTO {
  annotation_text?: string
  annotation_type?: 'note' | 'highlight' | 'comment'
}

export interface Citation {
  citation_type: 'APA' | 'MLA' | 'IEEE'
  citation_text: string
}

export interface CitationListResponse {
  data: Citation[]
}
