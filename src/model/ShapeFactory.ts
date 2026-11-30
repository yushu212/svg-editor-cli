import { Circle } from './Circle';
import { Ellipse } from './Ellipse';
import { Group } from './Group';
import { Line } from './Line';
import { Rect } from './Rect';
import type { Shape } from './Shape';
import { TextShape } from './TextShape';

interface ShapeType {
  readonly geometry: readonly string[];
  readonly usage: string;
  readonly extra?: 'fill' | 'stroke' | 'text';
  make(id: string, geometry: readonly string[], content?: string): Shape;
}

export class ShapeFactory {
  private readonly types = new Map<string, ShapeType>([
    ['rect', { geometry: ['x', 'y', 'width', 'height'], usage: '<x> <y> <w> <h> [fill]', extra: 'fill',
      make: (id, geometry) => new Rect(id, geometry) }],
    ['circle', { geometry: ['cx', 'cy', 'r'], usage: '<cx> <cy> <r> [fill]', extra: 'fill',
      make: (id, geometry) => new Circle(id, geometry) }],
    ['ellipse', { geometry: ['cx', 'cy', 'rx', 'ry'], usage: '<cx> <cy> <rx> <ry> [fill]', extra: 'fill',
      make: (id, geometry) => new Ellipse(id, geometry) }],
    ['line', { geometry: ['x1', 'y1', 'x2', 'y2'], usage: '<x1> <y1> <x2> <y2> [stroke]', extra: 'stroke',
      make: (id, geometry) => new Line(id, geometry) }],
    ['text', { geometry: ['x', 'y'], usage: '<x> <y> "content"', extra: 'text',
      make: (id, geometry, content) => new TextShape(id, geometry, content) }],
    ['g', { geometry: [], usage: '', make: id => new Group(id) }],
  ]);

  create(tag: string, id: string, args: readonly string[]): Shape {
    const type = this.require(tag);
    const min = type.geometry.length + (type.extra === 'text' ? 1 : 0);
    const max = type.geometry.length + (type.extra === undefined ? 0 : 1);
    if (args.length < min || args.length > max) {
      const usage = `create ${tag} <id> ${type.usage}`.trimEnd();
      throw new Error(`usage: ${usage} [in <containerId>]`);
    }
    const extraValue = args[type.geometry.length];
    const shape = type.make(id, args.slice(0, type.geometry.length), extraValue);
    if (extraValue !== undefined && type.extra && type.extra !== 'text') {
      shape.setAttribute(type.extra, extraValue);
    }
    return shape;
  }

  fromSvg(tag: string, id: string, attributes: ReadonlyMap<string, string>, text: string): Shape {
    const type = this.require(tag);
    const shape = type.make(id, [], text);
    if (shape.textContent === undefined && text.trim()) {
      throw new Error(`unexpected text in <${tag}>`);
    }
    for (const [name, value] of attributes) {
      const pixels = type.geometry.includes(name) || name === 'stroke-width';
      shape.loadAttribute(name, pixels ? value.trim().replace(/px$/, '') : value);
    }
    return shape;
  }

  private require(tag: string): ShapeType {
    const found = this.types.get(tag);
    if (!found) throw new Error(`unknown shape type: ${tag} (is the plugin loaded?)`);
    return found;
  }
}
