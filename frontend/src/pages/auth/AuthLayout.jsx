import { ArrowUpRight, CheckCircle2, Command, Layers3, Radio, ShieldCheck } from 'lucide-react';
import { Outlet } from 'react-router-dom';

export default function AuthLayout({ children }) {
  return <main className="auth-page"><section className="auth-panel">
    <div className="auth-brand"><span className="brand-mark"><Command size={18} /></span><span>Task<span>Sync</span></span></div>
    {children || <Outlet />}
    <div className="auth-legal"><span>© {new Date().getFullYear()} TaskSync</span><span>Secure workspace access</span></div>
  </section><aside className="auth-showcase">
    <div className="showcase-orbit orbit-one" /><div className="showcase-orbit orbit-two" />
    <div className="showcase-content"><div className="showcase-kicker"><Radio size={14} /> BUILT FOR TEAM FLOW</div><h2>Good work happens<br />when teams move <em>together.</em></h2><p>Bring projects, people, and progress into one calm, connected workspace.</p>
      <div className="showcase-board"><div className="showcase-board-top"><span>Product launch</span><span className="live-pill"><i /> On track</span></div><div className="showcase-board-rows"><div><span className="showcase-check"><CheckCircle2 size={14} /></span><span>Map onboarding flow</span><small>DONE</small></div><div><span className="showcase-dot dot-indigo" /><span>Review launch copy</span><small>IN REVIEW</small></div><div><span className="showcase-dot dot-amber" /><span>Build workspace home</span><small>IN PROGRESS</small></div></div><div className="showcase-progress"><div><span>Team momentum</span><b>74%</b></div><span className="showcase-track"><i /></span></div></div>
      <div className="showcase-foot"><span><ShieldCheck size={15} /> Private by design</span><span><Layers3 size={15} /> One shared source of truth</span><ArrowUpRight size={17} /></div>
    </div><div className="showcase-footer"><span>PLAN WITH CLARITY</span><span>SHIP WITH CONFIDENCE</span></div>
  </aside></main>;
}
