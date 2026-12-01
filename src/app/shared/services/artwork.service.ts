import { Injectable } from '@angular/core';
import { defer, delay, Observable, of, throwError } from 'rxjs';
import { ApiError } from '../models/api-error';
import { Artwork, ArtworkInput, ArtworkQuery } from '../models/artwork';
import { PaginatedResponse } from '../models/paginated-response';
import { buildMockArtworks } from '../mocks/mock-artworks';
import { RequestState } from './request-state';

/** Autor de las obras que se crean mientras no haya login real (usuario 1). */
const CURRENT_USER = { id: 1, fullName: 'Dani Ávila' };

function apiError(status: number, message: string): Observable<never> {
  return throwError(() => ({ status, message }) satisfies ApiError);
}

/**
 * Acceso a las obras. Ahora devuelve datos simulados; cuando esté la API real solo hay que cambiar
 * el interior de cada método por una llamada a /artworks (ver docs/api-contract.md).
 */
@Injectable({ providedIn: 'root' })
export class ArtworkService {
  private readonly state = new RequestState();
  /** true mientras haya alguna petición de obras en curso. */
  readonly loading = this.state.loading;
  /** Último error de una petición (null si fue bien). */
  readonly error = this.state.error;

  private artworks: Artwork[] = buildMockArtworks();

  /** GET /artworks?page&limit&authorId&order */
  getPage(query: ArtworkQuery = {}): Observable<PaginatedResponse<Artwork>> {
    const { page = 1, limit = 10, authorId, order = 'asc' } = query;

    return this.state.track(
      defer(() => {
        if (page < 1 || limit < 1) {
          return apiError(400, 'Los parámetros page y limit deben ser mayores que 0');
        }
        const filtered =
          authorId === undefined ? [...this.artworks] : this.artworks.filter((item) => item.authorId === authorId);
        if (order === 'desc') {
          filtered.reverse();
        }
        const start = (page - 1) * limit;
        const items = filtered.slice(start, start + limit).map((item) => ({ ...item }));
        const total = filtered.length;
        return of({ items, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) }).pipe(delay(300));
      }),
    );
  }

  /** GET /artworks/:id (404 si no existe) */
  getById(id: number): Observable<Artwork> {
    return this.state.track(
      defer(() => {
        const artwork = this.artworks.find((item) => item.id === id);
        return artwork ? of({ ...artwork }).pipe(delay(150)) : apiError(404, 'Obra no encontrada');
      }),
    );
  }

  /** POST /artworks */
  create(input: ArtworkInput): Observable<Artwork> {
    return this.state.track(
      defer(() => {
        if (!input.title.trim()) {
          return apiError(400, 'El título es obligatorio');
        }
        const nextId = Math.max(0, ...this.artworks.map((item) => item.id)) + 1;
        const artwork: Artwork = {
          ...input,
          id: nextId,
          author: CURRENT_USER.fullName,
          authorId: CURRENT_USER.id,
          likes: 0,
        };
        this.artworks = [...this.artworks, artwork];
        return of({ ...artwork }).pipe(delay(300));
      }),
    );
  }

  /** PATCH /artworks/:id (404 si no existe) */
  update(id: number, changes: Partial<ArtworkInput>): Observable<Artwork> {
    return this.state.track(
      defer(() => {
        const current = this.artworks.find((item) => item.id === id);
        if (!current) {
          return apiError(404, 'Obra no encontrada');
        }
        const updated: Artwork = { ...current, ...changes };
        this.artworks = this.artworks.map((item) => (item.id === id ? updated : item));
        return of({ ...updated }).pipe(delay(300));
      }),
    );
  }

  /** DELETE /artworks/:id (404 si no existe) */
  delete(id: number): Observable<void> {
    return this.state.track(
      defer(() => {
        if (!this.artworks.some((item) => item.id === id)) {
          return apiError(404, 'Obra no encontrada');
        }
        this.artworks = this.artworks.filter((item) => item.id !== id);
        return of(undefined).pipe(delay(150));
      }),
    );
  }
}
