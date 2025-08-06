import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { act } from 'react-dom/test-utils';
import { AuthError } from '@supabase/supabase-js';

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual as object,
    useNavigate: () => mockNavigate,
  };
});

// Mock Supabase context
const mockSupabase = {
  auth: {
    getUser: vi.fn(),
    onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
  },
};

vi.mock('../../context/SupabaseContext', () => ({
  useSupabase: () => ({
    supabase: mockSupabase,
    loading: false,
  }),
}));

// Import component after mocks
const { default: ProtectedRoute } = await import('../ProtectedRoute');

describe('ProtectedRoute', () => {
  const TestComponent = () => <div>Protected Content</div>;
  
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderWithRouter = (ui: React.ReactElement, { route = '/' } = {}) => {
    window.history.pushState({}, 'Test page', route);
    return render(
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/unauthorized" element={<div>Unauthorized</div>} />
          <Route path="/" element={ui} />
        </Routes>
      </BrowserRouter>
    );
  };

  it('renders children when user is authenticated', async () => {
    mockSupabase.auth.getUser.mockResolvedValueOnce({
      data: { user: { id: '123', email: 'test@example.com' } },
    });

    renderWithRouter(
      <ProtectedRoute>
        <TestComponent />
      </ProtectedRoute>
    );

    await waitFor(() => {
      expect(screen.getByText('Protected Content')).toBeInTheDocument();
    });
  });

  it('redirects to login when user is not authenticated', async () => {
    mockSupabase.auth.getUser.mockResolvedValueOnce({
      data: { user: null },
    });

    renderWithRouter(
      <ProtectedRoute>
        <TestComponent />
      </ProtectedRoute>
    );

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/login');
    });
  });

  it('shows loading state while checking auth', async () => {
    let resolveAuth: (value: any) => void;
    const authPromise = new Promise((resolve) => {
      resolveAuth = resolve;
    });
    
    mockSupabase.auth.getUser.mockImplementationOnce(() => authPromise);

    renderWithRouter(
      <ProtectedRoute>
        <TestComponent />
      </ProtectedRoute>
    );

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    
    // Resolve the auth check
    await act(async () => {
      resolveAuth!({ data: { user: { id: '123' } } });
      await Promise.resolve();
    });
  });

  it('redirects to unauthorized when role is insufficient', async () => {
    mockSupabase.auth.getUser.mockResolvedValueOnce({
      data: { 
        user: { 
          id: '123', 
          user_metadata: { role: 'interviewer' } 
        } 
      },
    });

    renderWithRouter(
      <ProtectedRoute requiredRole="admin">
        <TestComponent />
      </ProtectedRoute>
    );

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/unauthorized');
    });
  });
});
