import { signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { ArtistProfile } from '../../shared/models/artist-profile';
import { Artwork } from '../../shared/models/artwork';
import { ArtistService } from '../../shared/services/artist.service';
import { Profile } from './profile';

/** Obra de ejemplo para el perfil: solo importan título, autor y categoría para la vista. */
function artwork(id: number, title: string): Artwork {
  return {
    id,
    title,
    description: '',
    imageUrl: null,
    author: 'Avila',
    authorId: 51,
    category: 'Escenarios',
    price: null,
    likes: 0,
  };
}

const works: Artwork[] = [
  artwork(1, 'Huellas'),
  artwork(2, 'Glub Glub'),
  artwork(3, 'Sol y nube'),
  artwork(4, 'Gold Token Riftbound'),
  artwork(5, 'Bosque'),
  artwork(6, 'Mar'),
];

/** Perfil con portfolio y seis obras. */
const profile: ArtistProfile = {
  id: 51,
  username: 'Avila',
  fullName: 'Avila',
  avatarUrl: null,
  location: 'Málaga, España',
  portfolio: {
    id: 1,
    userId: 51,
    title: 'Un vistazo a mis mundos',
    description: 'Dibujante aficionado a los videojuegos y amante de los perros.',
  },
  artworks: works,
};

/** Perfil sin portfolio pero con obras publicadas: las obras deben verse igualmente. */
const profileWithoutPortfolio: ArtistProfile = { ...profile, portfolio: null };

describe('Profile', () => {
  let fixture: ComponentFixture<Profile>;
  let response: Subject<ArtistProfile>;
  let pending: WritableSignal<boolean>;

  /** Simula la respuesta del servicio y devuelve el HTML ya renderizado. */
  async function renderProfile(data: ArtistProfile = profile): Promise<HTMLElement> {
    fixture = TestBed.createComponent(Profile);
    fixture.detectChanges();
    response.next(data);
    pending.set(false);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(async () => {
    response = new Subject<ArtistProfile>();
    pending = signal(true);
    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [
        provideRouter([]),
        {
          provide: ArtistService,
          useValue: {
            loading: pending.asReadonly(),
            error: () => null,
            getProfile: () => response.asObservable(),
          },
        },
      ],
    }).compileComponents();
  });

  it('should create', () => {
    fixture = TestBed.createComponent(Profile);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should show the loading message until the service answers', () => {
    fixture = TestBed.createComponent(Profile);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cargando perfil');
  });

  it('should render the artist profile and featured works', async () => {
    const element = await renderProfile();

    expect(element.textContent).not.toContain('Cargando perfil');
    expect(element.textContent).toContain('Avila - @Avila');
    expect(element.textContent).toContain('Málaga, España');
    expect(element.textContent).toContain('Dibujante aficionado a los videojuegos');
    expect(element.querySelector('#artist-name')?.textContent).toContain('@Avila');
    expect(element.textContent).toContain('Obras destacadas');
    expect(element.textContent).toContain('Un vistazo a mis mundos');
    expect(element.textContent).toContain('Huellas');
    expect(element.textContent).toContain('Glub Glub');
    expect(element.querySelectorAll('app-art-card').length).toBe(6);
  });

  it('should show the published works even without a portfolio', async () => {
    const element = await renderProfile(profileWithoutPortfolio);

    expect(element.textContent).toContain('Avila - @Avila');
    expect(element.textContent).not.toContain('Dibujante aficionado');
    expect(element.textContent).not.toContain('Un vistazo a mis mundos');
    expect(element.querySelectorAll('app-art-card').length).toBe(6);
  });

  it('should show the empty message when there are no works', async () => {
    const element = await renderProfile({ ...profileWithoutPortfolio, artworks: [] });

    expect(element.querySelectorAll('app-art-card').length).toBe(0);
    expect(element.textContent).toContain('Todavía no hay obras publicadas');
  });

  it('should link "Ver todo" to the discover page', async () => {
    const element = await renderProfile();
    const link = element.querySelector('#obras a[href="/descubrir"]');

    expect(link?.textContent).toContain('Ver todo');
  });
});
