import { describe, expect, it } from 'vitest';
import { DEMO_FALLBACK, demoReply } from '../src/domain/productChat';
import { StaticContentRepository } from '../src/infrastructure/content/StaticContentRepository';

describe('chat de demostración', () => {
  const [salon, , clinic] = new StaticContentRepository().product().demos;

  it('responde a la sugerencia y a frases parecidas escritas a mano', () => {
    expect(demoReply(salon!, salon!.exchanges[0]!.ask)).toBe(salon!.exchanges[0]!.reply);
    expect(demoReply(clinic!, '¿CUÁNTO vale la consulta?')).toBe(clinic!.exchanges[0]!.reply);
  });

  it('avisa de que es una demostración cuando no sabe qué contestar', () => {
    expect(demoReply(salon!, 'xyz')).toBe(DEMO_FALLBACK);
  });
});
