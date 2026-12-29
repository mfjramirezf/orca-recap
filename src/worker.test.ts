import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, assert, beforeEach, mockHost, mountWorker, test } from 'orca/testing'
import { label, look, toState } from './state'
import * as main from './worker'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

let folder = ''
const savedWithOwner = () => JSON.parse(readFileSync(join(folder, 'recap.json'), 'utf8'))
const saved = () => {
  const { owner: _owner, home: _home, ...state } = savedWithOwner()
  return state
}
const mountWith = (settings: Record<string, string | boolean>) =>
  mountWorker(main, { host: mockHost({ settings: { language: 'es', ...settings } }) })

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'recap-chat-'))
  process.env.ORCA_RECAP_DIR = folder
  process.env.ORCA_PLUGIN_CLAUDE_SKILLS = join(folder, 'skills')
})
afterEach(() => {
  delete process.env.ORCA_RECAP_DIR
  delete process.env.ORCA_PLUGIN_CLAUDE_SKILLS
  rmSync(folder, { recursive: true })
})

test('al iniciar publica el estado guardado', async () => {
  const worker = await mountWith({ enabled: true, level: 'detailed' })
  assert.deepEqual(saved(), { enabled: true, level: 'detailed' })
  assert.deepEqual(readdirSync(folder).filter((name) => name !== 'skills'), ['recap.json'])
  assert.deepEqual(worker.refusals, [])
  await worker.deactivate()
})

test('el interruptor apaga y enciende sin perder el nivel', async () => {
  const worker = await mountWith({ enabled: true, level: 'short' })
  assert.equal(await worker.command('toggle'), 'Recap apagado (nivel breve al encenderlo)')
  assert.deepEqual(saved(), { enabled: false, level: 'short' })
  assert.equal(await worker.command('toggle'), 'Recap encendido, nivel breve. Rige desde tu próximo mensaje. Si un chat ya estaba abierto cuando instalaste Recap, reábrelo.')
  assert.deepEqual(saved(), { enabled: true, level: 'short' })
  await worker.deactivate()
})

test('cambiar nivel recorre los tres y vuelve al primero', async () => {
  const worker = await mountWith({ enabled: true, level: 'normal' })
  assert.equal(await worker.command('cycle-level'), 'Recap encendido, nivel detallado')
  assert.equal(await worker.command('cycle-level'), 'Recap encendido, nivel breve')
  assert.equal(await worker.command('cycle-level'), 'Recap encendido, nivel normal')
  await worker.deactivate()
})

test('cambiar nivel no enciende un recap apagado', async () => {
  const worker = await mountWith({ enabled: false, level: 'normal' })
  await worker.command('cycle-level')
  assert.deepEqual(saved(), { enabled: false, level: 'detailed' })
  await worker.deactivate()
})

test('desactivar el plugin apaga el recap', async () => {
  const worker = await mountWith({ enabled: true, level: 'normal' })
  await worker.deactivate()
  assert.deepEqual(saved(), { enabled: false, level: 'normal' })
})

test('al actualizar, la copia vieja no apaga lo que ya escribió la nueva', async () => {
  const old = await mountWith({ enabled: true, level: 'normal' })
  writeFileSync(join(folder, 'recap.json'), JSON.stringify({ enabled: true, level: 'short', owner: 'copia-nueva' }))
  await old.deactivate()
  assert.deepEqual(savedWithOwner(), { enabled: true, level: 'short', owner: 'copia-nueva' })
})

test('dos clics seguidos se anulan', async () => {
  const worker = await mountWith({ enabled: true, level: 'normal' })
  await Promise.all([worker.command('toggle'), worker.command('toggle')])
  assert.deepEqual(saved(), { enabled: true, level: 'normal' })
  await worker.deactivate()
})

test('un clic en curso no reenciende el recap al desactivar el plugin', async () => {
  const worker = await mountWith({ enabled: false, level: 'normal' })
  const click = worker.command('toggle')
  await worker.deactivate()
  await click.catch(() => undefined)
  assert.equal(saved().enabled, false)
})

test('si el archivo no se puede escribir, el ajuste no cambia', async () => {
  const host = mockHost({ settings: { enabled: true, level: 'normal', language: 'es' } })
  const worker = await mountWorker(main, { host })
  rmSync(join(folder, 'recap.json'))
  mkdirSync(join(folder, 'recap.json', 'ocupado'), { recursive: true })
  await assert.rejects(worker.command('toggle'))
  assert.equal(host.data().settings.enabled, true)
  assert.deepEqual(readdirSync(folder).filter((name) => name !== 'skills'), ['recap.json'])
})

test('si el ajuste no se puede guardar, el recap vuelve a como estaba', async () => {
  const host = mockHost({ settings: { enabled: false, level: 'normal', language: 'es' } })
  const refuse = async () => { throw new Error('sin espacio') }
  const worker = await mountWorker({
    default: (orca) => main.default({ ...orca, settings: { ...orca.settings, set: refuse } }),
    deactivate: main.deactivate
  }, { host })
  await assert.rejects(worker.command('toggle'))
  assert.deepEqual(saved(), { enabled: false, level: 'normal' })
  await worker.deactivate()
})

test('la palabra de la barra cambia con el nivel', () => {
  assert.equal(label({ enabled: true, level: 'short' }), 'Rec.p')
  assert.equal(label({ enabled: true, level: 'normal' }), 'Recap')
  assert.equal(label({ enabled: true, level: 'detailed' }), 'Recaap')
  assert.equal(label({ enabled: false, level: 'detailed' }), 'Recap')
  assert.deepEqual(look({ enabled: false, level: 'detailed' }), { icon: 'pause', tone: 'warning' })
  assert.deepEqual(look({ enabled: true, level: 'short' }), { icon: 'file-text', tone: 'neutral' })
})

test('un clic en el botón cambia el nivel tras el plazo del doble clic', async () => {
  const worker = await mountWith({ enabled: true, level: 'normal' })
  await worker.command('press')
  assert.deepEqual(saved(), { enabled: true, level: 'normal' })
  await wait(main.DOUBLE_CLICK_MS + 150)
  assert.deepEqual(saved(), { enabled: true, level: 'detailed' })
  await worker.deactivate()
})

test('doble clic en el botón enciende o apaga sin cambiar el nivel', async () => {
  const worker = await mountWith({ enabled: true, level: 'normal' })
  await worker.command('press')
  assert.equal(await worker.command('press'), 'Recap apagado (nivel normal al encenderlo)')
  await wait(main.DOUBLE_CLICK_MS + 150)
  assert.deepEqual(saved(), { enabled: false, level: 'normal' })
  await worker.deactivate()
})

test('sin ajustes guardados rige apagado y normal', () => {
  assert.deepEqual(toState({}), { enabled: false, level: 'normal' })
  assert.deepEqual(toState({ level: 'otro' }), { enabled: false, level: 'normal' })
})

test('el formulario para reportar un problema propone la versión actual', () => {
  const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
  const { version } = JSON.parse(read('orca-plugin.json'))
  const form = read('.github/ISSUE_TEMPLATE/problem.yml')
  assert.ok(form.includes(`The latest is ${version}.`))
  assert.match(form, new RegExp(`options:\\s+- ${version.replaceAll('.', '\\.')} \\(latest\\)`))
})
