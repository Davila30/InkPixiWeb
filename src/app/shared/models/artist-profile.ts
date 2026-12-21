import { Artist } from './artist';
import { Artwork } from './artwork';
import { Portfolio } from './portfolio';

/**
 * Perfil completo de un artista para la pantalla de perfil.
 * `artworks` son sus obras publicadas (aunque no tenga portfolio).
 * `portfolio` es su portfolio, o null si todavía no lo ha creado.
 */
export interface ArtistProfile extends Artist {
  portfolio: Portfolio | null;
  artworks: Artwork[];
}
