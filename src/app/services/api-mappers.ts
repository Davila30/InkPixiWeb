import { HttpErrorResponse } from '@angular/common/http';
import { catchError, Observable, throwError } from 'rxjs';
import { ApiError } from '../shared/models/api-error';
import { Artwork, ArtworkInput } from '../shared/models/artwork';
import { PaginatedResponse } from '../shared/models/paginated-response';

/**
 * Traduce los datos del formulario al multipart/form-data que espera POST y PUT /api/artworks.
 * - La imagen va en el campo `image` (archivo). Si no se pasa, no se envía.
 * - La categoría va en `categories`, que el backend acepta como lista.
 * - Precio y descripción vacíos se envían como cadena vacía: el backend los guarda como null
 *   (en una edición, así se quitan).
 */
export function toFormData(input: Partial<ArtworkInput>): FormData {
  const form = new FormData();
  if (input.title !== undefined) form.append('title', input.title);
  if (input.description !== undefined) form.append('description', input.description);
  if (input.category !== undefined) form.append('categories', input.category);
  if (input.price !== undefined) form.append('price', input.price === null ? '' : String(input.price));
  if (input.image) form.append('image', input.image);
  return form;
}

/** Obra tal como la devuelve la API real (GET /api/artworks). */
export interface ApiArtwork {
  id: number;
  title: string;
  description: string | null;
  imageUrl: string | null;
  publicId?: string;
  width?: number;
  height?: number;
  price: number | null;
  authorId: number;
  author: string;
  categories: string[];
  likes: number;
  uploadedAt?: string;
}

/** Lista paginada tal como la devuelve la API real: los elementos vienen en `data`. */
export interface ApiPage<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** Convierte una obra de la API al modelo que usan las vistas. */
export function toArtwork(dto: ApiArtwork): Artwork {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description ?? '',
    imageUrl: dto.imageUrl,
    author: dto.author,
    authorId: dto.authorId,
    category: dto.categories[0] ?? '',
    price: dto.price,
    likes: dto.likes,
  };
}

/** Convierte una lista paginada de la API al formato `PaginatedResponse` de la app. */
export function toPage<T, U>(page: ApiPage<T>, map: (item: T) => U): PaginatedResponse<U> {
  return {
    items: page.data.map(map),
    page: page.page,
    limit: page.limit,
    total: page.total,
    totalPages: page.totalPages,
  };
}

/** Convierte un fallo HTTP de Angular en el `ApiError` que muestran las vistas. */
export function mapApiErrors<T>() {
  return catchError<T, Observable<never>>((error: unknown) => {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as { message?: string } | null;
      return throwError(
        () => ({ status: error.status, message: body?.message ?? error.message }) satisfies ApiError,
      );
    }
    return throwError(() => ({ status: 500, message: 'Error inesperado' }) satisfies ApiError);
  });
}
