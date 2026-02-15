import type { ButtonHTMLAttributes, ReactNode } from "react"

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: "primary" | "secondary" | "danger"
  isLoading?: boolean
}

export const Button = ({
  children,
  variant = "primary",
  isLoading = false,
  disabled,
  ...props
}: ButtonProps) => {
  const baseStyles = "px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
  const variants = {
    primary: "bg-indigo-600 text-white hover:bg-indigo-700",
    secondary: "bg-gray-200 text-gray-900 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600",
    danger: "bg-red-600 text-white hover:bg-red-700",
  }
  return (
    <button
      className={`${baseStyles} ${variants[variant]}`}
      disabled={disabled ?? isLoading}
      {...props}
    >
      {isLoading ? "Loading..." : children}
    </button>
  )
}
