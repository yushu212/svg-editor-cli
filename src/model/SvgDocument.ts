import { Group } from './Group';
import type { Shape } from './Shape';
import { ShapeList } from './ShapeList';
import { SvgValue } from './SvgValue';

interface Location {
  readonly shape: Shape;
  readonly siblings: ShapeList;
  readonly parent?: Shape;
  readonly order: number;
}

export class SvgDocument {
  constructor(
    private widthPx = 800,
    private heightPx = 600,
    private readonly root = new ShapeList(),
    private readonly importedViewBox?: string,
    private readonly rootAttributes: ReadonlyMap<string, string> = new Map(),
  ) {
    this.resize(widthPx, heightPx);
    this.locations();
  }

  get dimensions(): string {
    return `${this.widthPx}x${this.heightPx}`;
  }

  get width(): number {
    return this.widthPx;
  }

  get height(): number {
    return this.heightPx;
  }

  get viewBox(): string {
    return this.importedViewBox ?? `0 0 ${this.widthPx} ${this.heightPx}`;
  }

  get shapes(): Iterable<Shape> {
    return [...this.root];
  }

  get elementCount(): number {
    return this.locations().size;
  }

  svgAttributes(): ReadonlyMap<string, string> {
    return new Map(this.rootAttributes);
  }

  resize(width: number, height: number): void {
    SvgValue.positive(width, 'width');
    SvgValue.positive(height, 'height');
    this.widthPx = width;
    this.heightPx = height;
  }

  clone(): SvgDocument {
    return new SvgDocument(this.widthPx, this.heightPx, this.root.clone(), this.importedViewBox, this.rootAttributes);
  }

  locate(id: string): Location {
    return this.require(id, this.locations());
  }

  insert(shape: Shape, parentId?: string): Shape | undefined {
    const locations = this.locations();
    this.requireUnused(shape.id, locations);
    const parent = parentId === undefined ? undefined : this.requireContainer(parentId, locations);
    (parent?.children ?? this.root).append(shape);
    return parent;
  }

  delete(id: string): Location {
    const location = this.locate(id);
    location.siblings.remove(location.shape);
    return location;
  }

  group(id: string, memberIds: readonly string[]): Group {
    const locations = this.locations();
    this.requireUnused(id, locations);
    if (!memberIds.length) throw new Error('a group requires at least one shape');
    const group = new Group(id);
    const selected = new Set(memberIds);
    if (selected.size !== memberIds.length) throw new Error('duplicate shape in group');
    const members = memberIds.map(member => this.require(member, locations));
    for (const member of members) {
      for (let parent = member.parent; parent; parent = this.require(parent.id, locations).parent) {
        if (selected.has(parent.id)) {
          throw new Error(`cannot group a container into its own descendant: ${parent.id}`);
        }
      }
    }
    members.sort((left, right) => left.order - right.order);
    for (const { shape, siblings } of members) {
      siblings.remove(shape);
      group.children.append(shape);
    }
    this.root.append(group);
    return group;
  }

  ungroup(id: string): number {
    const { shape, siblings, parent } = this.locate(id);
    if (!shape.children) throw new Error(`not a container: ${id}`);
    if (!parent) throw new Error(`cannot ungroup top-level container: ${id}`);
    const members = [...shape.children];
    const transform = shape.svgAttributes().get('transform');
    if (transform) for (const member of members) member.prependTransform(transform);
    siblings.replace(shape, members);
    return members.length;
  }

  addTo(containerId: string, id: string): Shape {
    const locations = this.locations();
    const container = this.requireContainer(containerId, locations);
    const member = this.require(id, locations);
    for (let ancestor: Shape | undefined = container; ancestor; ancestor = this.require(ancestor.id, locations).parent) {
      if (ancestor === member.shape) {
        throw new Error(`cannot group a container into its own descendant: ${id}`);
      }
    }
    member.siblings.remove(member.shape);
    container.children.append(member.shape);
    return member.shape;
  }

  reorder(id: string, front: boolean): Shape {
    const { shape, siblings } = this.locate(id);
    siblings.remove(shape);
    if (front) siblings.append(shape);
    else siblings.prepend(shape);
    return shape;
  }

  private locations(): Map<string, Location> {
    const locations = new Map<string, Location>();
    this.index(this.root, locations);
    return locations;
  }

  private index(siblings: ShapeList, locations: Map<string, Location>, parent?: Shape): void {
    for (const shape of siblings) {
      this.requireUnused(shape.id, locations);
      locations.set(shape.id, { shape, siblings, parent, order: locations.size });
      if (shape.children) this.index(shape.children, locations, shape);
    }
  }

  private require(id: string, locations: ReadonlyMap<string, Location>): Location {
    const location = locations.get(id);
    if (!location) throw new Error(`no such shape: ${id}`);
    return location;
  }

  private requireContainer(id: string, locations: ReadonlyMap<string, Location>): Shape & { children: ShapeList } {
    const target = locations.get(id)?.shape;
    if (!target) throw new Error(`no such container: ${id}`);
    if (!target.children) throw new Error(`not a container: ${id}`);
    return target as Shape & { children: ShapeList };
  }

  private requireUnused(id: string, locations: ReadonlyMap<string, Location>): void {
    SvgValue.id(id);
    if (locations.has(id) || this.rootAttributes.get('id') === id) throw new Error(`id already exists: ${id}`);
  }
}
