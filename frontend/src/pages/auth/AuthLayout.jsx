import { Command } from 'lucide-react';
import { Outlet } from 'react-router-dom';

export default function AuthLayout({ children }) {
  return <main className="auth-page"><section className="auth-panel">
    <div className="auth-brand"><span className="brand-mark"><Command size={18} /></span><span>Task<span>Sync</span></span></div>
    {children || <Outlet />}
    <div className="auth-legal"><span>© {new Date().getFullYear()} TaskSync</span><span>Secure workspace access</span></div>
  </section></main>;
}
