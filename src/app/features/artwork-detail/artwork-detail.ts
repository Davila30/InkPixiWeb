import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, EMPTY, map, switchMap, tap } from 'rxjs';
import { Footer } from '../../shared/components/footer/footer';
import { Navbar } from '../../shared/components/navbar/navbar';
import { AuthService } from '../../services/auth';
import { Artwork } from '../../shared/models/artwork';
import { ArtworkService } from '../../shared/services/artwork.service';

@Component({
  selector: 'app-artwork-detail',
  imports: [Navbar, Footer, RouterLink],
  templateUrl: './artwork-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex min-h-screen flex-col',
  },
})
export class ArtworkDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly artworkService = inject(ArtworkService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly artwork = signal<Artwork | undefined>(undefined);
  readonly loading = this.artworkService.loading;
  /** Solo el autor de la obra puede editarla o eliminarla. */
  readonly isOwner = computed(() => {
    const art = this.artwork();
    const user = this.auth.getUser();
    return !!art && !!user && user.id === art.authorId;
  });
  private readonly invalidId = signal(false);
  /** Id inválido en la URL o la API respondió 404. */
  readonly notFound = computed(() => this.invalidId() || this.artworkService.error()?.status === 404);
  /** Error distinto de "no encontrada" al cargar la obra (red, servidor...). */
  readonly loadError = computed(() => {
    const error = this.artworkService.error();
    return !this.artwork() && error && error.status !== 404 ? error : null;
  });
  readonly isDeleteDialogOpen = signal(false);

  readonly deleteDialog = viewChild<ElementRef<HTMLDialogElement>>('deleteDialog');

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        tap((id) => this.invalidId.set(!id || isNaN(id))),
        switchMap((id) =>
          this.invalidId()
            ? EMPTY
            : this.artworkService.getById(id).pipe(
                // El servicio guarda el error en error(); aquí solo se vacía la obra
                catchError(() => {
                  this.artwork.set(undefined);
                  return EMPTY;
                }),
              ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((art) => this.artwork.set(art));
  }

  goBack(): void {
    const state = this.location.getState() as { navigationId?: number } | undefined;
    if (state && typeof state.navigationId === 'number' && state.navigationId > 1) {
      this.location.back();
    } else if (typeof window !== 'undefined' && window.history.length > 1) {
      this.location.back();
    } else {
      this.router.navigate(['/descubrir']);
    }
  }

  openDeleteModal(): void {
    this.isDeleteDialogOpen.set(true);
    const dialog = this.deleteDialog()?.nativeElement;
    if (dialog) {
      if (typeof dialog.showModal === 'function' && !dialog.open) {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }
  }

  closeDeleteModal(): void {
    this.isDeleteDialogOpen.set(false);
    const dialog = this.deleteDialog()?.nativeElement;
    if (dialog) {
      if (typeof dialog.close === 'function' && dialog.open) {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }

  confirmDelete(): void {
    const art = this.artwork();
    if (!art) {
      return;
    }

    this.closeDeleteModal();
    this.artworkService
      .delete(art.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.router.navigate(['/descubrir']),
        // El servicio guarda el error en error(); la vista lo muestra
        error: () => undefined,
      });
  }
}