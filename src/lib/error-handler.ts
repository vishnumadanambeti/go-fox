import { ApiError } from './api'

/**
 * Centralized error handler for API errors.
 * Provides consistent error handling across the application.
 */
export function handleApiError(
  error: unknown,
  toast: (message: string, tone: 'bad') => void,
  fallbackMessage = 'An unexpected error occurred'
): void {
  if (error instanceof ApiError) {
    toast(error.message, 'bad')
  } else if (error instanceof Error) {
    toast(error.message, 'bad')
  } else {
    toast(fallbackMessage, 'bad')
  }
}

/**
 * Extracts a user-friendly error message from an unknown error.
 */
export function getErrorMessage(error: unknown, fallback = 'An unexpected error occurred'): string {
  if (error instanceof ApiError) {
    return error.message
  }
  if (error instanceof Error) {
    return error.message
  }
  return fallback
}
