/** Obra de arte (tabla Image). Ver docs/api-contract.md. */
export interface Artwork {
  id: number;
  title: string;
  description: string;

  imageUrl: string | null;
  author: string;
  authorId: number;
  category: string;

  price: number | null;
  likes: number;
}

/**
 * Datos que envía el formulario para POST /api/artworks y PUT /api/artworks/:id.
 * La imagen va como archivo (multipart/form-data), no como texto.
 * En la edición, `image` es opcional: sin archivo nuevo se conserva la imagen actual.
 */
export interface ArtworkInput {
  title: string;
  description: string;
  category: string;
  price: number | null;
  image?: File | null;
}

/** Parámetros de GET /artworks. La página 1 es la primera. */
export interface ArtworkQuery {
  page?: number;
  limit?: number;
  authorId?: number;
  order?: 'asc' | 'desc';
}
