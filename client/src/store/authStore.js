import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Auth Store - supports dual tokens for Admin users.
 *
 * Regular users:  token = single JWT from their server (SIS or FIMS)
 * Admin users:    sisToken = JWT from SIS server
 *                 fimsToken = JWT from FIMS server
 *
 * The API clients read the correct token per request via the interceptors.
 */
export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,       // primary token (SIS for students/admins, FIMS for faculty)
      sisToken: null,    // admin only: SIS-issued JWT
      fimsToken: null,   // admin only: FIMS-issued JWT
      isAuthenticated: false,

      // Regular user login (student or faculty)
      setAuth: (user, token) => set({ user, token, isAuthenticated: true }),

      // Admin dual-server login
      setAdminAuth: (user, sisToken, fimsToken) => set({
        user,
        token: sisToken,
        sisToken,
        fimsToken,
        isAuthenticated: true,
      }),

      logout: () => {
        set({ user: null, token: null, sisToken: null, fimsToken: null, isAuthenticated: false });
        localStorage.removeItem('auth-storage');
      },

      updateUser: (updates) =>
        set((state) => ({ user: state.user ? { ...state.user, ...updates } : null })),

      getRole: () => get().user?.role || null,
      isSISUser:  () => ['STUDENT'].includes(get().user?.role),
      isFIMSUser: () => ['FACULTY', 'STAFF'].includes(get().user?.role),
      isNFSUser:  () => ['NFS_STAFF', 'NFS_ADMIN'].includes(get().user?.role),
      isAdmin:    () => get().user?.role === 'ADMIN',

      // Returns the correct token for a given server target
      getTokenFor: (server) => {
        const state = get();
        if (state.user?.role === 'ADMIN') {
          return server === 'fims' ? state.fimsToken : state.sisToken;
        }
        return state.token;
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        sisToken: state.sisToken,
        fimsToken: state.fimsToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
