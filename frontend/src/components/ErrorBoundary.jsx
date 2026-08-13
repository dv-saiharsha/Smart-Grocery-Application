import React from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="min-h-screen bg-[#F5EFE7] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-[2rem] border border-[#E5DFD7] shadow-lg p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold text-[#2C2416] mb-3">Something went wrong</h1>
          <p className="text-gray-600 mb-6">
            The page hit an unexpected error. Reloading usually clears it.
          </p>
          <p className="text-xs text-gray-400 mb-6 break-words font-mono">
            {this.state.error?.message}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#2C2416] text-white font-medium rounded-xl hover:bg-[#8B6F47] transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Reload page
          </button>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
