import { environment } from '../../../environments/environment';

/**
 * Logs technical backend errors only during local development so internal
 * details (constraint names, table names, etc.) are never exposed to end users.
 */
export function logDevError(scope: string, error: unknown): void {
  if (!environment.production && typeof console !== 'undefined') {
    console.error(`[${scope}]`, error);
  }
}
