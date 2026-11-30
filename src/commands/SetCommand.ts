import type { SvgDocument } from '../model/SvgDocument';
import type { CommandArguments } from './CommandArguments';
import { EditCommand } from './EditCommand';
import type { EditFeedback } from './EditorSession';

export class SetCommand extends EditCommand {
  constructor() {
    super('set', 'set <id> <attr> <value>');
  }

  protected apply(draft: SvgDocument, args: CommandArguments): EditFeedback {
    const values = args.values;
    this.count(values, 3);
    const { shape } = draft.locate(values[0]!);
    const name = values[1]!;
    const previous = name === 'text' ? JSON.stringify(shape.textContent) : shape.svgAttributes().get(name);
    const updated = shape.setAttribute(name, values[2]!);
    return {
      message: `${shape.label} updated: ${name}=${updated}`,
      undo: previous === undefined ? `${shape.label} unset: ${name}` : `${shape.label} updated: ${name}=${previous}`,
    };
  }
}
