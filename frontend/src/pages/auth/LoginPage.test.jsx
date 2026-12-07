import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../../context/AuthContext';
import LoginPage from './LoginPage';
import RegisterPage from './RegisterPage';
import { authApi } from '../../api/authApi';

vi.mock('../../context/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../../api/authApi', () => ({ authApi: { register: vi.fn() } }));

function CurrentPath() { const location = useLocation(); return <output data-testid="current-path">{location.pathname}</output>; }

describe('authentication forms', () => {
  let login;
  beforeEach(() => {
    login = vi.fn();
    useAuth.mockReturnValue({ login });
    authApi.register.mockReset();
  });

  it('validates login fields and supports show/hide password', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/login']}><LoginPage /></MemoryRouter>);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    const password = screen.getByPlaceholderText('Enter your password');
    await user.type(password, 'sample-password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
    expect(login).not.toHaveBeenCalled();
  });

  it('keeps an invalid login attempt on the login route and shows the backend error', async () => {
    const user = userEvent.setup();
    login.mockRejectedValue({ response: { status: 401, data: { message: 'Invalid email or password' } } });
    render(<MemoryRouter initialEntries={['/login']}><><LoginPage /><CurrentPath /></></MemoryRouter>);
    await user.type(screen.getByPlaceholderText('you@company.com'), 'person@example.com');
    await user.type(screen.getByPlaceholderText('Enter your password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByTestId('current-path')).toHaveTextContent('/login');
  });

  it('validates registration against the actual name, email, and password fields', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/register']}><RegisterPage /></MemoryRouter>);
    await user.type(screen.getByPlaceholderText('Alex Morgan'), 'Alex Morgan');
    await user.type(screen.getByPlaceholderText('you@company.com'), 'alex@example.com');
    await user.type(screen.getByPlaceholderText('At least 8 characters'), 'short');
    await user.type(screen.getByPlaceholderText('Enter it once more'), 'short');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Use at least 8 characters')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });
});
