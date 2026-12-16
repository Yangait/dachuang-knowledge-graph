import rawData from '../data/knowledge-graph.json'
import type { KnowledgeData } from './graph/types'

// This is the only production import of the curated dataset. Never mutate it in UI code.
export const knowledgeData = rawData as KnowledgeData
