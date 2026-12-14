import { AUTH_MESSAGES, FILE_MESSAGES } from '@org/validation-messages';

import { getData, getErrorMessage } from './support/api-client';
import { promoteToAdmin } from './support/database';
import { setupE2e } from './support/setup';

import type { ApiClient } from './support/api-client';
import type { FileEntity } from '@org/types';

const getContext = setupE2e();

const IMAGE_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

async function uploadFile(
  client: ApiClient,
  bytes: Buffer = IMAGE_BYTES,
  mimeType = 'image/png',
  fileName = 'carrot.png',
): Promise<Response> {
  const form = new FormData();

  form.append('file', new Blob([bytes], { type: mimeType }), fileName);

  return await fetch(`${getContext().app.baseUrl}/api/admin/files`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${client.token}`,
      'x-forwarded-for': '10.30.0.1',
      'user-agent': 'hyrax-e2e',
    },
    body: form,
  });
}

async function createAdmin(client: ApiClient): Promise<void> {
  const user = getData(await client.register('Админ')).user;

  await promoteToAdmin(getContext().db, user.id);
}

describe('Files REST (e2e)', () => {
  it('загружает, отдаёт и удаляет файл', async () => {
    const admin = getContext().client();

    await createAdmin(admin);

    const uploadResponse = await uploadFile(admin);
    const uploadBody = (await uploadResponse.json()) as {
      status: string;
      data: FileEntity;
    };

    expect(uploadResponse.status).toBe(201);
    expect(uploadBody.data).toMatchObject({
      provider: 'LOCAL',
      mimeType: 'image/png',
      size: IMAGE_BYTES.length,
      originalName: 'carrot.png',
    });

    const fileId = uploadBody.data.id;
    const metadata = await admin.get<FileEntity>(`/files/${fileId}`);

    expect(metadata.status).toBe(200);
    expect(getData(metadata)).toMatchObject({
      id: fileId,
      provider: 'LOCAL',
      mimeType: 'image/png',
    });
    expect(getData(metadata).url).toContain(`/files/${fileId}/content`);

    const content = await fetch(
      `${getContext().app.baseUrl}/api/files/${fileId}/content`,
    );

    expect(content.status).toBe(200);
    expect(content.headers.get('content-type')).toBe('image/png');
    expect(Buffer.from(await content.arrayBuffer())).toEqual(IMAGE_BYTES);

    const remove = await admin.delete<null>(`/admin/files/${fileId}`);

    expect(remove.status).toBe(200);

    const missing = await admin.get(`/files/${fileId}`);

    expect(missing.status).toBe(404);
    expect(getErrorMessage(missing)).toBe(FILE_MESSAGES.NOT_FOUND);
  });

  it('принимает imageId при создании товара магазина', async () => {
    const admin = getContext().client();

    await createAdmin(admin);

    const uploadResponse = await uploadFile(admin);
    const uploadBody = (await uploadResponse.json()) as {
      data: FileEntity;
    };
    const fileId = uploadBody.data.id;

    const created = await admin.post('/admin/shop/foods', {
      name: 'Морковка с картинкой',
      description: 'Описание',
      price: 15,
      imageId: fileId,
      isActive: true,
      hungerRestore: 10,
      moodBonus: 2,
    });

    expect(created.status).toBe(201);
    expect(getData(created)).toMatchObject({ imageId: fileId });
  });

  it('закрывает управление файлами от игрока', async () => {
    const player = getContext().client();

    getData(await player.register('Игрок'));

    const uploadResponse = await uploadFile(player);

    expect(uploadResponse.status).toBe(403);

    const remove = await player.delete('/admin/files/unknown');

    expect(remove.status).toBe(403);
    expect(getErrorMessage(remove)).toBe(AUTH_MESSAGES.ACCESS_DENIED);
  });

  it('отклоняет файл неподдерживаемого типа', async () => {
    const admin = getContext().client();

    await createAdmin(admin);

    const uploadResponse = await uploadFile(
      admin,
      Buffer.from('document'),
      'application/pdf',
      'document.pdf',
    );
    const body = (await uploadResponse.json()) as { message: string };

    expect(uploadResponse.status).toBe(400);
    expect(body.message).toBe(FILE_MESSAGES.INVALID_MIME_TYPE);
  });
});
