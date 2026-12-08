import { storyChapters } from '../src/domain/projectStory';
import { describe, expect, it, vi } from 'vitest';
import { createCatalog } from '../src/application/catalog';
import { createSubmitProjectRequest } from '../src/application/submitProjectRequest';
import type { ProjectRequest } from '../src/domain/projectRequest';
import { StaticContentRepository } from '../src/infrastructure/content/StaticContentRepository';
import { stageFromScroll } from '../src/presentation/hooks/stageFromScroll';

const valid: ProjectRequest = {
  name: 'Ana',
  email: 'ana@example.com',
  company: '',
  services: ['Desarrollo de Plataformas Web'],
  description: '',
  budget: 5000,
};

describe('submitProjectRequest', () => {
  it('envía una solicitud válida', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    await expect(createSubmitProjectRequest({ send })(valid)).resolves.toEqual({ status: 'sent' });
    expect(send).toHaveBeenCalledWith(valid);
  });

  it('no envía datos inválidos', async () => {
    const send = vi.fn();
    const result = await createSubmitProjectRequest({ send })({ ...valid, email: 'x', services: [] });
    expect(result.status).toBe('invalid');
    expect(send).not.toHaveBeenCalled();
  });

  it('informa cuando el envío falla', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const send = vi.fn().mockRejectedValue(new Error('sin red'));
    await expect(createSubmitProjectRequest({ send })(valid)).resolves.toEqual({ status: 'failed' });
  });
});

describe('contenido', () => {
  const catalog = createCatalog(new StaticContentRepository());

  it('cada capa referencia servicios que existen', () => {
    for (const layer of catalog.layers()) {
      expect(catalog.servicesOfLayer(layer)).toHaveLength(layer.serviceSlugs.length);
    }
  });

  it('todo servicio aparece en alguna capa', () => {
    const used = new Set(catalog.layers().flatMap((layer) => layer.serviceSlugs));
    expect(catalog.services().filter((s) => !used.has(s.slug))).toEqual([]);
  });
});

describe('stageFromScroll', () => {
  const anchors = [0, 100, 200];

  it('limita los extremos', () => {
    expect(stageFromScroll(-50, anchors)).toBe(0);
    expect(stageFromScroll(999, anchors)).toBe(2);
  });

  it('se detiene cerca de cada capa y avanza entre ellas', () => {
    expect(stageFromScroll(110, anchors)).toBe(1);
    expect(stageFromScroll(150, anchors)).toBeCloseTo(1.5);
  });
});

describe('storyChapters', () => {
  it('usa el prefijo en mayúsculas como título y numera el resto', () => {
    expect(storyChapters(['DESAFÍO: crecer sin caídas.', 'Un estudio premium.'])).toEqual([
      { title: 'Desafío', text: 'crecer sin caídas.' },
      { title: 'Capítulo 2', text: 'Un estudio premium.' },
    ]);
  });
});
