import { Shape } from './Shape';
import { SvgValue } from './SvgValue';

export abstract class GeometryShape extends Shape {
  protected constructor(
    id: string,
    private readonly points: readonly (readonly [string, string])[],
    private readonly sizes: readonly string[],
    initial: readonly string[],
  ) {
    super(id);
    const names = this.geometryNames;
    for (const [index, value] of initial.entries()) {
      const name = names[index];
      if (name === undefined) throw new Error('too many geometry values');
      this.setEditable(name, value);
    }
  }

  override get geometry(): string {
    return this.geometryNames.map(name => `${name}=${this.coordinate(name)}`).join(' ');
  }

  override get geometryNames(): string[] {
    return [...this.points.flat(), ...this.sizes];
  }

  protected coordinate(name: string): number {
    return Number(this.value(name) ?? '0');
  }

  protected override setEditable(name: string, value: string): boolean {
    if (!this.geometryNames.includes(name)) return super.setEditable(name, value);
    const number = SvgValue.number(value, name);
    if (this.sizes.includes(name)) SvgValue.nonNegative(number, name);
    this.store(name, String(number));
    return true;
  }

  protected override get position(): string {
    return this.points.map(([x, y]) => `(${this.coordinate(x)},${this.coordinate(y)})`).join(' -> ');
  }

  protected override translateGeometry(dx: number, dy: number): void {
    for (const [x, y] of this.points) {
      const newX = SvgValue.finite(this.coordinate(x) + dx, x);
      const newY = SvgValue.finite(this.coordinate(y) + dy, y);
      this.store(x, String(newX));
      this.store(y, String(newY));
    }
  }

  protected override scaleGeometry(factor: number): void {
    for (const name of this.geometryNames) {
      const value = this.value(name);
      if (value !== undefined) {
        this.store(name, String(SvgValue.finite(Number(value) * factor, name)));
      }
    }
  }
}
