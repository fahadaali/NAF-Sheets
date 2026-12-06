import { useEffect } from 'react'
import { APP_NAME } from '../strings'

/** «‹القسم› · ‹الاسم الكامل›»; the full name alone for a screen with no section (naf-terms.md §١٢). */
export function useDocumentTitle(section: string | null): void {
  useEffect(() => {
    document.title = section ? `${section} · ${APP_NAME}` : APP_NAME
  }, [section])
}
