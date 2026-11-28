import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { OfficerProfile } from '../types';
import { authApi } from '../services/api/authApi';
import type { ConnectionStatus } from '../services/mock/latency';
import { getConnectionStatus, setConnectionStatus, subscribeConnectionStatus } from '../services/mock/latency';

// ---------------------------------------------------------------------------
// Auth context — demo-only in-memory session, reset on page reload.
// ---------------------------------------------------------------------------
interface AuthContextValue {
  isAuthenticated: boolean;
  officer: OfficerProfile | null;
  isSigningIn: boolean;
  signIn: () => Promise<boolean>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [officer, setOfficer] = useState<OfficerProfile | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const signIn = useCallback(async () => {
    setIsSigningIn(true);
    const result = await authApi.signIn();
    setIsSigningIn(false);
    if (result.status === 'success') {
      setOfficer(result.data);
      return true;
    }
    return false;
  }, []);

  const signOut = useCallback(() => {
    setOfficer(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ isAuthenticated: officer !== null, officer, isSigningIn, signIn, signOut }),
    [officer, isSigningIn, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

// ---------------------------------------------------------------------------
// Connection-status context — lets Settings simulate offline/degraded states
// and lets the rest of the app (e.g. the header banner) react to it live.
// ---------------------------------------------------------------------------
interface ConnectionContextValue {
  status: ConnectionStatus;
  setStatus: (status: ConnectionStatus) => void;
}

const ConnectionContext = createContext<ConnectionContextValue | null>(null);

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const [status, setStatusState] = useState<ConnectionStatus>(getConnectionStatus());

  useEffect(() => subscribeConnectionStatus(setStatusState), []);

  const setStatus = useCallback((next: ConnectionStatus) => {
    setConnectionStatus(next);
  }, []);

  const value = useMemo<ConnectionContextValue>(() => ({ status, setStatus }), [status, setStatus]);

  return <ConnectionContext.Provider value={value}>{children}</ConnectionContext.Provider>;
}

export function useConnection(): ConnectionContextValue {
  const ctx = useContext(ConnectionContext);
  if (!ctx) throw new Error('useConnection must be used within ConnectionProvider');
  return ctx;
}
