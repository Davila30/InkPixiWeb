import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { mapApiErrors } from '../../services/api-mappers';

/** Categorías de las obras. Se piden a la API para no tener listas fijas en la web. */
@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);

  /** GET /api/categories: devuelve solo los nombres, ordenados de la A a la Z */
  getAll(): Observable<string[]> {
    return this.http.get<{ id: number; name: string }[]>('/api/categories').pipe(
      map((categories) => categories.map((category) => category.name).sort((a, b) => a.localeCompare(b, 'es'))),
      mapApiErrors(),
    );
  }
}
