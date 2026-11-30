import type { SvgFiles } from '../io/SvgFiles';
import { Command } from './Command';
import type { CommandArguments } from './CommandArguments';
import type { EditorSession } from './EditorSession';

export class SaveCommand extends Command {
  constructor(private readonly files: SvgFiles) {
    super('save', 'save [file.svg]');
  }

  execute(session: EditorSession, args: CommandArguments): string {
    const document = session.current;
    const values = args.values;
    this.count(values, 0, 1);
    const file = values[0] ?? session.readPath;
    if (file === undefined) throw new Error('no read path. use save <file.svg>');
    const message = `saved to ${file} (${document.elementCount} elements)`;
    this.files.save(file, document);
    session.stopHistory();
    return message;
  }
}
