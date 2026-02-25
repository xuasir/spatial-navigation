import type { ComponentPublicInstance, VNodeRef } from 'vue'

type VueComponentWithElement = ComponentPublicInstance & {
  $el?: Element | null
}

export function resolveHtmlElement(target: Element | VueComponentWithElement | null | undefined): HTMLElement | null {
  if (!target) {
    return null
  }

  if (target instanceof HTMLElement) {
    return target
  }

  const element = '$el' in target ? target.$el : undefined
  return element instanceof HTMLElement ? element : null
}

export function toElementRefHandler(setElement: (element: HTMLElement | null) => void): VNodeRef {
  return (target) => {
    setElement(resolveHtmlElement(target as Element | VueComponentWithElement | null))
  }
}
