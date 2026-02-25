import { computed, defineComponent, inject, onUnmounted, provide, watch } from 'vue'

import { useConsoleUI } from './composables'
import { ScopeContextKey } from './context'

export interface FocusScopeProps {
  id: string
  trap?: boolean
  restoreFocus?: boolean
  defaultFocusId?: string
  active?: boolean
}

export const FocusScope = defineComponent({
  name: 'FocusScope',
  props: {
    id: {
      type: String,
      required: true,
    },
    trap: Boolean,
    restoreFocus: Boolean,
    defaultFocusId: String,
    active: {
      type: Boolean,
      default: true,
    },
  },
  setup(props, { slots }) {
    const { runtime, rootScopeId } = useConsoleUI()
    const parentScopeId = inject(ScopeContextKey, rootScopeId)
    const providedScopeId = computed(() => props.id)

    provide(ScopeContextKey, providedScopeId)

    let unregisterScope = () => {}
    watch(
      () => [props.id, parentScopeId.value, props.trap, props.restoreFocus, props.defaultFocusId] as const,
      ([id, parentId, trap, restoreFocus, defaultFocusId]) => {
        unregisterScope()
        unregisterScope = runtime.registerScope({
          id,
          parentId,
          trap,
          restoreFocus,
          defaultFocusId,
        })
      },
      { immediate: true },
    )

    watch(
      () => [props.active, props.id, parentScopeId.value] as const,
      ([active, id, parentId]) => {
        if (active) {
          runtime.setActiveScope(id)
          return
        }

        const runtimeState = runtime.getState()
        if (runtimeState.activeScopeId === id) {
          runtime.setActiveScope(parentId)
        }
      },
      { immediate: true },
    )

    onUnmounted(() => {
      unregisterScope()

      const runtimeState = runtime.getState()
      if (runtimeState.activeScopeId === props.id) {
        runtime.setActiveScope(parentScopeId.value)
      }
    })

    return () => slots.default ? slots.default() : undefined
  },
})
