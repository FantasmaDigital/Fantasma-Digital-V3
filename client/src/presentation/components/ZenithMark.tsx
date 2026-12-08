import { ZENITH_MARK } from '../../domain/zenithMark';

export function ZenithMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true">
      <path d={ZENITH_MARK.bubble} fill="#fab61e" />
      <path d={ZENITH_MARK.letter} fill="#040406" />
    </svg>
  );
}
