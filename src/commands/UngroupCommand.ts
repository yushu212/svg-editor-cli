import type { SvgDocument } from '../model/SvgDocument';
import type { CommandArguments } from './CommandArguments';
import { EditCommand } from './EditCommand';
import type { EditFeedback } from './EditorSession';

export class UngroupCommand extends EditCommand {
  constructor() {
    super('ungroup', 'ungroup <gid>');
  }

  protected apply(draft: SvgDocument, args: CommandArguments): EditFeedback {
    const values = args.values;
    this.count(values, 1);
    const count = draft.ungroup(values[0]!);
    return { message: `g#${values[0]} ungrouped (${count} children)` };
  }
}
