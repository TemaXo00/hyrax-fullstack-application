<script setup lang="ts">
import { getFileContentUrl } from '@org/api-client';
import { FILE_MIME_TYPES } from '@org/types';
import { FILE_CONFIG } from '@org/validation-config';
import { computed, onUnmounted, ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue: string | null;
    label?: string;
    hint?: string;
    uploading?: boolean;
    disabled?: boolean;
    error?: string | null;
  }>(),
  {
    label: 'Изображение',
    hint: 'PNG, JPEG, WebP или GIF до 5 МБ',
    uploading: false,
    disabled: false,
    error: null,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string | null];
  select: [file: File];
  remove: [];
  error: [message: string];
}>();

const input = ref<HTMLInputElement | null>(null);
const localPreview = ref<string | null>(null);
const dragActive = ref(false);

const accept = FILE_MIME_TYPES.join(',');
const maxSize = FILE_CONFIG.MAX_FILE_SIZE_BYTES;

const preview = computed(
  () =>
    localPreview.value ??
    (props.modelValue ? getFileContentUrl(props.modelValue) : null),
);

function revokePreview(): void {
  if (localPreview.value) {
    URL.revokeObjectURL(localPreview.value);
    localPreview.value = null;
  }
}

watch(
  () => props.modelValue,
  () => {
    revokePreview();
  },
);

onUnmounted(revokePreview);

function validate(file: File): string | null {
  if (
    !FILE_MIME_TYPES.includes(file.type as (typeof FILE_MIME_TYPES)[number])
  ) {
    return 'Поддерживаются только изображения PNG, JPEG, WebP и GIF.';
  }

  if (file.size <= 0) {
    return 'Файл пустой.';
  }

  if (file.size > maxSize) {
    return 'Файл больше 5 МБ.';
  }

  return null;
}

function pick(file: File | undefined): void {
  if (!file || props.disabled || props.uploading) {
    return;
  }

  const message = validate(file);

  if (message) {
    emit('error', message);

    return;
  }

  revokePreview();
  localPreview.value = URL.createObjectURL(file);
  emit('select', file);
}

function onChange(event: Event): void {
  const target = event.target as HTMLInputElement;

  pick(target.files?.[0]);
  target.value = '';
}

function onDrop(event: DragEvent): void {
  dragActive.value = false;
  pick(event.dataTransfer?.files?.[0]);
}

function remove(): void {
  revokePreview();
  emit('update:modelValue', null);
  emit('remove');
}
</script>

<template>
  <div class="space-y-1.5">
    <span class="block text-xs font-semibold text-ink/80">{{ label }}</span>

    <div
      class="relative overflow-hidden rounded-2xl border-2 border-dashed transition"
      :class="[
        dragActive ? 'border-moss bg-moss/10' : 'border-ink/20 bg-cream/40',
        disabled ? 'opacity-60' : '',
      ]"
      @dragover.prevent="dragActive = true"
      @dragleave.prevent="dragActive = false"
      @drop.prevent="onDrop"
    >
      <input
        ref="input"
        type="file"
        class="sr-only"
        :accept="accept"
        :disabled="disabled || uploading"
        @change="onChange"
      />

      <div v-if="preview" class="flex items-center gap-3 p-3">
        <img
          :src="preview"
          alt="Предпросмотр"
          class="size-20 shrink-0 rounded-xl border border-ink/10 bg-paper object-contain"
        />
        <div class="min-w-0 flex-1">
          <p class="text-xs font-semibold text-ink">
            {{ uploading ? 'Загрузка…' : 'Изображение выбрано' }}
          </p>
          <div class="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              class="rounded-full border border-ink/20 bg-paper px-3 py-1 text-[11px] font-semibold text-ink transition hover:bg-cream"
              :disabled="uploading || disabled"
              @click="input?.click()"
            >
              Заменить
            </button>
            <button
              type="button"
              class="rounded-full border border-clay/40 bg-[#f9e4df] px-3 py-1 text-[11px] font-semibold text-[#7a3d31] transition hover:brightness-95"
              :disabled="uploading || disabled"
              @click="remove"
            >
              Убрать
            </button>
          </div>
        </div>
      </div>

      <button
        v-else
        type="button"
        class="flex w-full flex-col items-center gap-1.5 px-4 py-6 text-center transition hover:bg-cream/60"
        :disabled="disabled || uploading"
        @click="input?.click()"
      >
        <span
          class="grid size-11 place-items-center rounded-full bg-paper text-ink/60 shadow-sm"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
            <circle cx="9" cy="10" r="1.7" />
            <path d="m5 17 4.5-4.5 3 3L16 12l3.5 3.5" />
          </svg>
        </span>
        <span class="text-xs font-semibold text-ink">
          {{ uploading ? 'Загрузка…' : 'Выберите файл или перетащите' }}
        </span>
        <span class="text-[10px] text-muted">{{ hint }}</span>
      </button>
    </div>

    <p v-if="error" class="text-[11px] font-medium text-[#a34234]">
      {{ error }}
    </p>
  </div>
</template>
