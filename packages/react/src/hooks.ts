import type { NodeDef } from '@spatial-navigation/runtime'
import { createDomNodeBridge } from '@spatial-navigation/dom'
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef } from 'react'

import { ConsoleUIContext, ScopeContext } from './context'

export interface UseFocusableOptions {
  id: string
  scopeId?: string
  disabled?: boolean
  group?: string
  tabLevel?: NodeDef['tabLevel']
  index?: NodeDef['index']
  neighbors?: NodeDef['neighbors']
  onConfirm?: NodeDef['onConfirm']
  onBack?: NodeDef['onBack']
  onMenu?: NodeDef['onMenu']
}

export interface UseFocusableResult {
  ref: (element: HTMLElement | null) => void
  isFocused: boolean
  focusableProps: {
    'tabIndex': number
    'data-focused': string
  }
}

export function useConsoleUI() {
  const context = useContext(ConsoleUIContext)
  if (!context) {
    throw new Error('useConsoleUI must be used within ConsoleUIProvider')
  }

  return context
}

export function useIsFocused(nodeId: string): boolean {
  const { state } = useConsoleUI()
  return state.focusedNodeId === nodeId
}

export function useFocusable(options: UseFocusableOptions): UseFocusableResult {
  const { runtime, registerElement } = useConsoleUI()
  const nearestScopeId = useContext(ScopeContext)

  const elementRef = useRef<HTMLElement | null>(null)
  const unregisterElementRef = useRef<() => void>(() => {})

  const scopeId = options.scopeId ?? nearestScopeId
  const isFocused = useIsFocused(options.id)

  useLayoutEffect(() => {
    const unregisterNode = runtime.registerNode({
      id: options.id,
      scopeId,
      disabled: options.disabled,
      group: options.group,
      tabLevel: options.tabLevel,
      index: options.index,
      neighbors: options.neighbors,
      onConfirm: options.onConfirm,
      onBack: options.onBack,
      onMenu: options.onMenu,
      ...(elementRef.current ? createDomNodeBridge(elementRef.current) : {}),
    })

    return () => {
      unregisterNode()
    }
  }, [
    runtime,
    options.id,
    scopeId,
    options.disabled,
    options.group,
    options.tabLevel,
    options.index,
    options.neighbors,
    options.onConfirm,
    options.onBack,
    options.onMenu,
  ])

  const ref = useCallback((element: HTMLElement | null) => {
    unregisterElementRef.current()
    elementRef.current = element
    unregisterElementRef.current = registerElement(options.id, element)
  }, [options.id, registerElement])

  useEffect(() => {
    return () => {
      unregisterElementRef.current()
    }
  }, [])

  const focusableProps = useMemo(() => ({
    'tabIndex': isFocused ? 0 : -1,
    'data-focused': isFocused ? 'true' : 'false',
  }), [isFocused])

  return {
    ref,
    isFocused,
    focusableProps,
  }
}
