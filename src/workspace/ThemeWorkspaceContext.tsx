import React, { createContext, useContext, useEffect, useRef, useSyncExternalStore } from 'react';
import {
  browserWorkspaceStorageAdapter,
  createThemeWorkspaceStore,
  type ThemeWorkspaceState,
  type ThemeWorkspaceStore,
  type WorkspaceStorageAdapter,
} from './themeWorkspace';

const ThemeWorkspaceContext = createContext<ThemeWorkspaceStore | null>(null);

export const ThemeWorkspaceProvider: React.FC<{
  adapter?: WorkspaceStorageAdapter;
  children: React.ReactNode;
}> = ({ adapter = browserWorkspaceStorageAdapter, children }) => {
  const storeRef = useRef<ThemeWorkspaceStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = createThemeWorkspaceStore(adapter);
  }
  const store = storeRef.current;
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);

  // Debounced persistence of active config through the storage adapter
  useEffect(() => {
    const timer = window.setTimeout(() => {
      adapter.saveActiveConfig(state.config);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [adapter, state.config]);

  return (
    <ThemeWorkspaceContext.Provider value={store}>
      {children}
    </ThemeWorkspaceContext.Provider>
  );
};

export function useThemeWorkspaceStore(): ThemeWorkspaceStore {
  const store = useContext(ThemeWorkspaceContext);
  if (!store) {
    throw new Error('useThemeWorkspaceStore must be used inside ThemeWorkspaceProvider');
  }
  return store;
}

export function useOptionalThemeWorkspace(): {
  store: ThemeWorkspaceStore;
  state: ThemeWorkspaceState;
} | null {
  const store = useContext(ThemeWorkspaceContext);
  const state = useSyncExternalStore(
    store ? store.subscribe : () => () => {},
    store ? store.getState : () => null,
    store ? store.getState : () => null
  );
  if (!store || !state) return null;
  return { store, state };
}
