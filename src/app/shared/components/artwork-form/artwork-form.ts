import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth';
import { ApiError } from '../../models/api-error';
import { ArtworkInput } from '../../models/artwork';
import { ArtworkService } from '../../services/artwork.service';
import { CategoryService } from '../../services/category.service';
import { Navbar } from '../navbar/navbar';
import { Footer } from '../footer/footer';

@Component({
  selector: 'app-artwork-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Navbar, Footer],
  templateUrl: './artwork-form.html',
})
export class ArtworkForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly artworkService = inject(ArtworkService);
  private readonly categoryService = inject(CategoryService);
  private readonly auth = inject(AuthService);

  // Estados reactivos con Signals
  isEditMode = signal(false);
  artworkId = signal<number | null>(null);
  isLoadingData = signal(false);
  isSubmitting = signal(false);
  isDragging = signal(false);

  // Gestión del archivo seleccionado
  selectedFile = signal<File | null>(null);
  selectedFileName = signal<string | null>(null);
  fileError = signal<string | null>(null);
  previewUrl = signal<string | null>(null);
  // Imagen que ya tiene la obra en la API (solo en edición)
  private readonly currentImageUrl = signal<string | null>(null);

  feedbackMessage = signal<{ type: 'success' | 'error'; text: string; details?: string[] } | null>(null);
  // true si la obra que se quiere editar es de otro usuario
  isForbidden = signal(false);

  // Categorías que existen en la API (se cargan en ngOnInit)
  availableCategories = signal<string[]>([]);
  categoriesLoading = signal(true);
  categoriesError = signal<string | null>(null);
  readonly maxCategories = 5;

  private readonly allowedMimeTypes = ['image/png', 'image/jpeg', 'image/webp'];
  private readonly maxFileSizeBytes = 5 * 1024 * 1024; // 5 MB

  artworkForm: FormGroup = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    description: ['', [Validators.required, Validators.minLength(15), Validators.maxLength(1000)]],
    // Archivo elegido: obligatorio al crear y opcional al editar (ver ngOnInit)
    image: [null as File | null, [Validators.required]],
    // Entre 1 y 5 categorías (la API admite varias por obra)
    categories: [[] as string[], [Validators.required, Validators.maxLength(this.maxCategories)]],
    price: [null, [Validators.min(0), Validators.max(10000)]],
  });

  ngOnInit(): void {
    this.loadCategories();
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const numericId = Number(idParam);
      if (!Number.isNaN(numericId)) {
        this.isEditMode.set(true);
        this.artworkId.set(numericId);
        // Al editar, si no se elige otra imagen se conserva la actual
        this.artworkForm.get('image')?.clearValidators();
        this.artworkForm.get('image')?.updateValueAndValidity();
        this.loadArtworkData(numericId);
      }
    }
  }

  private loadCategories(): void {
    this.categoryService.getAll().subscribe({
      next: (names) => {
        this.availableCategories.set(names);
        this.categoriesLoading.set(false);
      },
      error: (err: ApiError) => {
        this.categoriesError.set(err?.message || 'No se pudieron cargar las categorías.');
        this.categoriesLoading.set(false);
      },
    });
  }

  private loadArtworkData(id: number): void {
    this.isLoadingData.set(true);
    this.artworkService.getById(id).subscribe({
      next: (artwork) => {
        // Solo el autor puede editar la obra (el backend también lo comprueba y respondería 403)
        if (!this.auth.isOwner(artwork.authorId)) {
          this.isForbidden.set(true);
          this.isLoadingData.set(false);
          return;
        }
        this.artworkForm.patchValue({
          title: artwork.title,
          description: artwork.description,
          categories: artwork.categories ?? [artwork.category],
          price: artwork.price ?? null,
        });
        if (artwork.imageUrl) {
          this.currentImageUrl.set(artwork.imageUrl);
          this.previewUrl.set(artwork.imageUrl);
          this.selectedFileName.set('Imagen actual de la publicación');
        }
        this.isLoadingData.set(false);
      },
      error: (err: ApiError) => {
        this.isLoadingData.set(false);
        this.feedbackMessage.set({
          type: 'error',
          text: err?.message || 'No se pudieron cargar los datos de la obra.',
        });
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.processFile(file);
    }
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);

    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.processFile(file);
    }
  }

  private processFile(file: File): void {
    const imageControl = this.artworkForm.get('image');
    imageControl?.markAsTouched();
    imageControl?.markAsDirty();

    if (!this.allowedMimeTypes.includes(file.type)) {
      this.fileError.set('Formato no válido. Sube una imagen PNG, JPG o WEBP.');
      this.selectedFile.set(null);
      imageControl?.setValue(null);
      return;
    }

    if (file.size > this.maxFileSizeBytes) {
      this.fileError.set('El archivo supera el límite de 5 MB.');
      this.selectedFile.set(null);
      imageControl?.setValue(null);
      return;
    }

    this.fileError.set(null);
    this.selectedFile.set(file);
    this.selectedFileName.set(file.name);
    // El control guarda el archivo: se envía tal cual al backend (multipart), sin convertirlo a texto
    imageControl?.setValue(file);

    // Solo para la vista previa
    const reader = new FileReader();
    reader.onload = () => this.previewUrl.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  removeImage(): void {
    this.selectedFile.set(null);
    this.fileError.set(null);
    // En edición, quitar el archivo nuevo vuelve a la imagen que ya tenía la obra
    const current = this.currentImageUrl();
    this.previewUrl.set(current);
    this.selectedFileName.set(current ? 'Imagen actual de la publicación' : null);
    const imageControl = this.artworkForm.get('image');
    imageControl?.setValue(null);
    imageControl?.markAsTouched();
    imageControl?.markAsDirty();
  }

  toggleCategory(category: string): void {
    const control = this.artworkForm.get('categories');
    if (!control) return;
    const selected: string[] = control.value;
    if (selected.includes(category)) {
      control.setValue(selected.filter((name) => name !== category));
    } else if (selected.length < this.maxCategories) {
      control.setValue([...selected, category]);
    }
    control.markAsTouched();
    control.markAsDirty();
  }

  isCategorySelected(category: string): boolean {
    return (this.artworkForm.get('categories')?.value as string[]).includes(category);
  }

  /** Con 5 categorías elegidas no se pueden marcar más (solo desmarcar) */
  isCategoryDisabled(category: string): boolean {
    const selected = this.artworkForm.get('categories')?.value as string[];
    return selected.length >= this.maxCategories && !selected.includes(category);
  }

  hasError(controlName: string, errorCode?: string): boolean {
    const control = this.artworkForm.get(controlName);
    if (!control) return false;
    const isInteracted = control.touched || control.dirty;
    return errorCode
      ? isInteracted && control.hasError(errorCode)
      : isInteracted && control.invalid;
  }

  onSubmit(): void {
    if (this.artworkForm.invalid || this.fileError()) {
      this.artworkForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.feedbackMessage.set(null);

    const rawValue = this.artworkForm.getRawValue();
    const payload: ArtworkInput = {
      title: rawValue.title.trim(),
      description: rawValue.description.trim(),
      price: rawValue.price !== null && rawValue.price !== '' ? Number(rawValue.price) : null,
      categories: rawValue.categories,
      // Solo hay archivo si se ha elegido uno (en edición, si no, se conserva la imagen actual)
      image: this.selectedFile(),
    };

    const currentId = this.artworkId();
    const request$ =
      this.isEditMode() && currentId !== null
        ? this.artworkService.update(currentId, payload)
        : this.artworkService.create(payload);

    request$.subscribe({
      next: (savedArtwork) => {
        this.isSubmitting.set(false);
        this.feedbackMessage.set({
          type: 'success',
          text: this.isEditMode()
            ? '¡Obra actualizada correctamente! Redirigiendo...'
            : '¡Obra publicada en tu portfolio! Redirigiendo...',
        });

        setTimeout(() => {
          this.router.navigate(['/obra', savedArtwork.id]);
        }, 1200);
      },
      error: (err: ApiError) => {
        this.isSubmitting.set(false);
        this.feedbackMessage.set({
          type: 'error',
          text: err?.message || 'Ocurrió un error al guardar la obra. Inténtalo de nuevo.',
          details: err?.details,
        });
      },
    });
  }
}