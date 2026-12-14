<script setup lang="ts">
import { createFeedback, getApiErrorMessage } from '@org/api-client';
import { AppButton, AppCard, AppIcon, PageTitle } from '@org/client-ui';
import { FEEDBACK_CATEGORIES, FEEDBACK_CATEGORY_LABELS } from '@org/types';
import { reactive, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { z } from 'zod';

import { useZodForm } from '../validation/useZodForm';

import type { FeedbackView } from '@org/api-client';
import type { FeedbackCategory } from '@org/types';

const MESSAGE_MIN = 10;
const MESSAGE_MAX = 2000;

const schema = z.object({
  category: z.enum(FEEDBACK_CATEGORIES),
  message: z
    .string()
    .trim()
    .min(MESSAGE_MIN, `Опишите обращение минимум на ${MESSAGE_MIN} символов.`)
    .max(MESSAGE_MAX, `Не больше ${MESSAGE_MAX} символов.`),
});

const form = reactive<{ category: FeedbackCategory; message: string }>({
  category: 'IDEA',
  message: '',
});

const { visibleErrors, touch, validate, reset } = useZodForm(form, schema);

const submitting = ref(false);
const serverError = ref<string | null>(null);
const sent = ref<FeedbackView | null>(null);

const categories = FEEDBACK_CATEGORIES.map((value) => ({
  value,
  label: FEEDBACK_CATEGORY_LABELS[value],
}));

async function submit(): Promise<void> {
  serverError.value = null;

  if (!validate()) {
    return;
  }

  submitting.value = true;

  try {
    sent.value = await createFeedback({
      category: form.category,
      message: form.message.trim(),
    });
    form.message = '';
    reset();
  } catch (error) {
    serverError.value = getApiErrorMessage(error);
  } finally {
    submitting.value = false;
  }
}

function writeAgain(): void {
  sent.value = null;
}
</script>

<template>
  <div class="mx-auto max-w-2xl">
    <PageTitle
      title="Обратная связь"
      subtitle="Расскажите об ошибке или предложите идею — мы всё читаем."
    />

    <AppCard v-if="sent" class="text-center">
      <span
        class="mx-auto grid size-14 place-items-center rounded-full bg-moss/15 text-moss-dark"
      >
        <AppIcon name="check" :size="26" />
      </span>
      <h2 class="mt-3 text-lg font-extrabold text-ink">Спасибо!</h2>
      <p class="mt-1 text-sm text-muted">
        Обращение отправлено. Статус:
        <span class="font-semibold text-ink">{{ sent.statusLabel }}</span
        >.
      </p>
      <div class="mt-4 flex justify-center gap-2">
        <AppButton variant="soft" @click="writeAgain"> Написать ещё </AppButton>
        <RouterLink to="/">
          <AppButton>Вернуться в игру</AppButton>
        </RouterLink>
      </div>
    </AppCard>

    <AppCard v-else>
      <form class="space-y-4" novalidate @submit.prevent="submit">
        <div>
          <span class="field-label">Тема</span>
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              v-for="category in categories"
              :key="category.value"
              type="button"
              class="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
              :class="
                form.category === category.value
                  ? 'border-ink/25 bg-cream text-ink'
                  : 'border-ink/15 text-muted hover:bg-cream/60'
              "
              @click="form.category = category.value"
            >
              {{ category.label }}
            </button>
          </div>
          <p
            v-if="visibleErrors.category"
            class="mt-1.5 text-[11px] font-medium text-danger-ink"
          >
            {{ visibleErrors.category }}
          </p>
        </div>

        <label class="block">
          <span class="field-label">Сообщение</span>
          <textarea
            v-model="form.message"
            rows="6"
            :maxlength="MESSAGE_MAX"
            class="field-input mt-1.5 resize-none"
            :class="
              visibleErrors.message ? 'border-clay focus:border-clay' : ''
            "
            placeholder="Что случилось или что хочется улучшить?"
            @input="touch('message')"
            @blur="touch('message')"
          />
          <span class="mt-1 flex items-center justify-between gap-2">
            <span
              v-if="visibleErrors.message"
              class="text-[11px] font-medium text-danger-ink"
            >
              {{ visibleErrors.message }}
            </span>
            <span v-else class="text-[11px] text-muted">
              Минимум {{ MESSAGE_MIN }} символов
            </span>
            <span class="text-[10px] tabular-nums text-muted">
              {{ form.message.length }} / {{ MESSAGE_MAX }}
            </span>
          </span>
        </label>

        <p
          v-if="serverError"
          class="rounded-2xl border border-clay/40 bg-danger px-3 py-2 text-xs font-medium text-danger-ink"
        >
          {{ serverError }}
        </p>

        <AppButton
          type="submit"
          block
          size="lg"
          :loading="submitting"
          :disabled="submitting"
        >
          Отправить
        </AppButton>
      </form>
    </AppCard>
  </div>
</template>
