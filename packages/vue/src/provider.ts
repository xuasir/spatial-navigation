import type {
  GamepadInputSourceOptions,
  KeyboardInputSourceOptions,
  RuntimeConfig,
  RuntimeEngine,
  RuntimeState,
  SpatialNavigatorPluginOptions,
} from '@spatial-navigation/runtime'
import type { PropType } from 'vue'
import type { ConsoleUIContextValue } from './context'
import { createLayoutInvalidationObserver, ensureFocusedNodeVisible } from '@spatial-navigation/dom'
import {
  createGamepadInputSource,
  createKeyboardInputSource,
  createRuntime,
  createSpatialNavigatorPlugin,
} from '@spatial-navigation/runtime'

import { computed, defineComponent, h, onMounted, onUnmounted, provide, shallowRef, watch } from 'vue'
import { ConsoleUIContextKey, ScopeContextKey } from './context'
import { toElementRefHandler } from './utils'

export interface ConsoleUIInputSourcesConfig {
  keyboard?: boolean | Omit<KeyboardInputSourceOptions, 'dispatch' | 'setInputMode'>
  gamepad?: boolean | Omit<GamepadInputSourceOptions, 'dispatch' | 'setInputMode'>
}

export interface ConsoleUIProviderProps {
  config?: RuntimeConfig
  inputSources?: ConsoleUIInputSourcesConfig
  spatialNavigation?: boolean | SpatialNavigatorPluginOptions
  rootScopeId?: string
}

export const ConsoleUIProvider = defineComponent({
  name: 'ConsoleUIProvider',
  props: {
    config: Object as PropType<RuntimeConfig>,
    inputSources: Object as PropType<ConsoleUIInputSourcesConfig>,
    spatialNavigation: [Boolean, Object] as PropType<boolean | SpatialNavigatorPluginOptions>,
    rootScopeId: {
      type: String,
      default: 'root',
    },
  },
  setup(props, { attrs, slots }) {
    const rootScopeId = computed(() => props.rootScopeId)
    const rootElementRef = shallowRef<HTMLElement | null>(null)
    const nodeElements = new Map<string, HTMLElement>()

    const spatialPlugin = props.spatialNavigation
      ? createSpatialNavigatorPlugin(
          typeof props.spatialNavigation === 'object' ? props.spatialNavigation : {},
        )
      : null

    const runtimePlugins = [...(props.config?.navigatorPlugins ?? [])]
    if (spatialPlugin) {
      runtimePlugins.push(spatialPlugin)
    }

    const runtime: RuntimeEngine = createRuntime({
      ...props.config,
      rootScopeId: rootScopeId.value,
      navigatorPlugins: runtimePlugins.length > 0 ? runtimePlugins : undefined,
    })

    const state = shallowRef<RuntimeState>(runtime.getState())
    const contextValue: ConsoleUIContextValue = {
      runtime,
      state,
      rootScopeId,
      registerElement(nodeId, element) {
        if (element) {
          nodeElements.set(nodeId, element)
        }
        else {
          nodeElements.delete(nodeId)
        }

        return () => {
          nodeElements.delete(nodeId)
        }
      },
    }

    provide(ConsoleUIContextKey, contextValue)
    provide(ScopeContextKey, rootScopeId)

    let unregisterRootScope = () => {}
    watch(rootScopeId, (scopeId) => {
      unregisterRootScope()
      unregisterRootScope = runtime.registerScope({
        id: scopeId,
        restoreFocus: true,
      })
    }, { immediate: true })

    watch(() => state.value.focusedNodeId, (focusedNodeId) => {
      ensureFocusedNodeVisible(focusedNodeId, {
        getElementByNodeId: nodeId => nodeElements.get(nodeId),
      })
    })

    let unsubscribeRuntime = () => {}
    onMounted(() => {
      state.value = runtime.getState()
      unsubscribeRuntime = runtime.subscribe((nextState) => {
        state.value = nextState
      })
    })

    let stopLayoutObserver = () => {}
    onMounted(() => {
      if (spatialPlugin && rootElementRef.value) {
        stopLayoutObserver = createLayoutInvalidationObserver(rootElementRef.value, () => spatialPlugin.invalidate())
      }
    })

    let stopPointerTracking = () => {}
    onMounted(() => {
      if (typeof window === 'undefined') {
        return
      }

      const onPointerMove = () => runtime.setInputMode('pointer')
      window.addEventListener('pointermove', onPointerMove)
      stopPointerTracking = () => window.removeEventListener('pointermove', onPointerMove)
    })

    let stopInputSources = () => {}
    watch(
      () => [props.inputSources?.keyboard, props.inputSources?.gamepad] as const,
      () => {
        stopInputSources()
        const cleanups: Array<() => void> = []

        if (props.inputSources?.keyboard !== false) {
          cleanups.push(createKeyboardInputSource({
            ...(props.inputSources?.keyboard && typeof props.inputSources.keyboard === 'object' ? props.inputSources.keyboard : {}),
            dispatch: runtime.dispatch,
            setInputMode: runtime.setInputMode,
          }))
        }

        if (props.inputSources?.gamepad !== false) {
          cleanups.push(createGamepadInputSource({
            ...(props.inputSources?.gamepad && typeof props.inputSources.gamepad === 'object' ? props.inputSources.gamepad : {}),
            dispatch: runtime.dispatch,
            setInputMode: runtime.setInputMode,
          }))
        }

        stopInputSources = () => {
          cleanups.forEach(cleanup => cleanup())
        }
      },
      { immediate: true },
    )

    onUnmounted(() => {
      stopInputSources()
      stopPointerTracking()
      stopLayoutObserver()
      unsubscribeRuntime()
      unregisterRootScope()
    })

    return () => h(
      'div',
      {
        ...attrs,
        'ref': toElementRefHandler((element) => {
          rootElementRef.value = element
        }),
        'data-input-mode': state.value.inputMode,
      },
      slots.default ? slots.default() : undefined,
    )
  },
})
