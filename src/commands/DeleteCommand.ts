import type { SvgDocument } from '../model/SvgDocument';
import type { CommandArguments } from './CommandArguments';
import { EditCommand } from './EditCommand';
import type { EditFeedback } from './EditorSession';

export class DeleteCommand extends EditCommand {
  constructor() {
    super('delete', 'delete <id>');
  }

  protected apply(draft: SvgDocument, args: CommandArguments): EditFeedback {
    const values = args.values;
    this.count(values, 1);
    const { shape, parent } = draft.delete(values[0]!);
    return { message: `${shape.label} deleted`, undo: `${shape.label} restored into ${parent?.label ?? 'svg'}` };
  }
}
