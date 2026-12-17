import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ApiError } from '../models/api-error';
import { ArtworkDto } from '../models/artwork';
import { ArtworkService } from './artwork.service';

// Obra de ejemplo con la forma que devuelve el backend
const dto: ArtworkDto = {
  id: 1,
  title: 'Sol y nube',
  description: 'Un dibujo',
  imageUrl: 'https://example.com/1.jpg',
  price: 25,
  authorId: 2,
  author: 'Ana López',
  categories: ['Boceto', 'Retrato'],
  likes: 3,
  uploadedAt: '2026-12-01T10:00:00.000Z',
};

describe('ArtworkService', () => {
  let service: ArtworkService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ArtworkService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should call GET /api/artworks with the filters and map the response', async () => {
    const promise = firstValueFrom(service.getPage({ page: 2, limit: 4, search: 'sol', category: 'Boceto' }));

    const req = http.expectOne((r) => r.url === '/api/artworks');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('limit')).toBe('4');
    expect(req.request.params.get('search')).toBe('sol');
    expect(req.request.params.get('category')).toBe('Boceto');
    req.flush({ data: [dto], page: 2, limit: 4, total: 5, totalPages: 2 });

    const page = await promise;
    expect(page.items.length).toBe(1);
    expect(page.page).toBe(2);
    expect(page.totalPages).toBe(2);
    expect(page.items[0]).toEqual({
      id: 1,
      title: 'Sol y nube',
      description: 'Un dibujo',
      imageUrl: 'https://example.com/1.jpg',
      author: 'Ana López',
      authorId: 2,
      category: 'Boceto',
      categories: ['Boceto', 'Retrato'],
      price: 25,
      likes: 3,
    });
  });

  it('should not send empty filters', () => {
    service.getPage({ page: 1, search: '' }).subscribe();

    const req = http.expectOne((r) => r.url === '/api/artworks');
    expect(req.request.params.has('search')).toBe(false);
    expect(req.request.params.has('category')).toBe(false);
    req.flush({ data: [], page: 1, limit: 10, total: 0, totalPages: 1 });
  });

  it('should turn a null description into an empty text', async () => {
    const promise = firstValueFrom(service.getById(1));
    http.expectOne('/api/artworks/1').flush({ ...dto, description: null });

    expect((await promise).description).toBe('');
  });

  it('should get artwork by id', async () => {
    const promise = firstValueFrom(service.getById(1));
    http.expectOne('/api/artworks/1').flush(dto);

    const artwork = await promise;
    expect(artwork.title).toBe('Sol y nube');
    expect(artwork.authorId).toBe(2);
  });

  it('should fail with a 404 ApiError and expose it in error() for a missing id', async () => {
    const promise = firstValueFrom(service.getById(9999)).catch((e: ApiError) => e);
    http
      .expectOne('/api/artworks/9999')
      .flush({ status: 404, message: 'Obra no encontrada' }, { status: 404, statusText: 'Not Found' });

    expect(await promise).toEqual({ status: 404, message: 'Obra no encontrada' });
    expect(service.error()?.status).toBe(404);
    expect(service.loading()).toBe(false);
  });

  it('should give a clear message when the server is down', async () => {
    const promise = firstValueFrom(service.getById(1)).catch((e: ApiError) => e);
    http.expectOne('/api/artworks/1').error(new ProgressEvent('error'), { status: 0 });

    expect(await promise).toEqual({ status: 0, message: 'No se ha podido conectar con el servidor' });
  });

  it('should keep the field messages of the API in details', async () => {
    const promise = firstValueFrom(service.getById(1)).catch((e: ApiError) => e);
    http.expectOne('/api/artworks/1').flush(
      {
        status: 400,
        message: 'Datos no válidos',
        errors: [
          { field: 'title', message: 'El título es obligatorio' },
          { field: 'categories', message: 'Indica al menos una categoría' },
        ],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(await promise).toEqual({
      status: 400,
      message: 'Datos no válidos',
      details: ['El título es obligatorio', 'Indica al menos una categoría'],
    });
  });

  it('should expose loading() while a request is in progress', () => {
    expect(service.loading()).toBe(false);
    service.getById(1).subscribe();
    expect(service.loading()).toBe(true);
    http.expectOne('/api/artworks/1').flush(dto);
    expect(service.loading()).toBe(false);
  });

  // Crear, editar y borrar siguen simulados
  it('should create an artwork with id, author and 0 likes', async () => {
    const created = await firstValueFrom(
      service.create({ title: 'Nueva', description: 'Desc', imageUrl: null, category: 'Escenarios', price: 10 }),
    );
    expect(created.id).toBe(55);
    expect(created.authorId).toBe(1);
    expect(created.likes).toBe(0);
  });

  it('should update an artwork', async () => {
    const updated = await firstValueFrom(service.update(1, { title: 'Otro título', price: 99 }));
    expect(updated.title).toBe('Otro título');
    expect(updated.price).toBe(99);
  });

  it('should delete an artwork only once', async () => {
    await firstValueFrom(service.delete(2));
    await expect(firstValueFrom(service.delete(2))).rejects.toMatchObject({ status: 404 });
  });
});
