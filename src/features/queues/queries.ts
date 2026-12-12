import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api/client'
import { toApiRequestError } from '../../lib/api/errors'

const QUEUES_QUERY_KEY = ['queues'] as const

/** Poll the list so the waiting count stays fresh without a manual refresh. */
const QUEUES_REFETCH_INTERVAL_MS = 5000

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
