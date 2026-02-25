import { describe, expect, it, vi } from 'vitest'

import { createRuntime } from './runtime'

describe('runtime', () => {
  it('keeps state consistent after node unregister', () => {
    const runtime = createRuntime()
    runtime.registerScope({ id: 'home' })
    runtime.setActiveScope('home')

    const cleanupA = runtime.registerNode({ id: 'a', scopeId: 'home', index: { order: 0 } })
    runtime.registerNode({ id: 'b', scopeId: 'home', index: { order: 1 } })

    expect(runtime.getState().focusedNodeId).toBe('a')
    cleanupA()

    expect(runtime.getState().focusedNodeId).toBe('b')
  })

  it('supports grid navigation and skips disabled nodes', () => {
    const runtime = createRuntime()
    runtime.registerScope({ id: 'grid' })
    runtime.setActiveScope('grid')

    runtime.registerNode({ id: 'n00', scopeId: 'grid', index: { row: 0, col: 0, order: 0 } })
    runtime.registerNode({ id: 'n01', scopeId: 'grid', index: { row: 0, col: 1, order: 1 }, disabled: true })
    runtime.registerNode({ id: 'n10', scopeId: 'grid', index: { row: 1, col: 0, order: 2 } })
    runtime.registerNode({ id: 'n11', scopeId: 'grid', index: { row: 1, col: 1, order: 3 } })

    runtime.dispatch({ type: 'NAV', dir: 'right' })
    expect(runtime.getState().focusedNodeId).toBe('n10')

    runtime.dispatch({ type: 'NAV', dir: 'down' })
    expect(runtime.getState().focusedNodeId).toBe('n11')

    runtime.dispatch({ type: 'NAV', dir: 'left' })
    expect(runtime.getState().focusedNodeId).toBe('n10')
  })

  it('prioritizes explicit neighbors over index navigation', () => {
    const runtime = createRuntime()
    runtime.registerScope({ id: 'menu' })
    runtime.setActiveScope('menu')

    runtime.registerNode({ id: 'a', scopeId: 'menu', index: { order: 0 }, neighbors: { right: 'c' } })
    runtime.registerNode({ id: 'b', scopeId: 'menu', index: { order: 1 } })
    runtime.registerNode({ id: 'c', scopeId: 'menu', index: { order: 2 } })

    runtime.dispatch({ type: 'NAV', dir: 'right' })
    expect(runtime.getState().focusedNodeId).toBe('c')
  })

  it('restores previous focus with BACK when scope restoreFocus is enabled', () => {
    const runtime = createRuntime()
    runtime.registerScope({ id: 'dialog', restoreFocus: true })
    runtime.setActiveScope('dialog')

    runtime.registerNode({ id: 'first', scopeId: 'dialog', index: { order: 0 } })
    runtime.registerNode({ id: 'second', scopeId: 'dialog', index: { order: 1 } })

    runtime.dispatch({ type: 'NAV', dir: 'right' })
    expect(runtime.getState().focusedNodeId).toBe('second')

    runtime.dispatch({ type: 'BACK' })
    expect(runtime.getState().focusedNodeId).toBe('first')
  })

  it('prevents escaping trapped scopes on BACK', () => {
    const runtime = createRuntime()
    runtime.registerScope({ id: 'parent' })
    runtime.registerScope({ id: 'child', parentId: 'parent', trap: true })

    runtime.registerNode({ id: 'p1', scopeId: 'parent', index: { order: 0 } })
    runtime.registerNode({ id: 'c1', scopeId: 'child', index: { order: 0 } })

    runtime.setActiveScope('child')
    runtime.dispatch({ type: 'BACK' })

    expect(runtime.getState().activeScopeId).toBe('child')
  })

  it('dispatches confirm/back callbacks on focused node', () => {
    const onConfirm = vi.fn()
    const onBack = vi.fn()
    const onMenu = vi.fn()

    const runtime = createRuntime()
    runtime.registerScope({ id: 'screen' })
    runtime.setActiveScope('screen')

    runtime.registerNode({
      id: 'button',
      scopeId: 'screen',
      index: { order: 0 },
      onConfirm,
      onBack,
      onMenu,
    })

    runtime.dispatch({ type: 'CONFIRM' })
    runtime.dispatch({ type: 'BACK' })
    runtime.dispatch({ type: 'MENU' })

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onBack).toHaveBeenCalledTimes(1)
    expect(onMenu).toHaveBeenCalledTimes(1)
  })

  it('keeps focus when parent scope has no focusable node on boundary navigation', () => {
    const runtime = createRuntime()
    runtime.registerScope({ id: 'dashboard', parentId: 'root' })
    runtime.setActiveScope('dashboard')

    runtime.registerNode({ id: 'card', scopeId: 'dashboard', index: { order: 0 } })
    expect(runtime.getState().focusedNodeId).toBe('card')

    runtime.dispatch({ type: 'NAV', dir: 'left' })

    const state = runtime.getState()
    expect(state.activeScopeId).toBe('dashboard')
    expect(state.focusedNodeId).toBe('card')
  })

  it('keeps focus when parent scope has no focusable node on BACK', () => {
    const runtime = createRuntime()
    runtime.registerScope({ id: 'dashboard', parentId: 'root' })
    runtime.setActiveScope('dashboard')

    runtime.registerNode({ id: 'card', scopeId: 'dashboard', index: { order: 0 } })
    expect(runtime.getState().focusedNodeId).toBe('card')

    runtime.dispatch({ type: 'BACK' })

    const state = runtime.getState()
    expect(state.activeScopeId).toBe('dashboard')
    expect(state.focusedNodeId).toBe('card')
  })

  it('switches primary tabs via TAB_NAV and wraps around', () => {
    const runtime = createRuntime()
    runtime.registerScope({ id: 'screen' })
    runtime.setActiveScope('screen')

    runtime.registerNode({ id: 'tab-home', scopeId: 'screen', tabLevel: 'primary', index: { order: 0 } })
    runtime.registerNode({ id: 'tab-store', scopeId: 'screen', tabLevel: 'primary', index: { order: 1 } })
    runtime.registerNode({ id: 'card-1', scopeId: 'screen', index: { order: 10 } })

    expect(runtime.getState().focusedNodeId).toBe('tab-home')

    runtime.dispatch({ type: 'TAB_NAV', level: 'primary', dir: 'next' })
    expect(runtime.getState().focusedNodeId).toBe('tab-store')

    runtime.dispatch({ type: 'TAB_NAV', level: 'primary', dir: 'next' })
    expect(runtime.getState().focusedNodeId).toBe('tab-home')
  })

  it('switches secondary tabs even when focus is outside the tab row', () => {
    const runtime = createRuntime()
    runtime.registerScope({ id: 'screen' })
    runtime.setActiveScope('screen')

    runtime.registerNode({ id: 'tab-home', scopeId: 'screen', tabLevel: 'primary', index: { order: 0 } })
    runtime.registerNode({ id: 'filter-all', scopeId: 'screen', tabLevel: 'secondary', index: { order: 10 } })
    runtime.registerNode({ id: 'filter-owned', scopeId: 'screen', tabLevel: 'secondary', index: { order: 11 } })
    runtime.registerNode({ id: 'game-card', scopeId: 'screen', index: { order: 20 } })

    runtime.dispatch({ type: 'NAV', dir: 'right' })
    runtime.dispatch({ type: 'NAV', dir: 'right' })
    runtime.dispatch({ type: 'NAV', dir: 'right' })
    expect(runtime.getState().focusedNodeId).toBe('game-card')

    runtime.dispatch({ type: 'TAB_NAV', level: 'secondary', dir: 'next' })
    expect(runtime.getState().focusedNodeId).toBe('filter-all')

    runtime.dispatch({ type: 'TAB_NAV', level: 'secondary', dir: 'next' })
    expect(runtime.getState().focusedNodeId).toBe('filter-owned')

    runtime.dispatch({ type: 'TAB_NAV', level: 'secondary', dir: 'prev' })
    expect(runtime.getState().focusedNodeId).toBe('filter-all')
  })
})
