import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Profile } from './profile';

/** Respuesta de GET /api/users/me */
const ME = {
  id: 1,
  email: 'dani@example.com',
  username: 'MainYuumi',
  fullName: 'Dani Ávila',
  avatarUrl: null,
  location: 'Málaga, España',
  portfolio: { title: 'Un vistazo a mis mundos', description: 'Dibujante aficionado a los videojuegos.' },
  artworks: [
    { id: 11, title: 'Huellas', description: 'Una', imageUrl: null, price: null, authorId: 1, author: 'Dani Ávila', categories: ['Retrato'], likes: 2, uploadedAt: '2026-12-01T10:00:00.000Z' },
    { id: 12, title: 'Al bosque', description: 'Otra', imageUrl: null, price: 45, authorId: 1, author: 'Dani Ávila', categories: ['Boceto', 'Retrato'], likes: 5, uploadedAt: '2026-12-02T10:00:00.000Z' },
  ],
};

describe('Profile', () => {
  let fixture: ComponentFixture<Profile>;
  let http: HttpTestingController;
  let element: HTMLElement;

  function login(id: number): void {
    localStorage.setItem('token', 'token-de-prueba');
    localStorage.setItem('user', JSON.stringify({ id, email: 'a@a.com', username: 'u', fullName: 'U', avatarUrl: null }));
  }

  /** Crea el perfil y responde a GET /api/users/me */
  async function renderProfile(): Promise<void> {
    fixture = TestBed.createComponent(Profile);
    fixture.detectChanges();
    http.expectOne('/api/users/me').flush(ME);
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
  }

  const button = (label: string) => element.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('should show the loading message until the API answers', () => {
    fixture = TestBed.createComponent(Profile);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cargando perfil');
    http.expectOne('/api/users/me').flush(ME);
  });

  it('should render the data of the user and own artworks from GET /api/users/me', async () => {
    login(1);
    await renderProfile();

    expect(element.textContent).toContain('Dani Ávila - @MainYuumi');
    expect(element.textContent).toContain('Málaga, España');
    expect(element.textContent).toContain('Un vistazo a mis mundos');
    expect(element.querySelectorAll('app-art-card').length).toBe(2);
    expect(element.textContent).toContain('Huellas');
    expect(element.textContent).toContain('Al bosque');
  });

  it('should show edit and delete only on the artworks of the session user', async () => {
    login(1);
    await renderProfile();

    expect(element.querySelector('a[aria-label="Editar Huellas"]')?.getAttribute('href')).toBe('/obras/11/editar');
    expect(button('Eliminar Huellas')).toBeTruthy();
  });

  it('should hide edit and delete when the session user is not the author', async () => {
    login(99);
    await renderProfile();

    expect(element.querySelector('a[aria-label="Editar Huellas"]')).toBeNull();
    expect(button('Eliminar Huellas')).toBeNull();
  });

  it('should not call DELETE until the user confirms in the modal', async () => {
    login(1);
    await renderProfile();

    button('Eliminar Huellas').click();
    fixture.detectChanges();

    // Solo se ha abierto el modal: ninguna petición DELETE
    http.expectNone('/api/artworks/11');
    expect(element.querySelector('dialog')?.hasAttribute('open')).toBe(true);
    expect(element.querySelector('dialog')?.textContent).toContain('«Huellas»');
  });

  it('should not delete anything when the user cancels', async () => {
    login(1);
    await renderProfile();

    button('Eliminar Huellas').click();
    fixture.detectChanges();
    (Array.from(element.querySelectorAll('dialog button')).find((b) => b.textContent?.includes('Cancelar')) as HTMLButtonElement).click();
    fixture.detectChanges();

    http.expectNone('/api/artworks/11');
    expect(element.querySelectorAll('app-art-card').length).toBe(2);
  });

  it('should call DELETE after confirming and remove the artwork from the list', async () => {
    login(1);
    await renderProfile();

    button('Eliminar Huellas').click();
    fixture.detectChanges();
    (Array.from(element.querySelectorAll('dialog button')).find((b) => b.textContent?.includes('Confirmar eliminación')) as HTMLButtonElement).click();

    const req = http.expectOne('/api/artworks/11');
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    expect(element.querySelectorAll('app-art-card').length).toBe(1);
    expect(element.textContent).not.toContain('Huellas');
    expect(element.textContent).toContain('Al bosque');
  });

  it('should show the error of the API when the delete fails and keep the artwork', async () => {
    login(1);
    await renderProfile();

    button('Eliminar Huellas').click();
    fixture.detectChanges();
    (Array.from(element.querySelectorAll('dialog button')).find((b) => b.textContent?.includes('Confirmar eliminación')) as HTMLButtonElement).click();
    http
      .expectOne('/api/artworks/11')
      .flush({ status: 403, message: 'No tienes permiso para modificar esta obra' }, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain('No tienes permiso');
    expect(element.querySelectorAll('app-art-card').length).toBe(2);
  });
});
