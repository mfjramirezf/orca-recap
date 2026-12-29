import { readFileSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { installedAt, shownFolder, writeWhole } from './claude'
import type { messagesFor } from './messages'
import { fill } from './locale.ts'

type Messages = ReturnType<typeof messagesFor>

export const LEVELS = ['short', 'normal', 'detailed'] as const
export type Level = (typeof LEVELS)[number]
export type RecapState = { enabled: boolean; level: Level }

/** El interruptor y el nivel, donde el hook los lee. */
const statePath = () =>
  join(process.env.ORCA_RECAP_DIR ?? join(homedir(), '.orca-recap'), 'recap.json')

export function toState(settings: Record<string, unknown>): RecapState {
  const level = LEVELS.find((candidate) => candidate === settings.level) ?? 'normal'
  return { enabled: settings.enabled === true, level }
}

export function nextLevel(level: Level): Level {
  return LEVELS[(LEVELS.indexOf(level) + 1) % LEVELS.length]
}

// La palabra cambia de largo con el nivel, para leerlo de un vistazo en la barra.
const WORDS: Record<Level, string> = { short: 'Rec.p', normal: 'Recap', detailed: 'Recaap' }

/** Texto del botón en la barra inferior. */
export function label(state: RecapState): string {
  return state.enabled ? WORDS[state.level] : 'Recap'
}

/** Estado en palabras: el texto al pasar el mouse y lo que responden los comandos. */
export function describe(state: RecapState, say: Messages): string {
  return fill(state.enabled ? say.recapOn : say.recapOff, { level: say[state.level] })
}

/** Orca rechaza la actualización entera si el texto al pasar el mouse se excede. */
export const TOOLTIP_LIMIT = 256
export const clip = (text: string, limit = TOOLTIP_LIMIT) => (text.length > limit ? `${text.slice(0, limit - 1)}…` : text)

/** El texto del botón al pasar el mouse. Antes de encender dice qué se agrega a Claude y dónde. */
export function hint(state: RecapState, say: Messages): string {
  return clip(`${describe(state, say)}\n${fill(state.enabled ? say.clickOn : say.clickOff, { path: shownFolder() })}`)
}

/**
 * `owner` anota qué copia del plugin escribió el archivo: al actualizarlo, la copia vieja se cierra
 * después de que la nueva ya escribió, y así sabe que el archivo ya no es suyo. `home` le permite al
 * hook notar que el plugin se desinstaló.
 */
export function writeState(state: RecapState, owner: string): void {
  try {
    writeWhole(statePath(), `${JSON.stringify({ enabled: state.enabled, level: state.level, owner, home: installedAt() })}\n`)
  } catch (error) {
    if (state.enabled) throw error
    rmSync(statePath(), { force: true }) // sin espacio no se puede anotar el apagado, pero sin archivo el hook calla
  }
}

/** Qué copia del plugin escribió el archivo por última vez; null si no existe o no se puede leer. */
export function stateOwner(): string | null {
  try {
    const owner = JSON.parse(readFileSync(statePath(), 'utf8')).owner
    return typeof owner === 'string' ? owner : null
  } catch {
    return null
  }
}

// Apagado se distingue por ícono y color: la barra no admite texto tachado, y los tachados con
// caracteres combinables se dibujan desalineados.
export function look(state: RecapState): { icon: 'file-text' | 'pause'; tone: 'neutral' | 'warning' } {
  return state.enabled ? { icon: 'file-text', tone: 'neutral' } : { icon: 'pause', tone: 'warning' }
}

/** El idioma de los textos. Orca solo se lo dice a los paneles, y este plugin no tiene: se elige en los ajustes. */
export function chosenLocale(settings: Record<string, unknown>): string {
  const { language } = settings
  return typeof language === 'string' && language !== 'auto' ? language : Intl.DateTimeFormat().resolvedOptions().locale
}
