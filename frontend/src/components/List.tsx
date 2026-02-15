import type { ReactNode } from "react"

interface ListProps<T> {
  items: T[]
  renderItem: (item: T) => ReactNode
  keyExtractor: (item: T) => string
  emptyMessage?: string
  className?: string
}

export const List = <T,>({
  items,
  renderItem,
  keyExtractor,
  emptyMessage = "No items",
  className = "",
}: ListProps<T>) => {
  if (items.length === 0) {
    return (
      <p className="py-8 text-center text-gray-500 dark:text-gray-400">
        {emptyMessage}
      </p>
    )
  }
  return (
    <ul className={`divide-y divide-gray-200 dark:divide-gray-700 ${className}`}>
      {items.map((item) => (
        <li key={keyExtractor(item)}>{renderItem(item)}</li>
      ))}
    </ul>
  )
}
