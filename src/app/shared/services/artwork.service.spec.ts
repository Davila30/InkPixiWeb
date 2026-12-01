import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ApiError } from '../models/api-error';
import { ArtworkService } from './artwork.service';

describe('ArtworkService', () => {
  let service: ArtworkService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ArtworkService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should return the first page with pagination data', async () => {
    const page = await firstValueFrom(service.getPage({ page: 1, limit: 4 }));
    expect(page.items.length).toBe(4);
    expect(page.page).toBe(1);
    expect(page.limit).toBe(4);
    expect(page.total).toBe(54);
    expect(page.totalPages).toBe(14);
    expect(page.items[0].description).toBeTruthy();
  });

  it('should return the last page with the remaining items', async () => {
    const page = await firstValueFrom(service.getPage({ page: 6, limit: 10 }));
    expect(page.items.length).toBe(4);
    expect(page.totalPages).toBe(6);
  });

  it('should filter by author and sort descending', async () => {
    const page = await firstValueFrom(service.getPage({ authorId: 1, limit: 6, order: 'desc' }));
    expect(page.items.every((item) => item.authorId === 1)).toBe(true);
    expect(page.items.map((item) => item.title)).toContain('Glub Glub');
    expect(page.items[0].id).toBeGreaterThan(page.items[1].id);
  });

  it('should reject invalid pagination with a 400 error', async () => {
    await expect(firstValueFrom(service.getPage({ page: 0 }))).rejects.toMatchObject({ status: 400 });
  });

  it('should get artwork by id', async () => {
    const artwork = await firstValueFrom(service.getById(1));
    expect(artwork.id).toBe(1);
    expect(artwork.title).toBe('Sol y nube');
    expect(artwork.authorId).toBe(1);
  });

  it('should fail with a 404 ApiError and expose it in error() for a missing id', async () => {
    const error = await firstValueFrom(service.getById(9999)).catch((e: ApiError) => e);
    expect(error).toEqual({ status: 404, message: 'Obra no encontrada' });
    expect(service.error()?.status).toBe(404);
    expect(service.loading()).toBe(false);
  });

  it('should expose loading() while a request is in progress', () => {
    expect(service.loading()).toBe(false);
    const subscription = service.getById(1).subscribe();
    expect(service.loading()).toBe(true);
    subscription.unsubscribe();
    expect(service.loading()).toBe(false);
  });

  it('should create an artwork with id, author and 0 likes', async () => {
    const created = await firstValueFrom(
      service.create({ title: 'Nueva', description: 'Desc', imageUrl: null, category: 'Escenarios', price: 10 }),
    );
    expect(created.id).toBe(55);
    expect(created.authorId).toBe(1);
    expect(created.likes).toBe(0);
    expect((await firstValueFrom(service.getById(55))).title).toBe('Nueva');
  });

  it('should update an artwork', async () => {
    const updated = await firstValueFrom(service.update(1, { title: 'Otro título', price: 99 }));
    expect(updated.title).toBe('Otro título');
    expect(updated.price).toBe(99);
    expect((await firstValueFrom(service.getById(1))).title).toBe('Otro título');
  });

  it('should delete artwork and remove it from subsequent calls', async () => {
    await firstValueFrom(service.delete(2));

    await expect(firstValueFrom(service.getById(2))).rejects.toMatchObject({ status: 404 });
    const page = await firstValueFrom(service.getPage({ page: 1, limit: 10 }));
    expect(page.items.some((art) => art.id === 2)).toBe(false);
    expect(page.total).toBe(53);
  });

  it('should fail with 404 when deleting a missing artwork', async () => {
    await expect(firstValueFrom(service.delete(9999))).rejects.toMatchObject({ status: 404 });
  });
});
