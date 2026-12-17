import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ArtCard } from './art-card';
import { Artwork } from '../../models/artwork';

describe('ArtCard', () => {
  let component: ArtCard;
  let fixture: ComponentFixture<ArtCard>;
  let router: Router;

  const sampleArtwork: Artwork = {
    id: 1,
    title: 'Sol y nube',
    description: 'Estudio de iluminación y atmósfera matutina en acuarela digital.',
    imageUrl: null,
    author: 'Dani Ávila', authorId: 1,
    category: 'Escenarios',
    price: null,
    likes: 248,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArtCard],
      providers: [
        provideRouter([
          { path: 'obra/:id', component: class DummyComponent {} },
          { path: '**', component: class DummyComponent {} },
        ]),
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(ArtCard);
    fixture.componentRef.setInput('artwork', sampleArtwork);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show artwork details and toggle the saved state', () => {
    fixture.componentRef.setInput('artwork', {
      id: 2,
      title: 'Gold Token Riftbound',
      description: 'Ficha coleccionable e ilustración para juego de cartas táctico de fantasía.',
      imageUrl: null,
      author: 'Dani Ávila', authorId: 1,
      category: 'Personajes',
      likes: 3578,
      price: 35,
    });
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Gold Token Riftbound');
    expect(element.textContent).toContain('Dani Ávila');
    expect(element.textContent).toContain('Personajes · Portfolio');
    expect(element.textContent).toContain('3578');
    expect(element.textContent).toContain('35€');

    // El botón de guardar es el que tiene aria-label "Guardar <título>"
    const saveButton = element.querySelector('button[aria-label^="Guardar"]') as HTMLButtonElement;
    expect(saveButton).toBeTruthy();
    saveButton.click();
    fixture.detectChanges();

    expect(saveButton.getAttribute('aria-pressed')).toBe('true');
    expect(saveButton.getAttribute('aria-label')).toBe('Quitar de guardados');
  });

  it('should have router links to detail view on image and title', () => {
    const element = fixture.nativeElement as HTMLElement;
    // Enlace de la imagen (aria-label "Ver detalle de …") y enlace del título (dentro del h3)
    const imgLink = element.querySelector('a[aria-label^="Ver detalle"]') as HTMLAnchorElement;
    const titleLink = element.querySelector('h3 a') as HTMLAnchorElement;

    expect(imgLink).toBeTruthy();
    expect(imgLink.getAttribute('href')).toBe('/obra/1');
    expect(titleLink).toBeTruthy();
    expect(titleLink.getAttribute('href')).toBe('/obra/1');
  });

  it('should emit viewPortfolio and navigate to /obra/:id when clicking "Ver portfolio ↗"', () => {
    let emitted: Artwork | undefined;
    component.viewPortfolio.subscribe((art) => (emitted = art));
    const navigateSpy = vi.spyOn(router, 'navigate');

    const element = fixture.nativeElement as HTMLElement;
    const portfolioButton = Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Ver portfolio'),
    ) as HTMLButtonElement;
    expect(portfolioButton).toBeTruthy();
    portfolioButton.click();

    expect(emitted).toEqual(sampleArtwork);
    expect(navigateSpy).toHaveBeenCalledWith(['/obra', 1]);
  });
});
