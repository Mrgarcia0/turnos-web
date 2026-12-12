import type { operations } from './schema'

export type Business =
  operations['loginBusiness']['responses'][200]['content']['application/json']['business']

export type ApiError =
  operations['registerBusiness']['responses'][400]['content']['application/json']['error']

/** A queue as returned by the list endpoint, including its waiting count. */
export type Queue =
  operations['listQueues']['responses'][200]['content']['application/json'][number]

/** A queue as returned by the create and update endpoints. */
export type QueueRecord =
  operations['updateQueue']['responses'][200]['content']['application/json']
