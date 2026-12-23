import {
  BoolQuery, DocumentIndex, MatchPhrase, MatchQuery, RankingAlgorithm, TextFieldIndex,
  VectorFieldIndex, reciprocalRankFusion, type Hits
} from '@tryformation/querylight-ts'
import { dimensions } from './model.ts'

export type Source = {
  title: string
  url: string
  kind: 'Post' | 'Page' | 'PDF'
  date?: string
}
export type Corpus = {
  sources: Source[]
  passages: { doc: number, text: string, page?: number }[]
}
export type Result = Source & { excerpt: string, page?: number }
export type Search = { id: number, query: string, hybrid: boolean }
export type Reply = { id: number, results: Result[], state: 'loading' | 'ready' | 'offline' | 'error' }

const stopWords = new Set('a an and are as at by for from how i in is it of on or the to what with'.split(' '))
export function terms(text: string) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(word => !stopWords.has(word))
}

export function lexicalIndex({ sources, passages }: Corpus) {
  const field = () => new TextFieldIndex(undefined, undefined, RankingAlgorithm.BM25)
  const index = new DocumentIndex({ title: field(), body: field() })
  passages.forEach(({ doc, text }, i) => {
    const title = passages[i - 1]?.doc === doc ? [] : [sources[doc].title]
    index.index({ id: String(i), fields: { title, body: [text] } })
  })

  return async (query: string) => {
    const text = terms(query).join(' ')
    if (!text) return []
    return index.searchRequest({
      query: new BoolQuery({ should: [
        new MatchPhrase({ field: 'title', text: query, boost: 6 }),
        new MatchQuery({ field: 'title', text, prefixMatch: true, boost: 4 }),
        new MatchPhrase({ field: 'body', text: query, boost: 2 }),
        new MatchQuery({ field: 'body', text, prefixMatch: true })
      ] }),
      limit: passages.length
    })
  }
}

export function vectorIndex({ passages }: Corpus, vectors: Int8Array) {
  if (vectors.length !== passages.length * dimensions) throw Error('Mismatched search vectors')
  const index = new VectorFieldIndex({ dimensions, numHashTables: 1 })
  const ids: string[] = []
  passages.forEach((_, i) => {
    const row = vectors.subarray(i * dimensions, (i + 1) * dimensions)
    if (!row.some(Boolean)) return
    ids.push(String(i))
    index.insert(String(i), [Array.from(row)])
  })
  // This corpus is small enough to score every passage, including those
  // with no literal match. Discard weak neighbors before fusing ranks.
  return (query: number[]) => index.rerank(query, ids).filter(([, score]) => score >= 0.45)
}

function excerpt(text: string, words: string[]) {
  if (text.length <= 198) return text
  const lower = text.toLowerCase()
  const positions = words.map(word => lower.indexOf(word)).filter(p => p >= 0)
  const first = Math.min(...positions, text.length)
  const start = first === text.length ? 0 : text.lastIndexOf(' ', Math.max(0, first - 65)) + 1
  const end = text.indexOf(' ', start + 175)
  return (start ? '…' : '') + (end === -1 ? text.slice(start) : text.slice(start, end) + '…')
}

export function combine(corpus: Corpus, query: string, lexical: Hits, semantic: Hits = []): Result[] {
  // Fuse documents instead of passages so long theses cannot crowd out posts.
  function bestPassages(hits: Hits) {
    const best = new Map<string, number>()
    for (const [id] of hits) {
      const doc = String(corpus.passages[+id].doc)
      if (!best.has(doc)) best.set(doc, +id)
    }
    return best
  }
  const exact = bestPassages(lexical)
  const related = bestPassages(semantic)
  const ranks = (best: Map<string, number>): Hits => Array.from(best.keys(), id => [id, 1])
  const hits = reciprocalRankFusion([ranks(exact), ranks(related)], { rankConstant: 12, weights: [1.5, 1] })
  const words = terms(query)
  return hits.map(([doc]) => {
    const source = corpus.sources[+doc]
    const { text, page } = corpus.passages[exact.get(doc) ?? related.get(doc)!]
    return { ...source, page, excerpt: excerpt(text, words) }
  })
}
