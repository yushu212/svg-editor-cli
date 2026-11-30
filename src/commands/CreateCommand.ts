import type { ShapeFactory } from '../model/ShapeFactory';
import type { SvgDocument } from '../model/SvgDocument';
import type { CommandArguments } from './CommandArguments';
import { EditCommand } from './EditCommand';
import type { EditFeedback } from './EditorSession';

export class CreateCommand extends EditCommand {
  constructor(private readonly factory: ShapeFactory) {
    super('create', 'create <type> <id> [params…] [in <containerId>]');
  }

  protected apply(draft: SvgDocument, args: CommandArguments): EditFeedback {
    const { values, parentId } = args.creation();
    this.count(values, 2, Infinity);
    const [type, id, ...params] = values as [string, string, ...string[]];
    const shape = this.factory.create(type, id, params);
    const parent = draft.insert(shape, parentId);
    return {
      message: `${shape.label} created${parent ? ` in ${parent.label}` : ''}`,
      undo: `${shape.label} removed`,
    };
  }
}
