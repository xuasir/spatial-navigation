import type { Rect } from './types'

import { describe, expect, it, vi } from 'vitest'
import { createRuntime } from './runtime'
import { createSpatialNavigatorPlugin } from './spatial'

function makeRect(left: number, top: number, width = 80, height = 80): Rect {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
  }
}

describe('createSpatialNavigatorPlugin', () => {
  it('resolves spatial fallback when index navigation is unavailable', () => {
    const plugin = createSpatialNavigatorPlugin()
    const runtime = createRuntime({
      navigatorPlugins: [plugin],
    })

    runtime.registerScope({ id: 'home' })
    runtime.setActiveScope('home')

    runtime.registerNode({
      id: 'center',
      scopeId: 'home',
      measure: () => makeRect(0, 0),
    })

    runtime.registerNode({
      id: 'right',
      scopeId: 'home',
      measure: () => makeRect(240, 10),
    })

    runtime.registerNode({
      id: 'down',
      scopeId: 'home',
      measure: () => makeRect(20, 220),
    })

    runtime.dispatch({ type: 'NAV', dir: 'right' })
    expect(runtime.getState().focusedNodeId).toBe('right')

    runtime.dispatch({ type: 'NAV', dir: 'left' })
    expect(runtime.getState().focusedNodeId).toBe('center')
  })

  it('uses rect cache and supports manual invalidation', () => {
    const plugin = createSpatialNavigatorPlugin({
      cacheMaxAge: 1000,
    })

    const measureCenter = vi.fn(() => makeRect(0, 0))
    const measureRight = vi.fn(() => makeRect(220, 0))

    const runtime = createRuntime({
      navigatorPlugins: [plugin],
    })

    runtime.registerScope({ id: 'cache' })
    runtime.setActiveScope('cache')

    runtime.registerNode({
      id: 'center',
      scopeId: 'cache',
      measure: measureCenter,
    })

    runtime.registerNode({
      id: 'right',
      scopeId: 'cache',
      measure: measureRight,
    })

    runtime.dispatch({ type: 'NAV', dir: 'right' })
    runtime.dispatch({ type: 'NAV', dir: 'left' })

    expect(measureCenter).toHaveBeenCalledTimes(1)
    expect(measureRight).toHaveBeenCalledTimes(1)

    plugin.invalidate()

    runtime.dispatch({ type: 'NAV', dir: 'right' })

    expect(measureCenter).toHaveBeenCalledTimes(2)
    expect(measureRight).toHaveBeenCalledTimes(2)
  })
})
