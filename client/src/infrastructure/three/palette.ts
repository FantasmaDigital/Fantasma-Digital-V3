import * as THREE from 'three';

export const PALETTE = {
  amber: 0xfab61e,
  /** Luz cálida de lámpara. */
  lamp: 0xffdcae,
  /** Blanco frío del acero iluminado. */
  steel: 0xd5dbe2,
} as const;

export const LAYER_ACCENTS = [PALETTE.amber, PALETTE.lamp, PALETTE.steel, PALETTE.amber] as const;

/** Nombre de cada capa, de arriba abajo; sirve también de clave para sus modelos. */
export const LAYER_NAMES = ['interfaz', 'inteligencia', 'datos', 'infraestructura'] as const;

/** Altura de cada capa de la torre sobre el mar (y = 0). */
export const LAYER_HEIGHTS = [33, 23, 13, 2.4] as const;

/** Radio de las plataformas principales. */
export const PLATFORM_RADIUS = 5;

export const SUN_DIRECTION = new THREE.Vector3(-0.42, 0.085, -0.9).normalize();
