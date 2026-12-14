import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { Discover } from './discover';
import { Artwork, ArtworkQuery } from '../../shared/models/artwork';
import { ArtworkService } from '../../shared/services/artwork.service';
import { CategoryService } from '../../shared/services/category.service';

describe('Discover', () => {
  let component: Discover;
  let fixture: ComponentFixture<Discover>;

  const mockArtworks: Artwork[] = [
    { id: 1, title: 'Sol y nube', description: 'Desc 1', imageUrl: null, author: 'Dani Ávila', authorId: 1, category: 'Escenarios', price: null, likes: 248 },
    { id: 2, title: 'Gold Token Riftbound', description: 'Desc 2', imageUrl: null, author: 'Dani Ávila', authorId: 1, category: 'Personajes', price: 35, likes: 3578 },
    { id: 3, title: 'Blood Dancer', description: 'Desc 3', imageUrl: null, author: 'Dani Ávila', authorId: 1, category: 'Criaturas', price: null, likes: 2334 },
  ];

  const mockArtworkService = {
    loading: signal(false),
    error: signal(null),
    getPage: vi.fn((query: ArtworkQuery) =>
      of({ items: mockArtworks, page: query.page ?? 1, limit: 12, total: mockArtworks.length, totalPages: 1 }),
    ),
  };

  const mockCategoryService = {
    getAll: () => of(['Boceto', 'Concept Art', 'Retrato']),
  };

  beforeEach(async () => {
    mockArtworkService.getPage.mockClear();

    await TestBed.configureTestingModule({
      imports: [Discover],
      providers: [
        provideRouter([]),
        { provide: ArtworkService, useValue: mockArtworkService },
        { provide: CategoryService, useValue: mockCategoryService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Discover);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load the first page and the categories from the API', () => {
    expect(mockArtworkService.getPage).toHaveBeenCalledWith(expect.objectContaining({ page: 1, search: '', category: undefined }));
    expect(component.categories()).toEqual(['Todas', 'Boceto', 'Concept Art', 'Retrato']);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Blood Dancer');
  });

  it('should ask the API again when searching or choosing a category', () => {
    component.searchQuery.set(' Gold ');
    component.search();
    expect(mockArtworkService.getPage).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, search: 'Gold' }));

    component.selectCategory('Retrato');
    expect(mockArtworkService.getPage).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, category: 'Retrato' }));
  });
});
