import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAuthStore = create(
  persist(
    (set) => ({
      user: null,         // { registrationId, role, type: 'internship' | 'exam' | 'admin' }
      token: null,
      isAuthenticated: false,
      login: (userData, authToken) => set({ user: userData, token: authToken, isAuthenticated: true }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),
    }),
    {
      name: 'starparth_auth', // unique name
      partialize: (state) => ({ token: state.token, user: state.user, isAuthenticated: state.isAuthenticated }), // persist these
    }
  )
);

// We still map it to localStorage token for Axios interceptor easily
useAuthStore.subscribe((state) => {
  if (state.token) {
    localStorage.setItem('starparth_token', state.token);
  } else {
    localStorage.removeItem('starparth_token');
  }
});

export default useAuthStore;
