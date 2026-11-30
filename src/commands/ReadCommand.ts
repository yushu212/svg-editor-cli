import { resolve } from 'node:path';
import type { SvgFiles } from '../io/SvgFiles';
import { Command } from './Command';
import type { CommandArguments } from './CommandArguments';
import type { EditorSession } from './EditorSession';

export class ReadCommand extends Command {
  constructor(private readonly files: SvgFiles) {
    super('read', 'read <file.svg>');
  }

  execute(session: EditorSession, args: CommandArguments): string {
    const values = args.values;
    this.count(values, 1);
    const file = values[0]!;
    const { document, warnings } = this.files.read(file);
    const message = `read ${file} (${document.elementCount} elements)`;
    session.open(document, resolve(file));
    return [...warnings, message].join('\n');
  }
}
