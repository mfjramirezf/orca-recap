// UserPromptSubmit: en los chats de Orca, le pide a Claude cerrar la respuesta con un recap.
// La copia que corre está en la carpeta de skills de Claude; la pone y la quita el plugin de Orca, que
// también escribe el interruptor y el nivel en el archivo de estado.
// La terminal queda fuera: ahí Claude Code ya muestra su propio recap.
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

// Topes por debajo del recap oficial de Claude Code, que se corta en 400 caracteres.
const LEVELS = {
  short: 'a single sentence of up to 120 characters: where the work stands and what comes next',
  normal: '2 sentences adding up to 200 characters: progress of the session and, at the end, the next step',
  detailed:
    '3 to 4 bullets adding up to 400 characters: goal, done, pending and, at the end, the next step or the decision that awaits the user'
}

const root = process.env.ORCA_RECAP_DIR ?? join(homedir(), '.orca-recap')
const path = join(root, 'recap.json')
/** Un archivo vacío por cada conversación a la que se le pidió el recap. */
const asked = join(root, 'chats')
const FORGET_AFTER_MS = 30 * 24 * 60 * 60 * 1000

function readState() {
  let raw
  try {
    raw = readFileSync(path, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return null // el plugin todavía no escribió nada
    throw error
  }
  let state = null
  try {
    state = JSON.parse(raw)
  } catch {
    // queda en null: el error de JSON repetiría el contenido en el registro
  }
  if (typeof state?.enabled !== 'boolean' || !Object.hasOwn(LEVELS, state.level)) {
    throw new Error('unknown content')
  }
  return state
}

/** Lo que identifica a esta pieza en su manifiesto. */
const NAME = 'orca-recap'
const HOMEPAGE = 'https://github.com/mfjramirezf/orca-recap'

/** Si el plugin se desinstaló, esta copia se borra sola: Orca no avisa al desinstalar. */
function removeItself() {
  // La ruta con que Claude lo llamó: `import.meta.url` ya viene con los enlaces resueltos.
  const folder = dirname(dirname(process.argv[1]))
  // Con un enlace de por medio, borrar aquí borraría en otra parte.
  if (['.', '.claude-plugin', 'hooks'].some((part) => lstatSync(join(folder, part)).isSymbolicLink())) return
  const found = JSON.parse(readFileSync(join(folder, '.claude-plugin', 'plugin.json'), 'utf8'))
  if (found.name !== NAME || found.homepage !== HOMEPAGE) return // no es la nuestra
  for (const file of ['.claude-plugin/plugin.json', 'hooks/hooks.json', 'hooks/hook.mjs']) {
    rmSync(join(folder, file), { force: true })
  }
  for (const empty of ['.claude-plugin', 'hooks', '.']) {
    try {
      rmdirSync(join(folder, empty))
    } catch {
      return // alguien guardó algo más ahí, o Windows tiene la carpeta en uso: queda sin efecto igual
    }
  }
}

// Redactado como afirmación y no como orden: las órdenes inyectadas disparan las defensas
// anti-inyección de Claude y acaban mostrándose al usuario.
function instruction(level) {
  return [
    `The user has the chat recap turned on, at the ${level} level.`,
    'Only replies that used tools or moved a task forward carry it: they end with a separate block that starts with "**Recap:**". A direct answer to a question, without tools, ends without a recap, and so does one that is already a summary.',
    'A reply whose exact format the user set (only JSON, only code, a text ready to send) ends without a recap too.',
    `Its length is ${LEVELS[level]}.`,
    'The recap covers the whole session, not just the last reply, in the language of the conversation and in plain product language, without file or function names, and with what was verified kept apart from what is still to be checked.',
    'A turn that ends only to wait for a background process also ends without a recap.'
  ].join(' ')
}

/** Anota que esta conversación ya conoce el recap, y olvida las que llevan un mes sin mensajes. */
function remember(mark) {
  try {
    const known = existsSync(mark)
    mkdirSync(asked, { recursive: true })
    writeFileSync(mark, '')
    if (known) return
    for (const name of readdirSync(asked)) {
      const other = join(asked, name)
      if (Date.now() - statSync(other).mtimeMs > FORGET_AFTER_MS) rmSync(other, { force: true })
    }
  } catch (error) {
    process.stderr.write(`orca-recap: could not record the chat: ${error.message}\n`) // el recap va igual
  }
}

/** Sin este aviso, Claude sigue poniendo el recap por costumbre en la conversación donde ya lo hacía. */
const TURNED_OFF = 'The user has turned the chat recap off: from this reply on, replies end without the "**Recap:**" block.'

function add(text) {
  process.stdout.write(
    JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: text } })
  )
}

function main() {
  if (process.env.CLAUDE_CODE_ENTRYPOINT !== 'orca') return
  const state = readState()
  if (state === null) return
  if (!existsSync(state.home)) {
    if (existsSync(dirname(state.home))) removeItself() // si falta también la de arriba, el disco no está a mano
    return
  }
  const { session_id: session } = JSON.parse(readFileSync(0, 'utf8'))
  const mark = /^[\w-]+$/.test(session ?? '') ? join(asked, session) : null
  if (state.enabled) {
    if (mark) remember(mark)
    add(instruction(state.level))
  } else if (mark && existsSync(mark)) {
    rmSync(mark, { force: true })
    add(TURNED_OFF)
  }
}

try {
  main()
} catch (error) {
  // Código 1 no bloquea: el mensaje del usuario sigue su curso y el error queda en el registro.
  process.stderr.write(`orca-recap: could not read ${path}: ${error.message}\n`)
  process.exitCode = 1
}
