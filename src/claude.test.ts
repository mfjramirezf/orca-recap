import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, assert, beforeEach, mockHost, mountWorker, test } from 'orca/testing'
import { claudeFolder, connected } from './claude'
import { LANGUAGES } from './messages'
import { hint, TOOLTIP_LIMIT } from './state'
import * as main from './worker'

let folder = ''
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'orca recap '))
  process.env.ORCA_RECAP_DIR = join(folder, 'datos')
  process.env.ORCA_PLUGIN_CLAUDE_SKILLS = join(folder, 'skills')
})
afterEach(() => {
  delete process.env.ORCA_RECAP_DIR
  delete process.env.ORCA_PLUGIN_CLAUDE_SKILLS
  rmSync(folder, { recursive: true })
})

/** Corre la copia puesta en la carpeta de Claude, como la correría Claude. */
const hear = (entrypoint = 'orca', session = 'chat-1') =>
  execFileSync('node', [join(claudeFolder(), 'hooks', 'hook.mjs')], {
    env: { ...process.env, CLAUDE_CODE_ENTRYPOINT: entrypoint },
    input: JSON.stringify({ session_id: session }),
    encoding: 'utf8'
  })

test('la pieza de Claude está desde que se instala, calla con el recap apagado y sigue el interruptor', async () => {
  const worker = await mountWorker(main, { host: mockHost({ settings: { enabled: false, level: 'short' } }) })
  try {
    assert.equal(connected(), true)
    assert.equal(hear(), '')
    await worker.command('toggle')
    assert.match(hear(), /a single sentence/)
    assert.equal(hear('cli'), '')
    await worker.command('toggle')
    // Al apagarlo se le dice una vez, y solo a la conversación que lo tenía.
    assert.equal(hear('orca', 'chat-2'), '')
    assert.match(hear(), /turned the chat recap off/)
    assert.equal(hear(), '')
  } finally {
    await worker.deactivate()
  }
})

test('si no se puede poner, el recap queda apagado y dice por qué', async () => {
  mkdirSync(claudeFolder(), { recursive: true })
  const host = mockHost({ settings: { enabled: true, level: 'normal' } })
  const worker = await mountWorker(main, { host })
  try {
    assert.equal(host.data().settings.enabled, false)
    assert.ok(String(await worker.command('toggle')).includes(claudeFolder()))
    assert.equal(host.data().settings.enabled, false)
  } finally {
    await worker.deactivate()
  }
})

test('con el recap apagado, no poder poner la pieza no impide que el botón funcione', async () => {
  mkdirSync(claudeFolder(), { recursive: true })
  const host = mockHost({ settings: { enabled: false, level: 'short' } })
  const worker = await mountWorker(main, { host })
  try {
    assert.equal(host.callsOf('statusBar.update').length, 1)
    await worker.command('cycle-level')
    assert.equal(host.data().settings.level, 'normal')
  } finally {
    await worker.deactivate()
  }
})

test('si el plugin se desinstaló sin aviso, la pieza calla y se borra sola', async () => {
  const worker = await mountWorker(main, { host: mockHost({ settings: { enabled: true, level: 'normal' } }) })
  const path = join(folder, 'datos', 'recap.json')
  const state = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>
  assert.ok(existsSync(state.home as string))
  await worker.deactivate()
  writeFileSync(path, JSON.stringify({ ...state, home: join(folder, 'no-existe') }))
  // Un manifiesto que no es el nuestro: no se toca nada.
  const manifest = join(claudeFolder(), '.claude-plugin', 'plugin.json')
  const ours = readFileSync(manifest, 'utf8')
  writeFileSync(manifest, JSON.stringify({ ...JSON.parse(ours), name: 'otro' }))
  assert.equal(hear(), '')
  assert.equal(existsSync(manifest), true)
  writeFileSync(manifest, ours)
  assert.equal(hear(), '')
  assert.equal(existsSync(claudeFolder()), false)
})

test('cada idioma conserva los datos que lleva cada texto', () => {
  const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join()
  for (const [language, messages] of Object.entries(LANGUAGES)) {
    for (const [key, text] of Object.entries(messages)) {
      assert.equal(holes(text), holes(LANGUAGES.en[key as keyof typeof messages]), `${language}.${key}`)
    }
  }
})

test('el texto de la barra cabe en el límite de Orca en todos los idiomas', () => {
  delete process.env.ORCA_PLUGIN_CLAUDE_SKILLS // la carpeta real, que es la que se muestra
  for (const [language, say] of Object.entries(LANGUAGES)) {
    for (const enabled of [true, false]) {
      const text = hint({ enabled, level: 'detailed' }, say)
      assert.ok(text.length <= TOOLTIP_LIMIT && !text.endsWith('…'), `${language}: ${text.length}`)
    }
  }
})

test('el botón usa el idioma elegido en los ajustes, y todos los que se ofrecen existen', async () => {
  const host = mockHost({ settings: { enabled: false, level: 'normal', language: 'de' } })
  const worker = await mountWorker(main, { host })
  assert.match((host.callsOf('statusBar.update').at(-1) as { tooltip: string }).tooltip, /^Recap aus/)
  await worker.deactivate()
  const manifest = JSON.parse(readFileSync(join(process.cwd(), 'orca-plugin.json'), 'utf8'))
  const offered = manifest.contributes.settings.find(({ key }: { key: string }) => key === 'language').enum
  assert.deepEqual(offered, ['auto', ...Object.keys(LANGUAGES)])
})
