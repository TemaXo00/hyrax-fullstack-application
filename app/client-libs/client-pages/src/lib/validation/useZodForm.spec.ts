import { describe, expect, it } from 'vitest';
import { reactive } from 'vue';
import { z } from 'zod';

import { useZodForm } from './useZodForm';

const schema = z.object({
  name: z.string().trim().min(3, 'Минимум 3 символа'),
  age: z.coerce.number().int().min(1, 'Минимум 1'),
});

describe('useZodForm', () => {
  it('computes errors and reveals them after touching a field', () => {
    const form = reactive({ name: 'ab', age: 0 });
    const validation = useZodForm(form, schema);

    expect(validation.errors.value).toEqual({
      name: 'Минимум 3 символа',
      age: 'Минимум 1',
    });
    expect(validation.visibleErrors.value).toEqual({});

    validation.touch('name');

    expect(validation.visibleErrors.value).toEqual({
      name: 'Минимум 3 символа',
    });
  });

  it('shows every error after an unsuccessful submit', () => {
    const form = reactive({ name: '', age: 0 });
    const validation = useZodForm(form, schema);

    expect(validation.validate()).toBe(false);
    expect(validation.submitted.value).toBe(true);
    expect(validation.visibleErrors.value).toEqual({
      name: 'Минимум 3 символа',
      age: 'Минимум 1',
    });
  });

  it('passes validation for a valid form and resets state', () => {
    const form = reactive({ name: 'Авава', age: 2 });
    const validation = useZodForm(form, schema);

    expect(validation.validate()).toBe(true);
    expect(validation.errors.value).toEqual({});

    form.name = 'x';
    validation.touch('name');
    validation.validate();

    expect(validation.submitted.value).toBe(true);
    expect(validation.visibleErrors.value).toEqual({
      name: 'Минимум 3 символа',
    });

    validation.reset();

    expect(validation.submitted.value).toBe(false);
    expect(validation.visibleErrors.value).toEqual({});
  });

  it('supports a reactive schema source', () => {
    const form = reactive({ name: 'ok', age: 1 });
    const strict = z.object({
      name: z.string().min(3, 'Слишком коротко'),
      age: z.number().min(1),
    });
    const validation = useZodForm(form, () => strict);

    expect(validation.errors.value).toEqual({ name: 'Слишком коротко' });

    validation.touchAll();

    expect(validation.visibleErrors.value).toEqual({
      name: 'Слишком коротко',
    });
  });
});
