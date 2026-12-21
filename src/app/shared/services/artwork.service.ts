import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiArtwork, ApiPage, mapApiErrors, toArtwork, toFormData, toPage } from '../../services/api-mappers';
import { Artwork, ArtworkInput, ArtworkQuery } from '../models/artwork';
import { PaginatedResponse } from '../models/paginated-response';
import { RequestState } from './request-state';

/** Acceso a las obras de la API real (ver docs/api-contract.md). */
@Injectable({ providedIn: 'root' })
export class ArtworkService {
  private readonly http = inject(HttpClient);
  private readonly state = new RequestState();
  /** true mientras haya alguna petición de obras en curso. */
  readonly loading = this.state.loading;
  /** Último error de una petición (null si fue bien). */
  readonly error = this.state.error;

  /** GET /api/artworks?page&limit&authorId&order */
  getPage(query: ArtworkQuery = {}): Observable<PaginatedResponse<Artwork>> {
    // Por defecto, las más nuevas primero: así una obra recién publicada aparece en la primera página
    const { page = 1, limit = 10, authorId, order = 'desc' } = query;

    let params = new HttpParams().set('page', page).set('limit', limit).set('order', order);
    if (authorId !== undefined) {
      params = params.set('authorId', authorId);
    }

    return this.state.track(
      this.http.get<ApiPage<ApiArtwork>>('/api/artworks', { params }).pipe(
        map((response) => toPage(response, toArtwork)),
        mapApiErrors(),
      ),
    );
  }

  /** GET /api/artworks/:id (404 si no existe) */
  getById(id: number): Observable<Artwork> {
    return this.state.track(
      this.http.get<ApiArtwork>(`/api/artworks/${id}`).pipe(map(toArtwork), mapApiErrors()),
    );
  }

  /** POST /api/artworks (multipart/form-data): crea una obra con la sesión iniciada */
  create(input: ArtworkInput): Observable<Artwork> {
    return this.state.track(
      this.http.post<ApiArtwork>('/api/artworks', toFormData(input)).pipe(map(toArtwork), mapApiErrors()),
    );
  }

  /** PUT /api/artworks/:id (multipart/form-data): edita solo los campos que se pasan (404 si no existe) */
  update(id: number, changes: Partial<ArtworkInput>): Observable<Artwork> {
    return this.state.track(
      this.http.put<ApiArtwork>(`/api/artworks/${id}`, toFormData(changes)).pipe(map(toArtwork), mapApiErrors()),
    );
  }

  /** DELETE /api/artworks/:id (404 si no existe) */
  delete(id: number): Observable<void> {
    return this.state.track(this.http.delete<void>(`/api/artworks/${id}`).pipe(mapApiErrors()));
  }
}
