import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RegisterPageComponent } from './register-page.component';

describe('RegisterPageComponent', () => {
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RegisterPageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  function create() {
    const fixture = TestBed.createComponent(RegisterPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const type = (id: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(`#${id}`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    const submit = () => {
      el.querySelector('form')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    };
    return { fixture, el, type, submit };
  }

  it('applies the back-end rules before sending anything', () => {
    const { el, type, submit } = create();
    type('register-email', 'not-an-email');
    type('register-username', 'a!');
    type('register-password', 'longpassword');
    submit();
    const errors = [...el.querySelectorAll('.error')].map((e) => e.textContent?.trim());
    expect(errors).toEqual(['Adresse e-mail invalide.', '3 à 30 caractères : lettres, chiffres ou _.', 'Doit contenir au moins un chiffre.']);
    backend.expectNone('/api/auth/register');
  });

  it('shows the server errors under the right fields', () => {
    const { el, type, submit, fixture } = create();
    type('register-email', 'a@b.co');
    type('register-username', 'alice');
    type('register-password', 'password1');
    submit();
    backend.expectOne('/api/auth/register').flush(
      { status: 409, title: 'Conflict', detail: 'This username is already taken' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();
    expect(el.querySelector('#register-username-error')?.textContent).toContain("Ce nom d'utilisateur est déjà pris.");
    submit();
    backend.expectNone('/api/auth/register'); // blocked until the field is edited

    type('register-username', 'alice2');
    submit();
    backend.expectOne('/api/auth/register').flush(
      { status: 400, title: 'Bad Request', detail: 'The request contains invalid fields', errors: [{ field: 'email', message: 'must be a well-formed email address' }] },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();
    expect(el.querySelector('#register-email-error')?.textContent).toContain('Adresse e-mail invalide.');
  });

  it('signs in and goes back to the asked page', async () => {
    const { fixture, type, submit } = create();
    fixture.componentRef.setInput('returnUrl', '/history');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    type('register-email', 'a@b.co');
    type('register-username', 'alice');
    type('register-password', 'password1');
    submit();
    backend.expectOne('/api/auth/register').flush({ id: 'u', email: 'a@b.co', username: 'alice', role: 'USER', createdAt: '' }, { status: 201, statusText: 'Created' });
    // registering returns the user without tokens: the page then signs in with the same credentials
    const login = backend.expectOne('/api/auth/login');
    expect(login.request.body).toEqual({ email: 'a@b.co', password: 'password1' });
    login.flush({ accessToken: 'a', refreshToken: 'r', tokenType: 'Bearer', expiresIn: 900 });
    backend.expectOne('/api/auth/me').flush({ id: 'u', email: 'a@b.co', username: 'alice', role: 'USER', createdAt: '' });
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledWith('/history');
  });
});
