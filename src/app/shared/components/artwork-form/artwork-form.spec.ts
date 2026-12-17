import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ArtworkForm } from './artwork-form';

const CATEGORIES = [
  { id: 1, name: 'Boceto' },
  { id: 2, name: 'Escenarios' },
  { id: 3, name: 'Personajes' },
  { id: 4, name: 'Retrato' },
  { id: 5, name: 'Criaturas' },
  { id: 6, name: 'Arquitectura' },
];

const ARTWORK_DTO = {
  id: 7,
  title: 'Una obra',
  description: 'Descripción suficientemente larga',
  imageUrl: 'https://example.com/7.png',
  price: 20,
  authorId: 1,
  author: 'Ana',
  categories: ['Boceto', 'Retrato'],
  likes: 0,
  uploadedAt: '2026-12-16T10:00:00.000Z',
};

/** Simula que el usuario elige un archivo en el selector */
function pickFile(component: ArtworkForm, file: File): void {
  component.onFileSelected({ target: { files: [file], value: '' } } as unknown as Event);
}

describe('ArtworkForm', () => {
  let component: ArtworkForm;
  let fixture: ComponentFixture<ArtworkForm>;
  let http: HttpTestingController;

  /** Crea el formulario (id = modo edición) y responde a la petición de categorías */
  async function setup(id?: string): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [ArtworkForm],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } },
        },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ArtworkForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne('/api/categories').flush(CATEGORIES);
    fixture.detectChanges();
  }

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('should create and load the categories from the API', async () => {
    await setup();

    expect(component).toBeTruthy();
    expect(component.availableCategories()).toEqual(CATEGORIES.map((c) => c.name));
    expect(component.categoriesLoading()).toBe(false);
  });

  it('should show an error when the categories cannot be loaded', async () => {
    await TestBed.configureTestingModule({
      imports: [ArtworkForm],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ArtworkForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne('/api/categories').flush({ message: 'Fallo' }, { status: 500, statusText: 'Server Error' });

    expect(component.categoriesError()).toBe('Fallo');
  });

  it('should reject a file that is not JPG, PNG or WEBP', async () => {
    await setup();
    pickFile(component, new File(['x'], 'animada.gif', { type: 'image/gif' }));

    expect(component.fileError()).toContain('Formato no válido');
    expect(component.selectedFile()).toBeNull();
    expect(component.artworkForm.get('image')?.value).toBeNull();
  });

  it('should reject a file bigger than 5 MB', async () => {
    await setup();
    pickFile(component, new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'grande.png', { type: 'image/png' }));

    expect(component.fileError()).toContain('5 MB');
    expect(component.selectedFile()).toBeNull();
  });

  it('should require the image and one category when creating', async () => {
    await setup();
    component.artworkForm.patchValue({ title: 'Una obra', description: 'Descripción suficientemente larga' });

    expect(component.artworkForm.invalid).toBe(true);
    expect(component.artworkForm.get('image')?.hasError('required')).toBe(true);
    expect(component.artworkForm.get('categories')?.hasError('required')).toBe(true);
  });

  it('should let the user pick several categories but not more than 5', async () => {
    await setup();
    component.availableCategories().slice(0, 5).forEach((name) => component.toggleCategory(name));

    expect(component.artworkForm.get('categories')?.value.length).toBe(5);
    expect(component.isCategoryDisabled('Arquitectura')).toBe(true);

    component.toggleCategory('Arquitectura');
    expect(component.artworkForm.get('categories')?.value.length).toBe(5);

    component.toggleCategory('Boceto');
    expect(component.artworkForm.get('categories')?.value.length).toBe(4);
    expect(component.isCategoryDisabled('Arquitectura')).toBe(false);
  });

  it('should send the image and all the categories in a multipart POST and show the success message', async () => {
    await setup();
    vi.useFakeTimers();
    const image = new File(['img'], 'obra.png', { type: 'image/png' });
    pickFile(component, image);
    component.toggleCategory('Boceto');
    component.toggleCategory('Retrato');
    component.artworkForm.patchValue({
      title: '  Una obra  ',
      description: 'Descripción suficientemente larga',
      price: 20,
    });

    component.onSubmit();

    const req = http.expectOne('/api/artworks');
    expect(req.request.method).toBe('POST');
    const body = req.request.body as FormData;
    expect(body.get('title')).toBe('Una obra');
    expect(body.getAll('categories')).toEqual(['Boceto', 'Retrato']);
    expect(body.get('price')).toBe('20');
    expect(body.get('image')).toBe(image);

    req.flush(ARTWORK_DTO, { status: 201, statusText: 'Created' });

    expect(component.feedbackMessage()?.type).toBe('success');
    vi.useRealTimers();
  });

  it('should show the message and the details of the API when the request fails', async () => {
    await setup();
    pickFile(component, new File(['img'], 'obra.png', { type: 'image/png' }));
    component.toggleCategory('Boceto');
    component.artworkForm.patchValue({ title: 'Una obra', description: 'Descripción suficientemente larga' });

    component.onSubmit();
    http.expectOne('/api/artworks').flush(
      { status: 400, message: 'Datos no válidos', errors: [{ field: 'price', message: 'El precio es demasiado alto' }] },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(component.isSubmitting()).toBe(false);
    expect(component.feedbackMessage()).toEqual({
      type: 'error',
      text: 'Datos no válidos',
      details: ['El precio es demasiado alto'],
    });
  });

  describe('edit mode', () => {
    it('should preload the artwork with all its categories and make the image optional', async () => {
      localStorage.setItem('user', JSON.stringify({ id: 1, email: 'a@a.com', username: 'ana', fullName: 'Ana', avatarUrl: null }));
      await setup('7');
      http.expectOne('/api/artworks/7').flush(ARTWORK_DTO);

      expect(component.isEditMode()).toBe(true);
      expect(component.artworkForm.get('categories')?.value).toEqual(['Boceto', 'Retrato']);
      expect(component.artworkForm.get('image')?.hasError('required')).toBe(false);
      expect(component.previewUrl()).toBe('https://example.com/7.png');
    });

    it('should send a PUT without image when the image is not changed', async () => {
      localStorage.setItem('user', JSON.stringify({ id: 1, email: 'a@a.com', username: 'ana', fullName: 'Ana', avatarUrl: null }));
      await setup('7');
      http.expectOne('/api/artworks/7').flush(ARTWORK_DTO);
      vi.useFakeTimers();

      component.artworkForm.patchValue({ title: 'Título nuevo' });
      component.onSubmit();

      const req = http.expectOne('/api/artworks/7');
      expect(req.request.method).toBe('PUT');
      const body = req.request.body as FormData;
      expect(body.get('title')).toBe('Título nuevo');
      expect(body.getAll('categories')).toEqual(['Boceto', 'Retrato']);
      expect(body.has('image')).toBe(false);
      req.flush({ ...ARTWORK_DTO, title: 'Título nuevo' });
      vi.useRealTimers();
    });

    it('should not let another user edit the artwork', async () => {
      localStorage.setItem('user', JSON.stringify({ id: 99, email: 'b@b.com', username: 'bea', fullName: 'Bea', avatarUrl: null }));
      await setup('7');
      http.expectOne('/api/artworks/7').flush(ARTWORK_DTO);
      fixture.detectChanges();

      expect(component.isForbidden()).toBe(true);
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Solo el autor puede editar esta obra');
      expect(fixture.nativeElement.querySelector('form')).toBeNull();
    });
  });
});
