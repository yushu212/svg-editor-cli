import { SvgValue } from '../model/SvgValue';
import { Command } from './Command';
import type { CommandArguments } from './CommandArguments';
import type { EditorSession } from './EditorSession';

export class CanvasCommand extends Command {
  constructor() {
    super('canvas', 'canvas [w] [h]');
  }

  execute(session: EditorSession, args: CommandArguments): string {
    const current = session.current;
    const values = args.values;
    this.count(values, 0, 2);
    if (!values.length) return `canvas ${current.dimensions}`;
    const width = SvgValue.number(values[0]!, 'width');
    const height = values[1] === undefined ? current.height : SvgValue.number(values[1], 'height');
    session.resize(width, height);
    return `canvas resized to ${session.current.dimensions}`;
  }
}
