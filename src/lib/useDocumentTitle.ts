import { useEffect } from 'react'

const APP_NAME = 'Turnos'

/**
 * Keeps the browser tab in sync with the page: renders "<title> · Turnos", or
 * just "Turnos" when no title is given, and restores the app name on unmount.
 */
export function useDocumentTitle(title?: string): void {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME

    return () => {
      document.title = APP_NAME
    }
  }, [title])
}
