// Intertitle designs, keyed by timeline section. level: 0 = a shout (heavy rule), 1 = narration, 2 = tender (vines).
export const CARDS = {
  CARD1: { level: 1, lines: [{ text: 'Someone blotted out', italic: true, size: 84 }, { text: 'my name.', italic: true, size: 84 }], gap: 1.3 },
  CARD2: { level: 1, lines: [{ text: 'Five guardians.', italic: true, size: 80 }, { text: 'One of them carried the order.', italic: true, size: 62 }], gap: 1.45 },
  CARD3: { level: 0, shake: .4, lines: [{ text: 'IRON GRATES IMPALE', font: 'Playfair Display SC', weight: 900, size: 104 }, { text: 'ALL WHO TREAD!', font: 'Playfair Display SC', weight: 900, size: 128 }], gap: 1.15 },
  TITLE: { level: 1, lines: [
    { text: 'INKBOUND', font: 'Playfair Display SC', weight: 900, size: 150, spacing: 10 },
    { text: 'the case of the unwritten name', italic: true, size: 44, spacing: 2 },
    { text: 'a monochrome roguelite', italic: true, size: 34, spacing: 2 },
  ], gap: 1.4 },
  END: { level: 1, lines: [
    { text: 'Descend again.', font: 'Playfair Display SC', weight: 900, size: 112 },
    { text: 'Fonts: Playfair Display, Old Standard TT (OFL)  ·  Piano: VSCO 2 CE (CC0)', italic: true, size: 22 },
  ], gap: 2.0 },
};
