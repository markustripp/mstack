import { cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const [slug, title = slug] = process.argv.slice(2)
if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  throw new Error('Usage: node start.mjs <new-app-slug> [title]')
}
const app = resolve(slug)
const web = fileURLToPath(new URL('../../services/template/web/', import.meta.url))
mkdirSync(app) // Never replace an existing prototype.
for (const file of [
  'package.json', 'package-lock.json', 'components.json', 'tsconfig.json', 'eslint.config.js',
  '.gitignore', 'src/main.tsx', 'src/index.css', 'src/lib', 'src/components/ui',
]) {
  cpSync(join(web, file), join(app, file), { recursive: true })
}
for (const file of ['index.html', 'vite.config.ts', 'src/App.tsx']) {
  cpSync(new URL(file, import.meta.url), join(app, file))
}
writeFileSync(join(app, 'src/title.ts'), 'export const title = ' + JSON.stringify(title) + '\n')
execFileSync('npm', ['ci', '--prefer-offline', '--no-audit', '--no-fund'], { cwd: app, stdio: 'inherit' })
console.log(`Run again with: cd ${slug} && npm run dev`)
execFileSync('npm', ['run', 'dev'], { cwd: app, stdio: 'inherit' })
