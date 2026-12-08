/** Piezas que comparten las páginas inmersivas: cargador y riel de paradas. */
import type { SceneStatus } from '../hooks/useImmersiveScene';

export function Loader({ status }: { status: SceneStatus }) {
  return (
    <div className={status === 'loading' ? 'loader' : 'loader is-done'}>
      <img src="/brand/logo.png" alt="" width="64" height="59" />
      <span>Invocando</span>
    </div>
  );
}

interface RailProps {
  labels: readonly string[];
  active: number;
  onSelect: (index: number) => void;
}

export function Rail({ labels, active, onSelect }: RailProps) {
  return (
    <nav className="rail" aria-label="Recorrido" data-hidden={active === 0 || undefined}>
      {labels.map((label, index) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          aria-current={active === index ? 'step' : undefined}
          onClick={() => onSelect(index)}
        >
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
