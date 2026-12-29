declare global {
  interface Window {
    __xjFile?: (path: string) => string
  }
}
export const fileFor = (s: string) => (typeof window === 'undefined' ? s : (window.__xjFile?.(s) ?? s))
