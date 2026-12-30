import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { loadDesign } from '../../services/template/web/design.mjs'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const [slug, title = slug] = process.argv.slice(2)
if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  throw new Error('Usage: node start.mjs <new-app-slug> [title]')
}
const app = resolve(slug)
const web = fileURLToPath(new URL('../../services/template/web/', import.meta.url))
if (existsSync(app)) throw new Error(`Prototype already exists: ${slug}`)
const installDesign = await loadDesign()
mkdirSync(app) // Never replace an existing prototype.
for (const file of [
  'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'components.json', 'design.mjs', 'tsconfig.json', 'eslint.config.js',
  '.gitignore', 'src/main.tsx', 'src/index.css', 'src/lib', 'src/components', 'src/hooks',
]) {
  cpSync(join(web, file), join(app, file), { recursive: true })
}
for (const file of ['index.html', 'vite.config.ts', 'src/App.tsx', 'src/Overview.tsx']) {
  cpSync(new URL(file, import.meta.url), join(app, file))
}
installDesign(app)
writeFileSync(join(app, 'src/title.ts'), 'export const title = ' + JSON.stringify(title) + '\n')
console.log(`Ready to edit ${slug}/src/Overview.tsx`)
execFileSync('pnpm', ['install', '--frozen-lockfile', '--prefer-offline'], { cwd: app, stdio: 'inherit' })
console.log(`Run again with: cd ${slug} && pnpm dev`)
execFileSync('pnpm', ['run', 'dev'], { cwd: app, stdio: 'inherit' })
