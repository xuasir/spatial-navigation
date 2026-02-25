import type {
  Action,
  HistoryEntry,
  InputMode,
  NodeDef,
  RuntimeConfig,
  RuntimeDebugEvent,
  RuntimeEngine,
  RuntimeState,
  ScopeDef,
} from './types'
import { resolveNextByIndex } from './navigation'

const DEFAULT_ROOT_SCOPE_ID = 'root'
const DEFAULT_HISTORY_LIMIT = 200

function compareNodeOrder(a: NodeDef, b: NodeDef): number {
  const aOrder = a.index?.order ?? Number.MAX_SAFE_INTEGER
  const bOrder = b.index?.order ?? Number.MAX_SAFE_INTEGER
  if (aOrder !== bOrder) {
    return aOrder - bOrder
  }

  const aRow = a.index?.row ?? Number.MAX_SAFE_INTEGER
  const bRow = b.index?.row ?? Number.MAX_SAFE_INTEGER
  if (aRow !== bRow) {
    return aRow - bRow
  }

  const aCol = a.index?.col ?? Number.MAX_SAFE_INTEGER
  const bCol = b.index?.col ?? Number.MAX_SAFE_INTEGER
  if (aCol !== bCol) {
    return aCol - bCol
  }

  return a.id.localeCompare(b.id)
}

export function createRuntime(config: RuntimeConfig = {}): RuntimeEngine {
  const rootScopeId = config.rootScopeId ?? DEFAULT_ROOT_SCOPE_ID
  const historyLimit = config.historyLimit ?? DEFAULT_HISTORY_LIMIT

  const nodes = new Map<string, NodeDef>()
  const scopes = new Map<string, ScopeDef>()
  const listeners = new Set<(state: RuntimeState) => void>()

  const state: RuntimeState = {
    activeScopeId: rootScopeId,
    focusedNodeId: undefined,
    inputMode: 'keyboard',
    history: [],
  }

  scopes.set(rootScopeId, {
    id: rootScopeId,
    restoreFocus: true,
    trap: false,
  })

  function emitDebug(event: RuntimeDebugEvent): void {
    config.onDebugEvent?.(event)
  }

  function notify(): void {
    const snapshot = getState()
    listeners.forEach(listener => listener(snapshot))
  }

  function getState(): RuntimeState {
    return {
      activeScopeId: state.activeScopeId,
      focusedNodeId: state.focusedNodeId,
      inputMode: state.inputMode,
      history: [...state.history],
    }
  }

  function safeInvoke(effect: () => void, detail: string): void {
    try {
      effect()
    }
    catch (error) {
      emitDebug({
        type: 'error',
        detail,
        error,
      })
    }
  }

  function isNodeFocusable(node: NodeDef | undefined): node is NodeDef {
    return !!node && !node.disabled && node.scopeId === state.activeScopeId
  }

  function getNodesInScope(scopeId: string): NodeDef[] {
    return [...nodes.values()].filter(node => node.scopeId === scopeId && !node.disabled)
  }

  function getFirstFocusableNode(scopeId: string): NodeDef | undefined {
    const candidates = getNodesInScope(scopeId)

    return candidates
      .sort(compareNodeOrder)[0]
  }

  function pushHistory(scopeId: string, focusId: string): void {
    const last = state.history.at(-1)
    if (last?.scopeId === scopeId && last.focusId === focusId) {
      return
    }

    state.history.push({
      scopeId,
      focusId,
      timestamp: Date.now(),
    })

    if (state.history.length > historyLimit) {
      state.history.splice(0, state.history.length - historyLimit)
    }
  }

  function setFocusedNode(nextFocusId: string | undefined, reason: string): void {
    if (!nextFocusId) {
      if (state.focusedNodeId) {
        state.focusedNodeId = undefined
        emitDebug({ type: 'focus-change', detail: `${reason}:none` })
        notify()
      }
      return
    }

    const nextNode = nodes.get(nextFocusId)
    if (!isNodeFocusable(nextNode)) {
      return
    }

    if (state.focusedNodeId === nextFocusId) {
      return
    }

    state.focusedNodeId = nextFocusId
    pushHistory(nextNode.scopeId, nextNode.id)
    emitDebug({ type: 'focus-change', detail: `${reason}:${nextFocusId}` })

    if (nextNode.focus) {
      safeInvoke(nextNode.focus, `focus-effect:${nextNode.id}`)
    }

    notify()
  }

  function resolveScopeFocus(scopeId: string): string | undefined {
    const scope = scopes.get(scopeId)
    if (!scope) {
      return undefined
    }

    if (scope.defaultFocusId && isNodeFocusable(nodes.get(scope.defaultFocusId))) {
      return scope.defaultFocusId
    }

    if (scope.restoreFocus !== false) {
      const historyMatch = [...state.history]
        .reverse()
        .find(entry => entry.scopeId === scopeId && isNodeFocusable(nodes.get(entry.focusId)))

      if (historyMatch) {
        return historyMatch.focusId
      }
    }

    return getFirstFocusableNode(scopeId)?.id
  }

  function setActiveScope(scopeId: string): void {
    if (!scopes.has(scopeId)) {
      return
    }

    state.activeScopeId = scopeId
    const nextFocusId = resolveScopeFocus(scopeId)

    if (nextFocusId) {
      setFocusedNode(nextFocusId, 'scope-activate')
      return
    }

    if (state.focusedNodeId) {
      state.focusedNodeId = undefined
    }

    notify()
  }

  function resolvePreviousHistory(scopeId: string, currentFocusId: string | undefined): HistoryEntry | undefined {
    if (!currentFocusId) {
      return undefined
    }

    let foundCurrent = false

    for (let index = state.history.length - 1; index >= 0; index -= 1) {
      const entry = state.history[index]

      if (entry.scopeId !== scopeId) {
        continue
      }

      if (!foundCurrent) {
        if (entry.focusId === currentFocusId) {
          foundCurrent = true
        }

        continue
      }

      if (isNodeFocusable(nodes.get(entry.focusId))) {
        return entry
      }
    }

    return undefined
  }

  function resolveTabTarget(level: NodeDef['tabLevel'], dir: 'prev' | 'next', currentNode: NodeDef | undefined): string | undefined {
    const tabNodes = getNodesInScope(state.activeScopeId)
      .filter(node => node.tabLevel === level)
      .sort(compareNodeOrder)

    if (tabNodes.length === 0) {
      return undefined
    }

    const currentIndex = currentNode ? tabNodes.findIndex(node => node.id === currentNode.id) : -1
    if (currentIndex === -1) {
      return dir === 'next' ? tabNodes[0]?.id : tabNodes.at(-1)?.id
    }

    const step = dir === 'next' ? 1 : -1
    const nextIndex = (currentIndex + step + tabNodes.length) % tabNodes.length
    return tabNodes[nextIndex]?.id
  }

  function dispatch(action: Action): void {
    emitDebug({
      type: 'action',
      detail: action.type === 'NAV'
        ? `NAV:${action.dir}`
        : action.type === 'TAB_NAV'
          ? `TAB_NAV:${action.level}:${action.dir}`
          : action.type,
    })

    if (action.type === 'CONFIRM') {
      const focusedNode = state.focusedNodeId ? nodes.get(state.focusedNodeId) : undefined
      if (focusedNode?.onConfirm) {
        safeInvoke(() => focusedNode.onConfirm?.(), `confirm:${focusedNode.id}`)
      }
      return
    }

    if (action.type === 'BACK') {
      const focusedNode = state.focusedNodeId ? nodes.get(state.focusedNodeId) : undefined
      if (focusedNode?.onBack) {
        safeInvoke(() => focusedNode.onBack?.(), `back:${focusedNode.id}`)
        return
      }

      const activeScope = scopes.get(state.activeScopeId)
      if (!activeScope) {
        return
      }

      if (activeScope.restoreFocus !== false) {
        const previous = resolvePreviousHistory(activeScope.id, state.focusedNodeId)
        if (previous) {
          setFocusedNode(previous.focusId, 'history-back')
          return
        }
      }

      if (activeScope.parentId && !activeScope.trap) {
        const parentFocusId = resolveScopeFocus(activeScope.parentId)
        if (parentFocusId) {
          setActiveScope(activeScope.parentId)
        }
      }

      return
    }

    if (action.type === 'MENU') {
      const focusedNode = state.focusedNodeId ? nodes.get(state.focusedNodeId) : undefined
      if (focusedNode?.onMenu) {
        safeInvoke(() => focusedNode.onMenu?.(), `menu:${focusedNode.id}`)
      }
      return
    }

    if (action.type === 'TAB_NAV') {
      const focusedNode = state.focusedNodeId ? nodes.get(state.focusedNodeId) : undefined
      const targetId = resolveTabTarget(
        action.level,
        action.dir,
        focusedNode && isNodeFocusable(focusedNode) ? focusedNode : undefined,
      )

      if (targetId) {
        setFocusedNode(targetId, 'tab-nav')
      }
      else if (!focusedNode || !isNodeFocusable(focusedNode)) {
        setFocusedNode(resolveScopeFocus(state.activeScopeId), 'focus-recover')
      }

      return
    }

    const activeScope = scopes.get(state.activeScopeId)
    if (!activeScope) {
      return
    }

    const focusedNode = state.focusedNodeId ? nodes.get(state.focusedNodeId) : undefined

    if (!focusedNode || !isNodeFocusable(focusedNode)) {
      setFocusedNode(resolveScopeFocus(state.activeScopeId), 'focus-recover')
      return
    }

    const explicitTargetId = focusedNode.neighbors?.[action.dir]
    if (explicitTargetId && isNodeFocusable(nodes.get(explicitTargetId))) {
      setFocusedNode(explicitTargetId, 'neighbor-nav')
      return
    }

    const nodesInScope = getNodesInScope(state.activeScopeId)
    const indexTargetId = resolveNextByIndex(focusedNode, nodesInScope, action.dir)
    if (indexTargetId && isNodeFocusable(nodes.get(indexTargetId))) {
      setFocusedNode(indexTargetId, 'index-nav')
      return
    }

    for (const plugin of config.navigatorPlugins ?? []) {
      const nextId = plugin.resolveNextFocus({
        action,
        currentNode: focusedNode,
        nodesInScope,
        state: getState(),
      })
      if (nextId && isNodeFocusable(nodes.get(nextId))) {
        setFocusedNode(nextId, 'plugin-nav')
        return
      }
    }

    if (activeScope.parentId && !activeScope.trap) {
      const parentFocusId = resolveScopeFocus(activeScope.parentId)
      if (parentFocusId) {
        setActiveScope(activeScope.parentId)
      }
    }
  }

  function registerScope(scope: ScopeDef): () => void {
    const normalizedScope: ScopeDef = {
      trap: false,
      restoreFocus: true,
      ...scope,
    }

    scopes.set(scope.id, normalizedScope)

    if (!state.activeScopeId) {
      setActiveScope(scope.id)
    }

    return () => {
      const activeScopeId = state.activeScopeId
      scopes.delete(scope.id)

      if (activeScopeId === scope.id) {
        if (scope.parentId && scopes.has(scope.parentId)) {
          setActiveScope(scope.parentId)
          return
        }

        const fallbackScope = scopes.get(rootScopeId)
        if (fallbackScope) {
          setActiveScope(fallbackScope.id)
          return
        }

        const firstScope = scopes.values().next().value as ScopeDef | undefined
        if (firstScope) {
          setActiveScope(firstScope.id)
        }
      }
    }
  }

  function registerNode(node: NodeDef): () => void {
    nodes.set(node.id, node)

    if (!state.focusedNodeId && node.scopeId === state.activeScopeId && !node.disabled) {
      setFocusedNode(node.id, 'node-register')
    }

    return () => {
      nodes.delete(node.id)

      if (state.focusedNodeId === node.id) {
        const fallback = resolveScopeFocus(state.activeScopeId)
        setFocusedNode(fallback, 'node-unregister')
      }
    }
  }

  function setInputMode(mode: InputMode): void {
    if (state.inputMode === mode) {
      return
    }

    state.inputMode = mode
    notify()
  }

  function subscribe(listener: (nextState: RuntimeState) => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  return {
    dispatch,
    registerScope,
    registerNode,
    setActiveScope,
    setInputMode,
    getState,
    subscribe,
  }
}
