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

/** Cuerpo de POST /artworks y PATCH /artworks/:id (en PATCH todos los campos son opcionales). */
export type ArtworkInput = Pick<Artwork, 'title' | 'description' | 'imageUrl' | 'category' | 'price'>;

/** Parámetros de GET /artworks. La página 1 es la primera. */
export interface ArtworkQuery {
  page?: number;
  limit?: number;
  authorId?: number;
  order?: 'asc' | 'desc';
}
