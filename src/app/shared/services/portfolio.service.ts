import { Injectable } from '@angular/core';
import { defer, delay, Observable, of, throwError } from 'rxjs';
import { MOCK_PORTFOLIOS } from '../mocks/mock-artists';
import { ApiError } from '../models/api-error';
import { Portfolio } from '../models/portfolio';
import { RequestState } from './request-state';

/**
 * Acceso a los portfolios. Ahora devuelve datos simulados; con la API real solo cambia el interior
 * de cada método (GET /artists/:id/portfolio, ver docs/api-contract.md).
 */
@Injectable({ providedIn: 'root' })
export class PortfolioService {
  private readonly state = new RequestState();
  readonly loading = this.state.loading;
  readonly error = this.state.error;

  /** GET /artists/:id/portfolio (404 si el artista no tiene portfolio) */
  getByUserId(userId: number): Observable<Portfolio> {
    return this.state.track(
      defer(() => {
        const portfolio = MOCK_PORTFOLIOS.find((item) => item.userId === userId);
        return portfolio
          ? of({ ...portfolio }).pipe(delay(150))
          : throwError(() => ({ status: 404, message: 'Portfolio no encontrado' }) satisfies ApiError);
      }),
    );
  }
}
