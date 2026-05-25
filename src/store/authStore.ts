import { create } from 'zustand'

export type Role = 'admin' | 'technician';

interface User {
  id: string;
  email: string;
  role: Role;
  full_name: string;
  team_name?: string;
}

interface AuthState {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  logout: () => set({ user: null }),
}))
