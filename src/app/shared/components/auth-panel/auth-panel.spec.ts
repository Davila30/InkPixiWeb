import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthPanel } from './auth-panel';

describe('AuthPanel', () => {
  let component: AuthPanel;
  let fixture: ComponentFixture<AuthPanel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuthPanel],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(AuthPanel);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display brand and artwork illustration', () => {
    const el = fixture.nativeElement as HTMLElement;
    const logo = el.querySelector('img[alt="InkPixi Logo"]');
    expect(logo?.getAttribute('src')).toBe('/inkPixLogo.png');
    expect(el.textContent).toContain('El hogar de tus ideas');
    const illustration = el.querySelector('img[src="/auth-illustration.png"]');
    expect(illustration).toBeTruthy();
  });
});
