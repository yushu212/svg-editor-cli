import type { SvgDocument } from '../model/SvgDocument';

export interface EditFeedback {
  readonly message: string;
  readonly undo?: string;
}

interface HistoryEntry {
  readonly before: SvgDocument;
  readonly after: SvgDocument;
  readonly message: string;
  readonly undo: string;
}

export class EditorSession {
  private document?: SvgDocument;
  private sourcePath?: string;
  private historyBlocked = false;
  private readonly past: HistoryEntry[] = [];
  private readonly future: HistoryEntry[] = [];

  get current(): SvgDocument {
    if (!this.document) throw new Error("no document. use 'init' or 'read' first");
    return this.document;
  }

  get readPath(): string | undefined {
    return this.sourcePath;
  }

  open(document: SvgDocument, sourcePath?: string): void {
    this.document = document;
    this.sourcePath = sourcePath;
    this.stopHistory();
  }

  resize(width: number, height: number): void {
    const resized = this.current.clone();
    resized.resize(width, height);
    this.document = resized;
    this.stopHistory();
  }

  stopHistory(): void {
    this.past.length = 0;
    this.future.length = 0;
    this.historyBlocked = true;
  }

  edit(operation: string, apply: (draft: SvgDocument) => EditFeedback): string {
    const before = this.current;
    const after = before.clone();
    const result = apply(after);
    this.past.push({
      before,
      after,
      message: result.message,
      undo: result.undo ?? `undone: ${operation}`,
    });
    this.document = after;
    this.future.length = 0;
    this.historyBlocked = false;
    return result.message;
  }

  undo(): string {
    this.requireHistory();
    const entry = this.past.pop();
    if (!entry) throw new Error('nothing to undo');
    this.document = entry.before;
    this.future.push(entry);
    return entry.undo;
  }

  redo(): string {
    this.requireHistory();
    const entry = this.future.pop();
    if (!entry) throw new Error('nothing to redo');
    this.document = entry.after;
    this.past.push(entry);
    return entry.message;
  }

  private requireHistory(): void {
    void this.current;
    if (this.historyBlocked) throw new Error('undo not allowed after io command');
  }
}
