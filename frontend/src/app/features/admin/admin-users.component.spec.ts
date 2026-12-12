import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmService } from '../../shared/components/confirm.service';
import { AdminUsersComponent } from './admin-users.component';

const page = {
  page: 0, size: 20, totalElements: 2, totalPages: 1,
  content: [
    { id: 'a1', email: 'admin@x.y', username: 'admin', role: 'ADMIN', enabled: true, createdAt: '2026-01-01T00:00:00Z' },
    { id: 'u2', email: 'bob@x.y', username: 'bob', role: 'USER', enabled: true, createdAt: '2026-01-02T00:00:00Z' },
  ],
};

describe('AdminUsersComponent', () => {
  it('lists users, protects the current admin and disables an account after confirmation', async () => {
    TestBed.configureTestingModule({
      imports: [AdminUsersComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: ConfirmService, useValue: { confirm: () => of(true) } }],
    });
    TestBed.inject(AuthService).user.set({ id: 'a1', email: 'admin@x.y', username: 'admin', role: 'ADMIN', createdAt: '' });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AdminUsersComponent);
    fixture.detectChanges();
    TestBed.tick();
    http.expectOne((r) => r.url === '/api/admin/users').flush(page);
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const rows = el.querySelectorAll('tbody tr');
    expect(rows[0].querySelector('button')).toBeNull(); // no button on one's own account
    rows[1].querySelector('button')!.click();

    const patch = http.expectOne('/api/admin/users/u2/enabled');
    expect(patch.request.body).toEqual({ enabled: false });
    patch.flush({ ...page.content[1], enabled: false });
    fixture.detectChanges();
    expect(el.querySelectorAll('tbody tr')[1].textContent).toContain('Désactivé');
  });
});
