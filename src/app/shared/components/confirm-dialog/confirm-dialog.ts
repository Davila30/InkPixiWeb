import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core';

/**
 * Diálogo modal de confirmación (para acciones que no se pueden deshacer, como borrar una obra).
 * El padre lo abre con open(); `confirmed` solo se emite si el usuario pulsa el botón de confirmar.
 * El texto de la pregunta se pasa como contenido: <app-confirm-dialog>...</app-confirm-dialog>.
 */
@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  readonly heading = input.required<string>();
  readonly confirmLabel = input('Confirmar eliminación');

  /** El usuario ha pulsado el botón de confirmar */
  readonly confirmed = output<void>();
  /** El diálogo se ha cerrado (cancelar, tecla Esc o después de confirmar) */
  readonly dismissed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    const dialog = this.dialog().nativeElement;
    if (typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  close(): void {
    const dialog = this.dialog().nativeElement;
    if (typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  protected confirm(): void {
    this.confirmed.emit();
    this.close();
  }
}
