import type { Shape } from './Shape';

export class ShapeList implements Iterable<Shape> {
  private readonly items: Shape[];

  constructor(items: readonly Shape[] = []) {
    this.items = [...items];
  }

  [Symbol.iterator](): Iterator<Shape> {
    return this.items[Symbol.iterator]();
  }

  get length(): number {
    return this.items.length;
  }

  append(shape: Shape): void {
    this.items.push(shape);
  }

  prepend(shape: Shape): void {
    this.items.unshift(shape);
  }

  remove(shape: Shape): void {
    this.replace(shape, []);
  }

  replace(shape: Shape, withShapes: readonly Shape[]): void {
    const index = this.items.indexOf(shape);
    if (index < 0) throw new Error(`no such shape: ${shape.id}`);
    this.items.splice(index, 1, ...withShapes);
  }

  clone(): ShapeList {
    return new ShapeList(this.items.map(shape => shape.clone()));
  }
}
