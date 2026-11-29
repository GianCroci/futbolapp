import { describe, expect, it } from 'vitest';
import { translateSpringRoute } from './springRoutes';

describe('Spring API routes', () => {
  it.each([
    ['patch', '/teams/t/formations/f/players/p/rating', '/formations/f/rating?teamId=t&playerId=p'],
    ['put', '/teams/t/formations/f/events/e', '/events/e?teamId=t&formationId=f'],
    ['patch', '/training-sessions/s/stages/reorder', '/training-sessions/s/stage-order'],
    ['delete', '/training-sessions/s/stages/reorder', '/training-stages/reorder?sessionId=s'],
    ['post', '/teams/t/fixtures/mirror', '/fixtures/mirror?teamId=t'],
    ['put', '/teams/t/fixtures/mirror', '/fixtures/mirror?teamId=t'],
    ['get', '/workspace/teams/t/export', '/teams/t/export'],
    ['get', '/public/callups/token%2Fvalue', '/public/callups/token%2Fvalue'],
    ['get', '/teams/t/formations?limit=24', '/teams/t/formations?limit=24'],
  ])('%s %s maps to %s', (method, source, target) => {
    expect(translateSpringRoute(method, source).url).toBe(target);
  });

  it('preserves unrelated query values and derives scope from the original path', () => {
    expect(
      translateSpringRoute('DELETE', '/teams/t%2B1/formations/f/events/e?teamId=wrong&limit=2'),
    ).toEqual({
      url: '/events/e?teamId=t%2B1&limit=2&formationId=f',
      scopeKeys: ['teamId', 'formationId'],
    });
  });
});
