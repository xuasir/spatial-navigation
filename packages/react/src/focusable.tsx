import type { HTMLAttributes, Ref } from 'react'
import type { UseFocusableOptions } from './hooks'

import { createElement, forwardRef } from 'react'
import { useFocusable } from './hooks'

type FocusableTag = keyof HTMLElementTagNameMap

export interface FocusableProps extends UseFocusableOptions, Omit<HTMLAttributes<HTMLElement>, keyof UseFocusableOptions> {
  as?: FocusableTag
}

function mergeRefs(innerRef: (element: HTMLElement | null) => void, forwardedRef: Ref<HTMLElement>): (element: HTMLElement | null) => void {
  return (element: HTMLElement | null) => {
    innerRef(element)

    if (typeof forwardedRef === 'function') {
      forwardedRef(element)
      return
    }

    if (forwardedRef && 'current' in forwardedRef) {
      forwardedRef.current = element
    }
  }
}

export const Focusable = forwardRef<HTMLElement, FocusableProps>(({
  as = 'div',
  id,
  scopeId,
  disabled,
  group,
  tabLevel,
  index,
  neighbors,
  onConfirm,
  onBack,
  onMenu,
  ...rest
}, forwardedRef) => {
  const { ref, focusableProps } = useFocusable({
    id,
    scopeId,
    disabled,
    group,
    tabLevel,
    index,
    neighbors,
    onConfirm,
    onBack,
    onMenu,
  })

  return createElement(as, {
    ...rest,
    ...focusableProps,
    'aria-disabled': disabled,
    'ref': mergeRefs(ref, forwardedRef),
  })
})
