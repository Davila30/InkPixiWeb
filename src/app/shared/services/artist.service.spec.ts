import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ArtistService, CurrentUser } from './artist.service';

/** Respuesta de /api/users/me para una cuenta sin portfolio (como la de prueba). */
const meWithoutPortfolio: CurrentUser = {
  id: 51,
  username: 'Avila',
  fullName: 'Avila',
  avatarUrl: null,
  location: null,
  portfolio: null,
};

/** Respuesta de /api/users/me para una cuenta con portfolio. */
const meWithPortfolio: CurrentUser = {
  ...meWithoutPortfolio,
  location: 'Málaga, España',
  portfolio: { id: 1, userId: 51, title: 'Mis mundos', description: null },
};

describe('ArtistService', () => {
  let service: ArtistService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ArtistService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should get the current user from /api/users/me', async () => {
    const result = firstValueFrom(service.getCurrent());
    http.expectOne('/api/users/me').flush(meWithoutPortfolio);
    expect((await result).username).toBe('Avila');
  });

  it('should expose the 401 error when there is no session', async () => {
    const result = firstValueFrom(service.getCurrent()).catch((e: unknown) => e);
    http
      .expectOne('/api/users/me')
      .flush({ message: 'Token de autenticación no proporcionado' }, { status: 401, statusText: 'Unauthorized' });
    expect(await result).toEqual({ status: 401, message: 'Token de autenticación no proporcionado' });
    expect(service.error()?.status).toBe(401);
    expect(service.loading()).toBe(false);
  });

  it('should list only the artworks of that artist', async () => {
    const result = firstValueFrom(service.getArtworks(51, 1, 5));
    const req = http.expectOne((r) => r.url === '/api/artworks');
    expect(req.request.params.get('authorId')).toBe('51');
    req.flush({ data: [], page: 1, limit: 5, total: 0, totalPages: 1 });
    expect((await result).items).toEqual([]);
  });

  it('should build the profile with portfolio and the latest artworks', async () => {
    const result = firstValueFrom(service.getProfile());

    http.expectOne('/api/users/me').flush(meWithPortfolio);
    const req = http.expectOne((r) => r.url === '/api/artworks');
    expect(req.request.params.get('authorId')).toBe('51');
    expect(req.request.params.get('limit')).toBe('6');
    expect(req.request.params.get('order')).toBe('desc');
    req.flush({ data: [], page: 1, limit: 6, total: 0, totalPages: 1 });

    const profile = await result;
    expect(profile.fullName).toBe('Avila');
    expect(profile.portfolio?.title).toBe('Mis mundos');
    expect(profile.artworks).toEqual([]);
  });

  it('should keep portfolio null when the user has none, without a separate portfolio call', async () => {
    const result = firstValueFrom(service.getProfile());

    http.expectOne('/api/users/me').flush(meWithoutPortfolio);
    http.expectOne((r) => r.url === '/api/artworks').flush({ data: [], page: 1, limit: 6, total: 0, totalPages: 1 });

    const profile = await result;
    expect(profile.portfolio).toBeNull();
  });
});
