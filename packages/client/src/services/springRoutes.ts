type Rule = {
  methods: readonly string[];
  path: RegExp;
  target: (...parts: string[]) => [string, Record<string, string>?];
};

const team = (id: string) => ({ teamId: id });
const formation = (teamId: string, formationId: string) => ({ teamId, formationId });

// The SPA continues to express resource scope in its original paths. Translate
// it at the transport boundary for the shorter Java routes.
const rules: readonly Rule[] = [
  {
    methods: ['put'],
    path: /^\/admin\/users\/([^/]+)\/plan$/,
    target: (id) => [`/admin/plans/${id}`],
  },
  {
    methods: ['get', 'post', 'delete'],
    path: /^\/collaboration\/formations\/([^/]+)\/callups$/,
    target: (id) => [`/formations/${id}/callups`],
  },
  {
    methods: ['delete'],
    path: /^\/collaboration\/teams\/([^/]+)\/members\/([^/]+)$/,
    target: (id, member) => [`/team-members/${member}`, team(id)],
  },
  {
    methods: ['get', 'post', 'delete'],
    path: /^\/collaboration\/teams\/([^/]+)\/(members|invitations)$/,
    target: (id, resource) => [`/teams/${id}/${resource}`],
  },
  {
    methods: ['patch'],
    path: /^\/teams\/([^/]+)\/fixtures\/image$/,
    target: (id) => [`/teams/${id}/fixture-image`],
  },
  {
    methods: ['post'],
    path: /^\/teams\/([^/]+)\/fixtures\/mirror$/,
    target: (id) => ['/fixtures/mirror', team(id)],
  },
  {
    methods: ['put', 'delete'],
    path: /^\/teams\/([^/]+)\/fixtures\/([^/]+)$/,
    target: (id, entry) => [`/fixtures/${entry}`, team(id)],
  },
  {
    methods: ['patch'],
    path: /^\/teams\/([^/]+)\/formations\/([^/]+)\/players\/([^/]+)\/rating$/,
    target: (teamId, id, playerId) => [`/formations/${id}/rating`, { teamId, playerId }],
  },
  {
    methods: ['put', 'delete'],
    path: /^\/teams\/([^/]+)\/formations\/([^/]+)\/(events|substitutions)\/([^/]+)$/,
    target: (teamId, id, resource, item) => [`/${resource}/${item}`, formation(teamId, id)],
  },
  {
    methods: ['get', 'post'],
    path: /^\/teams\/([^/]+)\/formations\/([^/]+)\/(events|substitutions|duplicate)$/,
    target: (teamId, id, resource) => [`/formations/${id}/${resource}`, team(teamId)],
  },
  {
    methods: ['get', 'put', 'patch', 'delete'],
    path: /^\/teams\/([^/]+)\/formations\/([^/]+)$/,
    target: (teamId, id) => [`/formations/${id}`, team(teamId)],
  },
  {
    methods: ['patch'],
    path: /^\/teams\/([^/]+)\/injuries\/([^/]+)\/recover$/,
    target: (teamId, id) => [`/injuries/${id}/recover`, team(teamId)],
  },
  {
    methods: ['put', 'delete'],
    path: /^\/teams\/([^/]+)\/injuries\/([^/]+)$/,
    target: (teamId, id) => [`/injuries/${id}`, team(teamId)],
  },
  {
    methods: ['get', 'put', 'delete'],
    path: /^\/teams\/([^/]+)\/players\/([^/]+)$/,
    target: (teamId, id) => [`/players/${id}`, team(teamId)],
  },
  {
    methods: ['post'],
    path: /^\/teams\/([^/]+)\/insights\/query$/,
    target: (id) => [`/teams/${id}/insights`],
  },
  {
    methods: ['get'],
    path: /^\/teams\/([^/]+)\/stats\/summary$/,
    target: (id) => [`/teams/${id}/stats-summary`],
  },
  {
    methods: ['patch'],
    path: /^\/training-sessions\/([^/]+)\/stages\/reorder$/,
    target: (id) => [`/training-sessions/${id}/stage-order`],
  },
  {
    methods: ['put', 'delete'],
    path: /^\/training-sessions\/([^/]+)\/stages\/([^/]+)$/,
    target: (sessionId, id) => [`/training-stages/${id}`, { sessionId }],
  },
  {
    methods: ['get', 'patch'],
    path: /^\/workspace\/teams\/([^/]+)\/players\/([^/]+)\/(history|profile)$/,
    target: (teamId, id, resource) => [`/players/${id}/${resource}`, team(teamId)],
  },
  {
    methods: ['get', 'post', 'patch'],
    path: /^\/workspace\/teams\/([^/]+)\/(export|import-players|settings)$/,
    target: (id, resource) => [`/teams/${id}/${resource}`],
  },
  {
    methods: ['put'],
    path: /^\/workspace\/templates\/([^/]+)$/,
    target: (id) => [`/exercise-templates/${id}`],
  },
  {
    methods: ['post', 'put'],
    path: /^\/workspace\/training\/([^/]+)\/(duplicate|attendance)$/,
    target: (id, resource) => [`/training-sessions/${id}/${resource}`],
  },
];

export function translateSpringRoute(method: string, url: string) {
  const queryIndex = url.indexOf('?');
  const path = queryIndex < 0 ? url : url.slice(0, queryIndex);
  for (const rule of rules) {
    if (!rule.methods.includes(method.toLowerCase())) continue;
    const match = rule.path.exec(path);
    if (!match) continue;

    const [target, scope = {}] = rule.target(...match.slice(1));
    const params = new URLSearchParams(queryIndex < 0 ? '' : url.slice(queryIndex + 1));
    for (const [key, value] of Object.entries(scope)) params.set(key, decodeURIComponent(value));
    const search = params.toString();
    return { url: search ? `${target}?${search}` : target, scopeKeys: Object.keys(scope) };
  }
  return { url, scopeKeys: [] };
}
