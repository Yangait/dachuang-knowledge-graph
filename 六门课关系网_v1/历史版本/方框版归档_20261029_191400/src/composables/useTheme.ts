import { ref, watch } from 'vue'
import { getPalette } from '../graph/theme'
import type { Theme } from '../graph/types'

export function useTheme() {
  const theme = ref<Theme>('dark')
  try { theme.value = localStorage.getItem('zhiluo-theme') === 'light' ? 'light' : 'dark' } catch { /* Storage may be unavailable in privacy mode. */ }
  watch(theme, value => {
    const root = document.documentElement
    root.classList.toggle('dark', value === 'dark')
    root.dataset.theme = value
    for (const [course, color] of Object.entries(getPalette(value))) root.style.setProperty(`--${course}`, color)
    try { localStorage.setItem('zhiluo-theme', value) } catch { /* Theme still works for this session. */ }
  }, { immediate: true })
  return { theme, toggleTheme: () => { theme.value = theme.value === 'dark' ? 'light' : 'dark' } }
}
