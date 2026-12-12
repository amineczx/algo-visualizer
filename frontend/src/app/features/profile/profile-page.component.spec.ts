import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmService } from '../../shared/components/confirm.service';
import { ProfilePageComponent } from './profile-page.component';

describe('ProfilePageComponent', () => {
  let http: HttpTestingController;
  let confirm: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    confirm = vi.fn(() => of(true));
    TestBed.configureTestingModule({
      imports: [ProfilePageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: ConfirmService, useValue: { confirm } }],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).user.set({ id: 'u', email: 'alice@b.co', username: 'alice', role: 'USER', createdAt: '' });
  });

  function create() {
    const fixture = TestBed.createComponent(ProfilePageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const type = (id: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(`#${id}`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    return { fixture, el, type };
  }

  it('shows a taken username under the field', () => {
    const { fixture, el, type } = create();
    type('profile-username', 'bob');
    el.querySelectorAll('form')[0].dispatchEvent(new Event('submit'));
    http.expectOne('/api/users/me').flush({ status: 409, detail: 'This username is already taken' }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(el.querySelector('#profile-username-error')?.textContent).toContain("Ce nom d'utilisateur est déjà pris.");
  });

  it('checks the confirmation, then signs in again after a password change (refresh tokens are revoked)', () => {
    const { fixture, el, type } = create();
    type('current-password', 'oldpass1');
    type('new-password', 'newpass12');
    type('confirm-password', 'newpass13');
    el.querySelectorAll('form')[1].dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(el.querySelector('#confirm-password-error')?.textContent).toContain('ne correspondent pas');
    http.expectNone('/api/users/me/password');

    type('confirm-password', 'newpass12');
    el.querySelectorAll('form')[1].dispatchEvent(new Event('submit'));
    http.expectOne('/api/users/me/password').flush(null, { status: 204, statusText: 'No Content' });
    expect(http.expectOne('/api/auth/login').request.body).toEqual({ email: 'alice@b.co', password: 'newpass12' });
  });

  it('deletes the account only after typing the username and confirming', () => {
    const { el, type } = create();
    const button = el.querySelector<HTMLButtonElement>('.danger .btn-danger')!;
    type('delete-confirm', 'alic');
    expect(button.disabled).toBe(true);
    type('delete-confirm', 'alice');
    expect(button.disabled).toBe(false);
    button.click();
    expect(confirm).toHaveBeenCalledOnce();
    expect(http.expectOne('/api/users/me').request.method).toBe('DELETE');
  });
});
