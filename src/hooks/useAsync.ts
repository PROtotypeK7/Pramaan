import { useCallback, useEffect, useState } from 'react';
import type { DependencyList } from 'react';
import type { ApiError, ApiResult } from '../types';

export interface AsyncState<T> {
  data: T | null;
  error: ApiError | null;
  isLoading: boolean;
  reload: () => void;
}

/**
 * Calls an ApiResult-returning function whenever `deps` changes, exposing a
 * single loading/error/data shape that pages render directly. Call `reload`
 * to re-run the same request (used for the standard retry affordance).
 */
export function useAsync<T>(fn: () => Promise<ApiResult<T>>, deps: DependencyList): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [reloadIndex, setReloadIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    fn().then((result) => {
      if (cancelled) return;
      if (result.status === 'success') {
        setData(result.data);
      } else {
        setError(result.error);
        setData(null);
      }
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
    // deps intentionally controlled by the caller; reloadIndex forces a re-run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadIndex]);

  const reload = useCallback(() => setReloadIndex((i) => i + 1), []);

  return { data, error, isLoading, reload };
}
