import { Artist } from './artist';
import { Artwork } from './artwork';
import { Portfolio } from './portfolio';

/** Portfolio del artista (tabla Portfolio) con sus obras (tabla Image). */
export interface ArtistPortfolio extends Portfolio {
  artworks: Artwork[];
}

/** Perfil completo de un artista (tabla User) con su portfolio: lo que pinta la pantalla de perfil. */
export interface ArtistProfile extends Artist {
  portfolio: ArtistPortfolio;
}
