/** Teléfono con el chat de demostración: se elige el rubro y se toca una sugerencia o se escribe. */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Product } from '../../domain/models';
import { demoReply } from '../../domain/productChat';
import { ZenithMark } from './ZenithMark';

interface Message {
  id: number;
  ai: boolean;
  text: string;
}

const TYPING_MS = 900;
const time = (index: number) => `4:${String(12 + Math.floor(index / 2)).padStart(2, '0')} p. m.`;

interface Props {
  product: Product;
  selected: number;
  onSelect: (index: number) => void;
}

/** Para empezar otra conversación se cambia la `key` del componente. */
export function ProductPhone({ product, selected, onSelect }: Props) {
  const demo = product.demos[selected]!;
  // El chat abre con la primera pregunta ya contestada: se ve qué hace sin tocar nada.
  const [messages, setMessages] = useState<Message[]>(() => {
    const first = demo.exchanges[0];
    return first ? [{ id: 0, ai: false, text: first.ask }, { id: 1, ai: true, text: first.reply }] : [];
  });
  const [pending, setPending] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const next = demo.exchanges.find((exchange) => !messages.some((message) => message.text === exchange.ask));
  const done = !next && pending === null;

  useEffect(() => {
    if (pending === null) return;
    const timer = window.setTimeout(() => {
      setMessages((all) => [...all, { id: all.length, ai: true, text: pending }]);
      setPending(null);
    }, TYPING_MS);
    return () => window.clearTimeout(timer);
  }, [pending]);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' });
  }, [messages, pending]);

  const send = (text: string) => {
    if (!text.trim() || pending !== null) return;
    setMessages((all) => [...all, { id: all.length, ai: false, text: text.trim() }]);
    setPending(demoReply(demo, text));
    setDraft('');
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    send(draft);
  };

  return (
    <div className="zphone" data-ui>
      <div className="zphone__screen">
        <div className="zphone__status" aria-hidden="true">
          <span>4:12</span>
          <i />
          <b />
        </div>

        <div className="zphone__head">
          <ZenithMark />
          <p>
            {demo.business}
            <span>{pending === null ? `Atiende ${product.name} · IA 24/7` : `${product.name} está escribiendo…`}</span>
          </p>
        </div>

        <div className="zphone__tabs" role="group" aria-label="Probar un ejemplo por rubro">
          {product.demos.map((example, index) => (
            <button key={example.sector} type="button" aria-pressed={selected === index} onClick={() => onSelect(index)}>
              {example.sector}
            </button>
          ))}
        </div>

        <div className="zphone__chat" ref={list} role="log" aria-label="Conversación de ejemplo" data-lenis-prevent>
          {messages.map((message, index) => (
            <p key={message.id} data-ai={message.ai}>
              {message.ai && <small>IA · {product.name}</small>}
              {message.text}
              <time>
                {time(index)}
                {message.ai && ' ✓✓'}
              </time>
            </p>
          ))}
          {pending !== null && (
            <p data-ai className="zphone__typing" aria-hidden="true">
              <i />
              <i />
              <i />
            </p>
          )}
          {done && (
            <div className="zphone__outcome">
              <b aria-hidden="true">✓</b>
              <div>
                <strong>{demo.outcome.title}</strong>
                <span>{demo.outcome.detail}</span>
                <small>Registrado solo en tu panel {product.name}</small>
              </div>
            </div>
          )}
        </div>

        {next ? (
          <button className="zphone__suggestion" type="button" disabled={pending !== null} onClick={() => send(next.ask)}>
            <small>Responder como cliente</small>
            {next.ask}
          </button>
        ) : (
          <a className="zphone__suggestion zphone__suggestion--cta" href={product.url} target="_blank" rel="noopener">
            Quiero verlo con mi negocio ↗
          </a>
        )}

        <form className="zphone__input" onSubmit={submit}>
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Escribe un mensaje"
            aria-label="Escribe un mensaje de prueba"
            maxLength={160}
            enterKeyHint="send"
          />
          <button type="submit" aria-label="Enviar" disabled={!draft.trim() || pending !== null}>
            ➤
          </button>
        </form>
        <p className="zphone__note">Demostración con respuestas de ejemplo</p>
      </div>
    </div>
  );
}
