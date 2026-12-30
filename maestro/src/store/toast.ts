import { create } from 'zustand';

interface ToastState { message: string | null; tone: 'success' | 'danger' | 'info'; id: number; hide(): void }
export const useToast = create<ToastState>((set) => ({ message: null, tone: 'info', id: 0, hide: () => set({ message: null }) }));
export const toast = (message: string, tone: ToastState['tone'] = 'success') => useToast.setState((s) => ({ message, tone, id: s.id + 1 }));
