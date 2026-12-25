/**
 * @name dye
 * @version 1.0.0
 * @author MahdiDevRoom
 * @license MIT
 * @see https://github.com/MahdiDevRoom/dye
 */
export type EffectName = 'bold' | 'dim' | 'italic' | 'underline' | 'blink' | 'inverse' | 'hidden' | 'strikethrough' | 'doubleUnderline';
export type ColorName = 'black' | 'brightBlack' | 'red' | 'brightRed' | 'green' | 'brightGreen' | 'yellow' | 'brightYellow' | 'blue' | 'brightBlue' | 'magenta' | 'brightMagenta' | 'cyan' | 'brightCyan' | 'white' | 'brightWhite';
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
    bold: InkType;
    dim: InkType;
    italic: InkType;
    underline: InkType;
    blink: InkType;
    inverse: InkType;
    hidden: InkType;
    strikethrough: InkType;
    doubleUnderline: InkType;
    black: InkType;
    brightBlack: InkType;
    red: InkType;
    brightRed: InkType;
    green: InkType;
    brightGreen: InkType;
    yellow: InkType;
    brightYellow: InkType;
    blue: InkType;
    brightBlue: InkType;
    magenta: InkType;
    brightMagenta: InkType;
    cyan: InkType;
    brightCyan: InkType;
    white: InkType;
    brightWhite: InkType;
    blackBg: InkType;
    brightBlackBg: InkType;
    redBg: InkType;
    brightRedBg: InkType;
    greenBg: InkType;
    brightGreenBg: InkType;
    yellowBg: InkType;
    brightYellowBg: InkType;
    blueBg: InkType;
    brightBlueBg: InkType;
    magentaBg: InkType;
    brightMagentaBg: InkType;
    cyanBg: InkType;
    brightCyanBg: InkType;
    whiteBg: InkType;
    brightWhiteBg: InkType;
    gray: InkType;
    grey: InkType;
    grayBg: InkType;
    greyBg: InkType;
    rgb(r: number, g: number, b: number): InkType;
    bgRgb(r: number, g: number, b: number): InkType;
    code(c: number): InkType;
    bgCode(c: number): InkType;
    reset: InkType;
    render: InkType;
    markup: InkType;
    (text?: string | null, reset?: boolean): string;
}
export declare class Dye {
    #private;
    static readonly version = "1.0.0";
    static parseMarkup(markup: string): AstNode[];
    static parseAst(ast: AstNode[]): StyledBlock[];
    static parseStyle(input: StyledBlock[] | Style | undefined): string;
    static innerText(input: string | StyledBlock[]): string;
    static textLength(input: string | StyledBlock[]): number;
    static createTag(style?: Style): string;
    static createCloseTag(style?: Style): string;
    static createStyle(tag: string): Style;
    static render(input: string): string;
    static render(input: string, style: Style): string;
    static render(input: StyledBlock): string;
    static Ink: InkType;
}
export declare const Ink: InkType;
