import { SvgDocument } from '../model/SvgDocument';
import { SvgValue } from '../model/SvgValue';
import { Command } from './Command';
import type { CommandArguments } from './CommandArguments';
import type { EditorSession } from './EditorSession';

export class InitCommand extends Command {
  constructor() {
    super('init', 'init [w] [h]');
  }

  execute(session: EditorSession, args: CommandArguments): string {
    const values = args.values;
    this.count(values, 0, 2);
    const width = values[0] === undefined ? 800 : SvgValue.number(values[0], 'width');
    const height = values[1] === undefined ? 600 : SvgValue.number(values[1], 'height');
    const document = new SvgDocument(width, height);
    session.open(document);
    return `canvas ${document.dimensions} created`;
  }
}
