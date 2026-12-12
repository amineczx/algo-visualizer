import { AbstractControl, FormArray, FormControl, FormGroup, NonNullableFormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { AdminQuestion, AdminQuestionRequest, MAX_CHOICES, MIN_CHOICES, QuestionType } from '../../core/models';

export type ChoiceForm = FormGroup<{ label: FormControl<string>; correct: FormControl<boolean> }>;
export type QuestionForm = FormGroup<{
  type: FormControl<QuestionType>;
  prompt: FormControl<string>;
  explanation: FormControl<string>;
  choices: FormArray<ChoiceForm>;
}>;

/** Same rule as the back end: between 2 and 6 choices, exactly one correct. */
export function choicesValidator(control: AbstractControl): ValidationErrors | null {
  const choices = (control as FormArray<ChoiceForm>).controls;
  if (choices.length < MIN_CHOICES || choices.length > MAX_CHOICES) return { choiceCount: true };
  const correct = choices.filter((c) => c.controls.correct.value).length;
  return correct === 1 ? null : { exactlyOneCorrect: { count: correct } };
}

export function choiceForm(fb: NonNullableFormBuilder, label = '', correct = false): ChoiceForm {
  return fb.group({ label: [label, [Validators.required, Validators.maxLength(500), Validators.pattern(/\S/)]], correct: [correct] });
}

export function questionForm(fb: NonNullableFormBuilder, question?: AdminQuestion): QuestionForm {
  const choices = question
    ? [...question.choices].sort((a, b) => a.position - b.position).map((c) => choiceForm(fb, c.label, c.correct))
    : [choiceForm(fb, '', true), choiceForm(fb)];
  return fb.group({
    type: fb.control<QuestionType>(question?.type ?? 'COMPLEXITY'),
    prompt: [question?.prompt ?? '', [Validators.required, Validators.maxLength(2000), Validators.pattern(/\S/)]],
    explanation: [question?.explanation ?? '', [Validators.required, Validators.maxLength(2000), Validators.pattern(/\S/)]],
    choices: fb.array(choices, { validators: choicesValidator }),
  });
}

/** Marks one choice as the correct one (radio behaviour). */
export function setCorrect(form: QuestionForm, index: number): void {
  form.controls.choices.controls.forEach((c, i) => c.controls.correct.setValue(i === index));
  form.controls.choices.updateValueAndValidity();
}

export function toQuestionRequest(form: QuestionForm, position?: number): AdminQuestionRequest {
  const value = form.getRawValue();
  return {
    ...(position ? { position } : {}),
    type: value.type,
    prompt: value.prompt.trim(),
    explanation: value.explanation.trim(),
    choices: value.choices.map((c, i) => ({ position: i + 1, label: c.label.trim(), correct: c.correct })),
  };
}
