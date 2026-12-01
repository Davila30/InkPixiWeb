import { computed, signal } from '@angular/core';
import { defer, finalize, Observable, tap } from 'rxjs';
import { ApiError } from '../models/api-error';

/** Convierte cualquier error (de la API real o de los servicios simulados) en un ApiError. */
export function toApiError(error: unknown): ApiError {
  if (typeof error === 'object' && error !== null && 'status' in error && 'message' in error) {
    return error as ApiError;
  }
  return { status: 500, message: error instanceof Error ? error.message : 'Error inesperado' };
}

/**
 * Estado de carga y error de un servicio.
 * Cada servicio crea uno, envuelve sus llamadas con `track()` y expone `loading` y `error` a las vistas.
 */
export class RequestState {
  private readonly pending = signal(0);
  private readonly lastError = signal<ApiError | null>(null);

  /** true mientras haya alguna petición en curso. */
  readonly loading = computed(() => this.pending() > 0);
  /** Último error (null si la última petición fue bien). */
  readonly error = this.lastError.asReadonly();

  track<T>(source: Observable<T>): Observable<T> {
    return defer(() => {
      this.pending.update((count) => count + 1);
      this.lastError.set(null);
      return source.pipe(
        tap({ error: (error: unknown) => this.lastError.set(toApiError(error)) }),
        finalize(() => this.pending.update((count) => count - 1)),
      );
    });
  }
}
