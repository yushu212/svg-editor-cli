import { CommandArguments, type CommandToken } from '../commands/CommandArguments';
import type { Command } from '../commands/Command';
import type { EditorSession } from '../commands/EditorSession';
import { HelpCommand } from '../commands/HelpCommand';

export class CommandLine {
  private readonly commands: Map<string, Command>;

  constructor(private readonly session: EditorSession, commands: readonly Command[]) {
    this.commands = new Map([...commands, new HelpCommand(commands)].map(command => [command.name, command]));
  }

  run(line: string): string | undefined {
    const input = line.trim();
    if (!input || input.startsWith('#')) return undefined;
    try {
      const [name, ...tokens] = this.tokenize(input);
      const command = name && this.commands.get(name.value);
      if (!command) throw new Error(`unknown command: ${name?.value}`);
      return command.execute(this.session, new CommandArguments(tokens));
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      return `error: ${detail.replace(/[\r\n]+/g, ' ')}`;
    }
  }

  private tokenize(input: string): CommandToken[] {
    const tokens: CommandToken[] = [];
    let cursor = 0;
    while (cursor < input.length) {
      if (/\s/.test(input[cursor]!)) {
        cursor++;
        continue;
      }

      const quoted = input[cursor] === '"';
      const [value, end] = quoted ? this.quoted(input, cursor) : this.bare(input, cursor);
      tokens.push({ value, quoted });
      cursor = end;
    }
    return tokens;
  }

  private quoted(input: string, start: number): [string, number] {
    let value = '';
    for (let cursor = start + 1; cursor < input.length; cursor++) {
      const character = input[cursor]!;
      const next = input[cursor + 1];
      if (character === '"') {
        if (next !== undefined && !/\s/.test(next)) throw new Error('expected space after quoted argument');
        return [value, cursor + 1];
      }
      if (character === '\\' && (next === '"' || next === '\\')) {
        value += next;
        cursor++;
      } else {
        value += character;
      }
    }
    throw new Error('unterminated double quote');
  }

  private bare(input: string, start: number): [string, number] {
    let cursor = start;
    while (cursor < input.length && !/\s/.test(input[cursor]!)) {
      if (input[cursor] === '"') throw new Error('double quote must begin an argument');
      cursor++;
    }
    return [input.slice(start, cursor), cursor];
  }
}
