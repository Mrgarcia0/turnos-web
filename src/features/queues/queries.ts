import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api/client'
import { toApiRequestError } from '../../lib/api/errors'
import type { TicketStatus } from '../../lib/api/types'

const QUEUES_QUERY_KEY = ['queues'] as const

/** Poll the list so the waiting count stays fresh without a manual refresh. */
const QUEUES_REFETCH_INTERVAL_MS = 5000

/**
 * Query key prefix for a queue's tickets. The panel reads it once per status, so
 * invalidating the prefix refreshes every status list at once.
 */
function queueTicketsKey(queueId: string) {
  return ['queue-tickets', queueId] as const
}

/** Refreshes all ticket lists of a queue, e.g. after calling or completing one. */
export function invalidateQueueTickets(queryClient: QueryClient, queueId: string): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: queueTicketsKey(queueId) })
}

export function useQueues() {
  return useQuery({
    queryKey: QUEUES_QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await api.GET('/queues')

      if (error) {
        throw toApiRequestError(error)
      }

      return data
    },
    refetchInterval: QUEUES_REFETCH_INTERVAL_MS,
  })
}

export function useCreateQueue() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await api.POST('/queues', { body: { name } })

      if (error) {
        throw toApiRequestError(error)
      }

      return data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUEUES_QUERY_KEY }),
  })
}

interface UpdateQueueInput {
  id: string
  isPaused: boolean
}

export function useUpdateQueue() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, isPaused }: UpdateQueueInput) => {
      const { data, error } = await api.PATCH('/queues/{id}', {
        params: { path: { id } },
        body: { isPaused },
      })

      if (error) {
        throw toApiRequestError(error)
      }

      return data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUEUES_QUERY_KEY }),
  })
}

/**
 * The tickets of a queue in a single status. Polls so the panel reflects new
 * tickets and updates made from other devices without a manual refresh.
 */
export function useQueueTickets(queueId: string, status: TicketStatus) {
  return useQuery({
    queryKey: [...queueTicketsKey(queueId), status],
    queryFn: async () => {
      const { data, error } = await api.GET('/queues/{queueId}/tickets', {
        params: { path: { queueId }, query: { status } },
      })

      if (error) {
        throw toApiRequestError(error)
      }

      return data
    },
    refetchInterval: QUEUES_REFETCH_INTERVAL_MS,
  })
}

/** Calls the next waiting ticket. Resolves to null when nobody is waiting (204). */
export function useCallNextTicket(queueId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const { data, response, error } = await api.POST('/queues/{queueId}/call-next', {
        params: { path: { queueId } },
      })

      if (error) {
        throw toApiRequestError(error)
      }

      return response.status === 204 ? null : data
    },
    onSuccess: () => invalidateQueueTickets(queryClient, queueId),
  })
}

interface CompleteTicketInput {
  ticketId: string
  outcome: 'SERVED' | 'ABSENT'
}

/** Marks a called ticket as served or absent and refreshes the queue's lists. */
export function useCompleteTicket(queueId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ ticketId, outcome }: CompleteTicketInput) => {
      const result =
        outcome === 'SERVED'
          ? await api.PATCH('/tickets/{id}/serve', { params: { path: { id: ticketId } } })
          : await api.PATCH('/tickets/{id}/absent', { params: { path: { id: ticketId } } })

      if (result.error) {
        throw toApiRequestError(result.error)
      }

      return result.data
    },
    onSuccess: () => invalidateQueueTickets(queryClient, queueId),
  })
}
