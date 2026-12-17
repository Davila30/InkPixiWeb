/** Obra de arte (tabla Image). Ver docs/api-contract.md. */
export interface Artwork {
  id: number;
  title: string;
  description: string;

  imageUrl: string | null;
  author: string;
  authorId: number;
  /** Primera categoría de la obra: es la que enseñan las tarjetas. */
  category: string;
  /** Todas las categorías de la obra (la API admite varias). */
  categories?: string[];

  price: number | null;
  likes: number;
}

/** Cuerpo de POST /artworks y PATCH /artworks/:id (en PATCH todos los campos son opcionales). */
export type ArtworkInput = Pick<Artwork, 'title' | 'description' | 'imageUrl' | 'category' | 'price'>;

/** Parámetros de GET /artworks. La página 1 es la primera. */
export interface ArtworkQuery {
  page?: number;
  limit?: number;
  // Texto a buscar en el título o la descripción
  search?: string;
  // Nombre de la categoría para filtrar
  category?: string;
  authorId?: number;
  order?: 'asc' | 'desc';
}

/** Obra tal y como la devuelve la API (ver docs/api-contract.md del backend). */
export interface ArtworkDto {
  id: number;
  title: string;
  description: string | null;
  imageUrl: string | null;
  price: number | null;
  authorId: number;
  author: string;
  categories: string[];
  likes: number;
  uploadedAt: string;
}

/** Respuesta paginada de GET /api/artworks */
export interface ArtworkPageDto {
  data: ArtworkDto[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
