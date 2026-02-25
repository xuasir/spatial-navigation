export type Direction = 'up' | 'down' | 'left' | 'right'

export type InputMode = 'gamepad' | 'pointer' | 'keyboard'

export interface Rect {
  left: number
  top: number
  right: number
  bottom: number
  width: number
  height: number
}

export interface NodeIndex {
  row?: number
  col?: number
  order?: number
}

export type Action
  = | { type: 'NAV', dir: Direction }
    | { type: 'CONFIRM' }
    | { type: 'BACK' }
    | { type: 'MENU' }

export interface NodeDef {
  id: string
  scopeId: string
  group?: string
  disabled?: boolean
  kind?: 'button' | 'card' | 'input' | string
  index?: NodeIndex
  neighbors?: Partial<Record<Direction, string>>
  measure?: () => Rect
  focus?: () => void
  onConfirm?: () => void
  onBack?: () => void
  onMenu?: () => void
}

export interface ScopeDef {
  id: string
  parentId?: string
  trap?: boolean
  defaultFocusId?: string
  restoreFocus?: boolean
}

export interface HistoryEntry {
  scopeId: string
  focusId: string
  timestamp: number
}

export interface RuntimeState {
  activeScopeId: string
  focusedNodeId?: string
  inputMode: InputMode
  history: HistoryEntry[]
}

export interface RuntimeDebugEvent {
  type: 'error' | 'focus-change' | 'action'
  detail: string
  error?: unknown
}

export interface NavigatorPluginContext {
  action: Extract<Action, { type: 'NAV' }>
  currentNode: NodeDef
  nodesInScope: readonly NodeDef[]
  state: RuntimeState
}

export interface NavigatorPlugin {
  resolveNextFocus: (context: NavigatorPluginContext) => string | undefined
}

export interface RuntimeConfig {
  rootScopeId?: string
  historyLimit?: number
  onDebugEvent?: (event: RuntimeDebugEvent) => void
  navigatorPlugins?: readonly NavigatorPlugin[]
}

export interface RuntimeEngine {
  dispatch: (action: Action) => void
  registerScope: (scope: ScopeDef) => () => void
  registerNode: (node: NodeDef) => () => void
  setActiveScope: (scopeId: string) => void
  setInputMode: (mode: InputMode) => void
  getState: () => RuntimeState
  subscribe: (listener: (state: RuntimeState) => void) => () => void
}
