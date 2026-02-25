import type { ReactNode } from 'react'
import { useContext, useLayoutEffect } from 'react'

import { ScopeContext } from './context'
import { useConsoleUI } from './hooks'

export interface FocusScopeProps {
  id: string
  trap?: boolean
  restoreFocus?: boolean
  defaultFocusId?: string
  active?: boolean
  children: ReactNode
}

export function FocusScope({
  id,
  trap,
  restoreFocus,
  defaultFocusId,
  active = true,
  children,
}: FocusScopeProps) {
  const parentScopeId = useContext(ScopeContext)
  const { runtime } = useConsoleUI()

  useLayoutEffect(() => {
    return runtime.registerScope({
      id,
      parentId: parentScopeId,
      trap,
      restoreFocus,
      defaultFocusId,
    })
  }, [runtime, id, parentScopeId, trap, restoreFocus, defaultFocusId])

  useLayoutEffect(() => {
    if (active) {
      runtime.setActiveScope(id)
      return
    }

    const state = runtime.getState()
    if (state.activeScopeId === id) {
      runtime.setActiveScope(parentScopeId)
    }
  }, [runtime, id, active, parentScopeId])

  useLayoutEffect(() => {
    return () => {
      const state = runtime.getState()
      if (state.activeScopeId === id) {
        runtime.setActiveScope(parentScopeId)
      }
    }
  }, [runtime, id, parentScopeId])

  return (
    <ScopeContext.Provider value={id}>
      {children}
    </ScopeContext.Provider>
  )
}
