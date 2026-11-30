import { GeometryShape } from './GeometryShape';

export class Rect extends GeometryShape {
  readonly tag = 'rect';

  constructor(id: string, geometry: readonly string[] = []) {
    super(id, [['x', 'y']], ['width', 'height'], geometry);
  }

  override get inlineGeometry(): string {
    return `x=${this.coordinate('x')} y=${this.coordinate('y')} w=${this.coordinate('width')} h=${this.coordinate('height')}`;
  }

  protected override emptyCopy(): Rect {
    return new Rect(this.id);
  }
}
