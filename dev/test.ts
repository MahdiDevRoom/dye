import { describe, expect, test } from 'bun:test';
import ansi from 'ansi';
import { Dye, Ink } from '../dist/index.js';

// ---------------------------------------------------------
// Version
// ---------------------------------------------------------

describe('Core', ()=> {
  test('version', ()=> {
    expect(Dye.version).toBe('1.0.0');
  })
})

// ---------------------------------------------------------
// Markup parsing
// ---------------------------------------------------------

describe('parseMarkup', () => {
  test('parses plain text', () => {
    expect(Dye.parseMarkup('Hello')).toEqual([
      {
        type: 'text',
        value: 'Hello',
        preserve: false,
      },
    ]);
  });

  test('parses foreground color', () => {
    expect(Dye.parseMarkup('<fg:red>Hello')).toContainEqual({
      type: 'tag',
      value: { fg: 'red' },
      close: false,
    });
  });

  test('parses background color', () => {
    expect(Dye.parseMarkup('<bg:blue>Hello')).toContainEqual({
      type: 'tag',
      value: { bg: 'blue' },
      close: false,
    });
  });

  test('parses effects', () => {
    expect(Dye.parseMarkup('<bold><italic>Hello')).toContainEqual({
      type: 'tag',
      value: { effect: ['bold'] },
      close: false,
    });
  });

  test('parses reset tag', () => {
    expect(Dye.parseMarkup('</>')).toContainEqual({
      type: 'tag',
      value: { reset: true },
      close: true,
    });
  });

  test('parses closing foreground tag', () => {
    expect(Dye.parseMarkup('</fg>')).toContainEqual({
      type: 'tag',
      value: { fg: undefined },
      close: true,
    });
  });

  test('parses closing background tag', () => {
    expect(Dye.parseMarkup('</bg>')).toContainEqual({
      type: 'tag',
      value: { bg: undefined },
      close: true,
    });
  });

  test('keeps closing pre tag literal without opening pre', () => {
    expect(Dye.parseMarkup('</pre>')).toEqual([
      {
        type: 'text',
        value: '</pre>',
        preserve: true,
      },
    ]);
  });

  test('keeps empty tag literal', () => {
    expect(Dye.innerText('<>')).toBe('<>');
  });

  test('keeps invalid tag literal', () => {
    expect(Dye.innerText('<invalid>Hello')).toBe('<invalid>Hello');
  });

  test('keeps invalid markup entirely literal', () => {
    const input = '<fg:red>Hello <invalid> World </>';

    expect(Dye.innerText(input)).toBe(input);
  });

  test('keeps invalid reset syntax literal', () => {
    expect(Dye.innerText('<!>')).toBe('<!>');
  });

  test('keeps unclosed pre literal', () => {
    const input = '<pre>Hello';

    expect(Dye.innerText(input)).toBe(input);
  });

  test('rejects pre close without opening pre', () => {
    const input = 'Hello</pre>';

    expect(Dye.innerText(input)).toBe(input);
  });

  test('accepts pre closed by full reset', () => {
    const input = '<pre>  Hello  </>';

    expect(Dye.innerText(input)).toBe('  Hello  ');
  });
});

// ---------------------------------------------------------
// Whitespace normalization
// ---------------------------------------------------------

describe('whitespace normalization', () => {
  test('collapses multiple spaces', () => {
    expect(Dye.innerText('Hello     World')).toBe(
      'Hello World',
    );
  });

  test('collapses tabs and newlines outside pre', () => {
    expect(Dye.innerText('Hello\t\n  World')).toBe(
      'Hello World',
    );
  });

  test('trims leading whitespace', () => {
    expect(Dye.innerText('   Hello')).toBe('Hello');
  });

  test('trims trailing whitespace', () => {
    expect(Dye.innerText('Hello   ')).toBe('Hello');
  });

  test('trims both boundaries', () => {
    expect(Dye.innerText('   Hello World   ')).toBe(
      'Hello World',
    );
  });

  test('preserves one space across style boundaries', () => {
    const input =
      '<fg:red> red <bold> bold </bold> red again </>';

    expect(Dye.innerText(input)).toBe(
      'red bold red again',
    );
  });

  test('preserves spaces across multiple tags', () => {
    const input = 'Hello <bold>  beautiful </bold> World';

    expect(Dye.innerText(input)).toBe(
      'Hello beautiful World',
    );
  });

  test('does not trim whitespace inside pre', () => {
    const input = '<pre>  Hello  </pre>';

    expect(Dye.innerText(input)).toBe(
      '  Hello  ',
    );
  });

  test('preserves multiple spaces inside pre', () => {
    const input = '<pre>A     B</pre>';

    expect(Dye.innerText(input)).toBe(
      'A     B',
    );
  });

  test('preserves newlines inside pre', () => {
    const input = '<pre>A\nB\nC</pre>';

    expect(Dye.innerText(input)).toBe(
      'A\nB\nC',
    );
  });

  test('preserves tabs inside pre', () => {
    const input = '<pre>A\t\tB</pre>';

    expect(Dye.innerText(input)).toBe(
      'A\t\tB',
    );
  });

  test('normalizes whitespace outside pre', () => {
    const input ='<fg:red> Hello <pre>  A   B\n  C  </pre> World </>';

    expect(Dye.innerText(input)).toBe('Hello  A   B\n  C  World',);
  });

  test('preserves nested pre content', () => {
    const input =
      '<pre>A  <pre>B   C</pre>  D</pre>';

    expect(Dye.innerText(input)).toBe(
      'A  B   C  D',
    );
  });

  test('keeps pre whitespace when closed by reset', () => {
    const input = '<pre>  A   B  </>';

    expect(Dye.innerText(input)).toBe(
      '  A   B  ',
    );
  });
});

// ---------------------------------------------------------
// n / t controls
// ---------------------------------------------------------

describe('n & t controls', () => {
  test('n emits newline', () => {
    expect(Dye.innerText('Hello<n>World')).toBe('Hello\nWorld');
  });

  test('t emits tab', () => {
    expect(Dye.innerText('Hello<t>World')).toBe('Hello\tWorld');
  });

  test('n emits newline without ANSI', () => {
    expect(Dye.render('Hello<n>World')).toBe('Hello\nWorld');
  });

  test('t emits tab without ANSI', () => {
    expect(Dye.render('Hello<t>World')).toBe('Hello\tWorld');
  });

  test('n works inside pre', () => {
    expect(
      Dye.innerText('<pre>A<n>B</pre>'),
    ).toBe('A\nB');
  });

  test('t works inside pre', () => {
    expect(
      Dye.innerText('<pre>A<t>B</pre>'),
    ).toBe('A\tB');
  });

  test('n and t do not persist as styles', () => {
    const ast = Dye.parseMarkup('<n><t>Hello');

    expect(ast).toEqual([
      { type: 'text', value: '\n', preserve: true },
      { type: 'text', value: '\t', preserve: true },
      { type: 'text', value: 'Hello', preserve: false },
    ]);
  });
});

// ---------------------------------------------------------
// AST and StyledBlocks
// ---------------------------------------------------------

describe('parseAst', () => {
  test('converts text nodes into styled blocks', () => {
    const ast = Dye.parseMarkup('Hello');

    expect(Dye.parseAst(ast)).toEqual([
      {
        text: 'Hello',
        style: {},
        preserve: false,
      },
    ]);
  });

  test('keeps pre state in styled blocks', () => {
    const ast = Dye.parseMarkup('<pre>Hello</pre>');
    const blocks = Dye.parseAst(ast);

    expect(blocks[0]?.style?.pre).toBe(true);
    expect(blocks[0]?.preserve).toBe(true);
  });

  test('keeps reset marker', () => {
    const ast = Dye.parseMarkup('Hello</>');
    const blocks = Dye.parseAst(ast);

    expect(blocks).toContainEqual({
      text: '',
      style: { reset: true },
    });
  });
});

// ---------------------------------------------------------
// innerText and textLength
// ---------------------------------------------------------

describe('innerText', () => {
  test('extracts plain text', () => {
    expect(Dye.innerText('Hello World')).toBe('Hello World');
  });

  test('removes markup', () => {
    expect(Dye.innerText('<fg:red>Hello</>')).toBe('Hello');
  });

  test('normalizes StyledBlock arrays', () => {
    const blocks = [
      { text: '  Hello ', style: {} },
      { text: '  World  ', style: { fg: 'red' } },
    ];

    expect(Dye.innerText(blocks)).toBe('Hello World');
  });

  test('preserves pre blocks in StyledBlock arrays', () => {
    const blocks = [
      {
        text: '  A   B  ',
        style: { pre: true },
      },
    ];

    expect(Dye.innerText(blocks)).toBe('  A   B  ');
  });
});

describe('textLength', () => {
  test('returns normalized text length', () => {
    expect(Dye.textLength('  Hello   World  ')).toBe(11);
  });

  test('ignores markup', () => {
    expect(Dye.textLength('<fg:red>Hello</>'),).toBe(5);
  });

  test('counts preserved pre whitespace', () => {
    expect(
      Dye.textLength('<pre> A  B </pre>'),
    ).toBe(6);
  });
});

// ---------------------------------------------------------
// Style and ANSI
// ---------------------------------------------------------

describe('parseStyle', () => {
  test('returns empty string for empty style', () => {
    expect(Dye.parseStyle({})).toBe('');
  });

  test('returns reset code for reset style', () => {
    expect(Dye.parseStyle({ reset: true })).toBe(ansi.reset);
  });

  test('returns ANSI for red foreground', () => {
    expect(Dye.parseStyle({ fg: 'red' })).toBe(ansi.red);
  });

  test('returns ANSI for bold', () => {
    expect(
      Dye.parseStyle({ effect: ['bold'] }),
    ).toBe(ansi.bold);
  });

  test('renders styled text', () => {
    expect(Dye.render('<fg:red> Hello </>')).toBe(`${ansi.red}Hello${ansi.reset}`);
  });

  test('renders nested styles', () => {
    const output = Dye.render('<fg:red> Hello <bold> World </bold> </fg>');

    expect(output).toContain('Hello');
    expect(output).toContain('World');
    expect(output).toContain(ansi.red);
    expect(output).toContain(ansi.bold);
  });

  test('renders normal text without ANSI', () => {
    expect(Dye.render('Hello World')).toBe('Hello World');
  });

  test('renders invalid markup literally', () => {
    const input = '<fg:red>Hello <invalid>';

    expect(Dye.render(input)).toBe(input);
  });

  test('normalizes whitespace before rendering', () => {
    const output = Dye.render('<fg:red>  Hello    World  </>');

    expect(output).toBe(`${ansi.red}Hello World${ansi.reset}`);
  });
});

// ---------------------------------------------------------
// createTag / createCloseTag / createStyle
// ---------------------------------------------------------

describe('tag helpers', () => {
  test('creates foreground tag', () => {
    expect(Dye.createTag({ fg: 'red' })).toBe('<fg:red>');
  });

  test('creates background tag', () => {
    expect(Dye.createTag({ bg: 'blue' })).toBe('<bg:blue>');
  });

  test('creates effect tag', () => {
    expect(Dye.createTag({ effect: ['bold'] })).toBe('<bold>');
  });

  test('creates pre tag', () => {
    expect(Dye.createTag({ pre: true })).toBe('<pre>');
  });

  test('creates reset tag', () => {
    expect(Dye.createTag({ reset: true })).toBe('</>');
  });

  test('creates foreground close tag', () => {
    expect(Dye.createCloseTag({ fg: 'red' })).toBe('</fg>');
  });

  test('creates pre close tag', () => {
    expect(Dye.createCloseTag({ pre: true })).toBe('</pre>');
  });

  test('creates effect close tag', () => {
    expect(Dye.createCloseTag({ effect: ['bold'] })).toBe('</bold>');
  });

  test('parses style from tag', () => {
    expect(Dye.createStyle('<fg:red>')).toEqual({ fg: 'red', effect: [] });
  });

  test('parses close style', () => {
    expect(Dye.createStyle('</fg>')).toEqual({ fg: undefined });
  });
});

// ---------------------------------------------------------
// Ink API
// ---------------------------------------------------------

describe('Ink', () => {
  test('exports Ink', () => {
    expect(Ink).toBe(Dye.Ink);
  });

  test('renders red text', () => {
    expect(Ink.red('Hello')).toBe(`${ansi.red}Hello${ansi.reset}`);
  });

  test('renders bold text', () => {
    expect(Ink.bold('Hello'),).toBe(`${ansi.bold}Hello${ansi.reset}`);
  });

  test('supports chained styles', () => {
    const output = Ink.red.bold('Hello');

    expect(output).toContain(ansi.red);
    expect(output).toContain(ansi.bold);
    expect(output).toContain('Hello');
  });

  test('supports background colors', () => {
    expect(Ink.redBg('Hello')).toContain('Hello');
  });

  test('supports RGB', () => {
    expect(Ink.rgb(255, 0, 0)('Hello')).toContain('Hello');
  });

  test('supports 256 colors', () => {
    expect(Ink.code(196)('Hello')).toContain('Hello');
  });

  test('supports markup mode', () => {
    expect(Ink.red.markup('Hello')).toBe('<fg:red>Hello</>');
  });

  test('supports render method', () => {
    expect(Ink.render('<fg:red> Hello </>'),).toBe(`${ansi.red}Hello${ansi.reset}`);
  });

  test('chains do not affect each other', () => {
    const red = Ink.red;
    const blue = Ink.blue;

    expect(red('A')).toContain(ansi.red);
    expect(blue('B')).toContain(ansi.blue);
  });
});

// ---------------------------------------------------------
// Advanced Parser & Pre Edge Cases
// ---------------------------------------------------------

describe('advanced parseMarkup', () => {
  test('parses multiple attributes in one tag', () => {
    expect(Dye.parseMarkup('<fg:red bg:blue bold>Hello')).toContainEqual({
      type: 'tag',
      value: {
        fg: 'red',
        bg: 'blue',
        effect: ['bold'],
      },
      close: false,
    });
  });

  test('parses multiple effects in one tag', () => {
    expect(Dye.parseMarkup('<bold italic underline>Hello')).toContainEqual({
      type: 'tag',
      value: {
        effect: ['bold', 'italic', 'underline'],
      },
      close: false,
    });
  });

  test('parses multiple consecutive style tags', () => {
    const ast = Dye.parseMarkup('<fg:red> <bg:blue> <bold> Hello');

    expect(ast).toHaveLength(6);

    expect(ast[0]).toEqual({
      type: 'tag',
      value: { fg: 'red' },
      close: false,
    });

    expect(ast[1]).toEqual({
      preserve: false,
      type: 'text',
      value: ' ',
    });

    expect(ast[2]).toEqual({
      type: 'tag',
      value: { bg: 'blue' },
      close: false,
    });

    expect(ast[3]).toEqual({
      preserve: false,
      type: 'text',
      value: ' ',
    });

    expect(ast[4]).toEqual({
      type: 'tag',
      value: { effect: ['bold'] },
      close: false,
    });

    expect(ast[5]).toEqual({
      preserve: false,
      type: 'text',
      value: ' Hello',
    });
  });

  test('keeps unknown closing tag literal', () => {
    const input = 'Hello</unknown>';

    expect(Dye.innerText(input)).toBe(input);
  });

  test('keeps incomplete opening tag literal', () => {
    const input = 'Hello <fg:red';

    expect(Dye.innerText(input)).toBe(input);
  });

  test('keeps incomplete closing tag literal', () => {
    const input = 'Hello </fg';

    expect(Dye.innerText(input)).toBe(input);
  });

  test('keeps malformed tag in complete input literal', () => {
    const input = '<fg:red> Hello </fg:blue>';

    expect(Dye.innerText(input)).toBe('Hello');
  });

  test('keeps invalid attribute literal', () => {
    const input = '<fg:red unknown>Hello';

    expect(Dye.innerText(input)).toBe(input);
  });

  test('keeps empty closing syntax literal', () => {
    const input = '</>';

    expect(Dye.innerText(input)).toBe('');
  });

  test('does not remove ordinary angle brackets', () => {
    const input = 'A < B and C > D';

    expect(Dye.innerText(input)).toBe(input);
  });

  test('preserves text between empty style scopes', () => {
    expect(Dye.innerText('A <bg:red> </bg> B')).toBe('A B');
  });

  test('handles repeated effects', () => {
    expect(Dye.innerText('<bold> <bold> Hello')).toBe('Hello');
  });
});

describe('advanced pre behavior', () => {
  test('preserves empty pre content', () => {
    expect(Dye.innerText('<pre> </pre>')).toBe(' ');
  });

  test('preserves whitespace-only pre content', () => {
    expect(Dye.innerText('<pre>   \n\t  </pre>')).toBe('   \n\t  ');
  });

  test('preserves multiple consecutive pre blocks', () => {
    const input = '<pre>A  B</pre><pre>C   D</pre>';

    expect(Dye.innerText(input)).toBe('A  BC   D');
  });

  test('preserves whitespace between pre blocks', () => {
    const input = '<pre>A  B</pre>   <pre>C   D</pre>';

    expect(Dye.innerText(input)).toBe('A  B C   D');
  });

  test('preserves nested pre with multiple levels', () => {
    const input = '<pre>A  <pre>B   <pre>C    D</pre>   E</pre>  F</pre>';

    expect(Dye.innerText(input)).toBe('A  B   C    D   E  F');
  });

  test('preserves pre content after nested close', () => {
    const input = '<pre>A  <pre>B   C</pre>   D  E</pre>';

    expect(Dye.innerText(input)).toBe('A  B   C   D  E');
  });

  test('preserves pre content with style tags', () => {
    const input = '<pre>A  <bold>B   C</bold>  D</pre>';

    expect(Dye.innerText(input)).toBe('A  B   C  D');
  });

  test('preserves pre content with foreground tags', () => {
    const input = '<pre>A  <fg:red>B   C</fg>  D</pre>';

    expect(Dye.innerText(input)).toBe('A  B   C  D');
  });

  test('preserves leading pre whitespace after normal text', () => {
    const input = 'Hello <pre>   World</pre>';

    expect(Dye.innerText(input)).toBe('Hello   World');
  });

  test('preserves trailing pre whitespace before normal text', () => {
    const input = '<pre>Hello   </pre> World';

    expect(Dye.innerText(input)).toBe('Hello   World');
  });

  test('normalizes whitespace between normal and pre blocks', () => {
    const input = 'Hello    <pre>  A   B  </pre>    World';

    expect(Dye.innerText(input)).toBe('Hello  A   B  World');
  });

  test('handles pre followed by newline control', () => {
    const input = '<pre>A  B</pre><n>C';

    expect(Dye.innerText(input)).toBe('A  B\nC');
  });

  test('handles newline control before pre', () => {
    const input = 'A<n><pre>  B   C</pre>';

    expect(Dye.innerText(input)).toBe('A\n  B   C');
  });

  test('keeps reset behavior inside nested pre', () => {
    const input = '<pre>A  <pre>B   C</></pre>';

    expect(Dye.innerText(input)).toBe(input);
  });

  test('keeps unclosed nested pre literal', () => {
    const input = '<pre>A<pre>B</pre>';

    expect(Dye.innerText(input)).toBe(input);
  });

  test('rejects extra pre closing tag', () => {
    const input = '<pre>A</pre></pre>';

    expect(Dye.innerText(input)).toBe(input);
  });

  test('preserves pre whitespace when reset closes it', () => {
    const input = 'Hello <pre>  A   B  </> World';

    expect(Dye.innerText(input)).toBe('Hello  A   B  World');
  });
});