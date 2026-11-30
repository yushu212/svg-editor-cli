import type { SvgDocument } from '../model/SvgDocument';
import { SvgValue } from '../model/SvgValue';
import type { CommandArguments } from './CommandArguments';
import { EditCommand } from './EditCommand';
import type { EditFeedback } from './EditorSession';

export class MoveCommand extends EditCommand {
  constructor() {
    super('move', 'move <id> <dx> <dy>');
  }

  protected apply(draft: SvgDocument, args: CommandArguments): EditFeedback {
    const values = args.values;
    this.count(values, 3);
    const { shape } = draft.locate(values[0]!);
    const dx = SvgValue.number(values[1]!, 'dx');
    const dy = SvgValue.number(values[2]!, 'dy');
    const origin = shape.clone().move(0, 0);
    const position = shape.move(dx, dy);
    const reverse = origin.startsWith('to ') ? origin : `by (${-dx},${-dy})`;
    return { message: `${shape.label} moved ${position}`, undo: `${shape.label} moved back ${reverse}` };
  }
}
