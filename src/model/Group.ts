import { Shape } from './Shape';
import { ShapeList } from './ShapeList';

export class Group extends Shape {
  readonly tag = 'g';

  constructor(id: string, private readonly members = new ShapeList()) {
    super(id);
  }

  override get children(): ShapeList {
    return this.members;
  }

  protected override translateGeometry(dx: number, dy: number): string {
    for (const child of this.members) child.move(dx, dy);
    return `by (${dx},${dy})`;
  }

  protected override scaleGeometry(factor: number): void {
    for (const child of this.members) child.scale(factor);
  }

  protected override emptyCopy(): Group {
    return new Group(this.id, this.members.clone());
  }
}
