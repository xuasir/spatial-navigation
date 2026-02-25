import type { NodeDef, Rect } from '@spatial-navigation/runtime'

export interface DomBridgeOptions {
  preventScroll?: boolean
}

export function createDomNodeBridge(element: HTMLElement, options: DomBridgeOptions = {}): Pick<NodeDef, 'measure' | 'focus'> {
  return {
    measure: () => toRect(element.getBoundingClientRect()),
    focus: () => {
      element.focus({
        preventScroll: options.preventScroll ?? true,
      })
    },
  }
}

export interface EnsureFocusedNodeVisibleContext {
  getElementByNodeId: (nodeId: string) => HTMLElement | null | undefined
  behavior?: ScrollBehavior
  block?: ScrollLogicalPosition
  inline?: ScrollLogicalPosition
}

export function ensureFocusedNodeVisible(nodeId: string | undefined, context: EnsureFocusedNodeVisibleContext): void {
  if (!nodeId) {
    return
  }

  const element = context.getElementByNodeId(nodeId)
  if (!element) {
    return
  }

  try {
    element.scrollIntoView({
      behavior: context.behavior ?? 'auto',
      block: context.block ?? 'nearest',
      inline: context.inline ?? 'nearest',
    })
  }
  catch {
    // Ignore scroll errors to keep runtime resilient.
  }
}

export function createLayoutInvalidationObserver(rootElement: HTMLElement, onDirty: () => void): () => void {
  const cleanups: Array<() => void> = []

  if (typeof ResizeObserver !== 'undefined') {
    const resizeObserver = new ResizeObserver(() => onDirty())
    resizeObserver.observe(rootElement)
    cleanups.push(() => resizeObserver.disconnect())
  }

  if (typeof MutationObserver !== 'undefined') {
    const mutationObserver = new MutationObserver(() => onDirty())
    mutationObserver.observe(rootElement, {
      childList: true,
      subtree: true,
      attributes: true,
    })
    cleanups.push(() => mutationObserver.disconnect())
  }

  const onScroll = (): void => onDirty()
  rootElement.addEventListener('scroll', onScroll, true)
  cleanups.push(() => rootElement.removeEventListener('scroll', onScroll, true))

  return () => {
    cleanups.forEach(cleanup => cleanup())
  }
}

function toRect(domRect: DOMRect): Rect {
  return {
    left: domRect.left,
    top: domRect.top,
    right: domRect.right,
    bottom: domRect.bottom,
    width: domRect.width,
    height: domRect.height,
  }
}
