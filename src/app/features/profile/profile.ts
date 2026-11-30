import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArtCard } from '../../shared/components/art-card/art-card';
import { Footer } from '../../shared/components/footer/footer';
import { Navbar } from '../../shared/components/navbar/navbar';
import { Artwork } from '../../shared/models/artwork';
import { MOCK_ARTIST_PROFILE } from './profile.mock';
import { ArtistProfile } from '../../shared/models/artist-profile';

@Component({
  selector: 'app-profile',
  imports: [Navbar, ArtCard, Footer],
  templateUrl: './profile.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block min-h-screen',
  },
})
export class Profile {
  protected readonly artist: ArtistProfile = MOCK_ARTIST_PROFILE;
  protected readonly featuredWorks: Artwork[] = this.artist.portfolio.artworks;
}