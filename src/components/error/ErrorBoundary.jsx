import React from 'react';
import { logError } from '../../utils/monitoring';

/**
 * Error Boundary Component
 *
 * Catches JavaScript errors anywhere in the child component tree,
 * logs those errors, and displays a fallback UI instead of crashing the whole app.
 *
 * CRITICAL FOR PRODUCTION: Prevents "white screen of death"
 *
 * Usage:
 * <ErrorBoundary>
 *   <App />
 * </ErrorBoundary>
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Log the error to production monitoring
    logError(error, {
      component: 'ErrorBoundary',
      page: window.location.pathname,
      metadata: {
        componentStack: errorInfo.componentStack,
        errorInfo: errorInfo.toString(),
      }
    });

    // Update state with error details
    this.setState({
      hasError: true,
      error,
      errorInfo
    });
  }

  handleReset = () => {
    // Reset error state and reload
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    });

    // Optionally reload the page
    window.location.reload();
  };

  handleGoHome = () => {
    // Clear error and navigate to home
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    });

    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      // Fallback UI
      return (
        <div className="min-h-screen-dvh bg-gradient-to-br from-purple-900 via-blue-900 to-black flex items-center justify-center p-4">
          <div className="glass rounded-2xl p-8 max-w-2xl w-full border-2 border-red-500/30 bg-red-500/5">
            {/* Error Icon */}
            <div className="text-center mb-6">
              <div className="text-8xl mb-4">⚠️</div>
              <h1 className="text-3xl font-bold text-white mb-2">
                Oops! Something went wrong
              </h1>
              <p className="text-white/70 text-lg">
                We're sorry, but something unexpected happened. Don't worry, your data is safe.
              </p>
            </div>

            {/* Error Details (Development Only) */}
            {import.meta.env.MODE === 'development' && this.state.error && (
              <div className="mb-6 bg-black/30 rounded-lg p-4 border border-white/10">
                <h3 className="text-sm font-semibold text-red-300 mb-2">Error Details (Dev Mode):</h3>
                <pre className="text-xs text-white/70 whitespace-pre-wrap overflow-x-auto">
                  {this.state.error.toString()}
                </pre>
                {this.state.errorInfo && (
                  <details className="mt-2">
                    <summary className="text-xs text-white/50 cursor-pointer hover:text-white/70">
                      Component Stack
                    </summary>
                    <pre className="text-xs text-white/50 mt-2 whitespace-pre-wrap">
                      {this.state.errorInfo.componentStack}
                    </pre>
                  </details>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4 flex-col sm:flex-row">
              <button
                onClick={this.handleReset}
                className="flex-1 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-medium rounded-lg transition-all shadow-lg"
              >
                🔄 Try Again
              </button>
              <button
                onClick={this.handleGoHome}
                className="flex-1 py-3 bg-white/10 hover:bg-white/20 text-white font-medium rounded-lg transition-all"
              >
                🏠 Go Home
              </button>
            </div>

            {/* Help Text */}
            <div className="mt-6 text-center">
              <p className="text-sm text-white/50">
                If this problem persists, please{' '}
                <a
                  href="mailto:support@mypathwiz.com"
                  className="text-purple-300 hover:text-purple-200 underline"
                >
                  contact support
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      );
    }

    // No error, render children normally
    return this.props.children;
  }
}

export default ErrorBoundary;
