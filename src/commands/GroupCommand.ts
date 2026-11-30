import type { SvgDocument } from '../model/SvgDocument';
import type { CommandArguments } from './CommandArguments';
import { EditCommand } from './EditCommand';
import type { EditFeedback } from './EditorSession';

export class GroupCommand extends EditCommand {
  constructor() {
    super('group', 'group <newGid> <id1> <id2>…');
  }

  protected apply(draft: SvgDocument, args: CommandArguments): EditFeedback {
    const values = args.values;
    this.count(values, 2, Infinity);
    const group = draft.group(values[0]!, values.slice(1));
    return { message: `${group.label} created with ${group.children.length} children` };
  }
}
