import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { ArtCard } from '../../shared/components/art-card/art-card';
import { Footer } from '../../shared/components/footer/footer';
import { Navbar } from '../../shared/components/navbar/navbar';
import { Artwork } from '../../shared/models/artwork';
import { ArtworkService } from '../../shared/services/artwork.service';
import { CategoryService } from '../../shared/services/category.service';

@Component({
  selector: 'app-discover',
  imports: [Navbar, ArtCard, Footer],
  templateUrl: './discover.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block min-h-screen',
  },
})
export class Discover implements AfterViewInit {
  private readonly artworkService = inject(ArtworkService);
  private readonly categoryService = inject(CategoryService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  @ViewChild('scrollSentinel') private scrollSentinel?: ElementRef<HTMLElement>;

  protected readonly artworks = signal<Artwork[]>([]);
  protected readonly loading = this.artworkService.loading;
  protected readonly error = this.artworkService.error;

  // Estado de paginación para scroll infinito
  protected readonly currentPage = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly hasMorePages = computed(() => this.currentPage() < this.totalPages());
  private isFetchingPage = false;
  // Petición en curso, para poder cancelarla si el usuario cambia el filtro
  private currentRequest?: Subscription;

  readonly searchQuery = signal('');
  readonly selectedCategory = signal<string>('Todas');
  readonly isFilterOpen = signal(false);

  // Las categorías vienen de GET /api/categories; 'Todas' es para quitar el filtro
  readonly categories = signal<string[]>(['Todas']);

  constructor() {
    this.route.queryParams
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        // Si llega una búsqueda desde Home se usa; cada vez se pide la página 1 a la API
        this.searchQuery.set(params['q'] ?? '');
        this.loadPage(1, true);
      });

    this.categoryService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (names) => this.categories.set(['Todas', ...names]),
        // Si fallan las categorías se queda solo 'Todas' y la galería sigue funcionando
        error: () => undefined,
      });
  }

  ngAfterViewInit(): void {
    const sentinel = this.scrollSentinel?.nativeElement;
    // En los tests no existe IntersectionObserver
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((entry) => entry.isIntersecting);
        if (isVisible && this.hasMorePages() && !this.isFetchingPage) {
          this.loadPage(this.currentPage() + 1);
        }
      },
      { rootMargin: '200px' },
    );

    observer.observe(sentinel);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  // Pide una página a la API con la búsqueda y la categoría elegidas.
  // reset = true vacía la galería (cuando cambia el filtro); si no, añade las obras al final.
  private loadPage(page: number, reset = false): void {
    if (this.isFetchingPage && !reset) return;
    // Si cambia el filtro se cancela la petición anterior para que no se mezclen las obras
    this.currentRequest?.unsubscribe();
    this.isFetchingPage = true;

    const category = this.selectedCategory();

    // 'Todas' no se manda a la API: significa sin filtro

    this.currentRequest = this.artworkService
      .getPage({
        page,
        limit: 12,
        order: 'desc',
        search: this.searchQuery().trim(),
        category: category === 'Todas' ? undefined : category,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.currentPage.set(res.page);
          this.totalPages.set(res.totalPages);
          this.artworks.update((prev) => (reset ? res.items : [...prev, ...res.items]));
          this.isFetchingPage = false;
        },
        error: () => {
          this.isFetchingPage = false;
        },
      });
  }

  toggleFilter(): void {
    this.isFilterOpen.update((open) => !open);
  }

  // Al elegir una categoría se cierra el menú y se vuelve a pedir la página 1
  selectCategory(category: string): void {
    this.selectedCategory.set(category);
    this.isFilterOpen.set(false);
    this.loadPage(1, true);
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
  }

  // Se busca al pulsar Enter o el botón Buscar
  search(event?: Event): void {
    if (event) event.preventDefault();
    this.loadPage(1, true);
  }
}