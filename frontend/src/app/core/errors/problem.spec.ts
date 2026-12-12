import { HttpErrorResponse } from '@angular/common/http';
import { fieldErrors, problemMessage, toProblem } from './problem';

describe('problem helpers', () => {
  it('keeps the ProblemDetail sent by the server', () => {
    const problem = toProblem(
      new HttpErrorResponse({
        status: 400,
        error: { status: 400, detail: 'The request contains invalid fields', errors: [{ field: 'email', message: 'must be a well-formed email address' }] },
      }),
    );
    expect(problemMessage(problem)).toBe('The request contains invalid fields');
    expect(fieldErrors(problem)).toEqual({ email: 'must be a well-formed email address' });
  });

  it('builds a readable message when the server is unreachable', () => {
    const problem = toProblem(new HttpErrorResponse({ status: 0 }));
    expect(problem.status).toBe(0);
    expect(problemMessage(problem)).toContain('injoignable');
  });
});
