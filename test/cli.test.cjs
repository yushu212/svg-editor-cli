const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { test } = require('node:test');

const cli = resolve(__dirname, '../dist/cli/main.js');

function run(commands, cwd) {
  return execFileSync(process.execPath, [cli], {
    cwd, input: commands.join('\n') + '\n', encoding: 'utf8',
  }).trimEnd();
}

function scratch(t) {
  const directory = mkdtempSync(join(tmpdir(), 'svg-editor-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

test('help lists every command and comments are ignored', () => {
  const commands = run(['  # replay a script', '', 'help']).split('\n').map(line => line.split(' ')[0]);
  assert.deepEqual(commands, [
    'init', 'read', 'save', 'canvas', 'create', 'delete', 'move', 'scale', 'set', 'group',
    'ungroup', 'addto', 'front', 'back', 'tree', 'show', 'undo', 'redo', 'help',
  ]);
  assert.equal(run(['tree', 'create rect a 0 0 1 1', 'undo']), Array(3)
    .fill("error: no document. use 'init' or 'read' first").join('\n'));
});

test('creates all six built-in types and validates case-sensitive IDs and parents', () => {
  const output = run([
    'init', 'create g scene', 'create rect R 10.5 -2 40 20 in scene',
    'create circle r 100 80 12 red in scene', 'create ellipse oval 1 2 3 4',
    'create line edge 1 2 3 4 black', 'create text label 12 34 "开始 in scene" in scene',
    'create rect R 0 0 10 10', 'create g bad in missing', 'create g bad in r', 'create box b', 'tree',
  ]);
  assert.match(output, /error: id already exists: R/);
  assert.match(output, /error: no such container: missing/);
  assert.match(output, /error: not a container: r/);
  assert.match(output, /error: unknown shape type: box \(is the plugin loaded\?\)/);
  assert.match(output, /g#scene\n│   ├── rect#R  x=10.5 y=-2 w=40 h=20\n│   ├── circle#r  cx=100 cy=80 r=12 fill=red\n│   └── text#label  \(12,34\) "开始 in scene"/);
  assert.match(output, /ellipse#oval  cx=1 cy=2 rx=3 ry=4/);
  assert.match(output, /line#edge  \(1,2\) -> \(3,4\) stroke=black/);
});

test('recursively moves, scales, styles and removes groups through ordinary shape commands', () => {
  const output = run([
    'init', 'create g scene', 'create g nested in scene', 'create circle c 1 2 3 in nested',
    'create line l -1 2 3 4 in scene', 'move scene 10 -1', 'scale scene 2',
    'set scene fill #eee', 'show scene', 'tree scene', 'delete scene',
    'tree', 'undo', 'show c', 'redo', 'show c',
  ]);
  assert.match(output, /g#scene  parent=svg\n  fill=#eee\n  children=2/);
  assert.match(output, /└── circle#c  cx=22 cy=2 r=6/);
  assert.match(output, /line#l  \(18,2\) -> \(26,6\)/);
  assert.match(output, /svg \(800x600\)\ng#scene restored into svg\ncircle#c  parent=g#nested\n  cx=22 cy=2 r=6/);
  assert.match(output, /error: no such shape: c$/);
});

test('group and undo preserve the full tree and relative sibling order', () => {
  const output = run([
    'init', 'create g outer', 'create rect a 0 0 1 1 in outer', 'create circle b 0 0 1 in outer',
    'create rect c 0 0 1 1', 'tree', 'group pair c a', 'tree pair', 'undo', 'tree', 'redo', 'tree pair',
  ]);
  const tree = 'svg (800x600)\n├── g#outer\n│   ├── rect#a  x=0 y=0 w=1 h=1\n│   └── circle#b  cx=0 cy=0 r=1\n└── rect#c  x=0 y=0 w=1 h=1';
  const pair = 'g#pair\n├── rect#a  x=0 y=0 w=1 h=1\n└── rect#c  x=0 y=0 w=1 h=1';
  assert.equal(output.split(tree).length - 1, 2);
  assert.equal(output.split(pair).length - 1, 2);
});

test('addto, ungroup, front and back preserve sibling positions and reject cycles', () => {
  const output = run([
    'init', 'create g top', 'create rect a 0 0 1 1 in top', 'create g inner in top',
    'create text b 3 4 "b" in inner', 'create ellipse c 1 2 3 4 in top',
    'addto inner top', 'group bad b top', 'ungroup top', 'ungroup inner', 'tree top',
    'front a', 'back c', 'tree top', 'undo', 'undo', 'undo', 'tree top',
    'addto inner c', 'show c',
  ]);
  assert.equal((output.match(/error: cannot group a container into its own descendant: top/g) ?? []).length, 2);
  assert.match(output, /error: cannot ungroup top-level container: top/);
  assert.match(output, /g#top\n├── rect#a[^\n]*\n├── text#b[^\n]*\n└── ellipse#c/);
  assert.match(output, /g#top\n├── ellipse#c[^\n]*\n├── text#b[^\n]*\n└── rect#a/);
  assert.match(output, /g#top\n├── rect#a[^\n]*\n├── g#inner\n│   └── text#b[^\n]*\n└── ellipse#c/);
  assert.match(output, /ellipse#c  parent=g#inner/);
});

test('invalid commands preserve redo and a new edit invalidates it', () => {
  const output = run([
    'init', 'create text label 2 3 "早上好"', 'set label text "下午好"', 'undo',
    'set label id new-id', 'move label bad 2', 'scale label -1', 'set label stroke-width -1', 'tree',
    'redo', 'show label', 'undo', 'set label text ""', 'redo', 'show label',
  ]);
  assert.match(output, /error: unknown attribute: id/);
  assert.match(output, /error: dx must be a finite number/);
  assert.match(output, /error: scale factor must be positive/);
  assert.match(output, /error: stroke-width must be non-negative/);
  assert.match(output, /text#label updated: text="下午好"\ntext#label  parent=svg/);
  assert.match(output, /error: nothing to redo\ntext#label  parent=svg\n  x=2 y=3\n  text=""$/);
});

test('an overflow mid-edit rolls back changes to all descendants', () => {
  const output = run([
    'init', 'create g g', 'create rect a 1 2 3 4 in g', 'create circle b 1e308 0 1 in g',
    'scale g 2', 'show a', 'undo', 'tree',
  ]);
  assert.match(output, /error: cx must be a finite number\nrect#a  parent=g#g\n  x=1 y=2 width=3 height=4/);
  assert.match(output, /circle#b removed\nsvg \(800x600\)/);
});

test('coordinate queries skip history and changing the canvas is an undo barrier', () => {
  const output = run([
    'init 320.5 220', 'undo', 'create g top', 'canvas', 'undo', 'redo', 'canvas 500 300',
    'redo', 'create rect r 0 0 1 1', 'undo', 'tree', 'undo',
  ]);
  assert.equal((output.match(/error: undo not allowed after io command/g) ?? []).length, 2);
  assert.match(output, /canvas 320.5x220\ng#top removed\ng#top created/);
  assert.match(output, /svg \(500x300\)\n└── g#top\nerror: nothing to undo$/);
});

test('read reserves supplied IDs before issuing warnings and default save uses the input path', t => {
  const cwd = scratch(t);
  writeFileSync(join(cwd, 'input with spaces.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="320px" height="180"><g><rect width="10" height="10"/><rect id="rect1"/><ellipse id="e" cx="2"/></g></svg>');
  const output = run([
    'read "input with spaces.svg"', 'undo', 'set rect2 fill #707070', 'save',
    'undo', 'read "input with spaces.svg"', 'tree',
  ], cwd);
  assert.match(output, /^warning: assigned id g1 to unnamed <g>\nwarning: assigned id rect2 to unnamed <rect>\nread input with spaces.svg \(4 elements\)/);
  assert.equal((output.match(/^warning:/gm) ?? []).length, 2);
  assert.equal((output.match(/error: undo not allowed after io command/g) ?? []).length, 2);
  assert.match(output, /saved to input with spaces.svg \(4 elements\)/);
  assert.match(readFileSync(join(cwd, 'input with spaces.svg'), 'utf8'), /<rect id="rect2" width="10" height="10" fill="#707070"\/>/);
});

test('save and read round-trip text, attributes and z-order using standard SVG', t => {
  const cwd = scratch(t);
  const output = run([
    'init 640 400', 'create g flow', 'create rect r 0 0 10 20 in flow', 'create line l 0 0 8 8 in flow',
    String.raw`create text label 2 3 "甲 & 乙 <丙> \"引号\"" in flow`,
    'back label', 'set r stroke-width 2.5', 'tree', 'save "flow & demo.svg"',
    'read "flow & demo.svg"', 'tree', 'show label',
  ], cwd);
  const xml = readFileSync(join(cwd, 'flow & demo.svg'), 'utf8');
  assert.match(xml, /xmlns="http:\/\/www.w3.org\/2000\/svg" width="640" height="400" viewBox="0 0 640 400"/);
  assert.match(xml, /甲 &amp; 乙 &lt;丙&gt; &quot;引号&quot;/);
  assert.match(xml, /<line id="l" x1="0" y1="0" x2="8" y2="8"\/>/);
  assert.match(xml, /<rect id="r" x="0" y="0" width="10" height="20" stroke-width="2.5"\/>/);
  const trees = [...output.matchAll(/svg \(640x400\)(?:\n[└ │├].*)+/g)].map(match => match[0]);
  assert.equal(trees.length, 2);
  assert.equal(trees[0], trees[1]);
  assert.match(output, /text#label  parent=g#flow/);
});

test('unsuccessful IO does not replace the document or clear redo', t => {
  const cwd = scratch(t);
  writeFileSync(join(cwd, 'duplicate.svg'), '<svg><rect id="r"/><g id="r"/></svg>');
  writeFileSync(join(cwd, 'broken.svg'), '<svg><g></svg>');
  const output = run([
    'init', 'create g old', 'undo', 'read missing.svg', 'read duplicate.svg',
    'read broken.svg', 'save missing/out.svg', 'save', 'redo', 'tree',
  ], cwd);
  assert.match(output, /error: cannot read file: missing.svg\nerror: id already exists: r\nerror: [^\n]+\nerror: cannot write file: missing\/out.svg\nerror: no read path/);
  assert.match(output, /g#old created\nsvg \(800x600\)\n└── g#old$/);
});

test('external viewBox and nested transforms survive editing, save and read', t => {
  const cwd = scratch(t);
  writeFileSync(join(cwd, 'import.svg'), '<s:svg xmlns:s="http://www.w3.org/2000/svg" width="600" height="300" viewBox="10, 20  100 50"><s:g id="scene"><s:g id="node" transform="translate(3,4)"><s:text id="label" x="1" y="2" font-size="16"><![CDATA[ A & B ]]></s:text></s:g></s:g></s:svg>');
  const output = run([
    'read import.svg', 'move node 5 6', 'scale node 2', 'ungroup node',
    'canvas 800 400', 'save exported.svg', 'read exported.svg', 'tree', 'show label',
  ], cwd);
  const svg = readFileSync(join(cwd, 'exported.svg'), 'utf8');
  assert.match(svg, /width="800" height="400" viewBox="10 20 100 50"/);
  assert.match(svg, /transform="scale\(2\) translate\(5,6\) translate\(3,4\) scale\(0\.5\)"/);
  assert.match(output, /text#label  \(2,4\) " A & B "/);
  assert.match(output, /font-size="16"/);
});

test('double-quote errors leave the current document intact', () => {
  const output = run([
    'init', 'create text t 0 0 "unfinished', 'create text t 0 0 "finished"suffix',
    'create text t 0 0 ""', 'create rect r 1 2 -3 4', 'tree',
  ]);
  assert.match(output, /error: unterminated double quote\nerror: expected space after quoted argument/);
  assert.match(output, /error: width must be non-negative\nsvg \(800x600\)\n└── text#t  \(0,0\) ""$/);
});
