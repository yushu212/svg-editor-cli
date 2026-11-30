import { Command } from './Command';
import type { CommandArguments } from './CommandArguments';
import type { EditorSession } from './EditorSession';
import type { ShapeDisplay } from './ShapeDisplay';

export class ShowCommand extends Command {
  constructor(private readonly display: ShapeDisplay) {
    super('show', 'show <id>');
  }

  execute(session: EditorSession, args: CommandArguments): string {
    const document = session.current;
    const values = args.values;
    this.count(values, 1);
    return this.display.show(document, values[0]!);
  }
}
