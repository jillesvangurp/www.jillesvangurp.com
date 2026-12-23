import { PDFiumLibrary } from '@hyzyla/pdfium'
import { createHash } from 'node:crypto'
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { gzipSync } from 'node:zlib'
import { load } from 'cheerio'
import { createEncoder, dimensions } from './model.ts'
import type { Corpus, Source } from './rank.ts'

const root = '/root/public/'
const output = root + 'search/'
const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).sort()
const corpus: Corpus = { sources: [], passages: [] }
const clean = (text: string) => text.normalize('NFKC').replace(/[\u00ad\ufffe]/g, '').replace(/[\s\p{Cc}]+/gu, ' ').trim()
const url = (file: string) => '/' + file.split('/').map(encodeURIComponent).join('/')

function add(source: Source, pages: string[]) {
  const doc = corpus.sources.push(source) - 1
  pages.forEach((page, index) => {
    const text = clean(page)
    if (!text) return
    // Keep page boundaries for PDF links, overlapping long passages so
    // phrases at a cut remain searchable.
    const words = text.split(' ')
    for (let start = 0; start < words.length; start += 140) {
      corpus.passages.push({
        doc, text: words.slice(start, start + 160).join(' '),
        page: source.kind === 'PDF' ? index + 1 : undefined
      })
      if (start + 160 >= words.length) break
    }
  })
  if (corpus.passages.at(-1)?.doc !== doc) {
    console.warn('No usable text layer, indexing publication metadata:', source.url)
    corpus.passages.push({ doc, text: citations.get(source.url) ?? '' })
  }
}

// Prefer the author's publication titles to the often generic PDF metadata.
const citations = new Map<string, string>()
const titles = new Map([
  ['phdthesis_jilles_van_gurp.pdf', 'On the Design and Preservation of Software Systems'],
  ['licentiatethesis.pdf', 'Variability in Software Systems: The Key to Software Reuse'],
  ['master-thesis.pdf', 'Design Principles for Reusable, Composable and Extensible Frameworks'],
  ['svm2003-proceedings.pdf', 'First Workshop on Software Variability Management (SVM 2003)'],
  ['vangurpprehofer-svmsvn.pdf', 'Version Management Tools and Software Product Families'],
  ['variability_in_spls.pdf', 'On the Notion of Variability in Software Product Lines'],
  ['on_the_implementation_of_finite_state_machines.pdf', 'On the Implementation of Finite State Machines (long version)']
])

for (const file of files.filter(f => /^(blog\/)?[^/]+\.html$/.test(f) && f !== 'blog/index.html')) {
  const $ = load(readFileSync(root + file, 'utf8'))
  const body = $('#main-content')
  body.find('script, style, noscript').remove()
  if (file === 'publications.html') {
    body.find('a[href]').each((_, link) => {
      const href = $(link).attr('href')!
      if (!/\.pdf$/i.test(href)) return
      const name = basename(decodeURIComponent(href))
      const title = clean($(link).text())
      if (title.length > 6) titles.set(name, title)
      citations.set(href, clean($(link).closest('li').text()))
    })
  }
  const date = file.match(/^blog\/(\d{4}-\d{2}-\d{2})-/)?.[1]
  add({
    title: clean($('h1').first().text()) || basename(file, '.html'),
    url: file === 'index.html' ? '/' : url(file),
    kind: date ? 'Post' : 'Page', date
  }, [body.text()])
}

const seen = new Set<string>()
const pdfium = await PDFiumLibrary.init()
for (const file of files.filter(f => /\.pdf$/i.test(f))) {
  const contents = readFileSync(root + file)
  const hash = createHash('sha256').update(contents).digest('hex')
  if (seen.has(hash)) continue
  seen.add(hash)
  const title = titles.get(basename(file)) || basename(file, '.pdf').replace(/[_-]/g, ' ')
  const pdf = await pdfium.loadDocument(contents)
  const pages = []
  for (const page of pdf.pages()) {
    // Some legacy embedded fonts map letters to control codes. Keep the
    // physical page slot but don't index lines of garbage from these fonts.
    const text = page.getText().replace(/(\p{L})-\r?\n(\p{Ll})/gu, '$1$2')
    pages.push(text.split(/\r?\n/).filter(line => {
      const controls = line.match(/[\x00-\x08\x0e-\x1f]/g)?.length ?? 0
      return controls <= line.length * 0.05 && /\p{L}{2}/u.test(line)
    }).join(' '))
    page.close()
  }
  pdf.destroy()
  add({ title, url: url(file), kind: 'PDF' }, pages.map(text => /\p{L}{4}/u.test(text) ? text : ''))
}
pdfium.destroy()

// Convert the pinned single-tensor F32 checkpoint into an int8 table.
const model = readFileSync('/opt/model/model.safetensors')
const offset = 8 + Number(model.readBigUInt64LE())
const { embeddings } = JSON.parse(model.toString('utf8', 8, offset))
const rows = embeddings.shape[0]
if (embeddings.dtype !== 'F32' || embeddings.shape[1] !== dimensions) throw Error('Unexpected model')
const weights = new Float32Array(model.buffer, model.byteOffset + offset, rows * dimensions)
const bytes = new ArrayBuffer(rows * (4 + dimensions))
const scales = new Float32Array(bytes, 0, rows)
const table = new Int8Array(bytes, scales.byteLength)
function quantize(row: ArrayLike<number>, target: Int8Array) {
  let peak = 0
  for (let i = 0; i < dimensions; i++) peak = Math.max(peak, Math.abs(row[i]))
  const scale = peak / 127 || 1
  for (let i = 0; i < dimensions; i++) target[i] = Math.round(row[i] / scale)
  return scale
}
for (let i = 0; i < rows; i++) {
  const start = i * dimensions
  scales[i] = quantize(weights.subarray(start), table.subarray(start))
}
const tokenizer = '/opt/model/tokenizer.json'
const encode = createEncoder(JSON.parse(readFileSync(tokenizer, 'utf8')), bytes)
const vectors = new Int8Array(corpus.passages.length * dimensions)
corpus.passages.forEach(({ doc, text }, i) => {
  const vector = encode(corpus.sources[doc].title + ' ' + text)
  if (vector) quantize(vector, vectors.subarray(i * dimensions))
})
// Content-address the vectors so a cached corpus never pairs with new rows.
const vectorFile = 'vectors-' + createHash('sha256').update(vectors).digest('hex').slice(0, 12) + '.bin'
writeFileSync(output + vectorFile, vectors)
writeFileSync(output + 'model.bin', new Uint8Array(bytes))
copyFileSync(tokenizer, output + 'tokenizer.json')
copyFileSync('NOTICE.txt', output + 'NOTICE.txt')
copyFileSync('node_modules/@huggingface/tokenizers/LICENSE', output + 'tokenizers-LICENSE.txt')
const compressed = gzipSync(JSON.stringify({ ...corpus, vectorFile }))
writeFileSync(output + 'corpus.gz', compressed)

// HTML is revalidated on navigation, but browsers cache JS and gzip files for hours.
// Change their URLs together whenever the search UI or the indexed content changes.
const version = createHash('sha256').update(readFileSync(output + 'main.js')).update(compressed).digest('hex').slice(0, 16)
for (const file of files.filter(f => /^(blog\/)?[^/]+\.html$/.test(f))) {
  const html = readFileSync(root + file, 'utf8')
  const updated = html.replace(/src="\/search\/main\.js(?:\?v=[a-f0-9]+)?"/, `src="/search/main.js?v=${version}"`)
  if (updated !== html) writeFileSync(root + file, updated)
}
console.log(`Indexed ${corpus.sources.length} sources including ${seen.size} unique PDFs in ${corpus.passages.length} passages`)
