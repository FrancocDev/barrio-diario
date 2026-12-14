/** Resolve a public/ asset path against Vite's BASE_URL (works at `/` and `/barrio-diario/`). */
export function publicAssetUrl(
  path: string,
  baseUrl: string = import.meta.env.BASE_URL,
  documentUrl: string = typeof window !== 'undefined'
    ? window.location.href
    : 'http://localhost/',
): string {
  const clean = path.replace(/^\//, '')
  return new URL(clean, new URL(baseUrl, documentUrl)).href
}
