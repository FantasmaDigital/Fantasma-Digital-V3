/** El chat de demostración del producto: respuestas de ejemplo, sin IA de por medio. */
import type { ProductDemo } from './models';

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export const DEMO_FALLBACK =
  'Esto es una demostración con respuestas de ejemplo. Con tus precios, horarios y políticas, el asistente respondería esto por ti. ¿Lo probamos con tu negocio?';

/** La respuesta de ejemplo que mejor encaja con lo escrito. */
export function demoReply(demo: ProductDemo, text: string): string {
  const message = plain(text);
  let best: { reply: string; hits: number } | undefined;
  for (const { ask, reply, keywords } of demo.exchanges) {
    const hits = plain(ask) === message ? Infinity : keywords.filter((word) => message.includes(plain(word))).length;
    if (hits > (best?.hits ?? 0)) best = { reply, hits };
  }
  return best?.reply ?? DEMO_FALLBACK;
}
