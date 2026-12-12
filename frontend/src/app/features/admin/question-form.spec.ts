import { TestBed } from '@angular/core/testing';
import { NonNullableFormBuilder } from '@angular/forms';
import { choiceForm, questionForm, setCorrect, toQuestionRequest } from './question-form';

describe('question form', () => {
  const fb = () => TestBed.inject(NonNullableFormBuilder);

  it('requires exactly one correct choice among 2 to 6', () => {
    const form = questionForm(fb());
    const choices = form.controls.choices;
    expect(choices.errors).toBeNull(); // new question: first choice correct by default

    choices.at(0).controls.correct.setValue(false);
    choices.updateValueAndValidity();
    expect(choices.errors).toEqual({ exactlyOneCorrect: { count: 0 } });

    choices.at(0).controls.correct.setValue(true);
    choices.at(1).controls.correct.setValue(true);
    choices.updateValueAndValidity();
    expect(choices.errors).toEqual({ exactlyOneCorrect: { count: 2 } });

    setCorrect(form, 1);
    expect(choices.errors).toBeNull();

    choices.removeAt(0);
    expect(choices.errors).toEqual({ choiceCount: true });
    for (let i = 0; i < 6; i++) choices.push(choiceForm(fb(), 'x'));
    expect(choices.errors).toEqual({ choiceCount: true });
  });

  it('builds the request with trimmed texts and positions', () => {
    const form = questionForm(fb(), {
      id: 1, position: 2, type: 'STABILITY', prompt: ' Stable ? ', explanation: 'Car…',
      choices: [{ id: 9, position: 2, label: 'Non', correct: true }, { id: 8, position: 1, label: 'Oui', correct: false }],
    });
    expect(toQuestionRequest(form, 2)).toEqual({
      position: 2, type: 'STABILITY', prompt: 'Stable ?', explanation: 'Car…',
      choices: [{ position: 1, label: 'Oui', correct: false }, { position: 2, label: 'Non', correct: true }],
    });
  });
});
