import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArtCard } from '../../shared/components/art-card/art-card';
import { Footer } from '../../shared/components/footer/footer';
import { Navbar } from '../../shared/components/navbar/navbar';
import { ArtistProfile } from '../../shared/models/artist-profile';
import { MOCK_ARTIST_PROFILE } from './profile.mock';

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
  protected readonly artist: ArtistProfile = MOCK_ARTIST_PROFILE;
}