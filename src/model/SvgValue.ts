export class SvgValue {
  static number(raw: string, label: string): number {
    const value = raw.trim();
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)) {
      throw new Error(`${label} must be a finite number`);
    }
    return this.finite(Number(value), label);
  }

  static finite(value: number, label: string): number {
    if (!Number.isFinite(value)) throw new Error(`${label} must be a finite number`);
    return value;
  }

  static nonNegative(value: number, label: string): number {
    this.finite(value, label);
    if (value < 0) throw new Error(`${label} must be non-negative`);
    return value;
  }

  static positive(value: number, label: string): number {
    this.finite(value, label);
    if (value <= 0) throw new Error(`${label} must be positive`);
    return value;
  }

  static id(value: string): void {
    if (!value || /\s/.test(value)) throw new Error(`invalid id: ${JSON.stringify(value)}`);
    this.text(value);
  }

  static text(value: string): string {
    if (/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(value)) {
      throw new Error('invalid XML character');
    }
    return value;
  }
}
