import { GeometryShape } from './GeometryShape';

export class Line extends GeometryShape {
  readonly tag = 'line';

  constructor(id: string, geometry: readonly string[] = []) {
    super(id, [['x1', 'y1'], ['x2', 'y2']], [], geometry);
  }

  override get inlineGeometry(): string {
    return `(${this.coordinate('x1')},${this.coordinate('y1')}) -> (${this.coordinate('x2')},${this.coordinate('y2')})`;
  }

  protected override emptyCopy(): Line {
    return new Line(this.id);
  }
}
