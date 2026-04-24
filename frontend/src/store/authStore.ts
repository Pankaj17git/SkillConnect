// frontend/src/store/authStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axiosInstance from '../api/axiosInstance';
import toast from 'react-hot-toast';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'worker' | 'customer' | 'contractor' | 'admin';
  phone: string;
  isVerified: boolean;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: any) => Promise<void>;
  logout: () => void;
  updateProfile: (data: any) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      login: async (email, password) => {
        try {
          const response = await axiosInstance.post('/auth/login', { email, password });
          const { token, user } = response.data;
          set({ user, token, isAuthenticated: true });
          toast.success('Login successful!');
        } catch (error: any) {
          toast.error(error.response?.data?.message || 'Login failed');
          throw error;
        }
      },

      register: async (userData) => {
        try {
          const response = await axiosInstance.post('/auth/register', userData);
          const { token, user } = response.data;
          set({ user, token, isAuthenticated: true });
          toast.success('Registration successful!');
        } catch (error: any) {
          toast.error(error.response?.data?.message || 'Registration failed');
          throw error;
        }
      },

      logout: () => {
        set({ user: null, token: null, isAuthenticated: false });
        toast.success('Logged out successfully');
      },

      updateProfile: async (data) => {
        try {
          const response = await axiosInstance.put('/users/profile', data);
          set({ user: response.data.user });
          toast.success('Profile updated successfully');
        } catch (error: any) {
          toast.error(error.response?.data?.message || 'Update failed');
          throw error;
        }
      }
    }),
    {
      name: 'auth-storage',
    }
  )
);