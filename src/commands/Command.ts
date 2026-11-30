import type { CommandArguments } from './CommandArguments';
import type { EditorSession } from './EditorSession';

export abstract class Command {
  protected constructor(readonly name: string, readonly usage: string = name) {}

  abstract execute(session: EditorSession, args: CommandArguments): string;

  protected count(args: readonly string[], min: number, max = min): void {
    if (args.length < min || args.length > max) throw new Error(`usage: ${this.usage}`);
  }
}
