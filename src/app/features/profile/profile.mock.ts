import { ArtistProfile } from '../../shared/models/artist-profile';

/** Datos simulados del perfil hasta que la API real esté conectada. */
export const MOCK_ARTIST_PROFILE: ArtistProfile = {
  id: 1,
  username: 'MainYuumi',
  fullName: 'Dani Ávila',
  avatarUrl: null,
  location: 'Málaga, España',
  portfolio: {
    id: 1,
    userId: 1,
    title: 'Un vistazo a mis mundos',
    description: 'Dibujante aficionado a los videojuegos y amante de los perros.',
    artworks: [ /* tus 6 obras (101–106) tal cual */ ],
  },
};