import type { RuntimeEngine, RuntimeState } from '@spatial-navigation/runtime'
import { createContext } from 'react'

export interface ConsoleUIContextValue {
  runtime: RuntimeEngine
  state: RuntimeState
  registerElement: (nodeId: string, element: HTMLElement | null) => () => void
  rootScopeId: string
}

export const ConsoleUIContext = createContext<ConsoleUIContextValue | null>(null)
export const ScopeContext = createContext<string>('root')
