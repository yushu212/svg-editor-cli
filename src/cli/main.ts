import { createInterface } from 'node:readline';
import { AddToCommand } from '../commands/AddToCommand';
import { CanvasCommand } from '../commands/CanvasCommand';
import { CreateCommand } from '../commands/CreateCommand';
import { DeleteCommand } from '../commands/DeleteCommand';
import { EditorSession } from '../commands/EditorSession';
import { GroupCommand } from '../commands/GroupCommand';
import { InitCommand } from '../commands/InitCommand';
import { MoveCommand } from '../commands/MoveCommand';
import { RedoCommand } from '../commands/RedoCommand';
import { ReadCommand } from '../commands/ReadCommand';
import { SaveCommand } from '../commands/SaveCommand';
import { ReorderCommand } from '../commands/ReorderCommand';
import { ScaleCommand } from '../commands/ScaleCommand';
import { SetCommand } from '../commands/SetCommand';
import { ShapeDisplay } from '../commands/ShapeDisplay';
import { ShowCommand } from '../commands/ShowCommand';
import { TreeCommand } from '../commands/TreeCommand';
import { UndoCommand } from '../commands/UndoCommand';
import { UngroupCommand } from '../commands/UngroupCommand';
import { SvgCodec } from '../io/SvgCodec';
import { SvgFiles } from '../io/SvgFiles';
import { ShapeFactory } from '../model/ShapeFactory';
import { CommandLine } from './CommandLine';

const display = new ShapeDisplay();
const factory = new ShapeFactory();
const files = new SvgFiles(new SvgCodec(factory));
const cli = new CommandLine(new EditorSession(), [
  new InitCommand(), new ReadCommand(files), new SaveCommand(files), new CanvasCommand(),
  new CreateCommand(factory), new DeleteCommand(), new MoveCommand(), new ScaleCommand(),
  new SetCommand(), new GroupCommand(), new UngroupCommand(), new AddToCommand(),
  new ReorderCommand('front', true), new ReorderCommand('back', false),
  new TreeCommand(display), new ShowCommand(display), new UndoCommand(), new RedoCommand(),
]);
const terminal = Boolean(process.stdin.isTTY && process.stdout.isTTY);
const input = createInterface({ input: process.stdin, output: process.stdout, prompt: 'svg> ', terminal });
if (terminal) {
  console.log("svg-editor 0.1 — type 'help' for commands");
  input.prompt();
}
input.on('line', line => {
  const result = cli.run(line);
  if (result !== undefined) console.log(result);
  if (terminal) input.prompt();
});
