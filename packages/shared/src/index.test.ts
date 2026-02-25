import { describe, expect, it } from 'vitest'

import { createRuntime } from './index'

describe('@spatial-navigation/shared', () => {
  it('re-exports runtime compatibility API', () => {
    const runtime = createRuntime()
    expect(runtime.getState().activeScopeId).toBe('root')
  })
})
