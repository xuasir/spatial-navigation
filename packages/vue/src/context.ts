import type { RuntimeEngine, RuntimeState } from '@spatial-navigation/runtime'
import type { InjectionKey, Ref } from 'vue'

export interface ConsoleUIContextValue {
  runtime: RuntimeEngine
  state: Ref<RuntimeState>
  rootScopeId: Ref<string>
  registerElement: (nodeId: string, element: HTMLElement | null) => () => void
}

export const ConsoleUIContextKey: InjectionKey<ConsoleUIContextValue> = Symbol('console-ui-context')
export const ScopeContextKey: InjectionKey<Ref<string>> = Symbol('scope-context')
