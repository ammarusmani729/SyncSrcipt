import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import * as vaultService from "../services/vaultService"
import * as paperService from "../services/paperService"
import type { Paper, Annotation, Citation } from "../types/paper"
import { Button } from "../components/Button"
import { Card, CardHeader } from "../components/Card"
import { Modal } from "../components/Modal"

const PaperVaultPage = () => {
  const { id } = useParams<{ id: string }>()
  
  const [vault, setVault] = useState<any>(null)
  const [papers, setPapers] = useState<Paper[]>([])
  const [selectedPaper, setSelectedPaper] = useState<Paper | null>(null)
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const [citations, setCitations] = useState<Citation[]>([])
  
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showPaperModal, setShowPaperModal] = useState(false)
  const [showCitationModal, setShowCitationModal] = useState(false)
  const [showAnnotationModal, setShowAnnotationModal] = useState(false)
  const [newAnnotation, setNewAnnotation] = useState({
    page_number: 1,
    annotation_text: "",
    annotation_type: "note" as const
  })
  const [annotationMode, setAnnotationMode] = useState(false)
  const [selectedPage, setSelectedPage] = useState(1)
  
  // Check if user can edit (owner or contributor)
  const canEdit = vault?.user_role === 'owner' || vault?.user_role === 'contributor'
  
  // Check if user can annotate (owner, contributor, or viewer)
  const canAnnotate = vault?.user_role === 'owner' || vault?.user_role === 'contributor' || vault?.user_role === 'viewer'

  useEffect(() => {
    const loadData = async () => {
      if (!id) return
      
      try {
        // Load vault info
        const vaultRes = await vaultService.getById(id)
        setVault(vaultRes.data)
        
        // Load all papers in vault
        const papersRes = await paperService.getPapersInVault(id)
        setPapers(papersRes.data)
        
        // If there are papers, select the first one by default
        if (papersRes.data.length > 0 && !selectedPaper) {
          const firstPaper = papersRes.data[0]
          setSelectedPaper(firstPaper)
          
          // Load annotations for the selected paper
          const annotationsRes = await paperService.getAnnotations(id, firstPaper.id)
          setAnnotations(annotationsRes.data)
        }
        
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load vault")
      } finally {
        setIsLoading(false)
      }
    }
    
    loadData()
  }, [id])

  // Load annotations when selected paper changes
  useEffect(() => {
    if (selectedPaper && id) {
      const loadAnnotations = async () => {
        try {
          const annotationsRes = await paperService.getAnnotations(id, selectedPaper.id)
          setAnnotations(annotationsRes.data)
        } catch (err) {
          console.error('Failed to load annotations:', err)
        }
      }
      loadAnnotations()
    }
  }, [selectedPaper?.id, id])

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !id) return
    
    if (file.type !== "application/pdf") {
      setUploadError("Only PDF files are allowed")
      return
    }
    
    setIsUploading(true)
    setUploadError(null)
    
    try {
      await paperService.uploadPaper(id, file)
      setShowUploadModal(false)
      
      // Reload papers to show the newly uploaded one
      const papersRes = await paperService.getPapersInVault(id)
      setPapers(papersRes.data)
      
      // Auto-select the newly uploaded paper
      if (papersRes.data.length > 0) {
        const newPaper = papersRes.data[0]
        setSelectedPaper(newPaper)
        
        // Load annotations for the new paper
        const annotationsRes = await paperService.getAnnotations(id, newPaper.id)
        setAnnotations(annotationsRes.data)
      }
      
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed")
    } finally {
      setIsUploading(false)
    }
  }

  const loadPaperDetails = async (paper: Paper) => {
    if (!id) return
    
    try {
      // Load annotations
      const annotationsRes = await paperService.getAnnotations(id, paper.id)
      setAnnotations(annotationsRes.data)
      
      // Load citations
      const citationsRes = await paperService.getCitations(id, paper.id)
      setCitations(citationsRes.data)
      
      setSelectedPaper(paper)
      setShowPaperModal(true)
      
    } catch (err) {
      console.error("Failed to load paper details:", err)
    }
  }

  const generateCitations = async () => {
    if (!selectedPaper || !id) return
    
    try {
      const res = await paperService.generateCitations(id, selectedPaper.id)
      setCitations(res.data)
      setShowCitationModal(true)
      
    } catch (err) {
      console.error("Failed to generate citations:", err)
    }
  }

  const downloadPaper = async () => {
    if (!selectedPaper || !id) return
    
    try {
      const response = await fetch(`/api/vaults/${id}/papers/${selectedPaper.id}/download`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      })
      
      if (!response.ok) {
        throw new Error('Download failed')
      }
      
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = selectedPaper.file_name
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error('Download error:', error)
    }
  }

  const getPaperUrl = () => {
    if (!selectedPaper || !id) return null
    const token = localStorage.getItem('token')
    return token ? `/api/vaults/${id}/papers/${selectedPaper.id}/download?token=${token}` : null
  }

  const handleCreateAnnotation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPaper || !id) return
    
    try {
      const res = await paperService.createAnnotation(id, selectedPaper.id, newAnnotation)
      setAnnotations(prev => [res.data, ...prev])
      setNewAnnotation({
        page_number: selectedPage,
        annotation_text: "",
        annotation_type: "note"
      })
      setShowAnnotationModal(false)
    } catch (error) {
      console.error('Failed to create annotation:', error)
    }
  }

  const handlePdfClick = (e: React.MouseEvent) => {
    if (!annotationMode) return
    
    setNewAnnotation(prev => ({
      ...prev,
      page_number: selectedPage,
      annotation_text: prev.annotation_text || `Annotation at page ${selectedPage}`
    }))
    setShowAnnotationModal(true)
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <p className="text-gray-500">Loading...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 p-4 text-red-600 dark:bg-red-900/20 dark:text-red-400">
        {error}
      </div>
    )
  }

  return (
    <>
      <Card>
        <CardHeader
          title={vault?.name || "Vault"}
          action={
            canEdit && (
              <Button onClick={() => setShowUploadModal(true)}>
                Upload PDF
              </Button>
            )
          }
        />
        
        {/* Papers List */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-4">Papers ({papers.length})</h2>
          {papers.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No papers uploaded yet. {canEdit && "Upload your first PDF to get started!"}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {papers.map((paper) => (
                <div
                  key={paper.id}
                  onClick={() => setSelectedPaper(paper)}
                  className={`border rounded-lg p-4 cursor-pointer transition-all hover:shadow-md ${
                    selectedPaper?.id === paper.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2">
                    {paper.title}
                  </h3>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    <p>Uploaded: {new Date(paper.uploaded_at).toLocaleDateString()}</p>
                    <p>Size: {(paper.file_size / 1024).toFixed(1)} KB</p>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button
                      variant="secondary"
                      onClick={(e) => {
                        e.stopPropagation()
                        loadPaperDetails(paper)
                      }}
                    >
                      View & Annotate
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={(e) => {
                        e.stopPropagation()
                        downloadPaper()
                      }}
                    >
                      Download
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Upload Modal */}
      <Modal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        title="Upload PDF"
      >
        <form onSubmit={handleFileUpload} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select PDF File
            </label>
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileUpload}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-3 file:rounded-md file:border-gray-300"
              disabled={isUploading}
            />
          </div>
        </form>
        
        {uploadError && (
          <div className="rounded-lg bg-red-50 p-3 text-red-600 dark:bg-red-900/20 dark:text-red-400">
            {uploadError}
          </div>
        )}
        
        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            onClick={() => setShowUploadModal(false)}
            disabled={isUploading}
          >
            Cancel
          </Button>
        </div>
      </Modal>

      {/* Paper Details Modal */}
      <Modal
        isOpen={showPaperModal}
        onClose={() => setShowPaperModal(false)}
        title={selectedPaper?.title || ""}
      >
        {selectedPaper && (
          <div className="space-y-6">
            {/* PDF Reader */}
            <div className="border rounded-lg overflow-hidden">
              <div className="bg-gray-50 px-4 py-2 border-b flex items-center justify-between">
                <h3 className="font-medium text-gray-900 dark:text-gray-100">
                  {selectedPaper.title}
                </h3>
                <div className="flex items-center gap-2">
                  {canAnnotate && (
                  <Button
                    variant={annotationMode ? "primary" : "secondary"}
                    onClick={() => setAnnotationMode(!annotationMode)}
                  >
                    {annotationMode ? "Exit Annotation Mode" : "Add Annotation"}
                  </Button>
                  )}
                  <div className="flex items-center gap-1">
                    <Button
                      variant="secondary"
                      onClick={() => setSelectedPage(Math.max(1, selectedPage - 1))}
                      disabled={selectedPage <= 1}
                    >
                      ←
                    </Button>
                    <span className="px-2 py-1 text-sm">Page {selectedPage}</span>
                    <Button
                      variant="secondary"
                      onClick={() => setSelectedPage(selectedPage + 1)}
                    >
                      →
                    </Button>
                  </div>
                </div>
              </div>
              <div className="relative h-[800px] bg-gray-100">
                {getPaperUrl() && (
                  <div className="relative w-full h-full">
                    <iframe
                      src={getPaperUrl() || ''}
                      className="w-full h-full border-0"
                      title={selectedPaper.title || ''}
                    />
                    {/* Annotation Overlay */}
                    {annotationMode && (
                      <div 
                        className="absolute inset-0 cursor-crosshair"
                        onClick={handlePdfClick}
                        style={{ backgroundColor: 'rgba(255, 255, 0, 0.1)' }}
                      >
                        <div className="absolute top-2 left-2 bg-yellow-500 text-white px-2 py-1 rounded text-xs">
                          Click to add annotation on page {selectedPage}
                        </div>
                      </div>
                    )}
                    
                    {/* Existing Annotations Overlay */}
                    {!annotationMode && annotations
                      .filter(a => a.page_number === selectedPage)
                      .map((annotation, index) => (
                        <div
                          key={annotation.id}
                          className="absolute bg-yellow-200 border border-yellow-400 rounded p-2 text-xs max-w-xs cursor-pointer hover:bg-yellow-300"
                          style={{
                            top: '20%',
                            left: '10%',
                            transform: `translateY(${index * 30}px)`
                          }}
                          title={`${annotation.user.name}: ${annotation.annotation_text}`}
                        >
                          <div className="font-medium">{annotation.annotation_type}</div>
                          <div className="truncate">{annotation.annotation_text}</div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>

            {/* Paper Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="font-medium text-gray-900 dark:text-gray-100">Authors</h3>
                <p className="text-gray-600 dark:text-gray-400">{selectedPaper.authors || "N/A"}</p>
              </div>
              <div>
                <h3 className="font-medium text-gray-900 dark:text-gray-100">Journal</h3>
                <p className="text-gray-600 dark:text-gray-400">{selectedPaper.journal || "N/A"}</p>
              </div>
              <div>
                <h3 className="font-medium text-gray-900 dark:text-gray-100">Year</h3>
                <p className="text-gray-600 dark:text-gray-400">{selectedPaper.publication_year || "N/A"}</p>
              </div>
              <div>
                <h3 className="font-medium text-gray-900 dark:text-gray-100">DOI</h3>
                <p className="text-gray-600 dark:text-gray-400">{selectedPaper.doi || "N/A"}</p>
              </div>
            </div>

            {selectedPaper.abstract && (
              <div>
                <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2">Abstract</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm">{selectedPaper.abstract}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2">
              <Button onClick={downloadPaper}>
                Download PDF
              </Button>
              <Button variant="secondary" onClick={generateCitations}>
                Generate Citations
              </Button>
            </div>

            {/* Annotations */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-gray-900 dark:text-gray-100">Annotations</h3>
                <Button variant="secondary" onClick={() => setShowAnnotationModal(true)}>
                  Add Annotation
                </Button>
              </div>
              {annotations.length > 0 ? (
                <div className="space-y-2">
                  {annotations.map((annotation) => (
                    <div key={annotation.id} className="border rounded-lg p-3">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Page {annotation.page_number}
                        </span>
                        <span className="text-xs text-gray-500">
                          {annotation.user.name} • {new Date(annotation.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {annotation.annotation_text}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">No annotations yet</p>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Citations Modal */}
      <Modal
        isOpen={showCitationModal}
        onClose={() => setShowCitationModal(false)}
        title="Citations"
      >
        <div className="space-y-4">
          {citations.map((citation) => (
            <div key={citation.citation_type} className="border rounded-lg p-4">
              <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">
                {citation.citation_type}
              </h4>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-mono">
                {citation.citation_text}
              </p>
            </div>
          ))}
        </div>
      </Modal>

      {/* Add Annotation Modal */}
      <Modal
        isOpen={showAnnotationModal}
        onClose={() => setShowAnnotationModal(false)}
        title="Add Annotation"
      >
        <form onSubmit={handleCreateAnnotation} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Page Number
            </label>
            <input
              type="number"
              min="1"
              value={newAnnotation.page_number}
              onChange={(e) => setNewAnnotation(prev => ({ ...prev, page_number: parseInt(e.target.value) }))}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Annotation Type
            </label>
            <select
              value={newAnnotation.annotation_type}
              onChange={(e) => setNewAnnotation(prev => ({ ...prev, annotation_type: e.target.value as any }))}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            >
              <option value="note">Note</option>
              <option value="highlight">Highlight</option>
              <option value="comment">Comment</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Annotation Text
            </label>
            <textarea
              value={newAnnotation.annotation_text}
              onChange={(e) => setNewAnnotation(prev => ({ ...prev, annotation_text: e.target.value }))}
              rows={4}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              placeholder="Enter your annotation here..."
              required
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setShowAnnotationModal(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              Add Annotation
            </Button>
          </div>
        </form>
      </Modal>
    </>
  )
}

export default PaperVaultPage
