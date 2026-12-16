<script setup lang="ts">
import {
  createFeedback,
  getApiErrorMessage,
  getMyFeedback,
} from '@org/api-client';
import { AppButton, AppCard, AppIcon, PageTitle } from '@org/client-ui';
import { FEEDBACK_CATEGORIES, FEEDBACK_CATEGORY_LABELS } from '@org/types';
import { onMounted, reactive, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { z } from 'zod';

import { useZodForm } from '../validation/useZodForm';

import type { FeedbackView } from '@org/api-client';
import type { FeedbackCategory } from '@org/types';

const MESSAGE_MIN = 10;
const MESSAGE_MAX = 2000;
const CONTACT_MAX = 150;

const schema = z.object({
  category: z.enum(FEEDBACK_CATEGORIES),
  message: z
    .string()
    .trim()
    .min(MESSAGE_MIN, `Опишите обращение минимум на ${MESSAGE_MIN} символов.`)
    .max(MESSAGE_MAX, `Не больше ${MESSAGE_MAX} символов.`),
  contact: z
    .string()
    .trim()
    .max(CONTACT_MAX, 'Контакт слишком длинный.')
    .optional(),
});

const form = reactive<{
  category: FeedbackCategory;
  message: string;
  contact: string;
}>({
  category: 'IDEA',
  message: '',
  contact: '',
});

const { visibleErrors, touch, validate, reset } = useZodForm(form, schema);

const submitting = ref(false);
const serverError = ref<string | null>(null);
const sent = ref<FeedbackView | null>(null);

const history = ref<FeedbackView[]>([]);
const historyLoading = ref(false);

const categories = FEEDBACK_CATEGORIES.map((value) => ({
  value,
  label: FEEDBACK_CATEGORY_LABELS[value],
}));

async function loadHistory(): Promise<void> {
  historyLoading.value = true;

  try {
    const result = await getMyFeedback({ page: 1, limit: 20 });

    history.value = result.feedback;
  } catch {
    // Историю можно показать позже, ошибка не блокирует форму.
  } finally {
    historyLoading.value = false;
  }
}

onMounted(() => {
  void loadHistory();
});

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
      contact: form.contact.trim() || null,
    });
    form.message = '';
    form.contact = '';
    reset();
    await loadHistory();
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

        <label class="block">
          <span class="field-label">Контакт для связи (необязательно)</span>
          <input
            v-model="form.contact"
            type="text"
            :maxlength="CONTACT_MAX"
            class="field-input mt-1.5"
            :class="
              visibleErrors.contact ? 'border-clay focus:border-clay' : ''
            "
            placeholder="Почта, телефон или другой способ связи"
            @input="touch('contact')"
            @blur="touch('contact')"
          />
          <span
            v-if="visibleErrors.contact"
            class="mt-1 block text-[11px] font-medium text-danger-ink"
          >
            {{ visibleErrors.contact }}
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

    <AppCard class="mt-4">
      <div class="flex items-center justify-between gap-3">
        <h2 class="text-sm font-extrabold text-ink">Мои обращения</h2>
        <AppButton
          v-if="history.length > 0"
          size="sm"
          variant="soft"
          @click="loadHistory"
        >
          Обновить
        </AppButton>
      </div>

      <p v-if="historyLoading" class="mt-3 text-xs text-muted">
        Загружаем обращения…
      </p>
      <p
        v-else-if="history.length === 0"
        class="mt-3 text-xs leading-relaxed text-muted"
      >
        Здесь появятся ваши обращения и статусы их рассмотрения.
      </p>
      <ul v-else class="mt-3 space-y-2">
        <li
          v-for="item in history"
          :key="item.id"
          class="rounded-2xl border border-ink/10 bg-cream/60 px-3 py-2.5"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p
                class="text-[11px] font-semibold uppercase tracking-wide text-muted"
              >
                {{ item.categoryLabel }}
              </p>
              <p class="mt-1 line-clamp-2 text-xs leading-relaxed text-ink/80">
                {{ item.message }}
              </p>
            </div>
            <span
              class="shrink-0 rounded-full bg-paper px-2 py-0.5 text-[10px] font-semibold text-ink/70"
            >
              {{ item.statusLabel }}
            </span>
          </div>
          <p
            v-if="item.adminComment"
            class="mt-2 rounded-xl bg-paper/80 px-2.5 py-2 text-[11px] leading-relaxed text-muted"
          >
            Ответ: {{ item.adminComment }}
          </p>
        </li>
      </ul>
    </AppCard>
  </div>
</template>
