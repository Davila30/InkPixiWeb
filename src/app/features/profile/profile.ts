import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ArtCard } from '../../shared/components/art-card/art-card';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { Footer } from '../../shared/components/footer/footer';
import { Navbar } from '../../shared/components/navbar/navbar';
import { ApiError } from '../../shared/models/api-error';
import { ArtistProfile } from '../../shared/models/artist-profile';
import { Artwork } from '../../shared/models/artwork';
import { ArtistService } from '../../shared/services/artist.service';
import { ArtworkService } from '../../shared/services/artwork.service';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-profile',
  imports: [RouterLink, Navbar, ArtCard, ConfirmDialog, Footer],
  templateUrl: './profile.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block min-h-screen',
  },
})
export class Profile {
  private readonly artistService = inject(ArtistService);
  private readonly artworkService = inject(ArtworkService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthService);

  protected readonly artist = signal<ArtistProfile | undefined>(undefined);
  protected readonly loading = this.artistService.loading;
  protected readonly error = this.artistService.error;

  /** Obra que el usuario quiere borrar y todavía no ha confirmado */
  protected readonly pendingDelete = signal<Artwork | null>(null);
  protected readonly deleteError = signal<string | null>(null);
  private readonly confirmDialog = viewChild(ConfirmDialog);

  constructor() {
    this.artistService
      .getProfile()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (profile) => this.artist.set(profile),
        // El servicio guarda el error en error(); la vista lo muestra
        error: () => undefined,
      });
  }

  /** 1.º paso: se guarda la obra y se abre el modal. No se borra nada todavía. */
  protected askDelete(work: Artwork): void {
    this.deleteError.set(null);
    this.pendingDelete.set(work);
    this.confirmDialog()?.open();
  }

  /** El modal se ha cerrado (cancelar o Esc): no se borra nada */
  protected cancelDelete(): void {
    this.pendingDelete.set(null);
  }

  /** 2.º paso: solo si el usuario confirma en el modal se llama a DELETE */
  protected confirmDelete(): void {
    const work = this.pendingDelete();
    if (!work) {
      return;
    }
    this.pendingDelete.set(null);

    this.artworkService
      .delete(work.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        // La obra desaparece de la lista sin volver a pedir el perfil
        next: () => this.removeFromProfile(work.id),
        error: (err: ApiError) => this.deleteError.set(err.message),
      });
  }

  private removeFromProfile(artworkId: number): void {
    this.artist.update((profile) =>
      profile
        ? {
            ...profile,
            portfolio: {
              ...profile.portfolio,
              artworks: profile.portfolio.artworks.filter((work) => work.id !== artworkId),
            },
          }
        : profile,
    );
  }
}
