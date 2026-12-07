import { Monitor, Moon, Palette, Sun } from 'lucide-react';
import { PageHeader } from '../../components/ui';
import { useTheme } from '../../context/ThemeContext';

const options = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

export default function SettingsPage() {
  const { mode, setMode } = useTheme();
  return <>
    <PageHeader eyebrow="PREFERENCES" title="Settings" description="Tune your workspace to feel right for you." />
    <section className="panel settings-panel"><div className="panel-heading"><div><h2>Appearance</h2><p>Choose how TaskSync looks on this device.</p></div><Palette size={17} className="muted-icon" /></div>
      <div className="settings-row"><div><strong>Theme</strong><p>Your choice is stored locally in this browser.</p></div><div className="theme-options" role="group" aria-label="Color theme">{options.map(({ value, label, icon: Icon }) => <button key={value} className={mode === value ? 'active' : ''} aria-pressed={mode === value} onClick={() => setMode(value)}><Icon size={14} />{label}</button>)}</div></div>
    </section>
    <section className="panel settings-note"><h2>Account and security</h2><p>TaskSync authenticates with a bearer token issued by the backend. This frontend stores that token in local storage because the current API does not provide an HTTP-only cookie or refresh-token endpoint. Sign out to remove it from this browser.</p><p>Notification delivery and project access are enforced by the backend. Display preferences never change server permissions.</p></section>
  </>;
}
