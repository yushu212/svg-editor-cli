import { GeometryShape } from './GeometryShape';

export class Ellipse extends GeometryShape {
  readonly tag = 'ellipse';

  constructor(id: string, geometry: readonly string[] = []) {
    super(id, [['cx', 'cy']], ['rx', 'ry'], geometry);
  }

  protected override emptyCopy(): Ellipse {
    return new Ellipse(this.id);
  }
}
