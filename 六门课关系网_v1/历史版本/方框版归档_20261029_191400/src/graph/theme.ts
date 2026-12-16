import type { CourseId, Theme } from './types'

export const DARK: Record<CourseId, string> = { dm: '#b99aff', de: '#eeb76a', co: '#63d5c6', c: '#73acff', cp: '#ee8ba8', os: '#bdd775' }
export const LIGHT: Record<CourseId, string> = { dm: '#7150a8', de: '#a65d1b', co: '#197c69', c: '#2868b2', cp: '#b34572', os: '#667126' }
export const BG: Record<Theme, string> = { dark: '#10111b', light: '#f7f9fc' }
export const getPalette = (theme: Theme): Record<CourseId, string> => ({ ...(theme === 'light' ? LIGHT : DARK) })
