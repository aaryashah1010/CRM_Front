import { AbstractControl, FormArray, FormGroup, ValidationErrors } from '@angular/forms';

export type FieldLabelMap = Record<string, string>;

const firstErrorMessage = (label: string, errors: ValidationErrors): string => {
  if (errors['required']) return `${label} is required.`;
  if (errors['email']) return `${label} must be a valid email address.`;
  if (errors['minlength']) return `${label} must be at least ${errors['minlength'].requiredLength} characters.`;
  if (errors['maxlength']) return `${label} must be at most ${errors['maxlength'].requiredLength} characters.`;
  if (errors['min']) return `${label} must be at least ${errors['min'].min}.`;
  if (errors['max']) return `${label} must be at most ${errors['max'].max}.`;
  if (errors['pattern']) return `${label} has an invalid format.`;
  return `${label} is invalid.`;
};

const findInvalidControl = (
  control: AbstractControl,
  labels: FieldLabelMap,
  path = ''
): string | null => {
  if (control instanceof FormArray) {
    for (let index = 0; index < control.controls.length; index += 1) {
      const childPath = path ? `${path}.${index}` : String(index);
      const message = findInvalidControl(control.controls[index], labels, childPath);
      if (message) return message;
    }
    return null;
  }

  if (control instanceof FormGroup) {
    for (const [name, child] of Object.entries(control.controls)) {
      const childPath = path ? `${path}.${name}` : name;
      const message = findInvalidControl(child, labels, childPath);
      if (message) return message;
    }
    return null;
  }

  if (!control.invalid || !control.errors) return null;
  const label = labels[path] || path;
  return firstErrorMessage(label, control.errors);
};

export const formValidationMessage = (
  form: FormGroup,
  labels: FieldLabelMap,
  fallback = 'Please fix the highlighted fields before saving.'
): string => findInvalidControl(form, labels) || fallback;
