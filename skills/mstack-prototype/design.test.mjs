import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { loadDesign } from '../../services/template/web/design.mjs'

test('a company snapshot stays local and isolated from machine defaults', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'mstack-design-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  process.env.HOME = dir
  for (const key of ['MSTACK_THEME_CSS', 'MSTACK_UI_CONFIG', 'MSTACK_DESIGN_URL']) delete process.env[key]
  const theme = () => readFileSync(join(dir, 'public/theme.css'), 'utf8')
  const file = join(dir, 'components.json')
  writeFileSync(file, '{"style":"nova"}')
  const neutral = await loadDesign()
  neutral(dir)
  assert.equal(theme(), '')
  assert.deepEqual(JSON.parse(readFileSync(file)).registries, {})

  const local = join(dir, '.config/mstack')
  mkdirSync(local, { recursive: true })
  writeFileSync(join(local, 'theme.css'), 'local')
  writeFileSync(join(local, 'components.json'), '{"registries":{"@local":"local"}}')

  const registries = { '@company': 'https://design.example.org/r/{name}.json' }
  const server = createServer((req, res) => {
    if (req.url === '/design/components.json') {
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ style: 'other', registries }))
    } else res.writeHead(404).end()
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => { if (server.listening) server.close() })
  process.env.MSTACK_DESIGN_URL = 'http://127.0.0.1:' + server.address().port + '/design'
  const install = await loadDesign()
  registries['@company'] = { url: registries['@company'], headers: { Authorization: 'private' } }
  await assert.rejects(loadDesign(), /public registry/)
  server.close()
  install(dir)
  assert.equal(theme(), '')
  assert.deepEqual(JSON.parse(readFileSync(file)), {
    style: 'nova', registries: { '@company': 'https://design.example.org/r/{name}.json' },
  })

  delete process.env.MSTACK_DESIGN_URL
  writeFileSync(file, '{}')
  writeFileSync(join(local, 'components.json'), JSON.stringify({ registries }))
  await assert.rejects(loadDesign(), /public registry/)
  const publicLocal = { '@local': 'http://localhost:5198/r/{name}.json' }
  writeFileSync(join(local, 'components.json'), JSON.stringify({ registries: publicLocal }))
  const applyLocal = await loadDesign()
  applyLocal(dir)
  assert.equal(theme(), 'local')
  assert.deepEqual(JSON.parse(readFileSync(file)).registries, publicLocal)
})
