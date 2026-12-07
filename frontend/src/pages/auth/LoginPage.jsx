import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthLayout from './AuthLayout';
import { useAuth } from '../../context/AuthContext';
import { getApiError } from '../../utils/format';

const schema = z.object({ email: z.string().trim().email('Enter a valid email address'), password: z.string().min(1, 'Enter your password') });

export default function LoginPage() {
  const [visible, setVisible] = useState(false);
  const [serverError, setServerError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  async function submit(values) {
    setServerError('');
    try {
      await login(values);
      toast.success('Welcome back');
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (error) { setServerError(getApiError(error)); }
  }

  return <AuthLayout><div className="auth-form-wrap"><div className="auth-eyebrow">YOUR WORKSPACE AWAITS</div><h1>Welcome back</h1><p className="auth-subtitle">Sign in to pick up where your team left off.</p>
    {location.state?.registered && <div className="success-banner">Your account is ready. Sign in to continue.</div>}
    {serverError && <div className="form-alert" role="alert">{serverError}</div>}
    <form onSubmit={handleSubmit(submit)} className="auth-form" noValidate>
      <label className="auth-field"><span>Email address</span><span className="auth-input-wrap"><Mail size={17} /><input autoComplete="email" type="email" placeholder="you@company.com" {...register('email')} aria-invalid={Boolean(errors.email)} /></span>{errors.email && <small>{errors.email.message}</small>}</label>
      <label className="auth-field"><span>Password</span><span className="auth-input-wrap"><LockKeyhole size={17} /><input autoComplete="current-password" type={visible ? 'text' : 'password'} placeholder="Enter your password" {...register('password')} aria-invalid={Boolean(errors.password)} /><button className="password-toggle" type="button" onClick={() => setVisible((value) => !value)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>{errors.password && <small>{errors.password.message}</small>}</label>
      <button className="button button-primary auth-submit" disabled={isSubmitting} type="submit">{isSubmitting ? <><LoaderCircle className="spin" size={17} /> Signing in…</> : 'Sign in'}</button>
    </form><p className="auth-switch">New to TaskSync? <Link to="/register">Create an account</Link></p>
  </div></AuthLayout>;
}
import '../../styles/auth-input-contrast.css';
