/**
 * 2026-12-30 기준 감독들의 전술. 기본 대형은 1~18라운드 공식 라인업에서 가장 많이 쓴 것, 성격은 아래 자료를 읽고 옮긴 추정값이다.
 * Opta: theanalyst.com/articles/premier-league-one-stat-for-each-team-2026-27, .../premier-league-one-stat-each-club-january-transfer-window
 * 프리미어리그: premierleague.com/en/news/4688364 (팀별 예상), 4763586 (포체티노), 4676111 (마레스카), 4677087 (알론소), 4623398 (데 제르비)
 */
import { neutral, type Shape, type Tactic } from './tactics.ts';
export interface Manager { name: string; blurb: string; tactic: Tactic; chasing: (t: Tactic) => void; leading: (t: Tactic) => void }
type In = Partial<Tactic['in']>; type Out = Partial<Tactic['out']>;
const chase = (shape: Shape) => (t: Tactic) => { t.in.shape = shape; t.pos.in = {}; t.in.tempo = Math.min(5, t.in.tempo + 1) as 4; t.in.cross = 4; t.mentality = 4; };
const hold = (shape: Shape) => (t: Tactic) => { t.out.shape = shape; t.pos.out = {}; t.out.line = Math.max(2, t.out.line - 1) as 3; t.out.pressLine = Math.max(2, t.out.pressLine - 1) as 3; t.in.tempo = Math.max(2, t.in.tempo - 1) as 3; t.in.waste = true; };
const mg = (name: string, blurb: string, base: Shape, i: In, o: Out, win: Tactic['trans']['win'], loss: Tactic['trans']['loss'], late: Shape, lock: Shape) => (): Manager => {
  const n = neutral(); return { name, blurb, tactic: { ...n, base, in: { ...n.in, shape: base, ...i }, out: { ...n.out, ...o }, trans: { win, loss } }, chasing: chase(late), leading: hold(lock) };
};
export const MANAGERS: Record<string, () => Manager> = {
  ars: () => ({ name: '미켈 아르테타', blurb: '짧은 빌드업으로 상대를 가두고, 왼쪽 풀백이 안쪽으로 들어와 3-2-5를 만듭니다.',
    tactic: { ...neutral(), base: '4-2-3-1', in: { ...neutral().in, shape: '3-2-5', keeper: 'short', direct: 2, tempo: 4, width: 4, runs: 4, cross: 3, shoot: 3, focus: 'right' },
      out: { shape: '4-4-2', line: 4, pressLine: 4, intensity: 4, width: 2, marking: 'zone', trap: false, tackle: 3 }, trans: { win: 'balanced', loss: 'press' } },
    chasing: (t) => { t.in.shape = '2-3-5'; t.in.tempo = 4; t.in.cross = 4; t.in.shoot = 3; },
    leading: (t) => { t.out.line = 3; t.out.pressLine = 3; t.out.intensity = 3; t.in.tempo = 2; t.trans.win = 'hold'; t.in.waste = true; } }),
  liv: () => ({ name: '안도니 이라올라', blurb: '4-2-4 대인 압박으로 전방에서 공을 뺏고, 뺏으면 곧장 앞으로 찌릅니다.',
    tactic: { ...neutral(), base: '4-2-3-1', in: { ...neutral().in, shape: '4-2-3-1', direct: 3, tempo: 5, width: 4, runs: 4, cross: 3, shoot: 3, focus: 'none' },
      out: { shape: '4-2-4', line: 4, pressLine: 5, intensity: 5, width: 3, marking: 'man', trap: false, tackle: 4 }, trans: { win: 'counter', loss: 'press' } },
    chasing: (t) => { t.in.shape = '4-2-4'; t.in.direct = 5; t.in.cross = 4; },
    leading: (t) => { t.out.shape = '4-4-2'; t.out.pressLine = 4; t.out.intensity = 4; t.in.tempo = 4; } }),
  avl: mg('우나이 에메리', '수비 라인을 아주 높게 올려 오프사이드 트랩을 쓰고, 안쪽에 선 2선이 공격을 이끕니다.',
    '4-2-3-1', { direct: 3, tempo: 3, width: 2, runs: 4 }, { shape: '4-4-2', line: 5, pressLine: 3, intensity: 3, width: 2, trap: true }, 'counter', 'regroup', '4-2-4', '4-4-2'),
  bou: mg('마르코 로제', '이라올라 감독 시절의 강한 압박을 이어 갑니다. 상대를 측면으로 몰아 공을 뺏고 바로 역습합니다.',
    '4-2-3-1', { direct: 4, tempo: 4, width: 4, runs: 4 }, { shape: '4-4-2', line: 4, pressLine: 4, intensity: 4, marking: 'man', tackle: 4 }, 'counter', 'press', '4-2-4', '4-4-2'),
  bre: mg('키스 앤드루스', '빠른 역습과 긴 스로인, 세트피스로 골을 노립니다. 최전방의 티아고가 공을 받아 줍니다.',
    '4-2-3-1', { direct: 4, tempo: 4, width: 4, runs: 4, cross: 4, keeper: 'long' }, { shape: '4-4-2', line: 3, pressLine: 3, intensity: 3 }, 'counter', 'regroup', '4-2-4', '5-4-1'),
  bha: mg('파비안 휘르첼러', '리그에서 가장 적극적으로 압박하는 팀입니다. 전방에서 공을 뺏고, 골키퍼부터 짧게 빌드업합니다.',
    '4-2-3-1', { direct: 3, tempo: 4, width: 4, runs: 3, keeper: 'short' }, { shape: '4-2-4', line: 4, pressLine: 5, intensity: 5, marking: 'man' }, 'balanced', 'press', '2-3-5', '4-4-2'),
  che: mg('사비 알론소', '뒤에는 세 명이 남고, 파머와 로저스가 안쪽에서 공을 받습니다. 때로는 물러섰다가 빠르게 역습합니다.',
    '4-2-3-1', { shape: '3-2-5', direct: 2, tempo: 4, width: 4, runs: 5, dribble: 4, keeper: 'short' }, { shape: '4-4-2', line: 3, pressLine: 3, intensity: 4 }, 'counter', 'press', '2-3-5', '5-4-1'),
  cov: mg('프랭크 램파드', '공을 오래 갖기보다 빠르게 공격합니다. 풀백과 윙어가 함께 올라가 측면을 노립니다.',
    '4-2-3-1', { direct: 4, tempo: 4, width: 5, runs: 4, cross: 4 }, { shape: '4-4-2', line: 3, pressLine: 3, intensity: 3 }, 'counter', 'regroup', '4-2-4', '5-4-1'),
  cry: mg('토마스 프랑크', '스리백을 씁니다. 윙백이 측면을 맡고, 2선 두 명이 스트라이커 곁에서 움직입니다.',
    '3-4-3', { direct: 4, tempo: 3, width: 4, runs: 4, cross: 4 }, { shape: '5-4-1', line: 3, pressLine: 3, intensity: 3 }, 'counter', 'regroup', '3-2-5', '5-4-1'),
  eve: mg('데이비드 모이스', '상대 진영에서 압박하는 횟수가 리그에서 가장 많습니다. 공을 뺏으면 원톱에게 빠르게 보냅니다.',
    '4-2-3-1', { direct: 4, tempo: 3, width: 3, runs: 3, cross: 4 }, { shape: '4-4-2', line: 3, pressLine: 4, intensity: 4 }, 'counter', 'press', '4-2-4', '4-1-4-1'),
  ful: mg('알바로 아르벨로아', '천천히 정확하게 공을 돌립니다. 풀백이 오버래핑해 측면에서 숫자를 늘립니다.',
    '4-2-3-1', { direct: 2, tempo: 2, width: 5, runs: 3, cross: 4, keeper: 'short', focus: 'left' }, { shape: '4-4-2', line: 4, pressLine: 3, intensity: 3 }, 'balanced', 'balanced', '2-3-5', '4-4-2'),
  hul: mg('세르게이 야키로비치', '리그에서 가장 직선적인 팀입니다. 파이브백으로 막다가 공을 뺏으면 곧장 측면 뒷공간으로 달립니다.',
    '5-4-1', { shape: '3-4-3', direct: 5, tempo: 5, width: 4, runs: 5, cross: 4, keeper: 'long' }, { shape: '5-4-1', line: 2, pressLine: 2, intensity: 3 }, 'counter', 'press', '3-2-5', '5-4-1'),
  ips: mg('소네 알루코', '지휘를 막 시작한 임시 감독이라 자료가 적습니다. 미드필더 두 명이 수비를 돕고, 공격은 데이비스가 있는 왼쪽을 주로 씁니다.',
    '4-2-3-1', { direct: 3, tempo: 3, width: 4, runs: 3, cross: 4, focus: 'left' }, { shape: '4-4-2', line: 2, pressLine: 2, intensity: 3 }, 'counter', 'regroup', '4-2-4', '5-4-1'),
  lee: mg('다니엘 파르케', '스리백에 왕성한 활동량으로 맞섭니다. 슛의 절반 가까이가 세트피스에서 나옵니다.',
    '3-4-3', { direct: 3, tempo: 4, width: 4, runs: 4, cross: 4 }, { shape: '5-4-1', line: 3, pressLine: 4, intensity: 4, marking: 'man' }, 'balanced', 'press', '3-2-5', '5-4-1'),
  mci: mg('엔초 마레스카', '풀백 한 명이 안쪽으로 들어와 3-2-5 대형을 만듭니다. 중원으로 수비를 끌어모아 윙어에게 일대일 기회를 줍니다.',
    '4-2-3-1', { shape: '3-2-5', direct: 2, tempo: 3, width: 5, runs: 3, cross: 3, shoot: 2, dribble: 4, keeper: 'short' }, { shape: '4-4-2', line: 4, pressLine: 4, intensity: 4 }, 'hold', 'press', '2-3-5', '4-4-2'),
  mun: mg('마우리시오 포체티노', '앞에서부터 강하게 압박합니다. 윙어가 안으로 좁히면 풀백이 오버래핑합니다.',
    '4-2-3-1', { direct: 3, tempo: 4, width: 4, runs: 4, keeper: 'short' }, { shape: '4-4-2', line: 4, pressLine: 5, intensity: 4 }, 'counter', 'press', '2-3-5', '5-4-1'),
  new: mg('마티아스 야이슬레', '간격을 좁혀 앞에서부터 압박하고, 공을 뺏으면 곧장 골문으로 향합니다. 수비 라인도 높습니다.',
    '4-2-3-1', { direct: 4, tempo: 5, width: 2, runs: 4 }, { shape: '4-4-2', line: 4, pressLine: 5, intensity: 5, width: 2, tackle: 4 }, 'counter', 'press', '4-2-4', '4-4-2'),
  nfo: mg('올리버 글라스너', '3-4-2-1에서 윙백이 높이 올라갑니다. 수비할 때는 5-4-1로 내려섰다가 빠르게 역습합니다.',
    '3-4-3', { direct: 4, tempo: 4, width: 4, runs: 5, cross: 3 }, { shape: '5-4-1', line: 3, pressLine: 3, intensity: 4 }, 'counter', 'balanced', '3-2-5', '5-4-1'),
  sun: mg('레지스 르브리', '라인을 내려 버티다가 브로비에게 길게 연결합니다. 스리백은 부상이 겹친 최근 네 경기에만 썼습니다.',
    '4-2-3-1', { keeper: 'long', direct: 5, tempo: 4, width: 4, runs: 4, cross: 3 }, { shape: '4-4-2', line: 2, pressLine: 2, intensity: 3, width: 2 }, 'counter', 'regroup', '4-2-4', '5-4-1'),
  tot: mg('로베르토 데 제르비', '일부러 상대 압박을 끌어들인 뒤 짧은 패스로 빠져나갑니다. 수비할 때는 전방에서부터 대인 압박을 겁니다.',
    '4-2-3-1', { direct: 2, tempo: 4, width: 4, runs: 4, dribble: 4, keeper: 'short' }, { shape: '4-4-2', line: 4, pressLine: 4, intensity: 4, marking: 'man' }, 'balanced', 'press', '2-3-5', '4-4-2'),
};
/** 선수마다 맡기는 역할: [공 소유 시, 공 미소유 시]. 골키퍼부터 기본 대형 순서다. 감독 전술과 베스트 11을 보고 고른 추정값이다 */
const ROLES: Record<string, [string, string]> = {
  ars: ['bpgk cm cb bpd wcb am mpm wf ap tw af', 'swk tuck stop cover pfb screen bwm tw pf pw tf'],
  liv: ['bpgk wb bpd cb fb dlp bbp wf free inf af', 'swk pfb stop cover hfb screen bwm pw pf pw pf'],
  avl: ['bpgk wb bpd cb fb bbp anchor hsw am inf af', 'swk hfb cover cb hfb bwm screen tw tf w sout'],
  bou: ['gk wb bpd cb fb bbp anchor wp ss inf dlf', 'swk pfb cover stop pfb wcm bwm pw pf pw st'],
  bre: ['ngk wb cb ncb wb anchor b2b inf ap wf tm', 'lhk hfb cover stop pfb screen wcm tw tf w out'],
  bha: ['bpgk inf2 cb bpd awb anchor dlp tw am w sst', 'swk tuck stop cover pfb bwm screen pw pf pw pf'],
  che: ['bpgk wcb bpd cb tw anchor dlp tw free ap sst', 'gk hfb stop cover pfb screen bwm tw tf out pf'],
  cov: ['gk fb cb ncb wb anchor b2b hsw ap tw af', 'lhk hfb stop cover pfb screen wcm tw tf w out'],
  cry: ['gk wcb cb bpd wb chan dlp awb hsw tm inf', 'gk wcov cover stop hfb bwm screen fb tw out tw'],
  eve: ['gk nfb bpd ncb awb dlp mpm wp ss inf tm', 'lhk hfb cover stop fb screen bwm w pf tw st'],
  ful: ['bpgk awb bpd cb fb anchor dlp inf ap tw poach', 'gk fb stop cover hfb bwm screen w tf tw pf'],
  hul: ['ngk wb wcb cb ncb awb tw cm b2b inf tm', 'lhk hfb stop cover cb pfb tw screen bwm w out'],
  ips: ['gk awb bpd ncb inf2 dlp mpm wf ap tw poach', 'lhk hfb cover stop tuck screen bwm w out tw tf'],
  lee: ['gk wcb bpd ocb wb b2b anchor awb wf tm inf', 'gk stop cover wcov pfb bwm screen pfb pw pf tw'],
  mci: ['bpgk anchor bpd wcb cb am dlp tw ap wf poach', 'swk tuck stop cover tuck bwm screen pw pf tw out'],
  mun: ['bpgk pwb bpd cb wb dlp bbp inf free hsw dlf', 'swk pfb cover stop fb bwm screen pw pf pw pf'],
  new: ['gk wb ncb bpd ifb anchor b2b inf am wf af', 'swk pfb cover stop tuck screen bwm pw pf pw pf'],
  nfo: ['gk libero cb wcb wb dlp bbp awb hsw af inf', 'gk stop cover wcov fb screen wcm pfb tw out w'],
  sun: ['gk wb ncb cb fb b2b mpm inf ap w tm', 'lhk hfb cover stop hfb wcm screen w tf tw out'],
  tot: ['bpgk wb libero bpd ifb b2b dlp wf ap inf af', 'swk fb cover stop pfb bwm screen pw pf tw pf'],
};
/** 대형만으로는 자리가 어색한 팀이 따로 서는 곳. 첼시는 네투가 왼쪽 끝, 오른쪽 풀백이 오른쪽 끝을 맡고 로저스와 파머가 안에서 받는다(1~18라운드 배치로 추정) */
const SPOTS: Record<string, Tactic['pos']> = { che: { in: { 0: [0, -0.5], 1: [0, 0], 2: [0, 0.5], 3: [0.95, 0.98], 4: [0.36, -0.27], 7: [0.82, -0.44], 8: [0.82, 0.44] }, out: {} } };
for (const [id, make] of Object.entries(MANAGERS)) MANAGERS[id] = () => { const g = make(), [a, b] = ROLES[id]; g.tactic.roles = { in: a.split(' '), out: b.split(' ') }; if (SPOTS[id]) g.tactic.pos = structuredClone(SPOTS[id]); return g; };
