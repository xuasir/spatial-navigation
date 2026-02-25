/* @vitest-environment jsdom */

import { describe, expect, it, vi } from 'vitest'

import { createDomNodeBridge, ensureFocusedNodeVisible } from './index'

describe('dom bridge', () => {
  it('measures and focuses element', () => {
    const element = document.createElement('button')
    document.body.appendChild(element)

    const bridge = createDomNodeBridge(element)
    const focusSpy = vi.spyOn(element, 'focus')

    bridge.focus?.()
    expect(focusSpy).toHaveBeenCalledOnce()

    const rect = bridge.measure?.()
    expect(rect?.width).toBeTypeOf('number')
  })

  it('ensures focused node is visible', () => {
    const element = document.createElement('div')
    const scrollSpy = vi.fn()
    element.scrollIntoView = scrollSpy

    ensureFocusedNodeVisible('node-1', {
      getElementByNodeId: id => id === 'node-1' ? element : null,
    })

    expect(scrollSpy).toHaveBeenCalledOnce()
  })
})
