import { accessSync, constants, existsSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { SvgDocument } from '../model/SvgDocument';
import type { DecodedSvg, SvgCodec } from './SvgCodec';

export class SvgFiles {
  constructor(private readonly codec: SvgCodec) {}

  read(file: string): DecodedSvg {
    let source: string;
    try {
      source = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(file));
    } catch {
      throw new Error(`cannot read file: ${file}`);
    }
    return this.codec.decode(source);
  }

  save(file: string, document: SvgDocument): void {
    const source = this.codec.encode(document);
    let temporaryDirectory: string | undefined;
    try {
      if (!file) throw new Error('empty path');
      const destination = resolve(file);
      let mode: number | undefined;
      if (existsSync(destination)) {
        accessSync(destination, constants.W_OK);
        mode = statSync(destination).mode & 0o777;
      }
      temporaryDirectory = mkdtempSync(join(dirname(destination), '.svg-editor-'));
      const temporaryFile = join(temporaryDirectory, 'document.svg');
      writeFileSync(temporaryFile, source, { encoding: 'utf8', mode });
      renameSync(temporaryFile, destination);
    } catch {
      throw new Error(`cannot write file: ${file}`);
    } finally {
      if (temporaryDirectory) {
        try {
          rmSync(temporaryDirectory, { recursive: true, force: true });
        } catch {
          // Cleanup cannot change whether the destination was committed.
        }
      }
    }
  }
}
