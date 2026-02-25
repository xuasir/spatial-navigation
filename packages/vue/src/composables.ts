import type { NodeDef } from '@spatial-navigation/runtime'
import type { ComputedRef, MaybeRefOrGetter, ShallowRef, VNodeRef } from 'vue'
import { createDomNodeBridge } from '@spatial-navigation/dom'
import { computed, inject, onUnmounted, shallowRef, toValue, watch } from 'vue'

import { ConsoleUIContextKey, ScopeContextKey } from './context'
import { toElementRefHandler } from './utils'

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
  elementRef: ShallowRef<HTMLElement | null>
  setElement: VNodeRef
  isFocused: ComputedRef<boolean>
  focusableAttrs: ComputedRef<{
    'tabindex': number
    'data-focused': string
  }>
}

export function useConsoleUI() {
  const context = inject(ConsoleUIContextKey, null)
  if (!context) {
    throw new Error('useConsoleUI must be used within ConsoleUIProvider')
  }

  return context
}

export function useIsFocused(nodeId: MaybeRefOrGetter<string>): ComputedRef<boolean> {
  const { state } = useConsoleUI()
  return computed(() => state.value.focusedNodeId === toValue(nodeId))
}

export function useFocusable(options: MaybeRefOrGetter<UseFocusableOptions>): UseFocusableResult {
  const context = useConsoleUI()
  const nearestScopeId = inject(ScopeContextKey, context.rootScopeId)
  const elementRef = shallowRef<HTMLElement | null>(null)

  const resolvedOptions = computed<UseFocusableOptions>(() => toValue(options))
  const resolvedScopeId = computed(() => resolvedOptions.value.scopeId ?? nearestScopeId.value)
  const isFocused = useIsFocused(computed(() => resolvedOptions.value.id))

  const runtimeNode = {
    id: '',
    scopeId: '',
    disabled: false,
    group: undefined,
    tabLevel: undefined,
    index: undefined,
    neighbors: undefined,
    onConfirm: undefined,
    onBack: undefined,
    onMenu: undefined,
    measure: () => {
      const element = elementRef.value
      if (!element) {
        throw new Error('Cannot measure focusable node without mounted element')
      }
      return createDomNodeBridge(element).measure!()
    },
    focus: () => {
      const element = elementRef.value
      if (!element) {
        return
      }
      createDomNodeBridge(element).focus?.()
    },
  } as NodeDef

  watch(
    () => resolvedOptions.value,
    (value) => {
      runtimeNode.id = value.id
      runtimeNode.scopeId = resolvedScopeId.value
      runtimeNode.disabled = value.disabled
      runtimeNode.group = value.group
      runtimeNode.tabLevel = value.tabLevel
      runtimeNode.index = value.index
      runtimeNode.neighbors = value.neighbors
      runtimeNode.onConfirm = value.onConfirm
      runtimeNode.onBack = value.onBack
      runtimeNode.onMenu = value.onMenu
    },
    { immediate: true },
  )

  let unregisterElement = () => {}
  watch(
    [() => resolvedOptions.value.id, () => elementRef.value],
    ([nodeId, element]) => {
      unregisterElement()
      unregisterElement = context.registerElement(nodeId, element)
    },
    { immediate: true },
  )

  let unregisterNode = () => {}
  watch(
    [() => resolvedOptions.value.id, () => resolvedScopeId.value, () => !!resolvedOptions.value.disabled],
    ([id, scopeId, disabled]) => {
      unregisterNode()
      runtimeNode.id = id
      runtimeNode.scopeId = scopeId
      runtimeNode.disabled = disabled
      unregisterNode = context.runtime.registerNode(runtimeNode)
    },
    { immediate: true },
  )

  watch(
    () => isFocused.value,
    (focused) => {
      if (!focused || !elementRef.value) {
        return
      }

      try {
        createDomNodeBridge(elementRef.value).focus?.()
      }
      catch {
        // Ignore focus failures to keep runtime resilient.
      }
    },
  )

  onUnmounted(() => {
    unregisterNode()
    unregisterElement()
  })

  return {
    elementRef,
    setElement: toElementRefHandler((element) => {
      elementRef.value = element
    }),
    isFocused,
    focusableAttrs: computed(() => ({
      'tabindex': isFocused.value ? 0 : -1,
      'data-focused': isFocused.value ? 'true' : 'false',
    })),
  }
}
