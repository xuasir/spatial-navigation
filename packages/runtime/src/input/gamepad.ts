import type { Action, Direction, InputMode } from '../types'
import type { RepeatConfig } from './repeater'
import { createInputRepeater } from './repeater'

export interface GamepadInputSourceOptions {
  dispatch: (action: Action) => void
  setInputMode?: (mode: InputMode) => void
  deadzone?: number
  repeat?: RepeatConfig
  windowObject?: Pick<Window, 'requestAnimationFrame' | 'cancelAnimationFrame' | 'addEventListener' | 'removeEventListener'>
  gamepadProvider?: () => readonly (Gamepad | null)[]
}

interface ButtonState {
  confirm: boolean
  back: boolean
  menu: boolean
  primaryTabPrev: boolean
  primaryTabNext: boolean
  secondaryTabPrev: boolean
  secondaryTabNext: boolean
}

const DEFAULT_DEADZONE = 0.2
const TRIGGER_PRESS_THRESHOLD = 0.5

function isButtonPressed(button: GamepadButton | undefined): boolean {
  if (!button) {
    return false
  }

  return button.pressed || button.value > TRIGGER_PRESS_THRESHOLD
}

export function resolveGamepadDirection(axisX: number, axisY: number, deadzone: number, dpad: Partial<Record<Direction, boolean>>): Direction | undefined {
  if (dpad.left)
    return 'left'
  if (dpad.right)
    return 'right'
  if (dpad.up)
    return 'up'
  if (dpad.down)
    return 'down'

  if (Math.abs(axisX) < deadzone && Math.abs(axisY) < deadzone) {
    return undefined
  }

  if (Math.abs(axisX) >= Math.abs(axisY)) {
    return axisX > 0 ? 'right' : 'left'
  }

  return axisY > 0 ? 'down' : 'up'
}

export function createGamepadInputSource(options: GamepadInputSourceOptions): () => void {
  const windowObject = options.windowObject ?? (typeof window !== 'undefined' ? window : undefined)
  const gamepadProvider = options.gamepadProvider ?? (typeof navigator !== 'undefined' && navigator.getGamepads
    ? () => navigator.getGamepads()
    : undefined)

  if (!windowObject || !gamepadProvider) {
    return () => {}
  }

  const deadzone = options.deadzone ?? DEFAULT_DEADZONE
  const repeater = createInputRepeater(options.dispatch, options.repeat)

  let rafId: number | undefined
  let previousButtons: ButtonState = {
    confirm: false,
    back: false,
    menu: false,
    primaryTabPrev: false,
    primaryTabNext: false,
    secondaryTabPrev: false,
    secondaryTabNext: false,
  }

  const tick = (): void => {
    const gamepads = gamepadProvider()
    const primary = gamepads.find(Boolean)

    if (!primary) {
      repeater.release()
      previousButtons = {
        confirm: false,
        back: false,
        menu: false,
        primaryTabPrev: false,
        primaryTabNext: false,
        secondaryTabPrev: false,
        secondaryTabNext: false,
      }
      rafId = windowObject.requestAnimationFrame(tick)
      return
    }

    const axisX = primary.axes[0] ?? 0
    const axisY = primary.axes[1] ?? 0

    const dpad = {
      up: Boolean(primary.buttons[12]?.pressed),
      down: Boolean(primary.buttons[13]?.pressed),
      left: Boolean(primary.buttons[14]?.pressed),
      right: Boolean(primary.buttons[15]?.pressed),
    }

    const direction = resolveGamepadDirection(axisX, axisY, deadzone, dpad)
    if (direction) {
      options.setInputMode?.('gamepad')
      repeater.press(`dir:${direction}`, { type: 'NAV', dir: direction })
    }
    else {
      repeater.release()
    }

    const confirm = isButtonPressed(primary.buttons[0])
    const back = isButtonPressed(primary.buttons[1])
    const menu = isButtonPressed(primary.buttons[9])
    const primaryTabPrev = isButtonPressed(primary.buttons[4])
    const primaryTabNext = isButtonPressed(primary.buttons[5])
    const secondaryTabPrev = isButtonPressed(primary.buttons[6])
    const secondaryTabNext = isButtonPressed(primary.buttons[7])

    if (confirm && !previousButtons.confirm) {
      options.setInputMode?.('gamepad')
      options.dispatch({ type: 'CONFIRM' })
    }

    if (back && !previousButtons.back) {
      options.setInputMode?.('gamepad')
      options.dispatch({ type: 'BACK' })
    }

    if (menu && !previousButtons.menu) {
      options.setInputMode?.('gamepad')
      options.dispatch({ type: 'MENU' })
    }

    if (primaryTabPrev && !previousButtons.primaryTabPrev) {
      options.setInputMode?.('gamepad')
      options.dispatch({ type: 'TAB_NAV', level: 'primary', dir: 'prev' })
    }

    if (primaryTabNext && !previousButtons.primaryTabNext) {
      options.setInputMode?.('gamepad')
      options.dispatch({ type: 'TAB_NAV', level: 'primary', dir: 'next' })
    }

    if (secondaryTabPrev && !previousButtons.secondaryTabPrev) {
      options.setInputMode?.('gamepad')
      options.dispatch({ type: 'TAB_NAV', level: 'secondary', dir: 'prev' })
    }

    if (secondaryTabNext && !previousButtons.secondaryTabNext) {
      options.setInputMode?.('gamepad')
      options.dispatch({ type: 'TAB_NAV', level: 'secondary', dir: 'next' })
    }

    previousButtons = {
      confirm,
      back,
      menu,
      primaryTabPrev,
      primaryTabNext,
      secondaryTabPrev,
      secondaryTabNext,
    }
    rafId = windowObject.requestAnimationFrame(tick)
  }

  const onReconnect = (): void => {
    if (rafId == null) {
      rafId = windowObject.requestAnimationFrame(tick)
    }
  }

  windowObject.addEventListener('gamepadconnected', onReconnect)
  windowObject.addEventListener('gamepaddisconnected', onReconnect)

  rafId = windowObject.requestAnimationFrame(tick)

  return () => {
    repeater.stop()
    if (rafId != null) {
      windowObject.cancelAnimationFrame(rafId)
    }

    windowObject.removeEventListener('gamepadconnected', onReconnect)
    windowObject.removeEventListener('gamepaddisconnected', onReconnect)
  }
}
