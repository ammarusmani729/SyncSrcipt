import type { FormEvent, ReactNode } from "react"

interface FormProps {
  onSubmit: (e: FormEvent<HTMLFormElement>) => void
  children: ReactNode
  error?: string
  className?: string
}

export const Form = ({
  onSubmit,
  children,
  error,
  className = "",
}: FormProps) => {
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    onSubmit(e)
  }
  return (
    <form onSubmit={handleSubmit} className={`space-y-4 ${className}`}>
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </div>
      )}
      {children}
    </form>
  )
}
