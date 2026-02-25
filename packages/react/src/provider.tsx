import type {
  GamepadInputSourceOptions,
  KeyboardInputSourceOptions,
  RuntimeConfig,
  RuntimeEngine,
  RuntimeState,
  SpatialNavigatorPlugin,
  SpatialNavigatorPluginOptions,
} from '@spatial-navigation/runtime'
import type { CSSProperties, ReactNode } from 'react'
import { createLayoutInvalidationObserver, ensureFocusedNodeVisible } from '@spatial-navigation/dom'
import {
  createGamepadInputSource,
  createKeyboardInputSource,
  createRuntime,
  createSpatialNavigatorPlugin,
} from '@spatial-navigation/runtime'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import { ConsoleUIContext, ScopeContext } from './context'

export interface ConsoleUIInputSourcesConfig {
  keyboard?: boolean | Omit<KeyboardInputSourceOptions, 'dispatch' | 'setInputMode'>
  gamepad?: boolean | Omit<GamepadInputSourceOptions, 'dispatch' | 'setInputMode'>
}

export interface ConsoleUIProviderProps {
  children: ReactNode
  config?: RuntimeConfig
  inputSources?: ConsoleUIInputSourcesConfig
  spatialNavigation?: boolean | SpatialNavigatorPluginOptions
  rootScopeId?: string
  className?: string
  style?: CSSProperties
}

export function ConsoleUIProvider({
  children,
  config,
  inputSources,
  spatialNavigation,
  rootScopeId = 'root',
  className,
  style,
}: ConsoleUIProviderProps) {
  const spatialPluginRef = useRef<SpatialNavigatorPlugin | null>(null)
  if (!spatialPluginRef.current && spatialNavigation) {
    spatialPluginRef.current = createSpatialNavigatorPlugin(
      typeof spatialNavigation === 'object' ? spatialNavigation : {},
    )
  }

  const runtimeRef = useRef<RuntimeEngine | null>(null)
  if (!runtimeRef.current) {
    const runtimePlugins = [...(config?.navigatorPlugins ?? [])]
    if (spatialPluginRef.current) {
      runtimePlugins.push(spatialPluginRef.current)
    }

    runtimeRef.current = createRuntime({
      ...config,
      rootScopeId,
      navigatorPlugins: runtimePlugins.length > 0 ? runtimePlugins : undefined,
    })
  }

  const runtime = runtimeRef.current
  const [state, setState] = useState<RuntimeState>(runtime.getState())

  const elementsRef = useRef<Map<string, HTMLElement>>(new Map())
  const rootRef = useRef<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    setState(runtime.getState())
    return runtime.subscribe(setState)
  }, [runtime])

  useLayoutEffect(() => runtime.registerScope({ id: rootScopeId, restoreFocus: true }), [runtime, rootScopeId])

  useEffect(() => {
    ensureFocusedNodeVisible(state.focusedNodeId, {
      getElementByNodeId: nodeId => elementsRef.current.get(nodeId),
    })
  }, [state.focusedNodeId])

  useEffect(() => {
    const spatialPlugin = spatialPluginRef.current
    const rootElement = rootRef.current
    if (!spatialPlugin || !rootElement) {
      return () => {}
    }

    return createLayoutInvalidationObserver(rootElement, () => spatialPlugin.invalidate())
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return () => {}
    }

    const onPointerMove = (): void => runtime.setInputMode('pointer')
    window.addEventListener('pointermove', onPointerMove)

    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [runtime])

  useEffect(() => {
    const cleanups: Array<() => void> = []

    if (inputSources?.keyboard !== false) {
      cleanups.push(createKeyboardInputSource({
        ...(inputSources?.keyboard && typeof inputSources.keyboard === 'object' ? inputSources.keyboard : {}),
        dispatch: runtime.dispatch,
        setInputMode: runtime.setInputMode,
      }))
    }

    if (inputSources?.gamepad !== false) {
      cleanups.push(createGamepadInputSource({
        ...(inputSources?.gamepad && typeof inputSources.gamepad === 'object' ? inputSources.gamepad : {}),
        dispatch: runtime.dispatch,
        setInputMode: runtime.setInputMode,
      }))
    }

    return () => cleanups.forEach(cleanup => cleanup())
  }, [inputSources?.gamepad, inputSources?.keyboard, runtime])

  const value = useMemo(() => ({
    runtime,
    state,
    rootScopeId,
    registerElement(nodeId: string, element: HTMLElement | null): () => void {
      if (element) {
        elementsRef.current.set(nodeId, element)
      }
      else {
        elementsRef.current.delete(nodeId)
      }

      return () => {
        elementsRef.current.delete(nodeId)
      }
    },
  }), [runtime, rootScopeId, state])

  return (
    <ConsoleUIContext.Provider value={value}>
      <ScopeContext.Provider value={rootScopeId}>
        <div ref={rootRef} className={className} data-input-mode={state.inputMode} style={style}>
          {children}
        </div>
      </ScopeContext.Provider>
    </ConsoleUIContext.Provider>
  )
}
