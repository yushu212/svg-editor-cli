import type { ShapeList } from './ShapeList';
import { SvgValue } from './SvgValue';

export abstract class Shape {
  abstract readonly tag: string;
  readonly id: string;
  private readonly attributes = new Map<string, string>();

  protected constructor(id: string) {
    SvgValue.id(id);
    this.id = id;
  }

  get label(): string {
    return `${this.tag}#${this.id}`;
  }

  get children(): ShapeList | undefined {
    return undefined;
  }

  get textContent(): string | undefined {
    return undefined;
  }

  get geometry(): string {
    return '';
  }

  get inlineGeometry(): string {
    return this.geometry;
  }

  get styles(): string {
    return ['fill', 'stroke', 'stroke-width']
      .filter(name => this.attributes.has(name))
      .map(name => `${name}=${this.attributes.get(name)}`).join(' ');
  }

  svgAttributes(): ReadonlyMap<string, string> {
    return new Map(this.attributes);
  }

  loadAttribute(name: string, value: string): void {
    if (!this.setEditable(name, value)) this.store(name, value);
  }

  setAttribute(name: string, value: string): string {
    if (!this.setEditable(name, value)) throw new Error(`unknown attribute: ${name}`);
    return name === 'text' ? JSON.stringify(this.textContent) : this.value(name) ?? value;
  }

  move(dx: number, dy: number): string {
    const transform = this.value('transform');
    if (transform) {
      this.store('transform', `translate(${dx},${dy}) ${transform}`);
      return `by (${dx},${dy})`;
    }
    return this.translateGeometry(dx, dy);
  }

  scale(factor: number): void {
    SvgValue.positive(factor, 'scale factor');
    const transform = this.value('transform');
    if (transform) {
      const inverse = SvgValue.finite(1 / factor, 'inverse scale factor');
      this.store('transform', `scale(${factor}) ${transform} scale(${inverse})`);
    }
    this.scaleGeometry(factor);
  }

  clone(): Shape {
    const copy = this.emptyCopy();
    for (const [name, value] of this.attributes) copy.store(name, value);
    return copy;
  }

  protected abstract emptyCopy(): Shape;
  protected abstract translateGeometry(dx: number, dy: number): string;
  protected abstract scaleGeometry(factor: number): void;

  protected setEditable(name: string, value: string): boolean {
    if (name === 'fill' || name === 'stroke') {
      this.store(name, value);
      return true;
    }
    if (name === 'stroke-width') {
      this.store(name, String(SvgValue.nonNegative(SvgValue.number(value, name), name)));
      return true;
    }
    return false;
  }

  protected store(name: string, value: string): void {
    this.attributes.set(name, SvgValue.text(value));
  }

  protected value(name: string): string | undefined {
    return this.attributes.get(name);
  }
}
