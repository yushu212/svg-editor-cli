import type { SvgDocument } from '../model/SvgDocument';
import type { CommandArguments } from './CommandArguments';
import { EditCommand } from './EditCommand';
import type { EditFeedback } from './EditorSession';

export class AddToCommand extends EditCommand {
  constructor() {
    super('addto', 'addto <gid> <id>');
  }

  protected apply(draft: SvgDocument, args: CommandArguments): EditFeedback {
    const values = args.values;
    this.count(values, 2);
    const shape = draft.addTo(values[0]!, values[1]!);
    return { message: `${shape.label} added to g#${values[0]}` };
  }
}
