import React, { Component, ErrorInfo, ReactNode } from 'react'
import { RenderError, RecoveryAction } from '../types'

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: React.ComponentType<ErrorBoundaryFallbackProps>
  onError?: (error: Error, errorInfo: ErrorInfo) => void
  fieldKey?: string
}

interface ErrorBoundaryState {
  hasError: boolean
  error?: Error
  errorInfo?: ErrorInfo
}

export interface ErrorBoundaryFallbackProps {
  error?: Error
  errorInfo?: ErrorInfo
  fieldKey?: string
  retry: () => void
}

/**
 * Error Boundary component for catching and handling render errors
 * Provides fallback UI and error recovery mechanisms
 * Requirements: 2.1, 2.3
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      error
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log the error for debugging
    console.error('ErrorBoundary caught an error:', error, errorInfo)
    
    // Update state with error info
    this.setState({
      errorInfo
    })

    // Call the onError callback if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo)
    }
  }

  retry = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined })
  }

  render() {
    if (this.state.hasError) {
      const FallbackComponent = this.props.fallback || DefaultErrorFallback
      
      return (
        <FallbackComponent
          error={this.state.error}
          errorInfo={this.state.errorInfo}
          fieldKey={this.props.fieldKey}
          retry={this.retry}
        />
      )
    }

    return this.props.children
  }
}

/**
 * Default fallback component for error boundaries
 */
const DefaultErrorFallback: React.FC<ErrorBoundaryFallbackProps> = ({
  error,
  fieldKey,
  retry
}) => {
  return (
    <div className="error-boundary-fallback" role="alert">
      <div className="error-content">
        <h3 className="error-title">
          {fieldKey ? `Error in field: ${fieldKey}` : 'Something went wrong'}
        </h3>
        <p className="error-message">
          {error?.message || 'An unexpected error occurred while rendering this component.'}
        </p>
        <div className="error-actions">
          <button
            onClick={retry}
            className="retry-button"
            type="button"
          >
            Try Again
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * Field-specific error boundary for wrapping individual field renderers
 */
export const FieldErrorBoundary: React.FC<{
  children: ReactNode
  fieldKey: string
  onError?: (error: RenderError) => RecoveryAction
}> = ({ children, fieldKey, onError }) => {
  const handleError = (error: Error, errorInfo: ErrorInfo) => {
    const renderError: RenderError = {
      ...error,
      type: 'render',
      fieldKey,
      name: error.name,
      message: error.message
    }

    if (onError) {
      const recoveryAction = onError(renderError)
      // Handle recovery action if needed
      console.log('Recovery action for field error:', recoveryAction)
    }
  }

  return (
    <ErrorBoundary
      fieldKey={fieldKey}
      onError={handleError}
      fallback={FieldErrorFallback}
    >
      {children}
    </ErrorBoundary>
  )
}

/**
 * Fallback component specifically for field rendering errors
 */
const FieldErrorFallback: React.FC<ErrorBoundaryFallbackProps> = ({
  error,
  fieldKey,
  retry
}) => {
  return (
    <div className="field-error-fallback">
      <div className="field-error-content">
        <label className="field-label">
          {fieldKey ? fieldKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()) : 'Field'}
        </label>
        <div className="error-message" role="alert">
          <span className="error-icon">⚠️</span>
          <span>Unable to render this field. Using basic text input instead.</span>
        </div>
        <input
          type="text"
          className="fallback-input"
          placeholder="Enter value..."
          disabled
        />
        <button
          onClick={retry}
          className="field-retry-button"
          type="button"
        >
          Retry
        </button>
      </div>
    </div>
  )
}