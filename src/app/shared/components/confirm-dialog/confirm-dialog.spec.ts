import { Component, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmDialog } from './confirm-dialog';

@Component({
  imports: [ConfirmDialog],
  template: `
    <app-confirm-dialog heading="¿Eliminar publicación?" (confirmed)="confirmed = confirmed + 1" (dismissed)="dismissed = dismissed + 1">
      <p>¿Seguro?</p>
    </app-confirm-dialog>
  `,
})
class Host {
  readonly dialog = viewChild.required(ConfirmDialog);
  confirmed = 0;
  dismissed = 0;
}

describe('ConfirmDialog', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
  });

  const dialog = () => element.querySelector('dialog') as HTMLDialogElement;
  const button = (text: string) =>
    Array.from(element.querySelectorAll('button')).find((b) => b.textContent?.includes(text)) as HTMLButtonElement;

  it('should show the heading and the projected question', () => {
    expect(element.textContent).toContain('¿Eliminar publicación?');
    expect(element.textContent).toContain('¿Seguro?');
  });

  it('should open the dialog from the parent', () => {
    expect(dialog().hasAttribute('open')).toBe(false);
    host.dialog().open();
    expect(dialog().hasAttribute('open')).toBe(true);
  });

  it('should not emit confirmed when the user cancels', () => {
    host.dialog().open();
    button('Cancelar').click();

    expect(host.confirmed).toBe(0);
    expect(dialog().hasAttribute('open')).toBe(false);
  });

  it('should emit confirmed only when the user confirms, and close', () => {
    host.dialog().open();
    button('Confirmar eliminación').click();

    expect(host.confirmed).toBe(1);
    expect(dialog().hasAttribute('open')).toBe(false);
  });
});
