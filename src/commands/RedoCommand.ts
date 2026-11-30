import { Command } from './Command';
import type { CommandArguments } from './CommandArguments';
import type { EditorSession } from './EditorSession';

export class RedoCommand extends Command {
  constructor() {
    super('redo');
  }

  execute(session: EditorSession, args: CommandArguments): string {
    this.count(args.values, 0);
    return session.redo();
  }
}
