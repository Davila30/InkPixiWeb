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
  // Id del usuario con la sesión iniciada (la obra de prueba es del usuario 1)
  let sessionUserId = 1;
  const mockAuth = {
    isOwner: (authorId: number) => authorId === sessionUserId,
    // El navbar también usa AuthService
    authenticated: () => true,
    isAuthenticated: () => true,
    logout: vi.fn(),
  };

  const serviceError = signal<ApiError | null>(null);

  const mockArtworkService = {
    loading: signal(false),
    error: serviceError,
    getById: vi.fn((id: number) => {
      if (id === 1) {
        serviceError.set(null);
        // Copia nueva en cada llamada, como haría la API (así el signal de la obra cambia)
        return of({ ...mockArtwork });
      }
      const error: ApiError = id === 500 ? { status: 500, message: 'Error del servidor' } : { status: 404, message: 'Obra no encontrada' };
      serviceError.set(error);
      return throwError(() => error);
    }),
    delete: vi.fn(() => of(undefined)),
  };

  beforeEach(async () => {
    mockArtworkService.getById.mockClear();
    mockArtworkService.delete.mockClear();
    mockArtworkService.delete.mockImplementation(() => of(undefined));
    sessionUserId = 1;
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
        { provide: AuthService, useValue: mockAuth },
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

  it('should navigate back using location or fallback', () => {
    const backSpy = vi.spyOn(location, 'back');
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.goBack();

    expect(backSpy.mock.calls.length > 0 || navigateSpy.mock.calls.length > 0).toBe(true);
    if (navigateSpy.mock.calls.length > 0) {
      expect(navigateSpy).toHaveBeenCalledWith(['/descubrir']);
    }
  });

  it('should show edit and delete only to the author of the artwork', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(component.isOwner()).toBe(true);
    expect(compiled.querySelector('a[href="/obras/1/editar"]')?.textContent).toContain('Editar publicación');
    const buttons = Array.from(compiled.querySelectorAll('button')).map((b) => b.textContent ?? '');
    expect(buttons.some((text) => text.includes('Eliminar publicación'))).toBe(true);
  });

  it('should hide edit and delete when the session user is not the author', async () => {
    sessionUserId = 99;
    paramMap$.next(convertToParamMap({ id: '1' }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(component.isOwner()).toBe(false);
    // El enlace de editar y el botón de eliminar no existen (el modal sigue ahí, cerrado)
    expect(compiled.querySelector('a[href="/obras/1/editar"]')).toBeNull();
    const buttons = Array.from(compiled.querySelectorAll('button')).map((b) => b.textContent ?? '');
    expect(buttons.some((text) => text.includes('Eliminar publicación'))).toBe(false);
  });

  it('should only open the confirmation modal and not delete anything yet', () => {
    component.openDeleteModal();
    fixture.detectChanges();

    const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog') as HTMLDialogElement;
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(mockArtworkService.delete).not.toHaveBeenCalled();
  });

  it('should delete the artwork and go to the profile when the user confirms', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    component.openDeleteModal();
    fixture.detectChanges();

    const confirm = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('dialog button')).find((b) =>
      b.textContent?.includes('Confirmar eliminación'),
    ) as HTMLButtonElement;
    confirm.click();

    expect(mockArtworkService.delete).toHaveBeenCalledWith(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/perfil']);
  });

  it('should not delete when the user cancels in the modal', () => {
    component.openDeleteModal();
    fixture.detectChanges();

    const cancel = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('dialog button')).find((b) =>
      b.textContent?.includes('Cancelar'),
    ) as HTMLButtonElement;
    cancel.click();

    expect(mockArtworkService.delete).not.toHaveBeenCalled();
  });

  it('should show the error of the API when the delete fails', () => {
    mockArtworkService.delete.mockImplementation(() =>
      throwError(() => ({ status: 403, message: 'No tienes permiso para modificar esta obra' }) satisfies ApiError),
    );
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.confirmDelete();
    fixture.detectChanges();

    expect(navigateSpy).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No tienes permiso para modificar esta obra');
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
