import type { Action, Direction, InputMode } from '../types'
import type { RepeatConfig } from './repeater'
import { createInputRepeater } from './repeater'

export interface KeyboardInputSourceOptions {
  dispatch: (action: Action) => void
  setInputMode?: (mode: InputMode) => void
  target?: Pick<Window, 'addEventListener' | 'removeEventListener'>
  repeat?: RepeatConfig
}

const KEY_TO_DIRECTION = new Map<string, Direction>([
  ['ArrowUp', 'up'],
  ['ArrowDown', 'down'],
  ['ArrowLeft', 'left'],
  ['ArrowRight', 'right'],
])

export function createKeyboardInputSource(options: KeyboardInputSourceOptions): () => void {
  const target = options.target ?? (typeof window !== 'undefined' ? window : undefined)
  if (!target) {
    return () => {}
  }

  const repeater = createInputRepeater(options.dispatch, options.repeat)

  const onKeyDown = (event: KeyboardEvent): void => {
    const direction = KEY_TO_DIRECTION.get(event.key)
    if (direction) {
      event.preventDefault()
      options.setInputMode?.('keyboard')
      repeater.press(event.key, { type: 'NAV', dir: direction })
      return
    }

    if (event.key === 'Enter') {
      options.setInputMode?.('keyboard')
      options.dispatch({ type: 'CONFIRM' })
      return
    }

    if (event.key === 'Escape' || event.key === 'Backspace') {
      event.preventDefault()
      options.setInputMode?.('keyboard')
      options.dispatch({ type: 'BACK' })
      return
    }

    if (event.key === 'ContextMenu' || event.key === 'F2') {
      event.preventDefault()
      options.setInputMode?.('keyboard')
      options.dispatch({ type: 'MENU' })
    }
  }

  const onKeyUp = (event: KeyboardEvent): void => {
    if (KEY_TO_DIRECTION.has(event.key)) {
      repeater.release(event.key)
    }
  }

  target.addEventListener('keydown', onKeyDown)
  target.addEventListener('keyup', onKeyUp)

  return () => {
    repeater.stop()
    target.removeEventListener('keydown', onKeyDown)
    target.removeEventListener('keyup', onKeyUp)
  }
}
