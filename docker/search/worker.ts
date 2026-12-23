import { combine, lexicalIndex, vectorIndex, terms, type Corpus, type Search, type Reply } from './rank.ts'
import { createEncoder } from './model.ts'

async function asset(file: string) {
  const response = await fetch('/search/' + file)
  if (!response.ok) throw Error(file)
  return response
}

async function loadCorpus() {
  const response = await asset('corpus.gz' + self.location.search)
  const stream = response.body!.pipeThrough(new DecompressionStream('gzip'))
  const corpus: Corpus & { vectorFile: string } = await new Response(stream).json()
  return { corpus, search: lexicalIndex(corpus) }
}

async function loadSemantic(corpus: Corpus & { vectorFile: string }) {
  const [config, bytes, vectors] = await Promise.all([
    asset('tokenizer.json').then(r => r.json()),
    asset('model.bin').then(r => r.arrayBuffer()),
    asset(corpus.vectorFile).then(r => r.arrayBuffer())
  ])
  const encode = createEncoder(config, bytes)
  const search = vectorIndex(corpus, new Int8Array(vectors))
  return (query: string) => {
    const vector = encode(query)
    return vector ? search(vector) : []
  }
}

// The worker starts when the dialog opens. Prepare keyword search while
// the reader types, and allow a failed first request to be retried.
let index: ReturnType<typeof loadCorpus> | undefined = loadCorpus()
index.catch(() => { index = undefined })
let semantic: ReturnType<typeof loadSemantic> | undefined
let current = 0
let ready = false

self.onmessage = async ({ data: { id, query, hybrid } }: MessageEvent<Search>) => {
  current = id
  const send = (state: Reply['state'], results: Reply['results']) => {
    if (id === current) self.postMessage({ id, state, results } satisfies Reply)
  }
  try {
    const { corpus, search } = await (index ??= loadCorpus())
    if (id !== current) return
    const literal = await search(query)
    if (!hybrid || !terms(query).length) return send('ready', combine(corpus, query, literal))
    if (!ready) send('loading', combine(corpus, query, literal))
    try {
      const related = await (semantic ??= loadSemantic(corpus))
      ready = true
      if (id === current) send('ready', combine(corpus, query, literal, related(query)))
    } catch {
      semantic = undefined
      send('offline', combine(corpus, query, literal))
    }
  } catch {
    index = undefined
    send('error', [])
  }
}
