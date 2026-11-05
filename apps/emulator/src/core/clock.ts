// Единственная точка чтения времени в эмуляторе (INV-02). Полноценный
// виртуальный SimClock — вне объёма v0; сюда он встанет без правок остального кода.

/** Текущее время, ISO-8601 в UTC. */
export function now(): string {
  return new Date().toISOString();
}

/** ISO-строка → Date (для библиотек, требующих Date). */
export function toDate(value: string): Date {
  return new Date(Date.parse(value));
}

/** Нормализует произвольную ISO-дату к UTC; вызывающий проверяет валидность заранее. */
export function toIsoUtc(value: string): string {
  return new Date(Date.parse(value)).toISOString();
}
