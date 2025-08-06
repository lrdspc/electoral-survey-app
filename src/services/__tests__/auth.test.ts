import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from '../auth';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Mock Supabase client
const mockSignInWithPassword = vi.fn();
const mockSignUp = vi.fn();
const mockSignOut = vi.fn();
const mockGetUser = vi.fn();

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    auth: {
      signInWithPassword: mockSignInWithPassword,
      signUp: mockSignUp,
      signOut: mockSignOut,
      getUser: mockGetUser,
    },
  })),
}));

describe('AuthService', () => {
  let authService: AuthService;
  let supabase: SupabaseClient;

  beforeEach(() => {
    vi.clearAllMocks();
    supabase = createClient('test-url', 'test-key');
    authService = new AuthService(supabase as any);
  });

  describe('signIn', () => {
    it('should sign in successfully', async () => {
      const mockUser = { id: '123', email: 'test@example.com' };
      mockSignInWithPassword.mockResolvedValueOnce({ data: { user: mockUser }, error: null });

      const result = await authService.signIn('test@example.com', 'password');
      
      expect(mockSignInWithPassword).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password',
      });
      expect(result).toEqual({ user: mockUser });
    });

    it('should throw error on failed sign in', async () => {
      const error = new Error('Invalid credentials');
      mockSignInWithPassword.mockResolvedValueOnce({ data: { user: null }, error });

      await expect(authService.signIn('test@example.com', 'wrong')).rejects.toThrow('Invalid credentials');
    });
  });

  describe('signUp', () => {
    it('should sign up a new user', async () => {
      const mockUser = { id: '456', email: 'new@example.com' };
      mockSignUp.mockResolvedValueOnce({ data: { user: mockUser }, error: null });

      const result = await authService.signUp('new@example.com', 'password', 'New User');
      
      expect(mockSignUp).toHaveBeenCalledWith({
        email: 'new@example.com',
        password: 'password',
        options: {
          data: { name: 'New User' },
        },
      });
      expect(result).toEqual({ user: mockUser });
    });
  });

  describe('signOut', () => {
    it('should sign out successfully', async () => {
      mockSignOut.mockResolvedValueOnce({ error: null });
      
      await expect(authService.signOut()).resolves.not.toThrow();
      expect(mockSignOut).toHaveBeenCalled();
    });
  });

  describe('getCurrentUser', () => {
    it('should return current user', async () => {
      const mockUser = { id: '123', email: 'test@example.com' };
      mockGetUser.mockResolvedValueOnce({ data: { user: mockUser } });

      const user = await authService.getCurrentUser();
      expect(user).toEqual(mockUser);
    });
  });

  describe('getUserRole', () => {
    it('should return user role from metadata', () => {
      const user = { user_metadata: { role: 'admin' } };
      expect(authService.getUserRole(user as any)).toBe('admin');
    });

    it('should default to interviewer role if no role set', () => {
      const user = { user_metadata: {} };
      expect(authService.getUserRole(user as any)).toBe('interviewer');
    });
  });
});
