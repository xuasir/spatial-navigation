import { describe, expect, it, vi } from 'vitest'

import { createKeyboardInputSource } from './keyboard'

describe('createKeyboardInputSource', () => {
  it('dispatches back action and prevents default for Escape/Backspace', () => {
    const dispatch = vi.fn()
    const setInputMode = vi.fn()

    const listeners = new Map<string, EventListener>()
    const target: Pick<Window, 'addEventListener' | 'removeEventListener'> = {
      addEventListener(event: string, listener: EventListenerOrEventListenerObject) {
        if (typeof listener === 'function') {
          listeners.set(event, listener)
        }
      },
      removeEventListener(event: string) {
        listeners.delete(event)
      },
    }

    createKeyboardInputSource({
      dispatch,
      setInputMode,
      target,
    })

    const escapeEvent = {
      key: 'Escape',
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent
    listeners.get('keydown')?.(escapeEvent)

    const backspaceEvent = {
      key: 'Backspace',
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent
    listeners.get('keydown')?.(backspaceEvent)

    expect(dispatch).toHaveBeenCalledTimes(2)
    expect(dispatch).toHaveBeenNthCalledWith(1, { type: 'BACK' })
    expect(dispatch).toHaveBeenNthCalledWith(2, { type: 'BACK' })
    expect(setInputMode).toHaveBeenCalledWith('keyboard')
    expect(escapeEvent.preventDefault).toHaveBeenCalledOnce()
    expect(backspaceEvent.preventDefault).toHaveBeenCalledOnce()
  })

  it('dispatches menu action for keyboard menu keys', () => {
    const dispatch = vi.fn()
    const setInputMode = vi.fn()

    const listeners = new Map<string, EventListener>()
    const addEventListener = vi.fn(((event: string, listener: EventListenerOrEventListenerObject) => {
      if (typeof listener === 'function') {
        listeners.set(event, listener)
      }
    }) as Window['addEventListener'])
    const removeEventListener = vi.fn(((event: string) => {
      listeners.delete(event)
    }) as Window['removeEventListener'])
    const target: Pick<Window, 'addEventListener' | 'removeEventListener'> = {
      addEventListener,
      removeEventListener,
    }

    const stop = createKeyboardInputSource({
      dispatch,
      setInputMode,
      target,
    })

    const contextMenuEvent = {
      key: 'ContextMenu',
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent
    listeners.get('keydown')?.(contextMenuEvent)

    expect(dispatch).toHaveBeenCalledWith({ type: 'MENU' })
    expect(setInputMode).toHaveBeenCalledWith('keyboard')

    const f2Event = {
      key: 'F2',
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent
    listeners.get('keydown')?.(f2Event)

    expect(dispatch).toHaveBeenCalledWith({ type: 'MENU' })
    expect(dispatch).toHaveBeenCalledTimes(2)

    stop()
    expect(target.removeEventListener).toHaveBeenCalledWith('keydown', expect.any(Function))
    expect(target.removeEventListener).toHaveBeenCalledWith('keyup', expect.any(Function))
  })
})
