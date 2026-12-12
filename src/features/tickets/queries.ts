import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api/client'
import { toApiRequestError } from '../../lib/api/errors'

/** The public customer pages poll on this cadence to stay current. */
const POLL_INTERVAL_MS = 5000

export function usePublicQueue(queueId: string) {
  return useQuery({
    queryKey: ['public-queue', queueId],
    queryFn: async () => {
      const { data, error } = await api.GET('/queues/{queueId}/public', {
        params: { path: { queueId } },
      })

      if (error) {
        throw toApiRequestError(error)
      }

      return data
    },
    refetchInterval: POLL_INTERVAL_MS,
  })
}

/** Polls the ticket until it is finished (served or absent), then stops. */
export function useTicket(ticketId: string | null) {
  return useQuery({
    queryKey: ['ticket', ticketId],
    enabled: ticketId !== null,
    queryFn: async () => {
      if (ticketId === null) {
        throw new Error('A ticket id is required to check a ticket')
      }

      const { data, error } = await api.GET('/tickets/{id}', {
        params: { path: { id: ticketId } },
      })

      if (error) {
        throw toApiRequestError(error)
      }

      return data
    },
    refetchInterval: (query) => {
      const status = query.state.data?.status

      return status === 'SERVED' || status === 'ABSENT' ? false : POLL_INTERVAL_MS
    },
  })
}

export function useTakeTicket(queueId: string) {
  return useMutation({
    mutationFn: async (customerName: string) => {
      const { data, error } = await api.POST('/queues/{queueId}/tickets', {
        params: { path: { queueId } },
        body: { customerName },
      })

      if (error) {
        throw toApiRequestError(error)
      }

      return data
    },
  })
}
