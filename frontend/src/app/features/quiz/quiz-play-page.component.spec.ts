import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { QuizPlayPageComponent } from './quiz-play-page.component';

const quiz = {
  id: 4, algorithmCode: 'SELECTION_SORT', title: 'Selection', questionCount: 2,
  questions: [
    { id: 11, position: 2, type: 'STABILITY', prompt: 'Stable ?', choices: [{ id: 3, position: 1, label: 'Oui' }, { id: 4, position: 2, label: 'Non' }] },
    { id: 10, position: 1, type: 'COMPLEXITY', prompt: 'Pire cas ?', choices: [{ id: 1, position: 1, label: 'O(n)' }, { id: 2, position: 2, label: 'O(n²)' }] },
  ],
};

describe('QuizPlayPageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [QuizPlayPageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function open(signedIn: boolean) {
    if (signedIn) TestBed.inject(AuthService).user.set({ id: 'u', email: 'a@b.c', username: 'alice', role: 'USER', createdAt: '' });
    const fixture = TestBed.createComponent(QuizPlayPageComponent);
    fixture.componentRef.setInput('id', '4');
    fixture.detectChanges();
    TestBed.tick();
    http.expectOne('/api/quizzes/4').flush(quiz);
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('asks visitors to sign in before playing', async () => {
    const { el } = await open(false);
    expect(el.textContent).toContain('Connectez-vous pour jouer');
    expect(el.querySelector('.choice')).toBeNull();
  });

  it('plays one question at a time in order, submits the answers and shows the correction', async () => {
    const { fixture, el } = await open(true);
    expect(el.querySelector('legend')?.textContent).toContain('Pire cas ?');
    expect(el.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('0');

    (el.querySelectorAll<HTMLInputElement>('.choice input')[1]).click();
    fixture.detectChanges();
    expect(el.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('50');
    [...el.querySelectorAll<HTMLButtonElement>('.nav button')].pop()!.click();
    fixture.detectChanges();
    expect(el.querySelector('legend')?.textContent).toContain('Stable ?');

    (el.querySelectorAll<HTMLInputElement>('.choice input')[0]).click();
    fixture.detectChanges();
    [...el.querySelectorAll<HTMLButtonElement>('.nav button')].pop()!.click();

    const submit = http.expectOne('/api/quizzes/4/attempts');
    expect(submit.request.body).toEqual({ answers: [{ questionId: 10, choiceId: 2 }, { questionId: 11, choiceId: 3 }] });
    submit.flush({
      attemptId: 1, quizId: 4, algorithmCode: 'SELECTION_SORT', score: 1, maxScore: 2, percentage: 50, passed: false, createdAt: '',
      results: [
        { questionId: 10, selectedChoiceId: 2, correctChoiceId: 2, correct: true, explanation: 'Deux boucles imbriquées.' },
        { questionId: 11, selectedChoiceId: 3, correctChoiceId: 4, correct: false, explanation: 'Un échange lointain casse la stabilité.' },
      ],
      progress: { algorithmCode: 'SELECTION_SORT', algorithmName: 'Selection', runsCount: 0, requiredRuns: 3, passingScore: 80, completed: false, completionPercentage: 25 },
    });
    fixture.detectChanges();

    expect(el.querySelector('.score')?.textContent).toContain('1 / 2');
    const items = el.querySelectorAll('.review-item');
    expect(items.length).toBe(2);
    expect(items[1].classList).toContain('wrong');
    expect(items[1].textContent).toContain('Bonne réponse : Non');
    expect(items[1].textContent).toContain('Un échange lointain');
  });
});
