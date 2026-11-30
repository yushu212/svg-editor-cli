export interface CommandToken {
  readonly value: string;
  readonly quoted: boolean;
}

export class CommandArguments {
  constructor(private readonly tokens: readonly CommandToken[]) {}

  get values(): string[] {
    return this.tokens.map(token => token.value);
  }

  creation(): { values: string[]; parentId?: string } {
    const marker = this.tokens.at(-2);
    if (this.tokens.length >= 4 && marker?.value === 'in' && !marker.quoted) {
      return { values: this.values.slice(0, -2), parentId: this.tokens.at(-1)?.value };
    }
    return { values: this.values };
  }
}
