import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { combine, lexicalIndex, vectorIndex, type Corpus } from './rank.ts'
import { createEncoder, dimensions } from './model.ts'

const root = '/root/public'
const assets = root + '/search/'
const compressed = readFileSync(assets + 'corpus.gz')
const corpus: Corpus & { vectorFile: string } = JSON.parse(gunzipSync(compressed).toString())
const lexical = lexicalIndex(corpus)
const model = readFileSync(assets + 'model.bin')
const encode = createEncoder(JSON.parse(readFileSync(assets + 'tokenizer.json', 'utf8')), Uint8Array.from(model).buffer)
const vector = vectorIndex(corpus, new Int8Array(readFileSync(assets + corpus.vectorFile)))

test('the bundled UI and indexed links resolve, including encoded PDF names', () => {
  for (const name of ['main.js', 'main.css']) assert.ok(existsSync(assets + name))
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' })
  assert.equal(corpus.sources.filter(s => s.kind === 'Post').length, files.filter(f => /^blog\/\d.*\.html$/.test(f)).length)
  assert.equal(corpus.sources.filter(s => s.kind === 'Page').length, files.filter(f => /^[^/]+\.html$/.test(f)).length)
  const pdfs = corpus.sources.filter(s => s.kind === 'PDF')
  const hashes = files.filter(f => /\.pdf$/i.test(f)).map(f =>
    createHash('sha256').update(readFileSync(root + '/' + f)).digest('hex')
  )
  assert.equal(pdfs.length, new Set(hashes).size)
  assert.ok(pdfs.some(s => s.url.includes('%20')))
  for (const [doc, source] of corpus.sources.entries()) {
    assert.ok(existsSync(root + decodeURIComponent(source.url)), source.url)
    assert.ok(corpus.passages.some(p => p.doc === doc && (p.text || source.title)), source.url)
  }
  assert.ok(pdfs.filter(pdf => corpus.passages.some(p => p.page && corpus.sources[p.doc] === pdf)).length >= 42)
  assert.ok(!corpus.passages.some(p => /[\x00-\x1f\ufffe]/.test(p.text)))
  assert.equal(new Set(corpus.sources.map(s => s.url)).size, corpus.sources.length)
})

test('pages reference the search version for this bundle and corpus', () => {
  const version = createHash('sha256').update(readFileSync(assets + 'main.js')).update(compressed).digest('hex').slice(0, 16)
  for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
    if (/^(blog\/)?[^/]+\.html$/.test(file)) {
      assert.ok(readFileSync(root + '/' + file, 'utf8').includes(`src="/search/main.js?v=${version}"`), file)
    }
  }
})

test('a name near the end of the review is searchable in both modes', async () => {
  const query = 'alan kay'
  const hits = await lexical(query)
  for (const results of [combine(corpus, query, hits), combine(corpus, query, hits, vector(encode(query)!))]) {
    assert.ok(results.some(r => r.url === '/blog/2026-12-23-the-last-two-years-in-review.html' && r.excerpt.includes('Alan Kay')))
  }
})

test('lexical search handles a project name, prefix and no match', async () => {
  const query = 'kt-search'
  assert.match(combine(corpus, query, await lexical(query))[0].title, /kt-search/i)
  assert.ok((await lexical('elasticsear')).length)
  assert.deepEqual(await lexical('zxqzxqnonsensical'), [])
})

test('full archive search returns one result per document and the matching PDF page', async () => {
  const query = 'design erosion'
  const results = combine(corpus, query, await lexical(query), vector(encode(query)!))
  assert.equal(new Set(results.map(r => r.url)).size, results.length)
  const paper = results.find(r => r.url.endsWith('/designerosionproblemsandcauses.pdf'))
  assert.ok(paper?.page)
  assert.match(paper.excerpt, /design erosion/i)
})

test('semantic matches are independent of keyword candidates', async () => {
  const tiny: Corpus = {
    sources: [
      { title: 'Automobiles', url: '/a', kind: 'Page' },
      { title: 'Gardening', url: '/b', kind: 'Page' }
    ],
    passages: [{ doc: 0, text: 'automobiles' }, { doc: 1, text: 'gardening' }]
  }
  const vectors = new Int8Array(2 * dimensions)
  tiny.passages.forEach(({ text }, i) => {
    const row = encode(text)!
    const scale = 127 / Math.max(...row.map(Math.abs))
    vectors.set(row.map(x => Math.round(x * scale)), i * dimensions)
  })
  const hits = await lexicalIndex(tiny)('cars')
  assert.deepEqual(hits, [])
  const related = vectorIndex(tiny, vectors)(encode('cars')!)
  assert.equal(combine(tiny, 'cars', hits, related)[0].title, 'Automobiles')
})
