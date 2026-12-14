import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { CategoryService } from './category.service';

describe('CategoryService', () => {
  let service: CategoryService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CategoryService);
    http = TestBed.inject(HttpTestingController);
  });

  it('should return the names of the categories', async () => {
    const promise = firstValueFrom(service.getAll());
    http.expectOne('/api/categories').flush([
      { id: 7, name: 'Boceto' },
      { id: 12, name: 'Retrato' },
    ]);

    expect(await promise).toEqual(['Boceto', 'Retrato']);
    http.verify();
  });
});
