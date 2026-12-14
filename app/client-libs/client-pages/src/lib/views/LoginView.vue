<script setup lang="ts">
import { useAuthStore } from '@org/api-client';
import { AppButton } from '@org/client-ui';
import { toTypedSchema } from '@vee-validate/zod';
import { useForm } from 'vee-validate';
import { computed, onMounted } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { z } from 'zod';

import AuthLayout from '../layouts/AuthLayout.vue';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const schema = toTypedSchema(
  z.object({
    nickname: z
      .string()
      .trim()
      .min(3, 'Никнейм должен быть не короче 3 символов.')
      .max(70, 'Никнейм должен быть не длиннее 70 символов.'),
    password: z.string().min(1, 'Введите пароль.'),
  }),
);

const { errors, defineField, handleSubmit, isSubmitting } = useForm({
  validationSchema: schema,
  initialValues: { nickname: '', password: '' },
});

const [nickname, nicknameAttrs] = defineField('nickname');
const [password, passwordAttrs] = defineField('password');

const redirectTarget = computed(() =>
  typeof route.query.redirect === 'string' ? route.query.redirect : '/',
);

onMounted(() => auth.clearError());

const submit = handleSubmit(async (values) => {
  try {
    await auth.login({
      nickname: values.nickname.trim(),
      password: values.password,
    });
    await router.push(redirectTarget.value);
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
    title="С возвращением"
    subtitle="Войдите, чтобы проведать питомца."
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
          autocomplete="current-password"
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
        Войти
      </AppButton>
    </form>

    <p class="mt-5 text-center text-xs text-muted">
      Нет аккаунта?
      <RouterLink
        to="/register"
        class="font-bold text-moss-dark hover:underline"
      >
        Зарегистрироваться
      </RouterLink>
    </p>
  </AuthLayout>
</template>
