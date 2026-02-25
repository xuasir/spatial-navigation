import type { Action } from '../types'

export interface RepeatConfig {
  delay?: number
  interval?: number
}

export interface InputRepeater {
  press: (key: string, action: Action) => void
  release: (key?: string) => void
  stop: () => void
}

const DEFAULT_DELAY = 250
const DEFAULT_INTERVAL = 80

export function createInputRepeater(onTrigger: (action: Action) => void, config: RepeatConfig = {}): InputRepeater {
  const delay = config.delay ?? DEFAULT_DELAY
  const interval = config.interval ?? DEFAULT_INTERVAL

  let activeKey: string | undefined
  let delayTimer: ReturnType<typeof setTimeout> | undefined
  let intervalTimer: ReturnType<typeof setInterval> | undefined

  function clearTimers(): void {
    if (delayTimer) {
      clearTimeout(delayTimer)
      delayTimer = undefined
    }

    if (intervalTimer) {
      clearInterval(intervalTimer)
      intervalTimer = undefined
    }
  }

  function startRepeat(action: Action): void {
    delayTimer = setTimeout(() => {
      intervalTimer = setInterval(() => {
        onTrigger(action)
      }, interval)
    }, delay)
  }

  function press(key: string, action: Action): void {
    if (activeKey === key) {
      return
    }

    clearTimers()
    activeKey = key
    onTrigger(action)
    startRepeat(action)
  }

  function release(key?: string): void {
    if (!activeKey) {
      return
    }

    if (key && key !== activeKey) {
      return
    }

    activeKey = undefined
    clearTimers()
  }

  function stop(): void {
    activeKey = undefined
    clearTimers()
  }

  return {
    press,
    release,
    stop,
  }
}
