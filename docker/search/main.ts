import './main.css'
import markup from './dialog.html?raw'
import workerUrl from './worker.ts?worker&url'
import type { Reply, Result, Search } from './rank.ts'

const opener = document.querySelector<HTMLButtonElement>('#open-search')!
document.body.insertAdjacentHTML('beforeend', markup)
const dialog = document.querySelector<HTMLDialogElement>('#site-search')!
const input = dialog.querySelector('input')!
const mode = dialog.querySelector('select')!
const filters = dialog.querySelectorAll<HTMLButtonElement>('[data-filter]')
const examples = dialog.querySelector<HTMLElement>('.search-examples')!
const status = dialog.querySelector<HTMLElement>('.search-status')!
const list = dialog.querySelector<HTMLElement>('.search-results')!
const more = dialog.querySelector<HTMLButtonElement>('.more-results')!
const scroll = dialog.querySelector<HTMLElement>('.search-scroll')!
const batch = 10
let worker: Worker | undefined
let timer: number
let id = 0
let filter = ''
let results: Result[] = []
let state: Reply['state'] = 'ready'

function highlight(node: HTMLElement, value: string) {
  const words = input.value.match(/[\p{L}\p{N}]{2,}/gu)
  if (!words) return node.append(value)
  const pattern = new RegExp('(' + words.sort((a, b) => b.length - a.length).join('|') + ')', 'giu')
  value.split(pattern).forEach((part, i) => {
    if (i % 2) {
      const mark = document.createElement('mark')
      mark.textContent = part
      node.append(mark)
    } else node.append(part)
  })
}

function resultLink(result: Result) {
  const link = document.createElement('a')
  link.href = result.url + (result.page ? '#page=' + result.page : '')
  const meta = document.createElement('small')
  meta.textContent = [result.kind, result.date, result.page && 'Page ' + result.page].filter(Boolean).join(' · ')
  const title = document.createElement('strong')
  highlight(title, result.title)
  const excerpt = document.createElement('span')
  highlight(excerpt, result.excerpt)
  link.append(meta, title, excerpt)
  return link
}

function render(append = false) {
  const query = input.value.trim()
  const matches = results.filter(r => !filter || r.kind === filter)
  const active = list.querySelector<HTMLAnchorElement>('a:focus')
  const focusedIndex = active ? matches.findIndex(r => active.pathname === r.url) : -1
  if (!append) {
    list.replaceChildren()
    scroll.scrollTop = 0
  }
  examples.hidden = !!query
  const start = list.childElementCount
  for (const result of matches.slice(start, Math.max(start + batch, focusedIndex + 1))) list.append(resultLink(result))
  more.hidden = list.childElementCount >= matches.length
  if (append) (list.children[start] as HTMLElement)?.focus()
  else if (active) ((list.children[focusedIndex] as HTMLElement) ?? input).focus()
  if (!query) status.textContent = ''
  else if (query.length < 2) status.textContent = 'Type at least two characters.'
  else if (state === 'error') status.textContent = 'Search could not load. Check your connection and try again.'
  else if (state === 'loading') status.textContent = matches.length ? 'Keyword matches · Loading semantic search…' : 'Searching…'
  else {
    const count = matches.length
    const label = count ? count + (count === 1 ? ' result' : ' results')
      : filter && results.length ? 'No matches in this category. Try All.' : 'No results. Try a different word or phrase.'
    status.textContent = label + (state === 'offline' ? ' · Semantic search unavailable. Showing keywords only.' : '')
  }
}

function getWorker() {
  if (worker) return worker
  worker = new Worker(workerUrl + new URL(import.meta.url).search, { type: 'module' })
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    if (data.id !== id) return
    results = data.results
    state = data.state
    render()
  }
  worker.onerror = () => {
    worker?.terminate()
    worker = undefined
    state = 'error'
    render()
  }
  return worker
}

function search() {
  window.clearTimeout(timer)
  const query = input.value.trim()
  id++
  results = []
  state = 'loading'
  render()
  if (query.length < 2) return
  timer = window.setTimeout(() => {
    getWorker().postMessage({ id, query, hybrid: mode.value === 'hybrid' } satisfies Search)
  }, 125)
}

function openSearch() {
  if (!dialog.open) dialog.showModal()
  input.focus()
  input.select()
  getWorker()
}

opener.hidden = false
opener.onclick = openSearch
input.oninput = search
mode.onchange = search
dialog.querySelector<HTMLButtonElement>('.close-search')!.onclick = () => dialog.close()
dialog.onclick = event => {
  if (event.target === dialog) dialog.close()
}
for (const button of examples.querySelectorAll('button')) {
  button.onclick = () => {
    input.value = button.textContent
    input.focus()
    search()
  }
}
for (const button of filters) {
  button.onclick = () => {
    filter = button.dataset.filter!
    for (const option of filters) option.setAttribute('aria-pressed', String(option === button))
    render()
  }
}
more.onclick = () => render(true)

document.addEventListener('keydown', event => {
  const target = event.target as HTMLElement
  if (event.isComposing) return
  if (dialog.open && event.key === 'Escape') {
    event.preventDefault()
    dialog.close()
    return
  }
  const shortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k'
  // Firefox can still dispatch a key to the input just after the dialog closes.
  const slash = event.key === '/' && (dialog.contains(target)
    ? !dialog.open || target !== input
    : !target.isContentEditable && !target.matches('input, textarea, select'))
  if (shortcut || slash) {
    event.preventDefault()
    openSearch()
    return
  }
  if (!dialog.open || (target !== input && !list.contains(target))) return
  if (event.key === 'Enter' && target === input) list.querySelector('a')?.click()
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  const links = Array.from(list.querySelectorAll('a'))
  const next = links.indexOf(target as HTMLAnchorElement) + (event.key === 'ArrowDown' ? 1 : -1)
  if (next === links.length && !more.hidden) render(true)
  else if (next < 0) input.focus()
  else links[next]?.focus()
})
