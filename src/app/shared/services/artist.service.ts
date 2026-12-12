import { inject, Injectable } from '@angular/core';
import { defer, delay, forkJoin, map, Observable, of, switchMap, throwError } from 'rxjs';
import { MOCK_ARTISTS, MOCK_CURRENT_USER_ID } from '../mocks/mock-artists';
import { ApiError } from '../models/api-error';
import { Artist } from '../models/artist';
import { ArtistProfile } from '../models/artist-profile';
import { Artwork } from '../models/artwork';
import { PaginatedResponse } from '../models/paginated-response';
import { ArtworkService } from './artwork.service';
import { PortfolioService } from './portfolio.service';
import { RequestState } from './request-state';

/** Cuántas obras se muestran en el perfil. */
const PROFILE_ARTWORKS = 6;

/**
 * Acceso a los artistas. Ahora devuelve datos simulados; con la API real solo cambia el interior
 * de cada método (ver docs/api-contract.md).
 */
@Injectable({ providedIn: 'root' })
export class ArtistService {
  private readonly artworkService = inject(ArtworkService);
  private readonly portfolioService = inject(PortfolioService);

  private readonly state = new RequestState();
  readonly loading = this.state.loading;
  readonly error = this.state.error;

  /** GET /users/me: el artista con la sesión iniciada */
  getCurrent(): Observable<Artist> {
    return this.state.track(
      defer(() => {
        const artist = MOCK_ARTISTS.find((item) => item.id === MOCK_CURRENT_USER_ID);
        return artist ? of({ ...artist }).pipe(delay(150)) : this.notFound();
      }),
    );
  }

  /** GET /artists/:username (404 si no existe) */
  getByUsername(username: string): Observable<Artist> {
    return this.state.track(
      defer(() => {
        const artist = MOCK_ARTISTS.find((item) => item.username.toLowerCase() === username.toLowerCase());
        return artist ? of({ ...artist }).pipe(delay(150)) : this.notFound();
      }),
    );
  }

  /** GET /artworks?authorId=:id : obras publicadas por el artista */
  getArtworks(artistId: number, page = 1, limit = 10, order: 'asc' | 'desc' = 'asc'): Observable<PaginatedResponse<Artwork>> {
    return this.state.track(this.artworkService.getPage({ authorId: artistId, page, limit, order }));
  }

  /**
   * Perfil completo para la pantalla de perfil: artista + portfolio + sus últimas obras.
   * Sin `username` devuelve el perfil del usuario con la sesión iniciada.
   */
  getProfile(username?: string): Observable<ArtistProfile> {
    const artist$ = username ? this.getByUsername(username) : this.getCurrent();

    return artist$.pipe(
      switchMap((artist) =>
        forkJoin({
          portfolio: this.portfolioService.getByUserId(artist.id),
          artworks: this.getArtworks(artist.id, 1, PROFILE_ARTWORKS, 'desc'),
        }).pipe(map(({ portfolio, artworks }): ArtistProfile => ({ ...artist, portfolio: { ...portfolio, artworks: artworks.items } }))),
      ),
    );
  }

  private notFound(): Observable<never> {
    return throwError(() => ({ status: 404, message: 'Artista no encontrado' }) satisfies ApiError);
  }
}
