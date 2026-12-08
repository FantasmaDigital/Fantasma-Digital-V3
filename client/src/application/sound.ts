/** Ambiente sonoro opcional. Siempre empieza apagado. */
export interface AmbientSound {
  isOn(): boolean;
  toggle(): Promise<boolean>;
  /** Nota corta; no suena si el ambiente está apagado. */
  chime(step: number): void;
}
