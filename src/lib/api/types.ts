import type { operations } from './schema'

export type Business =
  operations['loginBusiness']['responses'][200]['content']['application/json']['business']

export type ApiError =
  operations['registerBusiness']['responses'][400]['content']['application/json']['error']

/** A queue as returned by the list endpoint, including its waiting count. */
export type Queue =
  operations['listQueues']['responses'][200]['content']['application/json'][number]

/** A queue as returned by the create and update endpoints. */
export type QueueRecord = operations['updateQueue']['responses'][200]['content']['application/json']

/** Queue info shown on the public customer page the QR points to. */
export type PublicQueue =
  operations['getPublicQueue']['responses'][200]['content']['application/json']

/** How a ticket moves through a queue. */
export type TicketStatus =
  operations['getTicket']['responses'][200]['content']['application/json']['status']

/** A ticket summary returned by the public check endpoint. */
export type Ticket = operations['getTicket']['responses'][200]['content']['application/json']

/** A freshly taken ticket, as returned by the take-ticket endpoint. */
export type TakenTicket = operations['takeTicket']['responses'][201]['content']['application/json']

/** A ticket as the business sees it: the customer name plus its timing. */
export type QueueTicket =
  operations['listQueueTickets']['responses'][200]['content']['application/json'][number]
