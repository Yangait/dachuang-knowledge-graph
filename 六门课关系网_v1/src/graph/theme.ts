import type { CourseId, Theme } from './types'

export const DARK: Record<CourseId, string> = { dm: '#b99aff', de: '#eeb76a', co: '#63d5c6', c: '#73acff', cp: '#ee8ba8', os: '#bdd775', ds: '#7fd18d', net: '#e2a1e0', db: '#98a8f2', se: '#e6c86e', cloud: '#9fc3d8', sec: '#d97b7b', prob: '#c9a27a', la: '#a9a3c9', ai: '#8fb8c9', gfx: '#8fc7b5', ip: '#d7b58f', mining: '#c98bb8', ddb: '#8ea6c9', emb: '#7fa8a0', iot: '#e0a080', micro: '#8fa9c4', asm: '#d9b36a', calc: '#8aa9c9', phys: '#b0a0c9', analog: '#d19a6a' }
export const LIGHT: Record<CourseId, string> = { dm: '#7150a8', de: '#a65d1b', co: '#197c69', c: '#2868b2', cp: '#b34572', os: '#667126', ds: '#2f7d43', net: '#93378f', db: '#4d5aa8', se: '#8a6a1d', cloud: '#3f6578', sec: '#8f3a3a', prob: '#7a5636', la: '#5a547a', ai: '#3f6478', gfx: '#3f6f60', ip: '#7a5a3a', mining: '#7a4a6a', ddb: '#46607a', emb: '#3f605a', iot: '#8a5a3f', micro: '#405f80', asm: '#80642f', calc: '#405f80', phys: '#5f507a', analog: '#7a4f2f' }
export const BG: Record<Theme, string> = { dark: '#10111b', light: '#f7f9fc' }
export const getPalette = (theme: Theme): Record<CourseId, string> => ({ ...(theme === 'light' ? LIGHT : DARK) })
