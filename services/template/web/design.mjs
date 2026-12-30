// Take one snapshot during setup. Neither the browser nor the service needs the provider.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

function publicUrl(value) {
  const url = URL.parse(value)
  const local = url && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (!url || url.username || url.password || url.search || url.hash ||
      !(url.protocol === 'https:' || (local && url.protocol === 'http:'))) {
    throw new Error('Use a public HTTPS URL without credentials, query or fragment (HTTP only on loopback)')
  }
  return url
}

async function download(base, name, mime) {
  const url = new URL(name, base)
  const res = await fetch(url, {
    headers: { accept: mime }, redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(5000),
  })
  if (res.status === 404) return null
  if (res.status !== 200 || res.headers.get('content-type')?.split(';')[0].trim() !== mime) {
    throw new Error(`Expected ${mime} from ${url} (HTTP ${res.status})`)
  }
  const chunks = []
  let size = 0
  for await (const chunk of res.body) {
    size += chunk.length
    if (size > 256 * 1024) throw new Error(`${name} exceeds 256 KiB`)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

// Remote registries are public shadcn URL templates. Never import headers, environment
// substitutions, aliases, install commands or the provider's UI preset.
function publicRegistries(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('Invalid components.json')
  const { registries: entries = {} } = config
  if (!entries || typeof entries !== 'object' || Array.isArray(entries)) throw new Error('Invalid registries')
  for (const [name, template] of Object.entries(entries)) {
    if (!/^@[\w-]+$/.test(name) || name === '@shadcn' || typeof template !== 'string' ||
        !template.includes('{name}') || /[$\s]/.test(template)) {
      throw new Error('Expected public registry namespaces and URL templates with {name}')
    }
    if (!publicUrl(template).pathname.includes('%7Bname%7D')) throw new Error('Expected {name} in the registry path')
  }
  return entries
}

export async function loadDesign() {
  const { MSTACK_DESIGN_URL, MSTACK_THEME_CSS, MSTACK_UI_CONFIG } = process.env
  const base = MSTACK_DESIGN_URL ? publicUrl(MSTACK_DESIGN_URL) : null
  if (base && !base.pathname.endsWith('/')) base.pathname += '/'

  // A named provider never inherits another company's machine defaults.
  function source(override, name, mime) {
    if (override !== undefined) return override ? readFileSync(override, 'utf8') : null
    if (base) return download(base, name, mime)
    const file = join(homedir(), '.config/mstack', name)
    return existsSync(file) ? readFileSync(file, 'utf8') : null
  }
  const [css, json] = await Promise.all([
    source(MSTACK_THEME_CSS, 'theme.css', 'text/css'),
    source(MSTACK_UI_CONFIG, 'components.json', 'application/json'),
  ])
  let config
  try {
    config = JSON.parse(json ?? '{}')
  } catch {
    throw new Error('Invalid JSON in components.json')
  }
  const registries = base && MSTACK_UI_CONFIG === undefined ? publicRegistries(config) : config.registries
  if (base && MSTACK_THEME_CSS === undefined && /@import\b|\burl\s*\(/i.test(css ?? '')) {
    throw new Error('Remote theme.css must be self-contained. Use local assets in the app.')
  }

  return function install(web) {
    const file = join(web, 'components.json')
    const project = JSON.parse(readFileSync(file, 'utf8'))
    project.registries = { ...project.registries, ...registries }
    mkdirSync(join(web, 'public'), { recursive: true })
    writeFileSync(join(web, 'public/theme.css'), css ?? '')
    writeFileSync(file, JSON.stringify(project, null, 2) + '\n')
  }
}

if (import.meta.main) {
  const install = await loadDesign()
  install(process.cwd())
}
