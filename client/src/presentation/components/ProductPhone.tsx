/** Teléfono con el chat de demostración: se toca una sugerencia o se escribe. */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Product, ProductDemo } from '../../domain/models';
import { demoReply } from '../../domain/productChat';

interface Message {
  id: number;
  ai: boolean;
  text: string;
}

const TYPING_MS = 900;

/** Para empezar otra conversación se cambia la `key` del componente. */
export function ProductPhone({ product, demo }: { product: Product; demo: ProductDemo }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const next = demo.exchanges.find((exchange) => !messages.some((message) => message.text === exchange.ask));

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
      <div className="zphone__head">
        <b aria-hidden="true">{product.name[0]}</b>
        <p>
          {product.name}
          <span>{pending === null ? 'Demostración · respuestas de ejemplo' : 'escribiendo…'}</span>
        </p>
      </div>

      <div className="zphone__chat" ref={list} role="log" aria-label="Conversación de ejemplo" data-lenis-prevent>
        {messages.length === 0 && <p className="zphone__start">Escribe como si fueras un cliente, o toca la sugerencia.</p>}
        {messages.map((message) => (
          <p key={message.id} data-ai={message.ai}>
            {message.ai && <small>IA · {product.name}</small>}
            {message.text}
          </p>
        ))}
        {pending !== null && (
          <p data-ai className="zphone__typing" aria-hidden="true">
            <i />
            <i />
            <i />
          </p>
        )}
      </div>

      {next ? (
        <button className="zphone__suggestion" type="button" disabled={pending !== null} onClick={() => send(next.ask)}>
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
    </div>
  );
}
