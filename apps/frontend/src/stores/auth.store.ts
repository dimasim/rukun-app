import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Role = 'WARGA' | 'SEKRETARIS' | 'BENDAHARA' | 'KETUA_RT' | 'SEKSI'

export interface AuthUser {
  id: string
  nik: string
  role: Role
  nama: string
  kkId: string
}

interface AuthState {
  user: AuthUser | null
  token: string | null
  setAuth: (user: AuthUser, token: string) => void
  logout: () => void
  isAuthenticated: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      setAuth: (user, token) => {
        localStorage.setItem('token', token)
        set({ user, token })
      },
      logout: () => {
        localStorage.removeItem('token')
        set({ user: null, token: null })
      },
      isAuthenticated: () => !!get().token,
    }),
    { name: 'auth-storage', partialize: (s) => ({ user: s.user, token: s.token }) }
  )
)
