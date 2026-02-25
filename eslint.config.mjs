import antfu from '@antfu/eslint-config'

export default antfu({
  ignores: ['**/.agents/**', '**/.trae/**', '**/dist/**', '**/.turbo/**'],
})
