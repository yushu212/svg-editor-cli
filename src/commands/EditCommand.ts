import type { SvgDocument } from '../model/SvgDocument';
import { Command } from './Command';
import type { CommandArguments } from './CommandArguments';
import type { EditorSession, EditFeedback } from './EditorSession';

export abstract class EditCommand extends Command {
  execute(session: EditorSession, args: CommandArguments): string {
    return session.edit(this.name, draft => this.apply(draft, args));
  }

  protected abstract apply(draft: SvgDocument, args: CommandArguments): EditFeedback;
}
