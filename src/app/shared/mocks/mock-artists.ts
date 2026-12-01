import { Artist } from '../models/artist';
import { Portfolio } from '../models/portfolio';

/** Datos simulados de artistas y portfolios hasta que la API real esté conectada. Solo los usan los servicios. */

/** Artista con la sesión iniciada (GET /users/me). */
export const MOCK_CURRENT_USER_ID = 1;

export const MOCK_ARTISTS: Artist[] = [
  { id: 1, username: 'MainYuumi', fullName: 'Dani Ávila', avatarUrl: null, location: 'Málaga, España' },
  { id: 2, username: 'lucia_moreno', fullName: 'Lucía Moreno', avatarUrl: null, location: 'Sevilla, España' },
  { id: 3, username: 'pablo_sanchez', fullName: 'Pablo Sánchez', avatarUrl: null, location: 'Valencia, España' },
  { id: 4, username: 'marta_iglesias', fullName: 'Marta Iglesias', avatarUrl: null, location: 'Madrid, España' },
  { id: 5, username: 'elena_torres', fullName: 'Elena Torres', avatarUrl: null, location: 'Bilbao, España' },
  { id: 6, username: 'hugo_vega', fullName: 'Hugo Vega', avatarUrl: null, location: 'Granada, España' },
];

/** Un portfolio por artista (relación 1:1). */
export const MOCK_PORTFOLIOS: Portfolio[] = [
  {
    id: 1,
    userId: 1,
    title: 'Un vistazo a mis mundos',
    description: 'Dibujante aficionado a los videojuegos y amante de los perros.',
  },
  { id: 2, userId: 2, title: 'Retratos de fantasía', description: 'Retratos con paletas frías y mucha luna.' },
  { id: 3, userId: 3, title: 'Mares y tormentas', description: 'Paisajes dramáticos pintados en digital.' },
  { id: 4, userId: 4, title: 'Bestiario sintético', description: 'Criaturas biomecánicas y laboratorios abandonados.' },
  { id: 5, userId: 5, title: 'Desiertos', description: 'Cañones, dunas y atardeceres terracota.' },
  { id: 6, userId: 6, title: 'Dragones', description: 'Diseño de criaturas colosales.' },
];
