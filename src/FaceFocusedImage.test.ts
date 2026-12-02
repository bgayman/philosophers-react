import {
  computeFaceFocusedObjectPosition,
  getHeroFocusPoint,
} from './FaceFocusedImage';

describe('FaceFocusedImage helpers', () => {
  it('resolves focus points for standard and diacritic philosopher names', () => {
    const names = [
      'Adam Smith',
      'Niccolò Machiavelli',
      'René Descartes',
      'Slavoj Žižek',
      'Jean-François Lyotard',
      'Søren Kierkegaard',
      'Anne Conway',
    ];

    for (const name of names) {
      const pt = getHeroFocusPoint(name);
      expect(pt).not.toBeNull();
      expect(pt!.x).toBeGreaterThan(0);
      expect(pt!.x).toBeLessThan(1);
      expect(pt!.y).toBeGreaterThan(0);
      expect(pt!.y).toBeLessThan(1);
    }
  });

  it('returns null for unknown names and falls back to centered object-position', () => {
    expect(getHeroFocusPoint('Unknown Philosopher')).toBeNull();
    expect(computeFaceFocusedObjectPosition(600, 250, 1200, 1600, null)).toBe('50% 50%');
  });

  it('matches iOS FaceFocusedImageView overflow math for portrait heroes', () => {
    const adamSmith = getHeroFocusPoint('Adam Smith');
    // For a 1200x1600 portrait in a 600x250 hero banner, Adam Smith's face is near the top
    // so the computed Y object-position should be well above 50% (~12%).
    const pos = computeFaceFocusedObjectPosition(600, 250, 1200, 1600, adamSmith);
    const [xStr, yStr] = pos.split(' ');
    expect(parseFloat(xStr)).toBe(50);
    expect(parseFloat(yStr)).toBeGreaterThan(10);
    expect(parseFloat(yStr)).toBeLessThan(15);
  });
});
