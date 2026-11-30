import type { SvgDocument } from '../model/SvgDocument';
import type { CommandArguments } from './CommandArguments';
import { EditCommand } from './EditCommand';
import type { EditFeedback } from './EditorSession';

export class ReorderCommand extends EditCommand {
  constructor(name: 'front' | 'back', private readonly front: boolean) {
    super(name, `${name} <id>`);
  }

  protected apply(draft: SvgDocument, args: CommandArguments): EditFeedback {
    const values = args.values;
    this.count(values, 1);
    const shape = draft.reorder(values[0]!, this.front);
    return { message: `${shape.label} sent to ${this.name}` };
  }
}
