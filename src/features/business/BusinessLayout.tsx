import { Outlet } from 'react-router'
import { useAuth } from '../auth/useAuth'

/** Shell for the business area: business name and sign-out button. */
export function BusinessLayout() {
  const { business, logout } = useAuth()

  return (
    <div className="flex min-h-svh flex-col bg-slate-50">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
        <span className="truncate text-base font-semibold text-slate-900">
          {business?.name}
        </span>
        <button
          type="button"
          onClick={logout}
          className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus:ring-2 focus:ring-slate-900/20 focus:outline-none"
        >
          Cerrar sesión
        </button>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <Outlet />
      </main>
    </div>
  )
}
