import { Component } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

/**
 * Without a boundary, one render error unmounts the ENTIRE app and the user
 * sees a blank white page. This keeps the failure contained and recoverable.
 * `resetKey` (the current pathname) clears the error when the user navigates.
 *
 * It also recognises the "stale chunk" error that happens right after a new
 * deploy (the old page tries to lazy-load a file that no longer exists) and
 * offers a reload, which fixes it.
 */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('UI error caught by ErrorBoundary:', error, info?.componentStack);
  }

  componentDidUpdate(prev) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const stale = /dynamically imported module|Importing a module script failed|Loading chunk/i.test(String(error?.message));
    return (
      <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mb-1.5 text-lg font-semibold text-body">
          {stale ? 'A new version is available' : 'This page ran into a problem'}
        </h2>
        <p className="mb-6 text-sm leading-relaxed text-muted">
          {stale
            ? 'Please reload to get the latest version of Yogara.'
            : 'Your data is safe. Try again, or head back to the dashboard.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => (stale ? window.location.reload() : this.setState({ error: null }))}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-700 dark:bg-primary-300 dark:text-dark-950 dark:hover:bg-primary-200"
          >
            <RotateCw className="h-4 w-4" aria-hidden="true" />
            {stale ? 'Reload' : 'Try again'}
          </button>
          {!stale && (
            <a
              href="/dashboard"
              className="inline-flex h-10 items-center rounded-xl border border-app px-4 text-sm font-semibold text-body transition-colors hover:bg-surface-100 dark:hover:bg-dark-800"
            >
              Go to dashboard
            </a>
          )}
        </div>
      </div>
    );
  }
}
