import { GeometryShape } from './GeometryShape';

export class Circle extends GeometryShape {
  readonly tag = 'circle';

  constructor(id: string, geometry: readonly string[] = []) {
    super(id, [['cx', 'cy']], ['r'], geometry);
  }

  protected override emptyCopy(): Circle {
    return new Circle(this.id);
  }
}
