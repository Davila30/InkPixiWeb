import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Profile } from './profile';

describe('Profile', () => {
  let fixture: ComponentFixture<Profile>;

  /** Los servicios simulados tardan unos milisegundos (delay); se adelanta el reloj. */
  async function renderProfile(): Promise<HTMLElement> {
    fixture = TestBed.createComponent(Profile);
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(1000);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should create', () => {
    fixture = TestBed.createComponent(Profile);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should show the loading message until the services answer', () => {
    fixture = TestBed.createComponent(Profile);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cargando perfil');
  });

  it('should render the artist profile and featured works', async () => {
    const element = await renderProfile();

    expect(element.textContent).not.toContain('Cargando perfil');
    expect(element.textContent).toContain('Dani Ávila - @MainYuumi');
    expect(element.textContent).toContain('Málaga, España');
    expect(element.textContent).toContain('Dibujante aficionado a los videojuegos');
    expect(element.querySelector('#artist-name')?.textContent).toContain('@MainYuumi');
    expect(element.textContent).toContain('Obras destacadas');
    expect(element.textContent).toContain('Un vistazo a mis mundos');
    expect(element.textContent).toContain('Huellas');
    expect(element.textContent).toContain('Glub Glub');
    expect(element.querySelectorAll('app-art-card').length).toBe(6);
  });

  it('should link "Ver todo" to the discover page', async () => {
    const element = await renderProfile();
    const link = element.querySelector('#obras a[href="/descubrir"]');

    expect(link?.textContent).toContain('Ver todo');
  });
});
