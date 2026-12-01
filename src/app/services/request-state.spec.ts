import { Subject, throwError } from 'rxjs';
import { RequestState } from '../shared/services/request-state';

describe('RequestState', () => {
  it('should be loading only while the request is in progress', () => {
    const state = new RequestState();
    const request = new Subject<string>();
    expect(state.loading()).toBe(false);

    const values: string[] = [];
    state.track(request).subscribe((value) => values.push(value));
    expect(state.loading()).toBe(true);

    request.next('ok');
    request.complete();
    expect(values).toEqual(['ok']);
    expect(state.loading()).toBe(false);
    expect(state.error()).toBeNull();
  });

  it('should keep the error and stop loading when the request fails', () => {
    const state = new RequestState();
    state.track(throwError(() => ({ status: 404, message: 'No existe' }))).subscribe({ error: () => undefined });

    expect(state.loading()).toBe(false);
    expect(state.error()).toEqual({ status: 404, message: 'No existe' });
  });

  it('should clear the previous error when a new request starts', () => {
    const state = new RequestState();
    state.track(throwError(() => new Error('boom'))).subscribe({ error: () => undefined });
    expect(state.error()?.status).toBe(500);

    const request = new Subject<void>();
    state.track(request).subscribe();
    expect(state.error()).toBeNull();
  });

  it('should count concurrent requests', () => {
    const state = new RequestState();
    const a = new Subject<void>();
    const b = new Subject<void>();
    state.track(a).subscribe();
    state.track(b).subscribe();

    a.complete();
    expect(state.loading()).toBe(true);
    b.complete();
    expect(state.loading()).toBe(false);
  });
});
