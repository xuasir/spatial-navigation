import { describe, expect, it, vi } from 'vitest'

import { createGamepadInputSource, resolveGamepadDirection } from './gamepad'

describe('resolveGamepadDirection', () => {
  it('respects deadzone and axis priority', () => {
    expect(resolveGamepadDirection(0.1, 0.1, 0.2, {})).toBeUndefined()
    expect(resolveGamepadDirection(0.3, 0.1, 0.2, {})).toBe('right')
    expect(resolveGamepadDirection(0.1, -0.6, 0.2, {})).toBe('up')
  })

  it('prioritizes dpad over analog sticks', () => {
    expect(resolveGamepadDirection(0.9, 0, 0.2, { left: true })).toBe('left')
    expect(resolveGamepadDirection(-0.9, 0, 0.2, { right: true })).toBe('right')
  })
})

describe('createGamepadInputSource', () => {
  it('dispatches actions when gamepad reconnects and button edges are detected', () => {
    const dispatch = vi.fn()
    const setInputMode = vi.fn()

    const listeners = new Map<string, Set<() => void>>()
    let nextFrame: (() => void) | undefined

    const windowObject = {
      requestAnimationFrame: vi.fn((cb: () => void) => {
        nextFrame = cb
        return 1
      }),
      cancelAnimationFrame: vi.fn(),
      addEventListener: vi.fn((event: string, cb: () => void) => {
        if (!listeners.has(event))
          listeners.set(event, new Set())
        listeners.get(event)!.add(cb)
      }),
      removeEventListener: vi.fn((event: string, cb: () => void) => {
        listeners.get(event)?.delete(cb)
      }),
    }

    let connected = false

    const createButton = (pressed: boolean): GamepadButton => ({
      pressed,
      touched: pressed,
      value: pressed ? 1 : 0,
    })

    const createPad = (): Gamepad => ({
      connected: true,
      id: 'pad-1',
      index: 0,
      mapping: 'standard',
      timestamp: Date.now(),
      axes: [0.6, 0],
      buttons: [
        createButton(true),
        createButton(false),
        createButton(false),
        createButton(false),
        createButton(true),
        createButton(false),
        createButton(false),
        createButton(true),
        createButton(false),
        createButton(true),
        createButton(false),
        createButton(false),
        createButton(false),
        createButton(false),
        createButton(false),
        createButton(false),
        createButton(false),
      ],
      vibrationActuator: {} as GamepadHapticActuator,
    })

    const gamepadProvider = () => {
      if (!connected) {
        return [null] as const
      }

      return [createPad()] as const
    }

    const stop = createGamepadInputSource({
      dispatch,
      setInputMode,
      windowObject,
      gamepadProvider,
      repeat: { delay: 9999, interval: 9999 },
    })

    expect(nextFrame).toBeTypeOf('function')
    nextFrame?.()

    connected = true
    listeners.get('gamepadconnected')?.forEach(cb => cb())
    nextFrame?.()

    expect(dispatch).toHaveBeenCalledWith({ type: 'NAV', dir: 'right' })
    expect(dispatch).toHaveBeenCalledWith({ type: 'CONFIRM' })
    expect(dispatch).toHaveBeenCalledWith({ type: 'MENU' })
    expect(dispatch).toHaveBeenCalledWith({ type: 'TAB_NAV', level: 'primary', dir: 'prev' })
    expect(dispatch).toHaveBeenCalledWith({ type: 'TAB_NAV', level: 'secondary', dir: 'next' })
    expect(setInputMode).toHaveBeenCalledWith('gamepad')

    stop()
    expect(windowObject.cancelAnimationFrame).toHaveBeenCalled()
  })
})
