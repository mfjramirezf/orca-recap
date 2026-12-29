// La conexión con Claude Code, compartida con el otro plugin (orca-hilo y orca-recap). Orca no deja
// que un plugin le hable a Claude, pero Claude carga solo los plugins que encuentra en `~/.claude/skills`:
// aquí se copia la carpeta `claude/` a una propia. No se toca ningún archivo del usuario, y quitarla es
// borrar lo que se copió.
import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, rmdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const FILES = ['.claude-plugin/plugin.json', 'hooks/hook.mjs', 'hooks/hooks.json']
/** La versión de Node más antigua en que corre el hook. */
const OLDEST_NODE = 18

/** Lo que el panel sabe explicar en el idioma del usuario. */
export type ConnectFailure = 'node-missing' | 'folder-taken'

const pluginRoot = fileURLToPath(new URL('..', import.meta.url))
const source = (file: string) => join(pluginRoot, 'claude', file)
type Manifest = { name?: string; homepage?: string }
const own = JSON.parse(readFileSync(source(FILES[0]), 'utf8')) as Required<Manifest>

/** Orca enlaza `~/.claude/skills` en todos sus perfiles de Claude: una copia los cubre. */
export function claudeFolder(): string {
  const skills = process.env.ORCA_PLUGIN_CLAUDE_SKILLS ?? join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'), 'skills')
  return join(skills, own.name)
}

/** La misma carpeta, como se le muestra al usuario. */
export function shownFolder(): string {
  const folder = claudeFolder()
  return folder.startsWith(homedir()) ? `~${folder.slice(homedir().length)}` : folder
}

function readOrNull(path: string): string | null {
  try {
    return readFileSync(path, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
}

/** Temporal + rename: quien lee nunca alcanza un archivo a medio escribir. */
export function writeWhole(path: string, text: string): void {
  const temporary = `${path}.${randomUUID()}.tmp`
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(temporary, text, { flag: 'wx' })
  try {
    renameSync(temporary, path)
  } catch (error) {
    rmSync(temporary, { force: true })
    throw error
  }
}

/** Un enlace llevaría a escribir o borrar en otra parte: esa carpeta no se toca. */
function hasLinks(): boolean {
  return ['.', '.claude-plugin', 'hooks'].some(
    (folder) => lstatSync(join(claudeFolder(), folder), { throwIfNoEntry: false })?.isSymbolicLink() === true
  )
}

export function connected(): boolean {
  if (hasLinks()) return false
  const text = readOrNull(join(claudeFolder(), FILES[0]))
  if (text === null) return false
  try {
    const found = JSON.parse(text) as Manifest
    return found.name === own.name && found.homepage === own.homepage
  } catch {
    return false // no es la nuestra
  }
}

function copyFiles(): void {
  // El manifiesto va al final: Claude no ve el plugin hasta que está completo.
  for (const file of [...FILES].reverse()) {
    const text = readFileSync(source(file), 'utf8')
    const target = join(claudeFolder(), file)
    if (readOrNull(target) !== text) writeWhole(target, text)
  }
}

/** Quien ya conectó recibe la pieza que trae esta versión; nunca conecta por su cuenta. */
export function updateConnection(): void {
  if (connected()) copyFiles()
}

async function nodeRuns(): Promise<boolean> {
  try {
    const { stdout } = await promisify(execFile)('node', ['--version'], { timeout: 5_000, windowsHide: true })
    return Number(stdout.match(/^v(\d+)/)?.[1]) >= OLDEST_NODE
  } catch {
    return false
  }
}

export async function connect(): Promise<ConnectFailure | null> {
  if (connected()) {
    copyFiles()
    return null
  }
  if (!(await nodeRuns())) return 'node-missing'
  if (existsSync(claudeFolder()) || hasLinks()) return 'folder-taken'
  try {
    copyFiles()
  } catch (error) {
    removeFiles() // a medio copiar, la carpeta parecería ajena en el próximo intento
    throw error
  }
  return null
}

/** Borra solo lo que se copió; si alguien dejó algo más en la carpeta, se conserva. */
function removeFiles(): void {
  for (const file of FILES) rmSync(join(claudeFolder(), file), { force: true })
  for (const folder of ['.claude-plugin', 'hooks', '.']) {
    try {
      rmdirSync(join(claudeFolder(), folder))
    } catch (error) {
      if (!['ENOTEMPTY', 'ENOENT'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error
    }
  }
}

export function disconnect(): void {
  if (connected()) removeFiles()
}

/**
 * La carpeta que desaparece al desinstalar. Orca guarda cada versión en `<autor>.<plugin>/<huella>`, y al
 * actualizar cambia la huella: se anota la de arriba.
 */
export function installedAt(): string {
  const root = pluginRoot.replace(/[\\/]$/, '')
  const above = dirname(root)
  return /^[\w-]+\.[\w-]+$/.test(basename(above)) ? above : root
}
