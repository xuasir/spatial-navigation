import { describe, expect, it } from 'vitest'

import { welcome } from './index'

describe('welcome', () => {
  it('returns message with target', () => {
    expect(welcome('web-app')).toBe('Hello from @spatial-navigation/shared -> web-app')
  })
})
