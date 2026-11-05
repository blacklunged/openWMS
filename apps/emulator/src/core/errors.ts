export type CoreErrorKind = 'NOT_FOUND' | 'INVALID_STATE' | 'INVALID_INPUT';

/** Ошибка ядра без привязки к площадке; фасад превращает её в формат площадки. */
export class CoreError extends Error {
  readonly kind: CoreErrorKind;

  constructor(kind: CoreErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}
