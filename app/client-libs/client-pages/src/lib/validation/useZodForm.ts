import { computed, reactive, ref, toValue } from 'vue';

import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue';
import type { ZodType } from 'zod';

export interface ZodFormValidation {
  errors: ComputedRef<Record<string, string>>;
  visibleErrors: ComputedRef<Record<string, string>>;
  submitted: Ref<boolean>;
  touch: (field: string) => void;
  touchAll: () => void;
  validate: () => boolean;
  reset: () => void;
}

/**
 * Минимальная обвязка над zod для форм, где не нужен полный vee-validate.
 * Ошибки пересчитываются на каждом изменении формы, но показываются только
 * после касания поля или попытки отправки.
 */
export function useZodForm(
  form: Record<string, unknown>,
  schema: MaybeRefOrGetter<ZodType<unknown>>,
): ZodFormValidation {
  const touched = reactive<Record<string, boolean>>({});
  const submitted = ref(false);

  const errors = computed<Record<string, string>>(() => {
    const result = toValue(schema).safeParse(form);

    if (result.success) {
      return {};
    }

    const map: Record<string, string> = {};

    for (const issue of result.error.issues) {
      const field = String(issue.path[0] ?? '');

      if (field && !map[field]) {
        map[field] = issue.message;
      }
    }

    return map;
  });

  const visibleErrors = computed<Record<string, string>>(() => {
    const visible: Record<string, string> = {};

    for (const [field, message] of Object.entries(errors.value)) {
      if (submitted.value || touched[field]) {
        visible[field] = message;
      }
    }

    return visible;
  });

  function touch(field: string): void {
    touched[field] = true;
  }

  function touchAll(): void {
    Object.keys(form).forEach((field) => {
      touched[field] = true;
    });
  }

  function validate(): boolean {
    submitted.value = true;
    touchAll();

    return Object.keys(errors.value).length === 0;
  }

  function reset(): void {
    submitted.value = false;
    Object.keys(touched).forEach((field) => {
      delete touched[field];
    });
  }

  return { errors, visibleErrors, submitted, touch, touchAll, validate, reset };
}
