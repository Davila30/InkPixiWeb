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
import { ArtCard } from '../../shared/components/art-card/art-card';
import { Footer } from '../../shared/components/footer/footer';
import { Navbar } from '../../shared/components/navbar/navbar';
import { Artwork } from '../../shared/models/artwork';
import { ArtworkService } from '../../shared/services/artwork.service';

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

  readonly searchQuery = signal('');
  readonly selectedCategory = signal<string>('Todas');
  readonly isFilterOpen = signal(false);

  readonly categories = [
    'Todas',
    'Escenarios',
    'Personajes',
    'Criaturas',
    'Retratos',
    'Diseño de personaje',
  ] as const;

  readonly filteredArtworks = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const category = this.selectedCategory();
    const list = this.artworks();

    return list.filter((art) => {
      const matchesCategory = category === 'Todas' || art.category === category;
      const matchesQuery =
        !query ||
        art.title.toLowerCase().includes(query) ||
        art.author.toLowerCase().includes(query) ||
        art.category.toLowerCase().includes(query);

      return matchesCategory && matchesQuery;
    });
  });

  constructor() {
    this.route.queryParams
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        if (params['q']) {
          this.searchQuery.set(params['q']);
        }
      });

    this.loadPage(1, true);
  }

  ngAfterViewInit(): void {
    const sentinel = this.scrollSentinel?.nativeElement;
    if (!sentinel) return;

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

  private loadPage(page: number, reset = false): void {
    if (this.isFetchingPage) return;
    this.isFetchingPage = true;

    this.artworkService
      .getPage({ page, limit: 12, order: 'desc' })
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

  selectCategory(category: string): void {
    this.selectedCategory.set(category);
    this.isFilterOpen.set(false);
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
  }
}