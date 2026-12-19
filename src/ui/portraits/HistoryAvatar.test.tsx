import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HistoryAvatar } from './HistoryAvatar';

describe('historical placeholders', () => {
  it('draws distinct anonymous silhouettes without a league or person record', () => {
    const player = renderToStaticMarkup(<HistoryAvatar role="player" />);
    const coach = renderToStaticMarkup(<HistoryAvatar role="coach" />);
    for (const svg of [player, coach]) {
      expect(svg).toContain('class="avatar face-row"');
      expect(svg).toContain('aria-hidden="true"');
      expect(svg).not.toMatch(/data-expression|<image|<text/);
    }
    expect(player.replace('data-history="player"', '')).not.toEqual(coach.replace('data-history="coach"', ''));
  });

  it.each(['player', 'coach'] as const)('keeps the %s silhouette solid on every background', (role) => {
    const team = { primary: '#125740', secondary: '#FFFFFF' };
    const silhouettes = [{}, { colors: team }, { hallOfFame: true }].map((props) => {
      const svg = renderToStaticMarkup(<HistoryAvatar role={role} {...props} />);
      const shapes = svg.slice(svg.indexOf('stroke-width="4.5"'), svg.indexOf('</g>'));
      expect(shapes).toContain('fill="#0B121E"');
      expect(shapes.replaceAll('#0B121E', '')).not.toContain('#');
      return shapes;
    });
    expect(new Set(silhouettes).size).toBe(1);
  });

  it('keeps clip paths local and reserves the gold treatment for Hall of Fame entries', () => {
    const colors = { primary: '#125740', secondary: '#FFFFFF' };
    const pair = renderToStaticMarkup(
      <>
        <HistoryAvatar role="player" size="tile" colors={colors} />
        <HistoryAvatar role="coach" size="card" colors={colors} hallOfFame />
      </>,
    );
    const [team, hall] = pair.split('</svg>');
    expect(team).toContain('face-tile');
    expect(team).toContain(colors.primary);
    expect(team).toContain(colors.secondary);
    expect(hall).toContain('face-card');
    expect(hall).not.toContain(colors.primary);
    expect(hall).toContain('#C6984E');
    const clips = [...pair.matchAll(/<clipPath id="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(clips).size).toBe(2);
    for (const id of clips) expect(pair).toContain(`url(#${id})`);
  });
});
