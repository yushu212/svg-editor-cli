import { SaxesParser, type SaxesTagNS } from 'saxes';
import type { Shape } from '../model/Shape';
import type { ShapeFactory } from '../model/ShapeFactory';
import { ShapeList } from '../model/ShapeList';
import { SvgDocument } from '../model/SvgDocument';
import { SvgValue } from '../model/SvgValue';

interface XmlElement {
  readonly tag: string;
  readonly attributes: Map<string, string>;
  readonly children: XmlElement[];
  text: string;
}

export interface DecodedSvg {
  readonly document: SvgDocument;
  readonly warnings: string[];
}

const svgNamespace = 'http://www.w3.org/2000/svg';
const xmlNamespace = 'http://www.w3.org/XML/1998/namespace';
const supportedAttributes = new Set([
  'id', 'x', 'y', 'width', 'height', 'viewBox', 'preserveAspectRatio',
  'cx', 'cy', 'r', 'rx', 'ry', 'x1', 'y1', 'x2', 'y2',
  'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity',
  'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset',
  'transform', 'opacity', 'visibility', 'display', 'color',
  'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline',
]);

export class SvgCodec {
  constructor(private readonly factory: ShapeFactory) {}

  decode(source: string): DecodedSvg {
    const root = this.parse(source);
    const reserved = new Set<string>();
    this.collectIds(root, reserved);

    const warnings: string[] = [];
    const counters = new Map<string, number>();
    const shapes = root.children.map(child => this.buildShape(child, reserved, counters, warnings));
    const viewBox = this.viewBox(root.attributes.get('viewBox'));
    const width = this.dimension(root.attributes.get('width'), viewBox?.[2] ?? 800, 'width');
    const height = this.dimension(root.attributes.get('height'), viewBox?.[3] ?? 600, 'height');
    const preservedViewBox = viewBox?.join(' ');
    for (const name of ['width', 'height', 'viewBox']) root.attributes.delete(name);
    return {
      document: new SvgDocument(
        width, height, new ShapeList(shapes),
        preservedViewBox === `0 0 ${width} ${height}` ? undefined : preservedViewBox,
        root.attributes,
      ),
      warnings,
    };
  }

  encode(document: SvgDocument): string {
    const lines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<svg xmlns="${svgNamespace}" width="${document.width}" height="${document.height}" viewBox="${document.viewBox}"${this.attributes(document.svgAttributes())}>`,
    ];
    for (const shape of document.shapes) this.writeShape(shape, '  ', lines);
    lines.push('</svg>', '');
    return lines.join('\n');
  }

  private parse(source: string): XmlElement {
    const parser = new SaxesParser({ xmlns: true });
    const stack: XmlElement[] = [];
    let root: XmlElement | undefined;
    let namespace = '';
    parser.on('error', error => { throw error; });
    parser.on('doctype', () => { throw new Error('DOCTYPE is unsupported'); });
    parser.on('opentag', tag => {
      if (!root) {
        if (tag.local !== 'svg' || (tag.uri !== '' && tag.uri !== svgNamespace)) {
          throw new Error('expected an <svg> root');
        }
        namespace = tag.uri;
      }
      if (tag.uri !== namespace) throw new Error(`unsupported namespace on <${tag.name}>`);
      const element: XmlElement = {
        tag: tag.local, attributes: this.readAttributes(tag), children: [], text: '',
      };
      const parent = stack.at(-1);
      if (parent) parent.children.push(element);
      else root = element;
      stack.push(element);
    });
    parser.on('closetag', () => { stack.pop(); });
    const addText = (value: string): void => {
      const element = stack.at(-1);
      if (element) element.text += value;
    };
    parser.on('text', addText);
    parser.on('cdata', addText);
    parser.write(source).close();
    if (!root) throw new Error('expected an <svg> root');
    if (root.text.trim()) throw new Error('unexpected text in <svg>');
    return root;
  }

  private readAttributes(tag: SaxesTagNS): Map<string, string> {
    const attributes = new Map<string, string>();
    for (const attribute of Object.values(tag.attributes)) {
      if (attribute.uri === 'http://www.w3.org/2000/xmlns/') continue;
      const isLocal = attribute.uri === '' &&
        (supportedAttributes.has(attribute.name) || /^data-[a-zA-Z0-9_.-]+$/.test(attribute.name));
      const isXml = attribute.uri === xmlNamespace && ['space', 'lang'].includes(attribute.local);
      if (!isLocal && !isXml) throw new Error(`unsupported SVG attribute: ${attribute.name}`);
      attributes.set(isXml ? `xml:${attribute.local}` : attribute.name, attribute.value);
    }
    return attributes;
  }

  private collectIds(element: XmlElement, reserved: Set<string>): void {
    const id = element.attributes.get('id');
    if (id) {
      SvgValue.id(id);
      if (reserved.has(id)) throw new Error(`id already exists: ${id}`);
      reserved.add(id);
    }
    for (const child of element.children) this.collectIds(child, reserved);
  }

  private buildShape(
    element: XmlElement,
    reserved: Set<string>,
    counters: Map<string, number>,
    warnings: string[],
  ): Shape {
    const id = element.attributes.get('id') || this.allocateId(element.tag, reserved, counters, warnings);
    element.attributes.delete('id');
    const shape = this.factory.fromSvg(element.tag, id, element.attributes, element.text);
    if (element.children.length) {
      const children = shape.children;
      if (!children) throw new Error(`<${element.tag}> cannot contain child elements`);
      for (const child of element.children) children.append(this.buildShape(child, reserved, counters, warnings));
    }
    return shape;
  }

  private allocateId(tag: string, reserved: Set<string>, counters: Map<string, number>, warnings: string[]): string {
    let ordinal = counters.get(tag) ?? 0;
    let id: string;
    do {
      id = `${tag}${++ordinal}`;
    } while (reserved.has(id));
    counters.set(tag, ordinal);
    reserved.add(id);
    warnings.push(`warning: assigned id ${id} to unnamed <${tag}>`);
    return id;
  }

  private dimension(value: string | undefined, fallback: number, name: string): number {
    return value === undefined ? fallback : SvgValue.positive(SvgValue.number(value.trim().replace(/px$/, ''), name), name);
  }

  private viewBox(value: string | undefined): number[] | undefined {
    if (value === undefined) return undefined;
    const parts = value.trim().split(/\s*,\s*|\s+/);
    if (parts.length !== 4) throw new Error('viewBox must have four numbers');
    const values = parts.map(part => SvgValue.number(part, 'viewBox value'));
    SvgValue.positive(values[2]!, 'viewBox width');
    SvgValue.positive(values[3]!, 'viewBox height');
    return values;
  }

  private writeShape(shape: Shape, indent: string, lines: string[]): void {
    const start = `${indent}<${shape.tag} id="${this.escape(shape.id)}"${this.attributes(shape.svgAttributes())}`;
    const children = shape.children;
    if (children?.length) {
      lines.push(`${start}>`);
      for (const child of children) this.writeShape(child, indent + '  ', lines);
      lines.push(`${indent}</${shape.tag}>`);
    } else if (shape.textContent !== undefined) {
      lines.push(`${start}>${this.escape(shape.textContent)}</${shape.tag}>`);
    } else {
      lines.push(`${start}/>`);
    }
  }

  private attributes(attributes: ReadonlyMap<string, string>): string {
    return [...attributes].map(([name, value]) => ` ${name}="${this.escape(value)}"`).join('');
  }

  private escape(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/\t/g, '&#9;').replace(/\n/g, '&#10;').replace(/\r/g, '&#13;');
  }
}
