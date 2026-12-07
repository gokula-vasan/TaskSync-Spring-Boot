import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../context/AuthContext';
import { GuestRoute, ProtectedRoute } from './ProtectedRoute';

vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }));

describe('route guards', () => {
  beforeEach(() => useAuth.mockReset());

  it('redirects an unauthenticated visitor to login', () => {
    useAuth.mockReturnValue({ user: null, checking: false });
    render(<MemoryRouter initialEntries={['/dashboard']}><Routes><Route element={<GuestRoute />}><Route path="/login" element={<span>Login form</span>} /></Route><Route element={<ProtectedRoute />}><Route path="/dashboard" element={<span>Dashboard</span>} /></Route></Routes></MemoryRouter>);
    expect(screen.getByText('Login form')).toBeInTheDocument();
  });

  it('shows the protected page for a restored user session', () => {
    useAuth.mockReturnValue({ user: { id: 1 }, checking: false });
    render(<MemoryRouter initialEntries={['/dashboard']}><Routes><Route element={<ProtectedRoute />}><Route path="/dashboard" element={<span>Dashboard</span>} /></Route></Routes></MemoryRouter>);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });
});
