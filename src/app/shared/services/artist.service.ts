import { HttpClient } from '@angular/common/http';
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

/** Obra tal como la devuelve GET /api/users/me */
interface MeArtwork {
  id: number;
  title: string;
  description: string;
  imageUrl: string | null;
  author: string;
  authorId: number;
  categories: string[];
  price: number | null;
  likes: number;
}

/** Respuesta de GET /api/users/me */
interface MeResponse {
  id: number;
  username: string;
  fullName: string;
  avatarUrl: string | null;
  location: string | null;
  portfolio: { title: string | null; description: string | null } | null;
  artworks: MeArtwork[];
}

/** Convierte la respuesta de /users/me al modelo que usa la pantalla de perfil. */
function toArtistProfile(me: MeResponse): ArtistProfile {
  return {
    id: me.id,
    username: me.username,
    fullName: me.fullName,
    avatarUrl: me.avatarUrl,
    location: me.location,
    portfolio: {
      id: 0, // el backend no devuelve el id del portfolio
      userId: me.id,
      title: me.portfolio?.title ?? null,
      description: me.portfolio?.description ?? null,
      artworks: me.artworks.map((artwork) => ({
        id: artwork.id,
        title: artwork.title,
        description: artwork.description,
        imageUrl: artwork.imageUrl,
        author: artwork.author,
        authorId: artwork.authorId,
        category: artwork.categories[0] ?? '',
        categories: artwork.categories,
        price: artwork.price,
        likes: artwork.likes,
      })),
    },
  };
}

/**
 * Acceso a los artistas. Ahora devuelve datos simulados; con la API real solo cambia el interior
 * de cada método (ver docs/api-contract.md).
 */
@Injectable({ providedIn: 'root' })
export class ArtistService {
  private readonly http = inject(HttpClient);
  private readonly artworkService = inject(ArtworkService);
  private readonly portfolioService = inject(PortfolioService);

  private readonly state = new RequestState();
  readonly loading = this.state.loading;
  readonly error = this.state.error;

  /** GET /users/me: perfil completo del usuario con la sesión iniciada */
  getMe(): Observable<ArtistProfile> {
    return this.state.track(
      this.http.get<MeResponse>('/api/users/me').pipe(map(toArtistProfile)),
    );
  }

  /** GET /users/me: el artista con la sesión iniciada (versión simulada) */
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
  getArtworks(
    artistId: number,
    page = 1,
    limit = 10,
    order: 'asc' | 'desc' = 'asc',
  ): Observable<PaginatedResponse<Artwork>> {
    return this.state.track(this.artworkService.getPage({ authorId: artistId, page, limit, order }));
  }

  /**
   * Perfil completo para la pantalla de perfil: artista + portfolio + sus últimas obras.
   * Sin `username` obtiene el perfil del usuario con la sesión iniciada.
   */
  getProfile(username?: string): Observable<ArtistProfile> {
    if (!username) {
      return this.getMe();
    }

    return this.getByUsername(username).pipe(
      switchMap((artist) =>
        forkJoin({
          portfolio: this.portfolioService.getByUserId(artist.id),
          artworks: this.getArtworks(artist.id, 1, PROFILE_ARTWORKS, 'desc'),
        }).pipe(
          map(
            ({ portfolio, artworks }): ArtistProfile => ({
              ...artist,
              portfolio: { ...portfolio, artworks: artworks.items },
            }),
          ),
        ),
      ),
    );
  }

  private notFound(): Observable<never> {
    return throwError(() => ({ status: 404, message: 'Artista no encontrado' }) satisfies ApiError);
  }
}