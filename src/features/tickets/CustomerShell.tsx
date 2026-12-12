import type { ReactNode } from 'react'

/** Centered, mobile-first shell shared by the two public customer pages. */
export function CustomerShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center gap-6 px-4 py-8">
      {children}
    </div>
  )
}
