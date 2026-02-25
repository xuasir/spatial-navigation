/* @vitest-environment jsdom */

import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, ref } from 'vue'

import { Focusable } from './focusable'
import { ConsoleUIProvider } from './provider'
import { FocusScope } from './scope'

describe('@spatial-navigation/vue', () => {
  let host: HTMLDivElement | null = null
  let unmount: (() => void) | null = null

  afterEach(() => {
    unmount?.()
    unmount = null
    host?.remove()
    host = null
  })

  it('navigates with keyboard arrows', async () => {
    host = document.createElement('div')
    document.body.appendChild(host)

    const App = defineComponent({
      setup() {
        return () => h(
          ConsoleUIProvider,
          {
            inputSources: { gamepad: false, keyboard: true },
          },
          {
            default: () => h(
              FocusScope,
              {
                id: 'home',
                defaultFocusId: 'a',
              },
              {
                default: () => [
                  h(Focusable, {
                    id: 'a',
                    neighbors: { right: 'b' },
                  }, () => 'A'),
                  h(Focusable, {
                    id: 'b',
                    neighbors: { left: 'a' },
                  }, () => 'B'),
                ],
              },
            ),
          },
        )
      },
    })

    const app = createApp(App)
    app.mount(host)
    unmount = () => app.unmount()

    await nextTick()

    const a = host.querySelector('[data-focused="true"]')
    expect(a?.textContent).toContain('A')

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowRight', bubbles: true }))

    await nextTick()

    const b = host.querySelector('[data-focused="true"]')
    expect(b?.textContent).toContain('B')
  })

  it('triggers menu callback from focused node with menu key', async () => {
    host = document.createElement('div')
    document.body.appendChild(host)

    const onMenu = vi.fn()

    const App = defineComponent({
      setup() {
        return () => h(
          ConsoleUIProvider,
          {
            inputSources: { gamepad: false, keyboard: true },
          },
          {
            default: () => h(
              FocusScope,
              {
                id: 'menu',
                defaultFocusId: 'item',
              },
              {
                default: () => h(Focusable, {
                  id: 'item',
                  onMenu,
                }, () => 'Item'),
              },
            ),
          },
        )
      },
    })

    const app = createApp(App)
    app.mount(host)
    unmount = () => app.unmount()

    await nextTick()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ContextMenu', bubbles: true }))

    await nextTick()
    expect(onMenu).toHaveBeenCalledTimes(1)
  })

  it('restores parent scope focus when child scope becomes inactive', async () => {
    host = document.createElement('div')
    document.body.appendChild(host)

    const showDialog = ref(true)

    const App = defineComponent({
      setup() {
        return () => h(
          ConsoleUIProvider,
          {
            inputSources: { gamepad: false, keyboard: true },
          },
          {
            default: () => h(
              FocusScope,
              {
                id: 'home',
                active: !showDialog.value,
                defaultFocusId: 'home-item',
              },
              {
                default: () => [
                  h(Focusable, { id: 'home-item' }, () => 'Home Item'),
                  h(
                    FocusScope,
                    {
                      id: 'dialog',
                      active: showDialog.value,
                      trap: true,
                      restoreFocus: true,
                      defaultFocusId: 'dialog-item',
                    },
                    {
                      default: () => h(Focusable, { id: 'dialog-item' }, () => 'Dialog Item'),
                    },
                  ),
                ],
              },
            ),
          },
        )
      },
    })

    const app = createApp(App)
    app.mount(host)
    unmount = () => app.unmount()

    await nextTick()

    expect(host.querySelector('[data-focused="true"]')?.textContent).toContain('Dialog Item')

    showDialog.value = false
    await nextTick()
    await nextTick()

    expect(host.querySelector('[data-focused="true"]')?.textContent).toContain('Home Item')
  })

  it('keeps focus on BACK when parent scope has no focusable node', async () => {
    host = document.createElement('div')
    document.body.appendChild(host)

    const App = defineComponent({
      setup() {
        return () => h(
          ConsoleUIProvider,
          {
            inputSources: { gamepad: false, keyboard: true },
          },
          {
            default: () => h(
              FocusScope,
              {
                id: 'dashboard',
                defaultFocusId: 'card',
              },
              {
                default: () => h(Focusable, { id: 'card' }, () => 'Card'),
              },
            ),
          },
        )
      },
    })

    const app = createApp(App)
    app.mount(host)
    unmount = () => app.unmount()

    await nextTick()

    expect(host.querySelector('[data-focused="true"]')?.textContent).toContain('Card')

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()

    expect(host.querySelector('[data-focused="true"]')?.textContent).toContain('Card')
  })
})
