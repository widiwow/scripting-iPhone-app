import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface Preferences {
  theme: 'system' | 'light' | 'dark';
  /** Comuna elegida para buscar; null = la de la cuenta. */
  communeId: number | null;
  setTheme(theme: Preferences['theme']): void;
  setCommune(id: number | null): void;
}
export const usePreferences = create<Preferences>()(persist((set) => ({
  theme: 'system', communeId: null,
  setTheme: (theme) => set({ theme }),
  setCommune: (communeId) => set({ communeId }),
}), { name: 'maestro.preferences', storage: createJSONStorage(() => AsyncStorage) }));
