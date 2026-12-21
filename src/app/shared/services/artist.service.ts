import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, switchMap } from 'rxjs';
import { mapApiErrors } from '../../services/api-mappers';
import { Artist } from '../models/artist';
import { ArtistProfile } from '../models/artist-profile';
import { Artwork } from '../models/artwork';
import { PaginatedResponse } from '../models/paginated-response';
import { Portfolio } from '../models/portfolio';
import { ArtworkService } from './artwork.service';
import { RequestState } from './request-state';

/** Respuesta de GET /api/users/me: el artista más su portfolio (null si no tiene). */
export type CurrentUser = Artist & { portfolio: Portfolio | null };

/** Cuántas obras se muestran en el perfil. */
const PROFILE_ARTWORKS = 6;

/** Acceso a los artistas. `getCurrent` y `getArtworks` usan la API real. */
@Injectable({ providedIn: 'root' })
export class ArtistService {
  private readonly http = inject(HttpClient);
  private readonly artworkService = inject(ArtworkService);

  private readonly state = new RequestState();
  readonly loading = this.state.loading;
  readonly error = this.state.error;

  /** GET /api/users/me: el artista con la sesión iniciada (requiere token) */
  getCurrent(): Observable<CurrentUser> {
    return this.state.track(this.http.get<CurrentUser>('/api/users/me').pipe(mapApiErrors()));
  }

  /** GET /api/artworks?authorId=:id : obras publicadas por el artista */
  getArtworks(artistId: number, page = 1, limit = 10, order: 'asc' | 'desc' = 'asc'): Observable<PaginatedResponse<Artwork>> {
    return this.state.track(this.artworkService.getPage({ authorId: artistId, page, limit, order }));
  }

  /**
   * Perfil del usuario con la sesión iniciada: datos y portfolio de /api/users/me
   * más sus últimas obras de /api/artworks. Si no tiene portfolio, `portfolio` es null.
   */
  getProfile(): Observable<ArtistProfile> {
    return this.getCurrent().pipe(
      switchMap(({ portfolio, ...artist }) =>
        this.getArtworks(artist.id, 1, PROFILE_ARTWORKS, 'desc').pipe(
          map(
            (page): ArtistProfile => ({ ...artist, portfolio, artworks: page.items }),
          ),
        ),
      ),
    );
  }
}
