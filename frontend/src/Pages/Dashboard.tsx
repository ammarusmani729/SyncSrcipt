import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import * as vaultService from "../services/vaultService"
import type { Vault } from "../types/vault"
import { Button } from "../components/Button"
import { Card, CardHeader } from "../components/Card"
import { List } from "../components/List"

const Dashboard = () => {
  const [vaults, setVaults] = useState<Vault[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      try {
        const res = await vaultService.getAll()
        setVaults(res.data)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load vaults")
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [])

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
    <Card>
      <CardHeader
        title="Vaults"
        action={
          <Link to="/vault/new">
            <Button>New Vault</Button>
          </Link>
        }
      />
      <List
        items={vaults}
        keyExtractor={(v) => v.id}
        renderItem={(vault) => (
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="min-w-0 flex-1">
              <Link
                to={`/vault/${vault.id}/papers`}
                className="font-medium text-indigo-600 hover:underline"
              >
                {vault.name}
              </Link>
              <p className="truncate text-sm text-gray-500">
                {vault.description}
              </p>
            </div>
            <span className="shrink-0 text-sm text-gray-500">
              {vault.owner.name}
            </span>
          </div>
        )}
        emptyMessage="No vaults yet. Create one to get started."
      />
    </Card>
  )
}

export default Dashboard
