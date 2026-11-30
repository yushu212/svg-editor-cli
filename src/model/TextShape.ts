import { GeometryShape } from './GeometryShape';
import { SvgValue } from './SvgValue';

export class TextShape extends GeometryShape {
  readonly tag = 'text';
  private content: string;

  constructor(id: string, geometry: readonly string[] = [], content = '') {
    super(id, [['x', 'y']], [], geometry);
    this.content = SvgValue.text(content);
  }

  override get textContent(): string {
    return this.content;
  }

  override get inlineGeometry(): string {
    return `(${this.coordinate('x')},${this.coordinate('y')}) ${JSON.stringify(this.content)}`;
  }

  protected override setEditable(name: string, value: string): boolean {
    if (name !== 'text') return super.setEditable(name, value);
    this.content = SvgValue.text(value);
    return true;
  }

  protected override emptyCopy(): TextShape {
    return new TextShape(this.id, [], this.content);
  }
}
