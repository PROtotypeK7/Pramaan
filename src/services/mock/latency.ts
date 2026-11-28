import { appConfig } from '../../config/env';
import type { ApiError, ApiResult } from '../../types';

export type ConnectionStatus = 'online' | 'offline' | 'degraded';

let status: ConnectionStatus = 'online';
type Listener = (status: ConnectionStatus) => void;
const listeners = new Set<Listener>();

export function getConnectionStatus(): ConnectionStatus {
  return status;
}

export function setConnectionStatus(next: ConnectionStatus): void {
  status = next;
  listeners.forEach((listener) => listener(status));
}

export function subscribeConnectionStatus(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Wraps every mock service call: simulates network latency, and — when the
 * demo "connection status" has been set to offline/degraded from
 * Settings — returns a typed error instead of calling the resolver.
 * A real backend implementation would delete this wrapper entirely.
 */
export async function simulate<T>(resolver: () => T, options?: { latencyMs?: number }): Promise<ApiResult<T>> {
  const latency = options?.latencyMs ?? appConfig.simulatedLatencyMs;
  await wait(latency + Math.round(Math.random() * 150));

  if (status === 'offline') {
    const error: ApiError = {
      code: 'network_offline',
      message: 'Pramaan cannot reach the verification service right now. Check your connection and try again.',
      retryable: true,
    };
    return { status: 'error', error };
  }

  if (status === 'degraded' && Math.random() < 0.3) {
    const error: ApiError = {
      code: 'server_error',
      message: 'The verification service returned an unexpected response. Please retry.',
      retryable: true,
    };
    return { status: 'error', error };
  }

  try {
    return { status: 'success', data: resolver() };
  } catch {
    const error: ApiError = {
      code: 'server_error',
      message: 'Something went wrong while processing that request.',
      retryable: true,
    };
    return { status: 'error', error };
  }
}

/** Returns a deterministic typed error after a simulated delay. */
export async function simulateError<T>(error: ApiError, latencyMs?: number): Promise<ApiResult<T>> {
  const latency = latencyMs ?? appConfig.simulatedLatencyMs;
  await wait(latency);
  return { status: 'error', error };
}

export function notFoundError(message = 'This record could not be found.'): ApiError {
  return { code: 'not_found', message, retryable: false };
}

export function unauthorizedError(
  message = 'You are not authorised to view this record. This access attempt has been logged.',
): ApiError {
  return { code: 'unauthorized', message, retryable: false };
}

export function validationError(message: string): ApiError {
  return { code: 'validation_error', message, retryable: false };
}
