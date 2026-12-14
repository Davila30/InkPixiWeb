import { signal } from '@angular/core';
import { of } from 'rxjs';
import { ArtworkQuery } from '../models/artwork';
import { buildMockArtworks } from './mock-artworks';

/**
 * ArtworkService falso para los tests de perfil y artistas, que no deben llamar a la API.
 * Devuelve las obras simuladas con la misma paginación que la API.
 */
export function createMockArtworkService() {
  return {
    loading: signal(false),
    error: signal(null),
    getPage: (query: ArtworkQuery = {}) => {
      const { page = 1, limit = 10, authorId, order = 'asc' } = query;
      let list = buildMockArtworks();
      if (authorId !== undefined) list = list.filter((item) => item.authorId === authorId);
      if (order === 'desc') list.reverse();
      const start = (page - 1) * limit;
      const total = list.length;
      return of({
        items: list.slice(start, start + limit),
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    },
  };
}
