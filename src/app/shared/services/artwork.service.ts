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
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, defer, delay, map, Observable, of, throwError } from 'rxjs';
import { ApiError } from '../models/api-error';
import { Artwork, ArtworkDto, ArtworkInput, ArtworkPageDto, ArtworkQuery } from '../models/artwork';
import { PaginatedResponse } from '../models/paginated-response';
import { buildMockArtworks } from '../mocks/mock-artworks';
import { RequestState } from './request-state';

/** Autor de las obras que se crean mientras no haya login real (usuario 1). */
const CURRENT_USER = { id: 1, fullName: 'Dani Ávila' };

function apiError(status: number, message: string): Observable<never> {
  return throwError(() => ({ status, message }) satisfies ApiError);
}

/** Pasa el error de HttpClient a nuestro ApiError, con el mensaje que manda el backend. */
export function toHttpApiError(error: HttpErrorResponse): Observable<never> {
  if (error.status === 0) {
    return apiError(0, 'No se ha podido conectar con el servidor');
  }
  const message: string = error.error?.message ?? 'Error inesperado del servidor';
  // El backend manda en "errors" un mensaje por campo ({ field, message }); se guardan en details
  const fieldMessages: string[] = Array.isArray(error.error?.errors)
    ? error.error.errors.map((item: { message: string }) => item.message)
    : [];
  const details = [...new Set(fieldMessages)].filter((text) => text !== message);
  return throwError(
    () => ({ status: error.status, message, ...(details.length > 0 ? { details } : {}) }) satisfies ApiError,
  );
}

/** Pasa una obra de la API al modelo que usan los componentes. */
export function toArtwork(dto: ArtworkDto): Artwork {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description ?? '',
    imageUrl: dto.imageUrl,
    author: dto.author,
    authorId: dto.authorId,
    // El componente enseña una sola categoría: la primera
    category: dto.categories[0] ?? 'Sin categoría',
    categories: dto.categories,
    price: dto.price,
    likes: dto.likes,
  };
}

/**
 * Acceso a las obras. getPage y getById llaman a la API real (GET /api/artworks).
 * Crear, editar y borrar siguen simulados aquí.
 */
@Injectable({ providedIn: 'root' })
export class ArtworkService {
  private readonly http = inject(HttpClient);
  private readonly state = new RequestState();
  /** true mientras haya alguna petición de obras en curso. */
  readonly loading = this.state.loading;
  /** Último error de una petición (null si fue bien). */
  readonly error = this.state.error;

  // Lista simulada que usan crear, editar y borrar
  private artworks: Artwork[] = buildMockArtworks();

  /** GET /api/artworks?page&limit&search&category&authorId&order */
  getPage(query: ArtworkQuery = {}): Observable<PaginatedResponse<Artwork>> {
    // Solo se mandan los parámetros que tienen valor
    let params = new HttpParams();
    if (query.page) params = params.set('page', query.page);
    if (query.limit) params = params.set('limit', query.limit);
    if (query.search) params = params.set('search', query.search);
    if (query.category) params = params.set('category', query.category);
    if (query.authorId) params = params.set('authorId', query.authorId);
    if (query.order) params = params.set('order', query.order);

    const request = this.http.get<ArtworkPageDto>('/api/artworks', { params }).pipe(
      // La API llama "data" a la lista; los componentes usan "items"
      map((res) => ({
        items: res.data.map(toArtwork),
        page: res.page,
        limit: res.limit,
        total: res.total,
        totalPages: res.totalPages,
      })),
      // Si falla, se convierte el error en un mensaje que entiende la pantalla
      catchError(toHttpApiError),
    );

    // track() marca loading mientras dura y guarda el error si lo hay
    return this.state.track(request);
  }

  /** GET /api/artworks/:id (404 si no existe) */
  getById(id: number): Observable<Artwork> {
    const request = this.http.get<ArtworkDto>(`/api/artworks/${id}`).pipe(
      // Se pasa la obra de la API al modelo de los componentes
      map(toArtwork),
      catchError(toHttpApiError),
    );

    return this.state.track(request);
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
