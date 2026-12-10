import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateRequestInput,
  RequestDetailDto,
  RequestSummaryDto,
  Status,
} from '@vellamore/shared';
import { api } from '../../lib/api-client';

export const requestKeys = {
  all: ['requests'] as const,
  list: (status?: Status) => ['requests', 'list', status ?? 'ALL'] as const,
  detail: (id: string) => ['requests', 'detail', id] as const,
};

export function useRequests(status?: Status) {
  return useQuery({
    queryKey: requestKeys.list(status),
    queryFn: () =>
      api<{ requests: RequestSummaryDto[] }>(`/requests${status ? `?status=${status}` : ''}`).then(
        (data) => data.requests,
      ),
    placeholderData: keepPreviousData,
  });
}

export function useRequest(id: string) {
  return useQuery({
    queryKey: requestKeys.detail(id),
    queryFn: () => api<{ request: RequestDetailDto }>(`/requests/${id}`).then((d) => d.request),
  });
}

export function useCreateRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateRequestInput) =>
      api<{ request: RequestDetailDto }>('/requests', { method: 'POST', body: input }).then(
        (d) => d.request,
      ),
    onSuccess: (request) => {
      queryClient.setQueryData(requestKeys.detail(request.id), request);
      void queryClient.invalidateQueries({ queryKey: ['requests', 'list'] });
    },
  });
}

export function useUpdateStatus(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: Status) =>
      api<{ request: RequestDetailDto }>(`/requests/${id}/status`, {
        method: 'PATCH',
        body: { status },
      }).then((d) => d.request),
    onSuccess: (request) => {
      queryClient.setQueryData(requestKeys.detail(id), request);
    },
    // On success or a conflict, the list and detail may be stale: refetch them.
    onSettled: () => queryClient.invalidateQueries({ queryKey: requestKeys.all }),
  });
}
