import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { Home } from './home';
import { ApiError } from '../../shared/models/api-error';
import { Artwork } from '../../shared/models/artwork';
import { ArtworkService } from '../../shared/services/artwork.service';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;
  let router: Router;

  const mockArtworks: Artwork[] = [
    { id: 1, title: 'Sol y nube', description: 'Desc 1', imageUrl: null, author: 'Dani Ávila', authorId: 1, category: 'Escenarios', price: null, likes: 248 },
    { id: 2, title: 'Gold Token Riftbound', description: 'Desc 2', imageUrl: null, author: 'Dani Ávila', authorId: 1, category: 'Personajes', price: 35, likes: 3578 },
    { id: 3, title: 'Blood Dancer', description: 'Desc 3', imageUrl: null, author: 'Dani Ávila', authorId: 1, category: 'Criaturas', price: null, likes: 2334 },
    { id: 4, title: 'Ojos de luna', description: 'Desc 4', imageUrl: null, author: 'Lucía Moreno', authorId: 2, category: 'Personajes', price: null, likes: 912 },
    { id: 5, title: 'Tormenta en el mar', description: 'Desc 5', imageUrl: null, author: 'Pablo Sánchez', authorId: 3, category: 'Escenarios', price: 60, likes: 1540 },
  ];

  const loading = signal(false);
  const error = signal<ApiError | null>(null);

  const mockArtworkService = {
    loading,
    error,
    getPage: () => of({ items: mockArtworks, page: 1, limit: 12, total: mockArtworks.length, totalPages: 1 }),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        provideRouter([]),
        { provide: ArtworkService, useValue: mockArtworkService },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display featured artworks without infinite scroll in home', () => {
    expect(component.featuredArtworks().length).toBe(4);
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Obras destacadas');
    expect(element.textContent).toContain('Ver todas en Descubrir ↗');
  });

  it('should navigate to /descubrir on goToDiscover', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    component.searchQuery.set('dragón');
    component.goToDiscover();

    expect(navigateSpy).toHaveBeenCalledWith(['/descubrir'], { queryParams: { q: 'dragón' } });
  });

  it('should show the loading message while there are no artworks yet', () => {
    component['artworks'].set([]);
    loading.set(true);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cargando obras');
    loading.set(false);
  });

  it('should show the service error when artworks could not be loaded', () => {
    component['artworks'].set([]);
    error.set({ status: 500, message: 'Error del servidor' });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Error del servidor');
    error.set(null);
  });
});
