import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Gear } from '../engine/types';
import { GearEditor } from './screens/PlayerCard';

const noop = () => {};
const editor = (gear: Gear) =>
  renderToStaticMarkup(<GearEditor gear={gear} custom={false} onChange={noop} onReset={noop} />);
/** The words a reader sees: labels and options. */
const words = (html: string) => [...html.matchAll(/>([^<>]+)</g)].map((m) => m[1]);

describe('GearEditor', () => {
  it('offers only what the portrait draws: a sleeve or an undershirt', () => {
    const shown = words(editor({}));
    for (const text of ['Sleeve', 'None', 'Undershirt', 'Full', 'Three-quarter', 'Half', 'Padded'])
      expect(shown, text).toContain(text);
    for (const text of ['Helmet', 'Wristband', 'Band', 'Elbow pads', 'Shoulder brace', 'Shooter', 'Forearm'])
      expect(shown, text).not.toContain(text);
    expect(shown).not.toContain('Padded elbow');
  });

  it('shows a picked sleeve with its arm and color', () => {
    const html = editor({ sleeve: { length: 'half', color: 'primary', side: 'left' } });
    expect(html).toMatch(/<option value="half" selected/);
    expect(html).toMatch(/<option value="left" selected/);
    expect(html).toMatch(/<option value="primary" selected/);
    expect(words(html)).toContain('Color');
    expect(words(html)).not.toContain('Colour');
  });

  it('reads a sleeve the portrait does not draw as none, or as his undershirt', () => {
    const shooter = { length: 'shooter', color: 'white', side: 'both' } as const;
    const bare = editor({ sleeve: shooter, wristband: { side: 'right', color: 'white' } });
    expect(bare).toMatch(/<option value="none" selected/);
    expect(words(bare)).not.toContain('Arm');
    const under = editor({ sleeve: shooter, undershirt: 'black' });
    expect(under).toMatch(/<option value="undershirt" selected/);
    expect(under).toMatch(/<option value="black" selected/);
  });
});
