import { QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';
import { errorMessage } from '@/lib/errors';
import { toast } from '@/store/toast';

export const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 20_000, retry: 1 } } });

/** Mutación con el comportamiento común: error visible, datos frescos y aviso de éxito opcional. */
export function useAction<V, R>(run: (vars: V) => Promise<R>, options: { success?: string; invalidate?: string[]; onDone?: (r: R, vars: V) => void } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (r, vars) => {
      for (const key of options.invalidate ?? []) void qc.invalidateQueries({ queryKey: [key] });
      if (options.success) toast(options.success);
      options.onDone?.(r, vars);
    },
    onError: (e) => toast(errorMessage(e), 'danger'),
  });
}
