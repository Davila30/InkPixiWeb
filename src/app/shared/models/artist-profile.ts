import { Artwork } from './artwork';

/** Portfolio del artista (tabla Portfolio) con sus obras (tabla Image). */
export interface ArtistPortfolio {
  id: number;
  title: string | null;
  description: string | null;
  artworks: Artwork[];
}

/** Perfil público de un artista (tabla User) con su portfolio. */
export interface ArtistProfile {
  id: number;
  username: string;
  fullName: string;
  avatarUrl: string | null;
  location: string | null;
  portfolio: ArtistPortfolio;
}