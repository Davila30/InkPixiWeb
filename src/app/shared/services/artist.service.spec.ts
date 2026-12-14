import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { createMockArtworkService } from '../mocks/mock-artwork-service';
import { ArtistService } from './artist.service';
import { ArtworkService } from './artwork.service';
import { PortfolioService } from './portfolio.service';

describe('ArtistService', () => {
  let service: ArtistService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        // Las obras de los artistas simulados salen de los datos de prueba, no de la API
        { provide: ArtworkService, useValue: createMockArtworkService() },
      ],
    });
    service = TestBed.inject(ArtistService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should return the current user', async () => {
    const artist = await firstValueFrom(service.getCurrent());
    expect(artist.username).toBe('MainYuumi');
    expect(artist.fullName).toBe('Dani Ávila');
  });

  it('should find an artist by username ignoring case', async () => {
    const artist = await firstValueFrom(service.getByUsername('LUCIA_MORENO'));
    expect(artist.id).toBe(2);
  });

  it('should fail with 404 for an unknown username and expose the error', async () => {
    await expect(firstValueFrom(service.getByUsername('nadie'))).rejects.toMatchObject({ status: 404 });
    expect(service.error()?.message).toBe('Artista no encontrado');
    expect(service.loading()).toBe(false);
  });

  it('should list only the artworks of that artist', async () => {
    const page = await firstValueFrom(service.getArtworks(2, 1, 5));
    expect(page.items.length).toBe(5);
    expect(page.items.every((item) => item.authorId === 2)).toBe(true);
  });

  it('should build the logged user profile from /api/users/me', async () => {
    const profilePromise = firstValueFrom(service.getProfile());

    const req = http.expectOne('/api/users/me');
    expect(req.request.method).toBe('GET');
    req.flush({
      id: 9,
      username: 'nuevo_usuario',
      fullName: 'Usuario Nuevo',
      avatarUrl: null,
      location: null,
      portfolio: null,
      artworks: [],
    });

    const profile = await profilePromise;
    expect(profile.username).toBe('nuevo_usuario');
    expect(profile.portfolio.title).toBeNull();
    expect(profile.portfolio.artworks).toEqual([]);
  });

  it('should build the profile of another artist by username', async () => {
    const profile = await firstValueFrom(service.getProfile('hugo_vega'));
    expect(profile.fullName).toBe('Hugo Vega');
    expect(profile.portfolio.artworks.every((item) => item.authorId === 6)).toBe(true);
  });
});

describe('PortfolioService', () => {
  let service: PortfolioService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PortfolioService);
  });

  it('should return the portfolio of an artist', async () => {
    const portfolio = await firstValueFrom(service.getByUserId(1));
    expect(portfolio.userId).toBe(1);
    expect(portfolio.title).toBe('Un vistazo a mis mundos');
  });

  it('should fail with 404 when the artist has no portfolio', async () => {
    await expect(firstValueFrom(service.getByUserId(999))).rejects.toMatchObject({ status: 404 });
    expect(service.error()?.status).toBe(404);
  });
});
