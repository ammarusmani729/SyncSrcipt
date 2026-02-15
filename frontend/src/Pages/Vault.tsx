import { useEffect, useState, type FormEvent } from "react"
import { useParams, useNavigate } from "react-router-dom"
import * as vaultService from "../services/vaultService"
import type { Vault } from "../types/vault"
import { Button } from "../components/Button"
import { Input } from "../components/Input"
import { Card } from "../components/Card"
import { Form } from "../components/Form"
import { Modal } from "../components/Modal"

const VaultPage = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [vault, setVault] = useState<Vault | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [isEditing, setIsEditing] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  
  // Member management state
  const [showMemberModal, setShowMemberModal] = useState(false)
  const [memberEmail, setMemberEmail] = useState("")
  const [memberRole, setMemberRole] = useState<"owner" | "contributor" | "viewer">("viewer")
  const [members, setMembers] = useState<any[]>([])
  const [memberError, setMemberError] = useState<string | null>(null)
  const [isAddingMember, setIsAddingMember] = useState(false)

  const isNew = id === "new"

  useEffect(() => {
    if (isNew) {
      setIsLoading(false)
      return
    }
    const load = async () => {
      if (!id) return
      try {
        const res = await vaultService.getById(id)
        const v = res.data
        setVault(v)
        setName(v.name)
        setDescription(v.description)
        
        // Load members if user is owner
        if (v.user_role === 'owner') {
          const membersRes = await vaultService.getMembers(id)
          setMembers(membersRes.data)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load vault")
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [id, isNew])

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault()
    if (!memberEmail || !id) return
    
    setIsAddingMember(true)
    setMemberError(null)
    
    try {
      await vaultService.addMember(id, memberEmail, memberRole)
      const membersRes = await vaultService.getMembers(id)
      setMembers(membersRes.data)
      setMemberEmail("")
      setShowMemberModal(false)
    } catch (err) {
      setMemberError(err instanceof Error ? err.message : "Failed to add member")
    } finally {
      setIsAddingMember(false)
    }
  }

  const validate = (): boolean => {
    if (!name.trim()) {
      setSubmitError("Name is required")
      return false
    }
    setSubmitError(null)
    return true
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!validate()) return
    setIsSaving(true)
    try {
      if (isNew) {
        const res = await vaultService.create({ title: name, description })
        navigate(`/vault/${res.data.id}`)
      } else {
        await vaultService.update(id!, { title: name, description })
        setVault((prev) =>
          prev
            ? {
                ...prev,
                name,
                description,
                updated_at: new Date().toISOString(),
              }
            : null
        )
        setIsEditing(false)
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Save failed")
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!id || isNew) return
    setIsDeleting(true)
    try {
      await vaultService.remove(id)
      navigate("/dashboard")
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Delete failed")
    } finally {
      setIsDeleting(false)
      setShowDeleteModal(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <p className="text-gray-500">Loading...</p>
      </div>
    )
  }

  if (!isNew && error) {
    return (
      <div className="rounded-lg bg-red-50 p-4 text-red-600 dark:bg-red-900/20 dark:text-red-400">
        {error}
      </div>
    )
  }

  const isReadOnly = !isNew && !isEditing

  return (
    <>
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold">
            {isNew ? "New Vault" : vault?.name ?? "Vault"}
          </h1>
          {!isNew && (
            <div className="flex gap-2">
              {isReadOnly ? (
                <Button variant="secondary" onClick={() => setIsEditing(true)}>
                  Edit
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setIsEditing(false)
                    setName(vault?.name ?? "")
                    setDescription(vault?.description ?? "")
                    setSubmitError(null)
                  }}
                >
                  Cancel
                </Button>
              )}
              <Button
                variant="danger"
                onClick={() => setShowDeleteModal(true)}
              >
                Delete
              </Button>
            </div>
          )}
        </div>

        <Form
          onSubmit={handleSubmit}
          error={submitError ?? undefined}
        >
          {!isNew && vault?.owner && (
            <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Owner
              </p>
              <p className="text-sm">{vault.owner.name}</p>
            </div>
          )}

          {!isNew && vault?.user_role === 'owner' && (
            <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  Members ({members.length})
                </p>
                <Button onClick={() => setShowMemberModal(true)}>
                  Add Member
                </Button>
              </div>
              {members.length > 0 ? (
                <div className="space-y-2">
                  {members.map((member) => (
                    <div key={member.id} className="flex items-center justify-between text-sm">
                      <div>
                        <p className="font-medium">{member.user.name}</p>
                        <p className="text-xs text-gray-500">{member.user.email}</p>
                      </div>
                      <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                        {member.role}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No members added yet</p>
              )}
            </div>
          )}
          <Input
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            readOnly={isReadOnly}
          />
          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            readOnly={isReadOnly}
          />
          {(!isReadOnly || isNew) && (
            <Button type="submit" isLoading={isSaving}>
              {isNew ? "Create" : "Save"}
            </Button>
          )}
        </Form>
      </Card>

      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete vault"
      >
        <p className="mb-4">Are you sure you want to delete this vault?</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete} isLoading={isDeleting}>
            Delete
          </Button>
        </div>
      </Modal>

      {/* Add Member Modal */}
      <Modal
        isOpen={showMemberModal}
        onClose={() => setShowMemberModal(false)}
        title="Add Member"
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Email Address
            </label>
            <input
              type="email"
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              placeholder="user@example.com"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Role
            </label>
            <select
              value={memberRole}
              onChange={(e) => setMemberRole(e.target.value as any)}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            >
              <option value="viewer">Viewer (Read-only)</option>
              <option value="contributor">Contributor (Can add/edit)</option>
              <option value="owner">Owner (Full control)</option>
            </select>
          </div>

          {memberError && (
            <div className="rounded-lg bg-red-50 p-3 text-red-600 dark:bg-red-900/20 dark:text-red-400">
              {memberError}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setShowMemberModal(false)}
              disabled={isAddingMember}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={isAddingMember}>
              Add Member
            </Button>
          </div>
        </form>
      </Modal>
    </>
  )
}

export default VaultPage
