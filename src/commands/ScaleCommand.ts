import type { SvgDocument } from '../model/SvgDocument';
import { SvgValue } from '../model/SvgValue';
import type { CommandArguments } from './CommandArguments';
import { EditCommand } from './EditCommand';
import type { EditFeedback } from './EditorSession';

export class ScaleCommand extends EditCommand {
  constructor() {
    super('scale', 'scale <id> <factor>');
  }

  protected apply(draft: SvgDocument, args: CommandArguments): EditFeedback {
    const values = args.values;
    this.count(values, 2);
    const { shape } = draft.locate(values[0]!);
    const factor = SvgValue.number(values[1]!, 'scale factor');
    shape.scale(factor);
    return { message: `${shape.label} scaled by ${factor}`, undo: `${shape.label} scale restored` };
  }
}
