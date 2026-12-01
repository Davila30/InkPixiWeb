import { routes } from './app.routes';

describe('routes', () => {
  it('should expose the artist profile at /perfil', () => {
    const route = routes.find((r) => r.path === 'perfil');

    expect(route?.loadComponent).toBeDefined();
    expect(route?.title).toBe('Perfil · InkPixi');
  });

  it('should redirect the old /profile url to /perfil', () => {
    const route = routes.find((r) => r.path === 'profile');

    expect(route?.redirectTo).toBe('perfil');
  });
});