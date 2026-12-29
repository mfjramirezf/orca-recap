import { randomUUID } from 'node:crypto'
import type { OrcaWorkerApi } from 'orca/worker'
import { connect, shownFolder } from './claude'
import { fill } from './locale.ts'
import { messagesFor } from './messages'
import { chosenLocale, describe, hint, label, look, nextLevel, stateOwner, toState, writeState, type RecapState } from './state'

let current: RecapState = { enabled: false, level: 'normal' }
let closed = false
let instance = ''

/** Plazo para que el segundo clic cuente como doble clic. */
export const DOUBLE_CLICK_MS = 450

/** Corre las tareas de a una, en el orden en que llegan. */
function inOrder() {
  let queue: Promise<unknown> = Promise.resolve()
  return <T>(task: () => Promise<T>): Promise<T> => {
    const result = queue.then(task)
    queue = result.catch(() => undefined) // el error le llega a quien encoló, no al siguiente
    return result
  }
}

export default async function activate(orca: OrcaWorkerApi): Promise<void> {
  closed = false
  instance = randomUUID()
  let say = messagesFor(chosenLocale({}))
  // Clics y cambios de ajustes pasan de a uno: dos clics seguidos no leen el mismo valor viejo.
  const enqueue = inOrder()

  const readState = async (): Promise<RecapState> => {
    const settings = await orca.settings.get()
    say = messagesFor(chosenLocale(settings))
    return toState(settings)
  }

  const publish = async (state: RecapState): Promise<void> => {
    if (closed) return // `deactivate` ya dejó el recap apagado
    writeState(state, instance)
    current = state
    // Si la barra no responde, el recap y el ajuste igual tienen que quedar de acuerdo.
    await orca.host
      .call('statusBar.update', { id: 'recap', text: label(state), ...look(state), tooltip: hint(state, say) })
      .catch((error: unknown) => orca.log(`Could not update the status bar: ${String(error)}`))
  }
  /** Primero el archivo y después el ajuste; si el segundo falla, el primero vuelve atrás. */
  const save = async (before: RecapState, state: RecapState, key: 'enabled' | 'level'): Promise<void> => {
    await publish(state)
    try {
      await orca.settings.set(key, state[key])
    } catch (error) {
      await publish(before)
      throw error
    }
  }

  /**
   * Pone la pieza de Claude, o la actualiza. Va también con el recap apagado: Claude carga sus plugins al
   * abrir el chat, así que solo si ya está ahí se puede encender a mitad de una conversación.
   * Devuelve por qué no se pudo; null si está.
   */
  const prepare = async (): Promise<string | null> => {
    const failure = await connect()
    if (failure === null) return null
    return failure === 'node-missing' ? say.nodeMissing : fill(say.folderTaken, { path: shownFolder() })
  }
  /** Lo que dicen los ajustes; si no se puede cumplir, el recap queda apagado también ahí. */
  const applySettings = async (): Promise<void> => {
    const state = await readState()
    const failure = await prepare()
    if (failure === null) return publish(state)
    orca.log(failure)
    if (!state.enabled) return publish(state)
    await publish({ ...state, enabled: false })
    await orca.settings.set('enabled', false)
  }

  const toggle = () =>
    enqueue(async () => {
      const before = await readState()
      const state = { ...before, enabled: !before.enabled }
      const failure = state.enabled ? await prepare() : null
      if (failure !== null) return failure
      await save(before, state, 'enabled')
      return state.enabled ? `${describe(state, say)}. ${say.reopen}` : describe(state, say)
    })

  const cycleLevel = () =>
    enqueue(async () => {
      const before = await readState()
      const state = { ...before, level: nextLevel(before.level) }
      await save(before, state, 'level')
      return describe(state, say)
    })

  orca.commands.register('toggle', toggle)
  orca.commands.register('cycle-level', cycleLevel)

  // El botón de la barra: un clic cambia el nivel y dos seguidos encienden o apagan. El primer
  // clic espera un instante por si llega el segundo; por eso el nivel cambia con ese retraso.
  let pendingClick: ReturnType<typeof setTimeout> | undefined
  orca.commands.register('press', () => {
    if (pendingClick === undefined) {
      pendingClick = setTimeout(() => {
        pendingClick = undefined
        cycleLevel().catch((error: unknown) =>
          orca.log(`Could not change the level: ${String(error)}`)
        )
      }, DOUBLE_CLICK_MS)
      return
    }
    clearTimeout(pendingClick)
    pendingClick = undefined
    return toggle()
  })

  // Cambios hechos desde los ajustes de Orca.
  orca.settings.onDidChange(() => {
    enqueue(applySettings).catch((error: unknown) =>
      orca.log(`Could not apply the setting: ${String(error)}`)
    )
  })

  await enqueue(applySettings)
}

/** Sin plugin no hay interruptor a la vista, así que el recap también se apaga. */
export function deactivate(): void {
  closed = true
  // Si otra copia ya escribió el archivo (la versión nueva, al actualizar), el estado es suyo.
  const owner = stateOwner()
  if (owner !== null && owner !== instance) return
  writeState({ ...current, enabled: false }, instance)
}
