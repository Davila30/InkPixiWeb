import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ApiError } from '../models/api-error';
import { ArtworkInput } from '../models/artwork';
import { ApiArtwork } from '../../services/api-mappers';
import { ArtworkService } from './artwork.service';

const apiArtwork: ApiArtwork = {
  id: 162,
  title: 'replanteo',
  description: 'replanteandome',
  imageUrl: 'https://example.com/a.jpg',
  price: null,
  authorId: 50,
  author: 'avilom',
  categories: ['Concept Art'],
  likes: 3,
};

const image = new File(['img'], 'obra.png', { type: 'image/png' });

const input: ArtworkInput = {
  title: 'Nueva',
  description: 'Desc',
  category: 'Escenarios',
  price: null,
  image,
};

describe('ArtworkService', () => {
  let service: ArtworkService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ArtworkService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  describe('getPage', () => {
    it('should request a page and map data to items', async () => {
      const result = firstValueFrom(service.getPage({ page: 2, limit: 5, authorId: 50, order: 'desc' }));

      const req = http.expectOne((r) => r.url === '/api/artworks');
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('page')).toBe('2');
      expect(req.request.params.get('limit')).toBe('5');
      expect(req.request.params.get('authorId')).toBe('50');
      expect(req.request.params.get('order')).toBe('desc');
      req.flush({ data: [apiArtwork], page: 2, limit: 5, total: 6, totalPages: 2 });

      const page = await result;
      expect(page.items[0].category).toBe('Concept Art');
      expect(page.items[0].author).toBe('avilom');
      expect(page.total).toBe(6);
    });

    it('should not send authorId when it is not given', async () => {
      const result = firstValueFrom(service.getPage());
      const req = http.expectOne((r) => r.url === '/api/artworks');
      expect(req.request.params.has('authorId')).toBe(false);
      req.flush({ data: [], page: 1, limit: 10, total: 0, totalPages: 1 });
      await result;
    });

    it('should expose the ApiError and error() when the request fails', async () => {
      const result = firstValueFrom(service.getPage()).catch((e: ApiError) => e);
      http
        .expectOne((r) => r.url === '/api/artworks')
        .flush({ status: 500, message: 'Error del servidor' }, { status: 500, statusText: 'Server Error' });

      expect(await result).toEqual({ status: 500, message: 'Error del servidor' });
      expect(service.error()?.status).toBe(500);
      expect(service.loading()).toBe(false);
    });
  });

  describe('getById', () => {
    it('should get an artwork and use an empty description when null', async () => {
      const result = firstValueFrom(service.getById(162));
      http.expectOne('/api/artworks/162').flush({ ...apiArtwork, description: null });

      const artwork = await result;
      expect(artwork.id).toBe(162);
      expect(artwork.description).toBe('');
    });

    it('should expose a 404 ApiError for a missing id', async () => {
      const result = firstValueFrom(service.getById(9999)).catch((e: unknown) => e);
      http
        .expectOne('/api/artworks/9999')
        .flush({ status: 404, message: 'Obra no encontrada' }, { status: 404, statusText: 'Not Found' });
      expect(await result).toEqual({ status: 404, message: 'Obra no encontrada' });
    });

    it('should expose loading() while the request is in progress', () => {
      expect(service.loading()).toBe(false);
      const subscription = service.getById(1).subscribe();
      expect(service.loading()).toBe(true);
      http.expectOne('/api/artworks/1');
      subscription.unsubscribe();
      expect(service.loading()).toBe(false);
    });
  });

  describe('create', () => {
    it('should send multipart data with the image file and the category as a list', async () => {
      const result = firstValueFrom(service.create(input));
      const req = http.expectOne('/api/artworks');
      expect(req.request.method).toBe('POST');

      const body = req.request.body as FormData;
      expect(body).toBeInstanceOf(FormData);
      expect(body.get('title')).toBe('Nueva');
      expect(body.get('description')).toBe('Desc');
      expect(body.getAll('categories')).toEqual(['Escenarios']);
      expect(body.get('price')).toBe('');
      expect(body.get('image')).toBeInstanceOf(File);
      req.flush(apiArtwork, { status: 201, statusText: 'Created' });

      expect((await result).id).toBe(162);
    });

    it('should send the price as text when it is set', async () => {
      const result = firstValueFrom(service.create({ ...input, price: 12.5 }));
      const req = http.expectOne('/api/artworks');
      expect((req.request.body as FormData).get('price')).toBe('12.5');
      req.flush(apiArtwork, { status: 201, statusText: 'Created' });
      await result;
    });

    it('should expose the validation message from the API', async () => {
      const result = firstValueFrom(service.create({ ...input, title: '' })).catch((e: ApiError) => e);
      http
        .expectOne('/api/artworks')
        .flush({ message: 'El título es obligatorio' }, { status: 400, statusText: 'Bad Request' });
      expect(await result).toEqual({ status: 400, message: 'El título es obligatorio' });
    });
  });

  describe('update', () => {
    it('should PUT only the changed fields and omit the image when there is no new file', async () => {
      const result = firstValueFrom(service.update(162, { title: 'Otro título', price: 99 }));
      const req = http.expectOne('/api/artworks/162');
      expect(req.request.method).toBe('PUT');

      const body = req.request.body as FormData;
      expect(body.get('title')).toBe('Otro título');
      expect(body.get('price')).toBe('99');
      expect(body.has('image')).toBe(false);
      expect(body.has('description')).toBe(false);
      req.flush({ ...apiArtwork, title: 'Otro título', price: 99 });

      expect((await result).title).toBe('Otro título');
    });

    it('should send an empty price to remove it', async () => {
      const result = firstValueFrom(service.update(162, { price: null }));
      const req = http.expectOne('/api/artworks/162');
      expect((req.request.body as FormData).get('price')).toBe('');
      req.flush(apiArtwork);
      await result;
    });
  });

  describe('delete', () => {
    it('should send DELETE and complete without body', async () => {
      const result = firstValueFrom(service.delete(162));
      const req = http.expectOne('/api/artworks/162');
      expect(req.request.method).toBe('DELETE');
      req.flush(null, { status: 204, statusText: 'No Content' });
      await result;
    });

    it('should expose a 404 for a missing artwork', async () => {
      const result = firstValueFrom(service.delete(9999)).catch((e: ApiError) => e);
      http
        .expectOne('/api/artworks/9999')
        .flush({ status: 404, message: 'Obra no encontrada' }, { status: 404, statusText: 'Not Found' });
      expect(await result).toEqual({ status: 404, message: 'Obra no encontrada' });
    });
  });
});
