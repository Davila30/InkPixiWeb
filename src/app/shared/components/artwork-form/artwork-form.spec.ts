import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArtworkForm } from './artwork-form';

/** Simula que el usuario elige un archivo en el selector */
function pickFile(component: ArtworkForm, file: File): void {
  component.onFileSelected({ target: { files: [file], value: '' } } as unknown as Event);
}

describe('ArtworkForm', () => {
  let component: ArtworkForm;
  let fixture: ComponentFixture<ArtworkForm>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArtworkForm],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ArtworkForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should reject a file that is not JPG, PNG or WEBP', () => {
    pickFile(component, new File(['x'], 'animada.gif', { type: 'image/gif' }));

    expect(component.fileError()).toContain('Formato no válido');
    expect(component.selectedFile()).toBeNull();
    expect(component.artworkForm.get('image')?.value).toBeNull();
  });

  it('should reject a file bigger than 5 MB', () => {
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'grande.png', { type: 'image/png' });
    pickFile(component, big);

    expect(component.fileError()).toContain('5 MB');
    expect(component.selectedFile()).toBeNull();
  });

  it('should require the image when creating', () => {
    component.artworkForm.patchValue({
      title: 'Una obra',
      description: 'Descripción suficientemente larga',
      category: 'Escenarios',
    });

    expect(component.artworkForm.invalid).toBe(true);
    expect(component.artworkForm.get('image')?.hasError('required')).toBe(true);
  });

  it('should send the image as a file in a multipart POST and show the success message', () => {
    vi.useFakeTimers();
    const image = new File(['img'], 'obra.png', { type: 'image/png' });
    pickFile(component, image);
    component.artworkForm.patchValue({
      title: '  Una obra  ',
      description: 'Descripción suficientemente larga',
      category: 'Escenarios',
      price: 20,
    });

    component.onSubmit();

    const req = http.expectOne('/api/artworks');
    expect(req.request.method).toBe('POST');
    const body = req.request.body as FormData;
    expect(body.get('title')).toBe('Una obra');
    expect(body.getAll('categories')).toEqual(['Escenarios']);
    expect(body.get('price')).toBe('20');
    expect(body.get('image')).toBe(image);

    req.flush({
      id: 7,
      title: 'Una obra',
      description: 'Descripción suficientemente larga',
      imageUrl: 'https://example.com/7.png',
      price: 20,
      authorId: 1,
      author: 'Ana',
      categories: ['Escenarios'],
      likes: 0,
      uploadedAt: '2026-12-16T10:00:00.000Z',
    });

    expect(component.feedbackMessage()?.type).toBe('success');
    vi.useRealTimers();
  });

  it('should show the message of the API when the request fails', () => {
    pickFile(component, new File(['img'], 'obra.png', { type: 'image/png' }));
    component.artworkForm.patchValue({
      title: 'Una obra',
      description: 'Descripción suficientemente larga',
      category: 'Escenarios',
    });

    component.onSubmit();
    http
      .expectOne('/api/artworks')
      .flush({ status: 502, message: 'No se pudo subir la imagen' }, { status: 502, statusText: 'Bad Gateway' });

    expect(component.isSubmitting()).toBe(false);
    expect(component.feedbackMessage()).toEqual({ type: 'error', text: 'No se pudo subir la imagen' });
  });
});
