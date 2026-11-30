import { Command } from './Command';
import type { CommandArguments } from './CommandArguments';
import type { EditorSession } from './EditorSession';
import type { ShapeDisplay } from './ShapeDisplay';

export class TreeCommand extends Command {
  constructor(private readonly display: ShapeDisplay) {
    super('tree', 'tree [id]');
  }

  execute(session: EditorSession, args: CommandArguments): string {
    const document = session.current;
    const values = args.values;
    this.count(values, 0, 1);
    return this.display.tree(document, values[0]);
  }
}
