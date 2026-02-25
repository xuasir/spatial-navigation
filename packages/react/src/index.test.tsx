/* @vitest-environment jsdom */

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useEffect } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { FocusScope } from './focus-scope'
import { Focusable } from './focusable'
import { useConsoleUI } from './hooks'
import { ConsoleUIProvider } from './provider'

describe('@spatial-navigation/react', () => {
  function mockElementRect(element: HTMLElement, left: number, top: number, width = 100, height = 100): void {
    const right = left + width
    const bottom = top + height

    Object.defineProperty(element, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({
        x: left,
        y: top,
        left,
        top,
        right,
        bottom,
        width,
        height,
        toJSON: () => ({}),
      }),
    })
  }

  it('updates data-focused when navigating', async () => {
    render(
      <ConsoleUIProvider inputSources={{ gamepad: false }}>
        <FocusScope id="home" defaultFocusId="a">
          <Focusable id="a" index={{ order: 0 }}>A</Focusable>
          <Focusable id="b" index={{ order: 1 }}>B</Focusable>
        </FocusScope>
      </ConsoleUIProvider>,
    )

    const a = screen.getByText('A')
    const b = screen.getByText('B')

    await waitFor(() => {
      expect(a.getAttribute('data-focused')).toBe('true')
      expect(b.getAttribute('data-focused')).toBe('false')
    })

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    fireEvent.keyUp(window, { key: 'ArrowRight' })

    await waitFor(() => {
      expect(a.getAttribute('data-focused')).toBe('false')
      expect(b.getAttribute('data-focused')).toBe('true')
    })
  })

  it('triggers confirm and back callbacks', async () => {
    const onConfirm = vi.fn()
    const onBack = vi.fn()
    const onMenu = vi.fn()

    render(
      <ConsoleUIProvider inputSources={{ gamepad: false }}>
        <FocusScope id="menu" defaultFocusId="item">
          <Focusable id="item" index={{ order: 0 }} onConfirm={onConfirm} onBack={onBack} onMenu={onMenu}>Item</Focusable>
        </FocusScope>
      </ConsoleUIProvider>,
    )

    fireEvent.keyDown(window, { key: 'Enter' })
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.keyDown(window, { key: 'ContextMenu' })

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledOnce()
      expect(onBack).toHaveBeenCalledOnce()
      expect(onMenu).toHaveBeenCalledOnce()
    })
  })

  it('restores parent scope focus when child scope unmounts', async () => {
    function TestHarness({ showDialog }: { showDialog: boolean }) {
      return (
        <ConsoleUIProvider inputSources={{ gamepad: false }}>
          <FocusScope id="home" active={!showDialog} defaultFocusId="home-item">
            <Focusable id="home-item" index={{ order: 0 }}>Home Item</Focusable>
            {showDialog
              ? (
                  <FocusScope id="dialog" active={showDialog} trap restoreFocus defaultFocusId="dialog-item">
                    <Focusable id="dialog-item" index={{ order: 0 }}>Dialog Item</Focusable>
                  </FocusScope>
                )
              : null}
          </FocusScope>
        </ConsoleUIProvider>
      )
    }

    const view = render(<TestHarness showDialog />)
    const { rerender } = view
    const scoped = within(view.container)

    const homeItem = scoped.getByText('Home Item')
    const dialogItem = scoped.getByText('Dialog Item')
    await waitFor(() => {
      expect(dialogItem.getAttribute('data-focused')).toBe('true')
    })

    rerender(<TestHarness showDialog={false} />)

    await waitFor(() => {
      expect(homeItem.getAttribute('data-focused')).toBe('true')
    })
  })

  it('restores parent scope focus when child scope becomes inactive', async () => {
    function TestHarness({ showDialog }: { showDialog: boolean }) {
      return (
        <ConsoleUIProvider inputSources={{ gamepad: false }}>
          <FocusScope id="home" active={!showDialog} defaultFocusId="home-item">
            <Focusable id="home-item" index={{ order: 0 }}>Home Item</Focusable>
            <FocusScope id="dialog" active={showDialog} trap restoreFocus defaultFocusId="dialog-item">
              <Focusable id="dialog-item" index={{ order: 0 }}>Dialog Item</Focusable>
            </FocusScope>
          </FocusScope>
        </ConsoleUIProvider>
      )
    }

    const view = render(<TestHarness showDialog />)
    const { rerender } = view
    const scoped = within(view.container)

    const homeItem = scoped.getByText('Home Item')
    const dialogItem = scoped.getByText('Dialog Item')
    await waitFor(() => {
      expect(dialogItem.getAttribute('data-focused')).toBe('true')
    })

    rerender(<TestHarness showDialog={false} />)

    await waitFor(() => {
      expect(homeItem.getAttribute('data-focused')).toBe('true')
    })
  })

  it('applies scroll-into-view effect when focus changes', async () => {
    const scrollSpy = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollSpy,
    })

    render(
      <ConsoleUIProvider inputSources={{ gamepad: false }}>
        <FocusScope id="scroll" defaultFocusId="left">
          <Focusable id="left" index={{ order: 0 }}>Left</Focusable>
          <Focusable id="right" index={{ order: 1 }}>Right</Focusable>
        </FocusScope>
      </ConsoleUIProvider>,
    )

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    fireEvent.keyUp(window, { key: 'ArrowRight' })

    await waitFor(() => {
      expect(scrollSpy).toHaveBeenCalled()
    })
  })

  it('supports spatial fallback for nodes without index metadata', async () => {
    const view = render(
      <ConsoleUIProvider inputSources={{ gamepad: false }} spatialNavigation>
        <FocusScope id="spatial" defaultFocusId="center">
          <Focusable id="center">Center</Focusable>
          <Focusable id="right">Right</Focusable>
          <Focusable id="down">Down</Focusable>
        </FocusScope>
      </ConsoleUIProvider>,
    )

    const scoped = within(view.container)
    const center = scoped.getByText('Center')
    const right = scoped.getByText('Right')
    const down = scoped.getByText('Down')

    mockElementRect(center, 0, 0)
    mockElementRect(right, 250, 20)
    mockElementRect(down, 20, 260)

    await waitFor(() => {
      expect(center.getAttribute('data-focused')).toBe('true')
    })

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    fireEvent.keyUp(window, { key: 'ArrowRight' })

    await waitFor(() => {
      expect(right.getAttribute('data-focused')).toBe('true')
      expect(down.getAttribute('data-focused')).toBe('false')
    })
  })

  it('keeps focus at boundary when parent scope has no focusable node', async () => {
    render(
      <ConsoleUIProvider inputSources={{ gamepad: false }}>
        <FocusScope id="dashboard" defaultFocusId="card">
          <Focusable id="card">Card</Focusable>
        </FocusScope>
      </ConsoleUIProvider>,
    )

    const card = screen.getByText('Card')
    await waitFor(() => {
      expect(card.getAttribute('data-focused')).toBe('true')
    })

    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    fireEvent.keyUp(window, { key: 'ArrowLeft' })

    await waitFor(() => {
      expect(card.getAttribute('data-focused')).toBe('true')
    })
  })

  it('keeps focus on BACK when parent scope has no focusable node', async () => {
    const view = render(
      <ConsoleUIProvider inputSources={{ gamepad: false }}>
        <FocusScope id="dashboard" defaultFocusId="card">
          <Focusable id="card">Card</Focusable>
        </FocusScope>
      </ConsoleUIProvider>,
    )

    const scoped = within(view.container)
    const card = scoped.getByText('Card')
    await waitFor(() => {
      expect(card.getAttribute('data-focused')).toBe('true')
    })

    fireEvent.keyDown(window, { key: 'Escape' })

    await waitFor(() => {
      expect(card.getAttribute('data-focused')).toBe('true')
    })
  })

  it('exposes runtime through useConsoleUI hook', () => {
    function Probe() {
      const { runtime } = useConsoleUI()

      useEffect(() => {
        runtime.dispatch({ type: 'BACK' })
      }, [runtime])

      return <div>Probe</div>
    }

    render(
      <ConsoleUIProvider>
        <Probe />
      </ConsoleUIProvider>,
    )

    expect(screen.getByText('Probe')).toBeTruthy()
  })
})
