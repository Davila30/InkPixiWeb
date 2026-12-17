import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AuthService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should say nobody owns an artwork when there is no session', () => {
    expect(service.isOwner(1)).toBe(false);
  });

  it('should recognise the owner by comparing the session user id with the author id', () => {
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 4, email: 'a@a.com', username: 'ana', fullName: 'Ana', avatarUrl: null }),
    );

    expect(service.isOwner(4)).toBe(true);
    expect(service.isOwner(5)).toBe(false);
  });
});
