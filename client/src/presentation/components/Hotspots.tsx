/** Puntos opcionales sobre la escena: quien los toca ve qué hace esa capa; quien no, sigue bajando. */
import type { SystemLayer } from '../../domain/models';
import type { Touched } from '../../domain/touchpoints';

interface Props {
  layers: readonly SystemLayer[];
  /** Capa que se está mirando, o -1 fuera de las capas. */
  current: number;
  touched: Touched;
  onTouch: (layer: number, point: number) => void;
}

export function Hotspots({ layers, current, touched, onTouch }: Props) {
  const layer = layers[current];
  if (!layer) return null;

  return (
    <>
      {layer.touchpoints.map((point, index) => {
        const done = touched[current]!.includes(index);
        return (
          <button
            key={`${layer.id}-${index}`}
            type="button"
            className={`hotspot${done ? ' is-done' : ''}${current === layers.length - 1 ? ' hotspot--threat' : ''}`}
            data-hotspot
            data-ui
            onClick={() => onTouch(current, index)}
          >
            <span role="status">{done ? point.result : point.label}</span>
          </button>
        );
      })}
    </>
  );
}
