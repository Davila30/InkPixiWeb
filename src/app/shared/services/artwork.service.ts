import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, throwError } from 'rxjs';
import { ApiError } from '../models/api-error';
import { Artwork, ArtworkDto, ArtworkInput, ArtworkPageDto, ArtworkQuery } from '../models/artwork';
import { PaginatedResponse } from '../models/paginated-response';
import { RequestState } from './request-state';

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
    // Las tarjetas enseñan una sola categoría: la primera
    category: dto.categories[0] ?? 'Sin categoría',
    categories: dto.categories,
    price: dto.price,
    likes: dto.likes,
  };
}

/**
 * Monta el multipart/form-data que espera el backend: campos de texto, "categories" repetido
 * una vez por categoría y el archivo en el campo "image". Solo se añade lo que viene informado.
 */
export function toFormData(input: Partial<ArtworkInput>): FormData {
  const form = new FormData();
  if (input.title !== undefined) form.append('title', input.title);
  if (input.description !== undefined) form.append('description', input.description);
  // Precio vacío = obra sin precio (el backend lo guarda como null)
  if (input.price !== undefined) form.append('price', input.price === null ? '' : String(input.price));
  input.categories?.forEach((name) => form.append('categories', name));
  if (input.image) form.append('image', input.image);
  return form;
}

/** Acceso a las obras: todas las operaciones llaman a la API real (ver docs/api-contract.md). */
@Injectable({ providedIn: 'root' })
export class ArtworkService {
  private readonly http = inject(HttpClient);
  private readonly state = new RequestState();

  /** true mientras haya alguna petición de obras en curso. */
  readonly loading = this.state.loading;
  /** Último error de una petición (null si fue bien). */
  readonly error = this.state.error;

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

  /** POST /api/artworks (multipart, requiere token): 201 con la obra creada */
  create(input: ArtworkInput): Observable<Artwork> {
    const request = this.http.post<ArtworkDto>('/api/artworks', toFormData(input)).pipe(
      map(toArtwork),
      catchError(toHttpApiError),
    );
    return this.state.track(request);
  }

  /** PUT /api/artworks/:id (multipart, requiere token y ser el autor): 200 con la obra editada */
  update(id: number, changes: Partial<ArtworkInput>): Observable<Artwork> {
    const request = this.http.put<ArtworkDto>(`/api/artworks/${id}`, toFormData(changes)).pipe(
      map(toArtwork),
      catchError(toHttpApiError),
    );
    return this.state.track(request);
  }

  /** DELETE /api/artworks/:id (requiere token y ser el autor): 204 sin cuerpo */
  delete(id: number): Observable<void> {
    const request = this.http.delete<void>(`/api/artworks/${id}`).pipe(
      map(() => undefined),
      catchError(toHttpApiError),
    );
    return this.state.track(request);
  }
}
