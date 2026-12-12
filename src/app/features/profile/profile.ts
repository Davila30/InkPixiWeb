import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ArtCard } from '../../shared/components/art-card/art-card';
import { Footer } from '../../shared/components/footer/footer';
import { Navbar } from '../../shared/components/navbar/navbar';
import { ArtistProfile } from '../../shared/models/artist-profile';
import { ArtistService } from '../../shared/services/artist.service';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-profile',
  imports: [RouterLink, Navbar, ArtCard, Footer],
  templateUrl: './profile.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block min-h-screen',
  },
})
export class Profile {
  private readonly artistService = inject(ArtistService);
  protected readonly auth = inject(AuthService);

  protected readonly artist = signal<ArtistProfile | undefined>(undefined);
  protected readonly loading = this.artistService.loading;
  protected readonly error = this.artistService.error;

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
}
