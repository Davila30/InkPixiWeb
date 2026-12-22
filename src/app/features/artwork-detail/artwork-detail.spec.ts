import { Location } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { ArtworkDetail } from './artwork-detail';
import { ApiError } from '../../shared/models/api-error';
import { Artwork } from '../../shared/models/artwork';
import { ArtworkService } from '../../shared/services/artwork.service';
import { AuthService } from '../../services/auth';
import { AuthUser } from '../../shared/models/auth';

describe('ArtworkDetail', () => {
  let component: ArtworkDetail;
  let fixture: ComponentFixture<ArtworkDetail>;
  let router: Router;
  let location: Location;

  const mockArtwork: Artwork = {
    id: 1,
    title: 'Sol y nube',
    description: 'Estudio de iluminación y atmósfera matutina en acuarela digital.',
    imageUrl: null,
    author: 'Dani Ávila', authorId: 1,
    category: 'Escenarios',
    price: 35,
    likes: 248,
  };

  const paramMap$ = new BehaviorSubject(convertToParamMap({ id: '1' }));

  const serviceError = signal<ApiError | null>(null);

  const mockArtworkService = {
    loading: signal(false),
    error: serviceError,
    getById: vi.fn((id: number) => {
      if (id === 1) {
        serviceError.set(null);
        return of(mockArtwork);
      }
      const error: ApiError = id === 500 ? { status: 500, message: 'Error del servidor' } : { status: 404, message: 'Obra no encontrada' };
      serviceError.set(error);
      return throwError(() => error);
    }),
    delete: vi.fn(() => of(undefined)),
  };

  const owner: AuthUser = { id: 1, email: 'dani@test.com', username: 'dani', fullName: 'Dani Ávila', avatarUrl: null };
  const mockAuthService = {
    authenticated: signal(true),
    logout: vi.fn(),
    getUser: vi.fn((): AuthUser | null => owner),
  };

  beforeEach(async () => {
    mockArtworkService.getById.mockClear();
    mockArtworkService.delete.mockClear();
    mockAuthService.getUser.mockReturnValue(owner);
    paramMap$.next(convertToParamMap({ id: '1' }));

    await TestBed.configureTestingModule({
      imports: [ArtworkDetail],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMap$.asObservable(),
            snapshot: { paramMap: convertToParamMap({ id: '1' }) },
          },
        },
        { provide: ArtworkService, useValue: mockArtworkService },
        { provide: AuthService, useValue: mockAuthService },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    location = TestBed.inject(Location);
    fixture = TestBed.createComponent(ArtworkDetail);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load and render artwork details correctly', () => {
    expect(mockArtworkService.getById).toHaveBeenCalledWith(1);
    expect(component.artwork()).toEqual(mockArtwork);

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Sol y nube');
    expect(compiled.textContent).toContain('Dani Ávila');
    expect(compiled.textContent).toContain('Escenarios');
    expect(compiled.textContent).toContain('35 €');
    expect(compiled.textContent).toContain('248 Me gusta');
    expect(compiled.textContent).toContain('Estudio de iluminación y atmósfera');
  });

  it('should show edit and delete actions only to the author', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(component.isOwner()).toBe(true);
    expect(compiled.textContent).toContain('Editar publicación');
    expect(compiled.textContent).toContain('Eliminar publicación');
  });

  it('should hide edit and delete actions when the session user is not the author', () => {
    mockAuthService.getUser.mockReturnValue({ ...owner, id: 999 });
    fixture.destroy();
    fixture = TestBed.createComponent(ArtworkDetail);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const actions = Array.from(compiled.querySelectorAll('a, button')).map((el) => el.textContent ?? '');
    expect(component.isOwner()).toBe(false);
    expect(actions.some((text) => text.includes('Editar publicación'))).toBe(false);
    expect(actions.some((text) => text.includes('Eliminar publicación'))).toBe(false);
  });

  it('should navigate back using location or fallback', () => {
    const backSpy = vi.spyOn(location, 'back');
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.goBack();

    expect(backSpy.mock.calls.length > 0 || navigateSpy.mock.calls.length > 0).toBe(true);
    if (navigateSpy.mock.calls.length > 0) {
      expect(navigateSpy).toHaveBeenCalledWith(['/descubrir']);
    }
  });

  it('should handle open and close of the delete modal', () => {
    expect(component.isDeleteDialogOpen()).toBe(false);

    component.openDeleteModal();
    expect(component.isDeleteDialogOpen()).toBe(true);

    component.closeDeleteModal();
    expect(component.isDeleteDialogOpen()).toBe(false);
  });

  it('should delete artwork and navigate to /descubrir on confirmDelete', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.confirmDelete();

    expect(mockArtworkService.delete).toHaveBeenCalledWith(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/descubrir']);
  });

  it('should show not-found message when artwork is undefined', async () => {
    paramMap$.next(convertToParamMap({ id: '999' }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.notFound()).toBe(true);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Obra no encontrada');
  });

  it('should show an error message when the load fails with a non 404 error', async () => {
    paramMap$.next(convertToParamMap({ id: '500' }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.notFound()).toBe(false);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('No se ha podido cargar la obra');
    expect(compiled.textContent).toContain('Error del servidor');
  });

  it('should treat an invalid id as not found without calling the service', () => {
    mockArtworkService.getById.mockClear();
    paramMap$.next(convertToParamMap({ id: 'abc' }));

    expect(component.notFound()).toBe(true);
    expect(mockArtworkService.getById).not.toHaveBeenCalled();
  });
});
