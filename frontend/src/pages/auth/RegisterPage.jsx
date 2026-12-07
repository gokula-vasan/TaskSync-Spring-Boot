import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from './AuthLayout';
import { authApi } from '../../api/authApi';
import { getApiError } from '../../utils/format';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(100, 'Name must be 100 characters or fewer'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters').max(72, 'Password must be 72 characters or fewer'),
  confirmPassword: z.string().min(1, 'Confirm your password'),
}).refine((values) => values.password === values.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export default function RegisterPage() {
  const [visible, setVisible] = useState(false);
  const [serverError, setServerError] = useState('');
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', email: '', password: '', confirmPassword: '' } });
  async function submit({ confirmPassword: _confirmPassword, ...payload }) {
    setServerError('');
    try { await authApi.register(payload); navigate('/login', { replace: true, state: { registered: true } }); }
    catch (error) { setServerError(getApiError(error)); }
  }
  return <AuthLayout><div className="auth-form-wrap register-form-wrap"><div className="auth-eyebrow">START IN SYNC</div><h1>Create your account</h1><p className="auth-subtitle">A clear place to plan, share, and get work done.</p>
    {serverError && <div className="form-alert" role="alert">{serverError}</div>}
    <form onSubmit={handleSubmit(submit)} className="auth-form" noValidate>
      <label className="auth-field"><span>Your name</span><span className="auth-input-wrap"><UserRound size={17} /><input autoComplete="name" placeholder="Alex Morgan" {...register('name')} aria-invalid={Boolean(errors.name)} /></span>{errors.name && <small>{errors.name.message}</small>}</label>
      <label className="auth-field"><span>Email address</span><span className="auth-input-wrap"><Mail size={17} /><input autoComplete="email" type="email" placeholder="you@company.com" {...register('email')} aria-invalid={Boolean(errors.email)} /></span>{errors.email && <small>{errors.email.message}</small>}</label>
      <label className="auth-field"><span>Password</span><span className="auth-input-wrap"><LockKeyhole size={17} /><input autoComplete="new-password" type={visible ? 'text' : 'password'} placeholder="At least 8 characters" {...register('password')} aria-invalid={Boolean(errors.password)} /><button className="password-toggle" type="button" onClick={() => setVisible((value) => !value)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>{errors.password && <small>{errors.password.message}</small>}</label>
      <label className="auth-field"><span>Confirm password</span><span className="auth-input-wrap"><LockKeyhole size={17} /><input autoComplete="new-password" type={visible ? 'text' : 'password'} placeholder="Enter it once more" {...register('confirmPassword')} aria-invalid={Boolean(errors.confirmPassword)} /></span>{errors.confirmPassword && <small>{errors.confirmPassword.message}</small>}</label>
      <button className="button button-primary auth-submit" disabled={isSubmitting} type="submit">{isSubmitting ? <><LoaderCircle className="spin" size={17} /> Creating account…</> : 'Create account'}</button>
    </form><p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
  </div></AuthLayout>;
}
import '../../styles/auth-input-contrast.css';
