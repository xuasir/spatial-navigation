import { describe, expect, it, vi } from 'vitest'

import { createInputRepeater } from './repeater'

describe('createInputRepeater', () => {
  it('triggers immediately and then repeats on configured cadence', () => {
    vi.useFakeTimers()

    const dispatch = vi.fn()
    const repeater = createInputRepeater(dispatch, { delay: 100, interval: 50 })

    repeater.press('ArrowRight', { type: 'NAV', dir: 'right' })
    expect(dispatch).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(99)
    expect(dispatch).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(1)
    vi.advanceTimersByTime(50)
    expect(dispatch).toHaveBeenCalledTimes(2)

    vi.advanceTimersByTime(50)
    expect(dispatch).toHaveBeenCalledTimes(3)

    repeater.release('ArrowRight')
    vi.advanceTimersByTime(200)
    expect(dispatch).toHaveBeenCalledTimes(3)

    vi.useRealTimers()
  })
})
