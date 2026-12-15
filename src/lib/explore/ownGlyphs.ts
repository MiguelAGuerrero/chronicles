// @layer core

/*
 * Own drawings where Ionicons has no fair glyph (specs/everyday-own-signs OS1-OS7, G41; decision 0306). Ionicons stays the app's
 * icon set: "We fill in the gaps, not that we are trying to replace the icon set we're using" (the owner, 2026-12-15). Its scope is
 * "a type of interest or store", so a kind of find with no fair glyph may take one too, each shown to the owner on a sheet first.
 * Each drawing is SVG path data on Ionicons' own 512 grid, stroked as its outline glyphs are (32 wide, round ends and joins), unfilled
 * (a fill only for small dots), so at a sign's 13 px it weighs as the other signs do. A kind names one as `own:<name>` in place of an Ionicons
 * name (named for the drawing, never a source's tag: presence-readers audit 1); the web map's canvas, the phone's sign and a row's icon draw it from these paths, with no font to load.
 */

export const OWN_GRID = 512;
export const OWN_STROKE = 32;

export interface OwnDrawing {
  /** Stroked with `OWN_STROKE`, round ends and joins, no fill. */
  stroke: readonly string[];
  /** Filled dots (an eye, a nose): small arcs only. */
  fill?: readonly string[];
}

/**
 * The drawings that shipped, by the owner's look check of 2026-12-15: Garden centres' plant in a pot and Bakeries' scored loaf. Pets
 * keeps the fish and Florists the heart ("Pets keeps the fish for now", "Fall back to the heart"): their drawings did not read.
 */
export type OwnName = 'plant' | 'bakeries';

export const OWN_GLYPHS: Readonly<Record<OwnName, OwnDrawing>> = {
  plant: {
    stroke: [
      'M128,288 L384,288 L384,336 L128,336 Z',
      'M152,336 L176,480 L336,480 L360,336',
      'M256,288 L256,176',
      'M256,232 C192,232 120,192 104,96 C184,96 248,144 256,232 Z',
      'M256,200 C264,112 328,48 416,48 C416,136 344,200 256,200 Z',
    ],
  },
  bakeries: {
    stroke: [
      'M80,400 C64,400 48,384 48,352 C48,224 144,128 256,128 C368,128 464,224 464,352 C464,384 448,400 432,400 Z',
      'M160,216 L200,312',
      'M240,200 L280,304',
      'M320,216 L360,312',
    ],
  },
};

export type OwnGlyphName = `own:${OwnName}`;

/** OS2: why Ionicons has no fair glyph for each, as the look pause's sheet showed it beside its worst case. */
export const OWN_WHY: Record<OwnName, string> = {
  plant: 'Ionicons\' leaf, flower, sunny and nutrition are finds\' glyphs; the scissors read as a hairdresser.',
  bakeries: 'Ionicons has no bread: the pizza read as pizza, beside Fast food.',
};

/** The drawing an icon name stands for (`own:<name>`), or `null` for an Ionicons name or an unknown one. */
export function ownGlyph(icon: string): OwnDrawing | null {
  if (!icon.startsWith('own:')) return null;
  const name = icon.slice(4);
  return Object.prototype.hasOwnProperty.call(OWN_GLYPHS, name) ? OWN_GLYPHS[name as OwnName] : null;
}
