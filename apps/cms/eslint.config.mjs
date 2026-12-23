import nextjsConfig from '@calsiter/eslint-config/nextjs'

export default [
  ...nextjsConfig,
  {
    ignores: ['.next/', '**/*.cjs', 'src/payload-generated-schema.ts', 'src/payload-types.ts'],
  },
]
