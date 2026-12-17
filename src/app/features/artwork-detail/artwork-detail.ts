import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, EMPTY, map, switchMap, tap } from 'rxjs';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { Footer } from '../../shared/components/footer/footer';
import { Navbar } from '../../shared/components/navbar/navbar';
import { ApiError } from '../../shared/models/api-error';
import { Artwork } from '../../shared/models/artwork';
import { ArtworkService } from '../../shared/services/artwork.service';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-artwork-detail',
  imports: [Navbar, Footer, RouterLink, ConfirmDialog],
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
  private readonly invalidId = signal(false);
  /** Id inválido en la URL o la API respondió 404. */
  readonly notFound = computed(() => this.invalidId() || this.artworkService.error()?.status === 404);
  /** Error distinto de "no encontrada" al cargar la obra (red, servidor...). */
  readonly loadError = computed(() => {
    const error = this.artworkService.error();
    return !this.artwork() && error && error.status !== 404 ? error : null;
  });
  /** true si la obra es del usuario con la sesión iniciada: solo él ve editar y borrar */
  readonly isOwner = computed(() => {
    const art = this.artwork();
    return !!art && this.auth.isOwner(art.authorId);
  });

  readonly deleteError = signal<string | null>(null);
  private readonly confirmDialog = viewChild(ConfirmDialog);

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
  this.router.navigate(['/descubrir']);
}

  /** Abre el modal de confirmación: todavía no se borra nada */
  openDeleteModal(): void {
    this.deleteError.set(null);
    this.confirmDialog()?.open();
  }

  /** Solo se llama cuando el usuario confirma en el modal */
  confirmDelete(): void {
    const art = this.artwork();
    if (!art) {
      return;
    }

    this.artworkService
      .delete(art.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        // Tras borrar se vuelve al perfil, que se carga de nuevo sin la obra
        next: () => this.router.navigate(['/perfil']),
        error: (err: ApiError) => this.deleteError.set(err.message),
      });
  }
}
