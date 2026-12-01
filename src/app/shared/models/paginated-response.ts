/** Respuesta de las listas paginadas de la API (`?page=1&limit=10`, la página 1 es la primera). */
export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
