import type { ReactNode } from "react"

interface CardProps {
  children: ReactNode
  className?: string
}

export const Card = ({ children, className = "" }: CardProps) => (
  <div
    className={`rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800 ${className}`}
  >
    {children}
  </div>
)

interface CardHeaderProps {
  title: string
  action?: ReactNode
}

export const CardHeader = ({ title, action }: CardHeaderProps) => (
  <div className="mb-4 flex items-center justify-between">
    <h2 className="text-xl font-semibold">{title}</h2>
    {action}
  </div>
)
