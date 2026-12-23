import { readdirSync, writeFileSync } from 'node:fs'

const baseURL = 'https://www.jillesvangurp.com'
const urls = readdirSync('public', { recursive: true })
  .filter(file => file.endsWith('.html'))
  .map(file => {
    // Pages serves index files at their directory URL and strips other .html suffixes.
    const path = file.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')
    return '/' + path.split('/').map(encodeURIComponent).join('/')
  })
  .sort()

writeFileSync('public/sitemap.xml', [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map(path => `  <url><loc>${baseURL}${path}</loc></url>`),
  '</urlset>',
  ''
].join('\n'))

writeFileSync('public/robots.txt', `User-agent: *
Allow: /
Sitemap: ${baseURL}/sitemap.xml
`)
