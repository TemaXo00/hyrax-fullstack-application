import { AUTH_SESSION_ROUTES } from '@org/types';

import { request } from './http';

import type { Serialized } from './types';
import type { ChangeSessionLocalNameInput, SessionEntity } from '@org/types';

export type SessionView = Serialized<SessionEntity>;

export async function getMySessions(): Promise<SessionView[]> {
  return await request<SessionView[]>(`/${AUTH_SESSION_ROUTES.BASE}`, {
    method: 'GET',
  });
}

export async function changeSessionLocalName(
  sessionId: string,
  input: ChangeSessionLocalNameInput,
): Promise<SessionView> {
  return await request<SessionView>(
    `/${AUTH_SESSION_ROUTES.BASE}/${sessionId}`,
    { method: 'PATCH', body: input },
  );
}

export async function deleteSession(sessionId: string): Promise<void> {
  await request<void>(`/${AUTH_SESSION_ROUTES.BASE}/${sessionId}`, {
    method: 'DELETE',
  });
}

export async function deleteOtherSessions(): Promise<void> {
  await request<void>(`/${AUTH_SESSION_ROUTES.BASE}`, { method: 'DELETE' });
}
