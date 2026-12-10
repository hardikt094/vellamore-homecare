import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateRequestInput,
  RequestDetailDto,
  RequestListResponse,
  Status,
} from '@vellamore/shared';
import { api } from '../../lib/api-client';

export const requestKeys = {
  all: ['requests'] as const,
  list: (status?: Status, page = 1) => ['requests', 'list', status ?? 'ALL', page] as const,
  detail: (id: string) => ['requests', 'detail', id] as const,
};

export function useRequests(status: Status | undefined, page: number) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  const search = query ? `?${query}` : '';
  return useQuery({
    queryKey: requestKeys.list(status, page),
    queryFn: () => api<RequestListResponse>(`/requests${search}`),
    // Keep the current page on screen while the next one loads.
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
