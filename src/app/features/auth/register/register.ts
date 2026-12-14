import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthPanel } from '../../../shared/components/auth-panel/auth-panel';
import { Footer } from '../../../shared/components/footer/footer';
import { AuthService } from '../../../services/auth';

const passwordsMatch = (group: AbstractControl): ValidationErrors | null =>
  group.get('password')?.value === group.get('confirmPassword')?.value
    ? null
    : { passwordMismatch: true };

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, AuthPanel, Footer],
  templateUrl: './register.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block min-h-screen',
  },
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group(
    {
      fullName: ['', Validators.maxLength(100)],
      username: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(30),
          Validators.pattern(/^[a-zA-Z0-9_]+$/),
        ],
      ],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  // True si el campo tiene ese error y el usuario ya lo ha tocado o ha escrito algo.
  // Sirve para enseñar el mensaje debajo de cada campo mientras se escribe.
  hasError(field: string, error: string): boolean {
    const control = this.form.get(field);
    if (!control) return false;
    return (control.touched || control.dirty) && control.hasError(error);
  }

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const { username, email, password, confirmPassword } = this.form.getRawValue();
      const hasEmptyFields = [username, email, password, confirmPassword].some((value) => !value.trim());
      this.errorMessage.set(hasEmptyFields ? 'Debe rellenar los campos' : null);
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    // confirmPassword solo se usa para validar; no se envía al backend
    const { confirmPassword, ...data } = this.form.getRawValue();

    this.auth.register(data).subscribe({
      next: () => void this.router.navigate(['/home']),
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(error.error?.message ?? 'No se pudo crear la cuenta');
        this.submitting.set(false);
      },
    });
  }
}