import { beforeAll, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createLeague } from '../engine/generate';
import { simToEndOfSeason } from '../engine/league';
import { beginOffseason } from '../engine/offseason';
import type { InboxMessage, League, Player } from '../engine/types';
import { MailCards } from './mail';

let l: League;
beforeAll(() => {
  l = createLeague({ seed: 'retirement-card' });
  simToEndOfSeason(l);
  beginOffseason(l);
}, 120_000);

const letterFor = (p: Player): InboxMessage => ({
  id: `retirement:${l.season}:${p.id}`,
  season: l.season,
  phase: 'resign',
  week: 0,
  from: `${p.firstName} ${p.lastName}, ${p.position}`,
  category: 'retirement',
  subject: "I'm retiring",
  body: "I'm retiring.",
  actions: [{ kind: 'player', playerId: p.id }],
  read: false,
});

describe('his career card', () => {
  it('says Since 2026 for a career older than the record', () => {
    const p = Object.values(l.players).find((x) => x.retired && x.statTeams?.[l.season - 1] && x.experience > 1)!;
    const html = renderToStaticMarkup(<MailCards league={l} message={letterFor(p)} />);
    expect(html).toContain('His career');
    expect(html).toContain(`No. ${p.jersey}`);
    expect(html).toContain(`Since ${l.season - 1}`);
    expect(html).not.toContain('Last season');
  });

  it('says Career and his round for a player the team drafted', () => {
    const p = Object.values(l.players).find((x) => x.retired && x.statTeams?.[l.season - 1])!;
    const team = p.statTeams![l.season - 1].at(-1)!;
    const rookie = { ...p, experience: 1, draft: { season: l.season - 1, round: 3, pick: 80, teamId: team } };
    l.players[p.id] = rookie;
    const html = renderToStaticMarkup(<MailCards league={l} message={letterFor(rookie)} />);
    l.players[p.id] = p;
    expect(html).toContain('Career');
    expect(html).not.toContain('Since');
    expect(html).toContain(`third round, ${l.season - 1}`);
  });
});
