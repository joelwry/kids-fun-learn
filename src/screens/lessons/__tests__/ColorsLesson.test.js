import { getShades } from '../ColorsLesson';

const VALID_HEX = /^#[0-9a-f]{6}$/i;

describe('ColorsLesson getShades', () => {
  // Regression test: shorthand 3-digit hex colors (Red #F00, Blue #00F,
  // Yellow #FF0, Green #0F0 in COLOR_DATA) previously produced malformed,
  // unrenderable hex strings for the darker/lighter tiles because the
  // shorthand was never expanded to numeric RGB before arithmetic.
  test.each(['#F00', '#00F', '#FF0', '#0F0'])(
    'produces valid 6-digit hex for the computed darker/lighter shades of %s',
    (hex) => {
      const shades = getShades(hex);
      expect(shades).toHaveLength(3);
      const darker = shades.find((s) => s.label === 'Darker');
      const lighter = shades.find((s) => s.label === 'Lighter');
      expect(darker.hex).toMatch(VALID_HEX);
      expect(lighter.hex).toMatch(VALID_HEX);
    }
  );

  test.each(['#FFA500', '#800080', '#FFC0CB', '#A52A2A'])(
    'produces three valid 6-digit hex shades for full color %s',
    (hex) => {
      const shades = getShades(hex);
      expect(shades).toHaveLength(3);
      for (const shade of shades) {
        expect(shade.hex).toMatch(VALID_HEX);
      }
    }
  );

  test('includes a Darker, Base, and Lighter label exactly once each', () => {
    const shades = getShades('#4169E1');
    expect(shades.map((s) => s.label).sort()).toEqual(['Base', 'Darker', 'Lighter']);
  });

  test('the Base shade is the original, unmodified color', () => {
    const shades = getShades('#F00');
    const base = shades.find((s) => s.label === 'Base');
    expect(base.hex).toBe('#F00');
  });
});
