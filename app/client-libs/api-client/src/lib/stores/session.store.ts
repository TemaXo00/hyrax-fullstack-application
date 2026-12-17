import { defineStore } from 'pinia';
import { ref } from 'vue';

import { getApiErrorMessage } from '../http';
import {
  changeSessionLocalName,
  deleteOtherSessions,
  deleteSession,
  getMySessions,
} from '../session.api';
import { useUiStore } from './ui.store';

import type { SessionView } from '../session.api';

export const useSessionStore = defineStore('session', () => {
  const sessions = ref<SessionView[]>([]);
  const loading = ref(false);
  const saving = ref(false);

  async function load(): Promise<void> {
    loading.value = true;

    try {
      sessions.value = await getMySessions();
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  async function rename(
    sessionId: string,
    localName: string,
  ): Promise<boolean> {
    saving.value = true;

    try {
      await changeSessionLocalName(sessionId, { localName });
      useUiStore().notify('Название сессии обновлено.');
      await load();

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  async function revoke(sessionId: string): Promise<boolean> {
    saving.value = true;

    try {
      await deleteSession(sessionId);
      useUiStore().notify('Сессия завершена.');
      await load();

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  async function revokeOthers(): Promise<boolean> {
    saving.value = true;

    try {
      await deleteOtherSessions();
      useUiStore().notify('Остальные сессии завершены.');
      await load();

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  function reset(): void {
    sessions.value = [];
  }

  return {
    sessions,
    loading,
    saving,
    load,
    rename,
    revoke,
    revokeOthers,
    reset,
  };
});
