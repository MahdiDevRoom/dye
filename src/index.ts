/**
 * @name dye
 * @version 1.0.0
 * @author MahdiDevRoom
 * @license MIT
 * @see https://github.com/MahdiDevRoom/dye
 */

import ANSI from 'ansi';

// --- Types --------------------------------------------------------
export type EffectName =
  | 'bold'  | 'dim'     | 'italic' | 'underline'
  | 'blink' | 'inverse' | 'hidden' | 'strikethrough'
  | 'doubleUnderline';

export type ColorName =
  | 'black' | 'brightBlack' | 'red'     | 'brightRed'
  | 'green' | 'brightGreen' | 'yellow'  | 'brightYellow'
  | 'blue'  | 'brightBlue'  | 'magenta' | 'brightMagenta'
  | 'cyan'  | 'brightCyan'  | 'white'   | 'brightWhite';

export type RgbValue = `rgb(${number} ${number} ${number})`;
export type CodeValue = `color256(${number})`;
export type ColorValue = ColorName | RgbValue | CodeValue | (string & {});

export interface Style {
  reset?: boolean;
  fg?: ColorValue;
  bg?: ColorValue;
  effect?: EffectName[];
  /** Preserve whitespace in the current markup scope. */
  pre?: boolean;
  /** Control attributes; converted to text nodes by parseMarkup. */
  n?: boolean;
  t?: boolean;
}

export interface AstTagNode {
  type: 'tag';
  value: Style;
  close?: boolean;
}

export interface AstTextNode {
  type: 'text';
  value: string;
  /** Preserve whitespace for this text node. */
  preserve?: boolean;
}

export type AstNode = AstTagNode | AstTextNode;

export interface StyledBlock {
  text: string;
  style?: Style;
  preserve?: boolean;
}

export interface InkType {
  bold: InkType; dim: InkType;
  italic: InkType; underline: InkType;
  blink: InkType; inverse: InkType;
  hidden: InkType; strikethrough: InkType;
  doubleUnderline: InkType;

  black: InkType; brightBlack: InkType;
  red: InkType; brightRed: InkType;
  green: InkType; brightGreen: InkType;
  yellow: InkType; brightYellow: InkType;
  blue: InkType; brightBlue: InkType;
  magenta: InkType; brightMagenta: InkType;
  cyan: InkType; brightCyan: InkType;
  white: InkType; brightWhite: InkType;

  blackBg: InkType; brightBlackBg: InkType;
  redBg: InkType; brightRedBg: InkType;
  greenBg: InkType; brightGreenBg: InkType;
  yellowBg: InkType; brightYellowBg: InkType;
  blueBg: InkType; brightBlueBg: InkType;
  magentaBg: InkType; brightMagentaBg: InkType;
  cyanBg: InkType; brightCyanBg: InkType;
  whiteBg: InkType; brightWhiteBg: InkType;

  gray: InkType; grey: InkType;
  grayBg: InkType; greyBg: InkType;

  rgb(r: number, g: number, b: number): InkType;
  bgRgb(r: number, g: number, b: number): InkType;

  code(c: number): InkType;
  bgCode(c: number): InkType;

  reset: InkType;
  render: InkType;
  markup: InkType;

  (text?: string | null, reset?: boolean): string;
}

// --- Dye ----------------------------------------------------------
export class Dye {
  /* Version */
  static readonly version = '1.0.0';

  /* Private Values */
  static #EFFECT: ReadonlySet<EffectName> = new Set<EffectName>([
    'bold',  'dim',     'italic', 'underline',
    'blink', 'inverse', 'hidden', 'strikethrough',
    'doubleUnderline',
  ]);

  static #COLORS: ReadonlySet<ColorName> = new Set<ColorName>([
    'black', 'brightBlack', 'red',     'brightRed',
    'green', 'brightGreen', 'yellow',  'brightYellow',
    'blue',  'brightBlue',  'magenta', 'brightMagenta',
    'cyan',  'brightCyan',  'white',   'brightWhite',
  ]);

  static #SYNTAX = {
    START: '<',
    CLOSE: '</',
    END: '>',
    SEPARATOR: ':',
    ARG: {
      START: '(',
      SEPARATOR: ' ',
      END: ')',
    },
  };

  static #REGEXP = (() => {
    const escapeRegExp = (str: string): string => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const start = escapeRegExp(Dye.#SYNTAX.START);
    const close = escapeRegExp(Dye.#SYNTAX.CLOSE);
    const end = escapeRegExp(Dye.#SYNTAX.END);
    const sep = escapeRegExp(Dye.#SYNTAX.SEPARATOR);
    const argStart = escapeRegExp(Dye.#SYNTAX.ARG.START);
    const argEnd = escapeRegExp(Dye.#SYNTAX.ARG.END);
    const argSep = escapeRegExp(Dye.#SYNTAX.ARG.SEPARATOR);

    return {
      tag: new RegExp(`((?:${start}|${close})[^${start}${end}]*${end})`,'g',),
      isTag: new RegExp(`^(?:${start}|${close})[^${start}${end}]*${end}$`,),
      isClose: new RegExp(`^${close}[^${end}]*${end}$`,),
      attr: new RegExp(`(\\w+)(?:${sep}([^\\s${argStart}]+)(?:${argStart}([^${argEnd}]*)${argEnd})?)?`,'g',),
      rgb: new RegExp(`^rgb${argStart}\\s*(\\d+)\\s*${argSep}\\s*(\\d+)\\s*${argSep}\\s*(\\d+)\\s*${argEnd}$`,),
      code: new RegExp(`^color256${argStart}\\s*(\\d+)\\s*${argEnd}$`,),
    };
  })();

  /* Private Methods */
  static #isValidByte(val: number): boolean {
    return Number.isInteger(val) && val >= 0 && val <= 255;
  }

  static #getAnsiColor(key: string): string {
    const value = (ANSI as unknown as Record<string, unknown>)[key];
    return typeof value === 'string' ? value : '';
  }

  static #getAnsiEffect(key: string): string {
    const value = (ANSI as unknown as Record<string, unknown>)[key];
    return typeof value === 'string' ? value : '';
  }

  static #validateColor(value: string): boolean {
    if (Dye.#REGEXP.rgb.test(value)) {
      const [r, g, b] = value.match(/\d+/g)!.map(Number);
      return Dye.#isValidByte(r) && Dye.#isValidByte(g) && Dye.#isValidByte(b);
    }

    const code = value.match(Dye.#REGEXP.code);

    if (code) return Dye.#isValidByte(Number(code[1]));

    return Dye.#COLORS.has(value as ColorName);
  }

  static #isDyeContent(content: string, matches: string[], closing = false): boolean {
    if (content.replace(Dye.#REGEXP.attr, '').trim() !== '') return false;

    return matches.every((attr) => {
      const [key = '', value] = attr.split(Dye.#SYNTAX.SEPARATOR);

      if (key === 'fg' || key === 'bg') return closing || (value !== undefined && Dye.#validateColor(value));
      if (key === 'n' || key === 't') return !closing && value === undefined;
      
      return value === undefined && (key === 'pre' || Dye.#EFFECT.has(key as EffectName));
    });
  }

  static #parseAttrs(content: string): Style | null {
    if (!content) return null;

    const matches = content.match(Dye.#REGEXP.attr);

    if (!matches || !Dye.#isDyeContent(content, matches)) return null;

    const result: Style = {};
    const effects: EffectName[] = [];

    for (const attr of matches) {
      const sepIndex = attr.indexOf(Dye.#SYNTAX.SEPARATOR);

      if (sepIndex !== -1) {
        const key = attr.slice(0, sepIndex);
        const val = attr.slice(sepIndex + 1);

        if (key === 'fg' || key === 'bg') (result as Record<string, unknown>)[key] = val;
      } else if (attr === 'pre') {
        result.pre = true;
      } else if (attr === 'n') {
        result.n = true;
      } else if (attr === 't') {
        result.t = true;
      } else if (Dye.#EFFECT.has(attr as EffectName)) {
        effects.push(attr as EffectName);
      }
    }

    if (effects.length > 0) result.effect = effects;

    return result;
  }

  static #parseCloseAttrs(content: string): Style | null {
    if (!content) return { reset: true };

    const matches = content.match(Dye.#REGEXP.attr);

    if (!matches || !Dye.#isDyeContent(content, matches, true)) return null;

    const result: Style = {};
    const effects: EffectName[] = [];

    for (const attr of matches) {
      const key = attr.split(Dye.#SYNTAX.SEPARATOR)[0];

      if (!key) continue;

      if (key === 'fg' || key === 'bg' || key === 'pre') (result as Record<string, unknown>)[key] = undefined;
      else if (Dye.#EFFECT.has(key as EffectName)) effects.push(key as EffectName);
    }

    if (effects.length > 0) result.effect = effects;

    return result;
  }

  static #applyStyle(current: Style, styles: Style): Style {
    if (styles.reset === true) {
      const { reset, ...rest } = styles;

      return Object.keys(rest).length > 0 ? Dye.#applyStyle({}, rest) : {};
    }

    const result: Style = {
      ...current,
      effect: current.effect ? [...current.effect] : [],
    };

    if (styles.fg !== undefined) {
      if (styles.fg === null as unknown) delete result.fg;
      else if (typeof styles.fg === 'string' && Dye.#validateColor(styles.fg)) result.fg = styles.fg;
    }

    if (styles.bg !== undefined) {
      if (styles.bg === null as unknown) delete result.bg;
      else if (typeof styles.bg === 'string' && Dye.#validateColor(styles.bg)) result.bg = styles.bg;
    }

    if (styles.pre === true) result.pre = true;

    if (Array.isArray(styles.effect)) {
      for (const eff of styles.effect) {
        if (Dye.#EFFECT.has(eff) && !result.effect!.includes(eff)) result.effect!.push(eff);
      }
    }

    return result;
  }

  static #applyClose(current: Style, close: Style): Style {
    if (close.reset === true) return {};

    const result: Style = {
      ...current,
      effect: current.effect ? [...current.effect] : [],
    };

    if ('fg' in close) delete result.fg;
    if ('bg' in close) delete result.bg;
    if ('pre' in close) delete result.pre;

    if (Array.isArray(close.effect)) {
      result.effect = result.effect!.filter((e) => !close.effect!.includes(e));
    }

    return result;
  }

  static #tagContent(token: string): string {
    const prefix = Dye.#REGEXP.isClose.test(token)
      ? Dye.#SYNTAX.CLOSE
      : Dye.#SYNTAX.START;

    return token.slice(prefix.length, -Dye.#SYNTAX.END.length).trim();
  }

  static #styleToAnsi(kind: 'fg' | 'bg', value: string): string {
    if (!Dye.#validateColor(value)) return '';

    if (Dye.#REGEXP.rgb.test(value)) {
      const [r, g, b] = value.match(/\d+/g)!.map(Number);
      return kind === 'fg' ? ANSI.rgb(r!, g!, b!) : ANSI.bgRgb(r!, g!, b!);
    }

    const match = value.match(Dye.#REGEXP.code);

    if (match) {
      const code = Number(match[1]);
      return kind === 'fg' ? ANSI.color256(code) : ANSI.bgColor256(code);
    }

    if (kind === 'fg') return Dye.#getAnsiColor(value);

    return Dye.#getAnsiColor(`${value}Bg`);
  }

  static #normalizeBlocks(blocks: StyledBlock[]): StyledBlock[] {
    const result: StyledBlock[] = [];

    let pendingSpace: Style | undefined;
    let hasText = false;

    const pendingMarkers: StyledBlock[] = [];

    const push = (text: string, style?: Style, preserve = false): void => {
      if (!text) return;

      result.push({
        text,
        style: style ? { ...style } : {},
        preserve,
      });

      hasText = true;
    };

    const flushMarkers = (): void => {
      result.push(...pendingMarkers);
      pendingMarkers.length = 0;
    };

    const flushPendingSpace = (): void => {
      if (pendingSpace && hasText) {
        let lastText: StyledBlock | undefined;

        for (let i = result.length - 1; i >= 0; i--) {
          if (result[i]!.text.length > 0) {
            lastText = result[i];
            break;
          }
        }

        const previousEndsWithWhitespace = lastText !== undefined && /\s$/.test(lastText.text);

        if (!previousEndsWithWhitespace) {
          push(' ', pendingSpace);
        }
      }

      pendingSpace = undefined;
    };

    for (const block of blocks) {
      if (!block.text) {
        pendingMarkers.push({ ...block });
        continue;
      }

      const preserve = block.style?.pre === true || block.preserve === true;

      if (preserve) {
        if (/^\s/.test(block.text)) pendingSpace = undefined;

        flushPendingSpace();
        flushMarkers();

        result.push({ ...block });
        hasText = true;

        continue;
      }

      let chunk = '';

      const flush = (): void => {
        if (!chunk) return;

        flushPendingSpace();
        flushMarkers();

        push(chunk, block.style);
        chunk = '';
      };

      for (const char of block.text) {
        if (/\s/.test(char)) {
          flush();

          if (!pendingSpace) {
            pendingSpace = block.style ?? {};
          }

          continue;
        }

        flushPendingSpace();
        flushMarkers();

        chunk += char;
      }

      flush();
    }

    flushMarkers();

    return result;
  }

  /* Low Level API */
  static parseMarkup(markup: string): AstNode[] {
    if (typeof markup !== 'string') return [];

    // Invalid markup is returned as one untouched text node.
    const invalid = (): AstNode[] => [
      {
        type: 'text',
        value: markup,
        preserve: true,
      },
    ];

    const parts = markup.split(Dye.#REGEXP.tag).filter(Boolean);

    let preDepth = 0;

    // Reject tag-like fragments that were not recognized as complete tags.
    for (const part of parts) {
      if (
        !Dye.#REGEXP.isTag.test(part) &&
        /<\/?[A-Za-z][^<>]*(?:$)/.test(part)
      ) {
        return invalid();
      }
    }

    // Validate all tags before creating the AST.
    for (const part of parts) {
      if (!Dye.#REGEXP.isTag.test(part)) continue;

      const rawContent = Dye.#tagContent(part);
      const close = Dye.#REGEXP.isClose.test(part);

      const attrs = close
        ? Dye.#parseCloseAttrs(rawContent)
        : Dye.#parseAttrs(rawContent);

      // Any malformed/unknown tag makes the complete input literal text.
      if (!attrs) return invalid();

      if (!close && attrs.pre === true) {
        preDepth++;
      } else if (close && 'pre' in attrs) {
        if (preDepth === 0) return invalid();

        preDepth--;
      } else if (close && attrs.reset === true) {
        // A full reset also closes every active pre scope.
        preDepth = 0;
      }
    }

    // Unlike ordinary styles, <pre> must always have an explicit close.
    if (preDepth !== 0) return invalid();

    // Build AST without normalizing ordinary whitespace.
    const ast: AstNode[] = [];
    let preserveDepth = 0;

    for (const part of parts) {
      if (!Dye.#REGEXP.isTag.test(part)) {
        if (part) {
          ast.push({
            type: 'text',
            value: part,
            preserve: preserveDepth > 0,
          });
        }

        continue;
      }

      const rawContent = Dye.#tagContent(part);
      const close = Dye.#REGEXP.isClose.test(part);

      const attrs = close
        ? Dye.#parseCloseAttrs(rawContent)!
        : Dye.#parseAttrs(rawContent)!;

      const emitNewline = !close && attrs.n === true;
      const emitTab = !close && attrs.t === true;

      const opensPre = !close && attrs.pre === true;
      const closesPre = close && 'pre' in attrs;
      const resets = attrs.reset === true;

      // n/t are instant controls, not persistent style attributes.
      const styleAttrs: Style = { ...attrs };

      delete styleAttrs.n;
      delete styleAttrs.t;

      if (Object.keys(styleAttrs).length > 0) {
        ast.push({
          type: 'tag',
          value: styleAttrs,
          close,
        });
      }

      if (resets) {
        preserveDepth = 0;
      } else if (opensPre) {
        preserveDepth++;
      } else if (closesPre) {
        preserveDepth = Math.max(0, preserveDepth - 1);
      }

      if (emitNewline) {
        ast.push({
          type: 'text',
          value: '\n',
          preserve: true,
        });
      }

      if (emitTab) {
        ast.push({
          type: 'text',
          value: '\t',
          preserve: true,
        });
      }
    }

    return ast;
  }

  static parseAst(ast: AstNode[]): StyledBlock[] {
    if (!Array.isArray(ast)) return [];

    const result: StyledBlock[] = [];
    let current: Style = {};

    for (const node of ast) {
      if (node.type === 'text') {
        if (node.value) {
          result.push({
            text: node.value,
            style: { ...current },
            preserve: node.preserve,
          });
        }

        continue;
      }

      if (node.value.reset === true) {
        result.push({
          text: '',
          style: { reset: true },
        });

        current = Dye.#applyStyle({}, node.value);
      } else if (node.close) {
        current = Dye.#applyClose(current, node.value);
      } else {
        current = Dye.#applyStyle(current, node.value);
      }
    }

    return result;
  }

  static parseStyle(
    input: StyledBlock[] | Style | undefined,
  ): string {
    if (Array.isArray(input)) {
      let out = '';
      let active = '';

      for (const block of input) {
        const code = Dye.parseStyle(block.style);

        if (block.style?.reset === true) {
          out += code + block.text;
          active = '';
          continue;
        }

        if (code !== active) {
          if (active) out += ANSI.reset;

          out += code;
        }

        out += block.text;
        active = code;
      }

      return out;
    }

    if (!input) return '';
    if (input.reset === true) return ANSI.reset;

    let out = '';

    if (typeof input.fg === 'string') {
      out += Dye.#styleToAnsi('fg', input.fg);
    }

    if (typeof input.bg === 'string') {
      out += Dye.#styleToAnsi('bg', input.bg);
    }

    if (Array.isArray(input.effect)) {
      for (const eff of input.effect) {
        if (Dye.#EFFECT.has(eff)) {
          out += Dye.#getAnsiEffect(eff);
        }
      }
    }

    return out;
  }

  /* High Level API */
  static innerText(input: string | StyledBlock[]): string {
    if (Array.isArray(input)) {
      return Dye.#normalizeBlocks(input).map((block) => block.text).join('');
    }

    if (typeof input === 'string') {
      const ast = Dye.parseMarkup(input);
      const blocks = Dye.parseAst(ast);

      return Dye.#normalizeBlocks(blocks).map((block) => block.text).join('');
    }

    return '';
  }

  static textLength(input: string | StyledBlock[]): number {
    return Dye.innerText(input).length;
  }

  static createTag(style: Style = {}): string {
    const parts: string[] = [];

    if (style.reset === true) return `${Dye.#SYNTAX.CLOSE}${Dye.#SYNTAX.END}`;

    if (style.pre === true) parts.push('pre');
    if (typeof style.fg === 'string') parts.push(`fg${Dye.#SYNTAX.SEPARATOR}${style.fg}`);
    if (typeof style.bg === 'string') parts.push(`bg${Dye.#SYNTAX.SEPARATOR}${style.bg}`);

    if (Array.isArray(style.effect)) {
      for (const eff of style.effect) {
        if (Dye.#EFFECT.has(eff)) parts.push(eff);
      }
    }

    if (parts.length === 0) return '';

    return `${Dye.#SYNTAX.START}${parts.join(' ')}${Dye.#SYNTAX.END}`;
  }

  static createCloseTag(style: Style = {}): string {
    const parts: string[] = [];

    if (style.reset === true) return `${Dye.#SYNTAX.CLOSE}${Dye.#SYNTAX.END}`;

    if (style.pre === true) parts.push('pre');

    if (style.fg === undefined && style.bg === undefined) {
      if (Array.isArray(style.effect)) {
        for (const eff of style.effect) parts.push(eff);
      }
    } else {
      if (style.fg !== undefined) parts.push('fg');
      if (style.bg !== undefined) parts.push('bg');
      if (Array.isArray(style.effect)) {
        for (const eff of style.effect) parts.push(eff);
      }
    }

    if (parts.length === 0) return '';

    return `${Dye.#SYNTAX.CLOSE}${parts.join(' ')}${Dye.#SYNTAX.END}`;
  }

  static createStyle(tag: string): Style {
    const content = Dye.#REGEXP.isTag.test(tag) ? Dye.#tagContent(tag) : tag.trim();

    if (Dye.#REGEXP.isClose.test(tag)) return Dye.#parseCloseAttrs(content) ?? {};

    const attrs = Dye.#parseAttrs(content);

    if (!attrs) return {};

    return Dye.#applyStyle({}, attrs);
  }

  /* Render */
  static render(input: string): string;
  static render(input: string, style: Style): string;
  static render(input: StyledBlock): string;

  static render(input: unknown,style?: Style): string {
    if (typeof input === 'string' && style) {
      const applied = Dye.#applyStyle({}, style);
      return Dye.parseStyle(applied) + input + ANSI.reset;
    }

    if (typeof input === 'string') {
      const blocks = Dye.parseAst(Dye.parseMarkup(input));
      return Dye.parseStyle(Dye.#normalizeBlocks(blocks));
    }

    if (typeof input === 'object' && input !== null && 'text' in input) {
      const block = input as StyledBlock;
      const applied = Dye.#applyStyle({}, block.style ?? {});

      return Dye.parseStyle(applied) + block.text + ANSI.reset;
    }

    return '';
  }

  /* Ink */
  static Ink: InkType = (() => {
    const createProxy = (current: Style,render: boolean): InkType => {
      const apply = (text: string = '',reset = true): string => {
        const hasStyle =
          current.fg !== undefined ||
          current.bg !== undefined ||
          current.pre === true ||
          ( current.effect && current.effect.length > 0 );

        const tag = hasStyle ? Dye.createTag(current) : '';
        const close = reset ? `${Dye.#SYNTAX.CLOSE}${Dye.#SYNTAX.END}` : '';
        const markup = tag ? `${tag}${text}${close}` : `${text}${close}`;

        return render ? Dye.render(markup) : markup;
      };

      const next = (style: Style): InkType => createProxy(Dye.#applyStyle(current, style), render);

      const handler: ProxyHandler<InkType> = {
        get(_, prop) {
          if (typeof prop !== 'string') return undefined;

          if (prop === 'render') return (markup: string) => Dye.render(markup);
          if (prop === 'markup') return createProxy(current, false);
          if (prop === 'ansi') return createProxy(current, true);
          if (prop === 'reset') return createProxy({ reset: true }, render);

          if (Dye.#EFFECT.has(prop as EffectName)) {
            const effect = new Set(current.effect).add(prop as EffectName);
            return next({ effect: [...effect] });
          }

          if (Dye.#COLORS.has(prop as ColorName)) {
            return next({ fg: prop });
          }

          if (prop.endsWith('Bg')) {
            const name = prop.slice(0, -2);
            const lower = name.charAt(0).toLowerCase() + name.slice(1);

            if (Dye.#COLORS.has(lower as ColorName)) {
              return next({ bg: lower });
            }
          }

          if (prop === 'rgb') {
            return ( r: number, g: number, b: number) => next({ fg: `rgb(${r} ${g} ${b})` });
          }

          if (prop === 'bgRgb') {
            return (r: number,g: number,b: number) => next({ bg: `rgb(${r} ${g} ${b})` });
          }

          if (prop === 'code') {
            return (c: number) => next({ fg: `color256(${c})` });
          }

          if (prop === 'bgCode') {
            return (c: number) => next({ bg: `color256(${c})` });
          }

          if (prop === 'gray' || prop === 'grey') {
            return next({ fg: 'brightBlack' });
          }

          if (prop === 'bgGray' || prop === 'bgGrey') {
            return next({ bg: 'brightBlack' });
          }

          return;
        },
      };

      return new Proxy( apply, handler) as unknown as InkType;
    };

    return createProxy({}, true);
  })();
}

// --- Ink ----------------------------------------------------------
export const Ink = Dye.Ink;
