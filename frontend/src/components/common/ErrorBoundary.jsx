import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error('TaskSync view error:', error); }
  render() {
    if (this.state.failed) return <main className="fatal-error"><span><AlertTriangle /></span><h1>This view could not be displayed</h1><p>Your data is safe. Reload the page to try again.</p><button className="button button-primary" onClick={() => window.location.reload()}><RefreshCw size={16} /> Reload page</button></main>;
    return this.props.children;
  }
}
