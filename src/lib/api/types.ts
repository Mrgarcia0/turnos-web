import type { operations } from './schema'

export type Business =
  operations['loginBusiness']['responses'][200]['content']['application/json']['business']

export type ApiError =
  operations['registerBusiness']['responses'][400]['content']['application/json']['error']
