<script setup lang="ts">
import { useAuthStore } from '@org/api-client';
import { AppButton } from '@org/client-ui';
import { toTypedSchema } from '@vee-validate/zod';
import { useForm } from 'vee-validate';
import { onMounted } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { z } from 'zod';

import AuthLayout from '../layouts/AuthLayout.vue';

const auth = useAuthStore();
const router = useRouter();

const passwordSchema = z
  .string()
  .min(8, 'Пароль должен быть не короче 8 символов.')
  .regex(/[a-z]/, 'Пароль должен содержать строчную букву.')
  .regex(/[A-Z]/, 'Пароль должен содержать заглавную букву.')
  .regex(/\d/, 'Пароль должен содержать цифру.');

const schema = toTypedSchema(
  z
    .object({
      nickname: z
        .string()
        .trim()
        .min(3, 'Никнейм должен быть не короче 3 символов.')
        .max(70, 'Никнейм должен быть не длиннее 70 символов.'),
      password: passwordSchema,
      passwordConfirmation: z.string().min(1, 'Повторите пароль.'),
    })
    .refine((values) => values.password === values.passwordConfirmation, {
      path: ['passwordConfirmation'],
      message: 'Пароли не совпадают.',
    }),
);

const { errors, defineField, handleSubmit, isSubmitting } = useForm({
  validationSchema: schema,
  initialValues: {
    nickname: '',
    password: '',
    passwordConfirmation: '',
  },
});

const [nickname, nicknameAttrs] = defineField('nickname');
const [password, passwordAttrs] = defineField('password');
const [passwordConfirmation, passwordConfirmationAttrs] = defineField(
  'passwordConfirmation',
);

onMounted(() => auth.clearError());

const submit = handleSubmit(async (values) => {
  try {
    await auth.register({
      nickname: values.nickname.trim(),
      password: values.password,
      passwordConfirmation: values.passwordConfirmation,
    });
    await router.push('/');
  } catch {
    // Текст ошибки уже сохранён в auth.error.
  }
});

function inputClass(hasError: string | undefined): string {
  return hasError ? 'field-input border-clay focus:border-clay' : 'field-input';
}
</script>

<template>
  <AuthLayout
    title="Новый питомец"
    subtitle="Создайте аккаунт — и познакомьтесь с даманом."
  >
    <form class="space-y-4" novalidate @submit="submit">
      <label class="block">
        <span class="field-label">Никнейм</span>
        <input
          v-model="nickname"
          v-bind="nicknameAttrs"
          type="text"
          autocomplete="username"
          maxlength="70"
          class="mt-1.5"
          :class="inputClass(errors.nickname)"
          placeholder="joe_doe"
        />
        <span
          v-if="errors.nickname"
          class="mt-1 block text-[11px] font-medium text-danger-ink"
        >
          {{ errors.nickname }}
        </span>
      </label>

      <label class="block">
        <span class="field-label">Пароль</span>
        <input
          v-model="password"
          v-bind="passwordAttrs"
          type="password"
          autocomplete="new-password"
          class="mt-1.5"
          :class="inputClass(errors.password)"
          placeholder="••••••••"
        />
        <span
          v-if="errors.password"
          class="mt-1 block text-[11px] font-medium text-danger-ink"
        >
          {{ errors.password }}
        </span>
        <span
          v-else
          class="mt-1.5 block text-[11px] leading-relaxed text-muted"
        >
          Минимум 8 символов, строчная и заглавная буквы, цифра.
        </span>
      </label>

      <label class="block">
        <span class="field-label">Повторите пароль</span>
        <input
          v-model="passwordConfirmation"
          v-bind="passwordConfirmationAttrs"
          type="password"
          autocomplete="new-password"
          class="mt-1.5"
          :class="inputClass(errors.passwordConfirmation)"
          placeholder="••••••••"
        />
        <span
          v-if="errors.passwordConfirmation"
          class="mt-1 block text-[11px] font-medium text-danger-ink"
        >
          {{ errors.passwordConfirmation }}
        </span>
      </label>

      <p
        v-if="auth.error"
        class="rounded-2xl border border-clay/30 bg-danger px-3.5 py-2.5 text-xs font-medium text-danger-ink"
      >
        {{ auth.error }}
      </p>

      <AppButton
        type="submit"
        block
        size="lg"
        :loading="auth.loading || isSubmitting"
      >
        Создать аккаунт
      </AppButton>
    </form>

    <p class="mt-5 text-center text-xs text-muted">
      Уже есть аккаунт?
      <RouterLink to="/login" class="font-bold text-moss-dark hover:underline">
        Войти
      </RouterLink>
    </p>
  </AuthLayout>
</template>
