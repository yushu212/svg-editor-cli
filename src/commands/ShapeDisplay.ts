import type { Shape } from '../model/Shape';
import type { SvgDocument } from '../model/SvgDocument';

export class ShapeDisplay {
  tree(document: SvgDocument, id?: string): string {
    const lines: string[] = [];
    if (id === undefined) {
      lines.push(`svg (${document.dimensions})`);
      this.branches([...document.shapes], '', lines);
    } else {
      const { shape } = document.locate(id);
      lines.push(this.line(shape));
      this.branches([...(shape.children ?? [])], '', lines);
    }
    return lines.join('\n');
  }

  show(document: SvgDocument, id: string): string {
    const { shape, parent } = document.locate(id);
    const lines = [`${shape.label}  parent=${parent?.label ?? 'svg'}`];
    const detail = [shape.geometry, shape.styles];
    const visible = new Set(['fill', 'stroke', 'stroke-width', ...shape.geometry.split(' ').map(value => value.split('=')[0])]);
    for (const [name, value] of shape.svgAttributes()) {
      if (!visible.has(name)) detail.push(`${name}=${JSON.stringify(value)}`);
    }
    if (shape.textContent !== undefined) detail.push(`text=${JSON.stringify(shape.textContent)}`);
    if (shape.children) detail.push(`children=${shape.children.length}`);
    for (const value of detail) if (value) lines.push(`  ${value}`);
    return lines.join('\n');
  }

  private branches(shapes: readonly Shape[], indent: string, lines: string[]): void {
    for (const [index, shape] of shapes.entries()) {
      const last = index === shapes.length - 1;
      lines.push(`${indent}${last ? '└──' : '├──'} ${this.line(shape)}`);
      if (shape.children) this.branches([...shape.children], indent + (last ? '    ' : '│   '), lines);
    }
  }

  private line(shape: Shape): string {
    const details = [shape.inlineGeometry, shape.styles].filter(Boolean);
    return details.length ? `${shape.label}  ${details.join(' ')}` : shape.label;
  }
}
