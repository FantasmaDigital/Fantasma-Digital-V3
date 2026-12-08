import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { createSubmitProjectRequest } from '../src/application/submitProjectRequest.js';
import type { Notifier } from '../src/domain/projectRequest.js';
import { adminEmailHtml } from '../src/infrastructure/notifiers.js';
import { InMemoryProjectRequestRepository } from '../src/infrastructure/repositories.js';
import { createApp } from '../src/interfaces/http/app.js';

const body = { name: 'Ana', email: 'ana@example.com', project_type: ['Web'] };
let server: Server | undefined;

afterEach(() => void server?.close());

async function start(notifiers: Notifier[] = [], requireDelivery = false) {
  const repository = new InMemoryProjectRequestRepository();
  const logger = { error: () => {} };
  const app = createApp({
    submit: createSubmitProjectRequest({ repository, notifiers, logger, requireDelivery }),
    allowedOrigins: [],
    logger,
  });
  server = app.listen(0);
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/projects/submit`;
  const post = (payload: string) =>
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload });
  return { repository, post };
}

describe('POST /api/projects/submit', () => {
  it('guarda una solicitud válida aunque falle la notificación', async () => {
    const { post, repository } = await start([{ notify: () => Promise.reject(new Error('smtp caído')) }]);
    expect((await post(JSON.stringify(body))).status).toBe(201);
    expect(repository.saved).toHaveLength(1);
  });

  it('sin base de datos, falla si el aviso no sale', async () => {
    const { post } = await start([{ notify: () => Promise.reject(new Error('smtp caído')) }], true);
    expect((await post(JSON.stringify(body))).status).toBe(500);
  });

  it('rechaza datos inválidos y JSON roto', async () => {
    const { post, repository } = await start();
    expect((await post(JSON.stringify({ ...body, email: 'no' }))).status).toBe(400);
    expect((await post(JSON.stringify({ ...body, name: 'a\r\nBcc: x@y.z' }))).status).toBe(400);
    expect((await post('{roto')).status).toBe(400);
    expect(repository.saved).toHaveLength(0);
  });

  it('limita los envíos repetidos', async () => {
    const { post } = await start();
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await post(JSON.stringify(body))).status);
    expect(statuses.at(-1)).toBe(429);
  });
});

describe('correo interno', () => {
  it('escapa el HTML escrito por el visitante', () => {
    const html = adminEmailHtml({ name: '<img src=x>', email: 'a@b.co', projectTypes: ['Web'] });
    expect(html).not.toContain('<img');
  });
});
