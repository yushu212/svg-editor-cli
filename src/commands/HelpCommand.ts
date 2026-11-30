import { Command } from './Command';
import type { CommandArguments } from './CommandArguments';
import type { EditorSession } from './EditorSession';

export class HelpCommand extends Command {
  constructor(private readonly commands: readonly Command[]) {
    super('help');
  }

  execute(_session: EditorSession, args: CommandArguments): string {
    this.count(args.values, 0);
    return [...this.commands, this].map(command => command.usage).join('\n');
  }
}
