import type { Attrs } from './attrs.ts';
import { suits } from './rolefit.ts';
import { tellApart } from './names.ts';
import { dutyOf } from './duty.ts';
import { traitFx } from './traits.ts';
import { makeParty, partyMove, partying, type Kind, type Party } from './party.ts';
import { aiTone, FEELS, makeOne, makeTalk, type One, type Talk, type Tone, type When } from './talk.ts';
import { atan2, cos, exp, hypot, log, pow, sin } from './det.ts';
import { effOf, fit, noIns, roleIn, rolesOf, SHAPES, slotsOf, type Eff, type Role, type Shape, type Slot, type Tactic } from './tactics.ts';

export const W = 105, H = 68, DT = 0.2;
export interface PlayerData { id: number; no: number; name: string; en: string; nat?: string; sub: string; foot: string; h: number; dob: string; img: string | null; /** 이번 시즌 실제로 선발로 선 자리에 얼마나 익숙한지 0..1 */ at?: Partial<Record<Role, number>>; ca: number; pa: number; paMin: number; paMax: number; attrs: Attrs; hidden: Record<string, number>; /** 있으면 추정 대신 이 특성을 쓴다 */ traits?: string[]; /** 지난 시즌 소속 */ prev?: string }
export interface TeamData { id: string; name: string; short: string; players: PlayerData[]; /** 실제 주장과 키커 순서(선수 번호) */ duty?: { cap: number[]; pen: number[]; fk: number[]; cor: number[] }; /** 베스트 11, 감독의 기본 대형 자리 순서 */ xi?: number[]; /** 드래프트로 뽑은 팀. 구단은 유니폼만 빌린 것이라 더비 같은 이야기가 없다 */ draft?: boolean }
export interface P { d: PlayerData; a: Attrs; role: Role; x: number; y: number; vx: number; vy: number; tx: number; ty: number; effort: number; energy: number; stun: number; run: number; cards: number; off: boolean; /** 크게 다쳐 쓰러졌거나 옆줄 밖에서 교체를 기다린다 */ down: boolean; /** 지금 경기에 끼지 못한다(퇴장이거나 쓰러짐) */ out: boolean; /** 교체로 들어갈 때, 이 틱까지 옆줄에서 기다린다 */ held: number; goals: number; /** 도움 수. 골이 취소되면 함께 거둔다 */ assists: number; rating: number; e: Eff; /** 사기 -1..1, 시간이 지나면 0으로 돌아온다 */ mood: number; /** 맡은 역할이 얼마나 몸에 맞는지 */ know: number; /** 최근 팀 터치에서 차지하는 몫 */ share: number; /** 경기 전 컨디션 0..1 */ cond: number; /** 0 없음, 1 참고 뛰는 중, 2 더 뛸 수 없음 */ hurt: 0 | 1 | 2; hurtAt: number; /** 저지른 파울 */ fouls: number; /** 쏜 슛 */ shots: number }
export type Ev = { t: number; team: 0 | 1; kind: 'goal' | 'shot' | 'save' | 'block' | 'corner' | 'foul' | 'yellow' | 'red' | 'offside' | 'sub' | 'tactic' | 'half' | 'full' | 'kick' | 'penalty' | 'steal' | 'tackle' | 'post' | 'play' | 'injury' | 'var' | 'talk' | 'added'; text: string; /** 전반 1, 후반 2. 추가시간을 90+3분처럼 적는 데 쓴다 */ h: number; x?: number; y?: number; /** 볼 만한 정도: 1 종합, 2 주요, 3 핵심 */ w?: number; /** 몇 초 전부터 보여줄지 */ lead?: number; /** 그 장면의 기대 득점 */ xg?: number; /** 골을 넣은 선수, 퇴장이나 부상을 당한 선수와 도운 선수 */ p?: number; a?: number; /** 자책골을 넣은 선수. 이때 p는 그 공을 보낸 공격수 */ own?: number; /** 페널티킥으로 넣은 골 */ pk?: boolean; /** VAR: 무엇을 보는지(ask)와 결과 */ rv?: { what: Review['what']; why?: 'off' | 'foul'; on: 'ask' | 'keep' | 'flip' }; /** 교체로 나간 선수와 들어온 선수 */ io?: [number, number] };
export interface Pass { x: number; y: number; tx: number; ty: number; ok: boolean; /** 준 선수와 받은 선수 */ a: number; b: number }
/** 슛 하나. 좌표는 공격 방향이 오른쪽인 기준 */
/** 경기 시각을 말로: 12, 45+2, 90+3 */
export const clockOf = (t: number, half: number) => { const lim = 45 * half, v = Math.max(1, Math.ceil(t / 60)); return v > lim ? `${lim}+${v - lim}` : String(v); };
export interface Shot { team: 0 | 1; h: number; p: number; t: number; x: number; y: number; xg: number; end: 'goal' | 'save' | 'block' | 'miss' | 'off'; /** 자책골. 슛으로 세지 않는다 */ own?: boolean }
/** 슛 직전 장면을 만든 공 */
export type Via = '컷백' | '얼리 크로스' | '크로스' | '낮은 크로스' | '스루패스' | '원투 패스' | '롱스로인' | '방향 전환';
/** 전술을 바꾼 뒤부터 다음 변경까지의 기록 (전후 비교용) */
export interface Segment { from: number; to: number; inPos: number[][]; outPos: number[][]; inN: number; outN: number; passes: Pass[]; regains: [number, number][]; shots: number; xg: number; line: number; width: number; press: number; mark: number }
export interface Stats { poss: number; passes: number; passOk: number; shots: number; sot: number; xg: number; goals: number; corners: number; fouls: number; offsides: number; yellow: number; red: number; tackles: number; high: number; long: number; crosses: number; /** 땅으로 깐 크로스 */ lowX: number; run: number; /** 끊기지 않고 이어간 구간 수 */ seqs: number; highShots: number; /** 박스 밖에서 때린 슛 */ farShots: number; /** 스트라이커의 슛 */ stShots: number; /** 골키퍼가 길게 찬 패스 */ gkLong: number; setGoals: number; headGoals: number }
type Dead = { kind: 'kick' | 'throw' | 'goalkick' | 'corner' | 'free' | 'penalty' | 'var' | 'injury'; team: 0 | 1; x: number; y: number; /** 다시 시작할 때까지 남은 초 */ wait: number; /** 멈춘 동안 경기 시계가 몇 배로 가는지. 선수와 공은 평소 속도로 움직인다 */ k: number; /** 멈춘 뒤 지난 초 */ gone: number; /** 멈춘 때의 경기 시각 */ at: number; /** 박스로 길게 던지는 스로인 */ long?: boolean; /** 골라인 밖으로 나가는 공: 어디서 어디로, 몇 초에, 얼마나 떠서 */ exit?: { x0: number; y0: number; x: number; y: number; T: number; h: number } };
/** VAR 확인 중인 장면. 결과는 이미 정해져 있고 확인이 끝나면 적용한다 */
type Review = { what: 'goal' | 'pen' | 'missed' | 'red'; team: 0 | 1; keep: boolean; p: number; a: number; /** 골을 확인하는 이유 */ why?: 'off' | 'foul'; /** 이 반칙으로 나온 카드. 판정이 뒤집히면 함께 거둔다 */ card?: 'yellow' | 'red'; head: boolean; set: boolean; x: number; y: number };
type Flight = { team: 0 | 1; from: number; to: number; x0: number; y0: number; tx: number; ty: number; len: number; speed: number; gone: number; air: boolean; cross: boolean; tried: number; /** 수비 뒷공간으로 찌른 공 */ thru: boolean; clear?: boolean; /** 걷어내려다 자기 골문으로 꺾인 공: 건드린 선수와 그 공을 보낸 공격수 */ own?: { o: P; by: P }; rec: Pass | null; shot: null | { /** 몸을 던져 막는 선수 */ by: P | null; /** 페널티킥 */ pk: boolean; goal: boolean; on: boolean; block: boolean; head: boolean; xg: number; post: boolean; /** 이 슛이 어떻게 나왔나 */ from: Via | '흘러나온 공' | '일대일' | '단독 돌파' | '역습' | '중거리' | '세트피스' | null } };

/** 조정 값. scripts/tune.ts가 실제 경기 데이터와 전술 균형을 기준으로 찾은 것이다 */
export const K = {
  /** 이 안이면 자리를 잡았다고 보고 멈춰 선다(m) */ settle: 2.2, /** 몸을 가속하고 꺾는 힘. 1이면 초당 6~8m/s, 사람이 낼 수 있는 만큼 */ grip: 1, /** 빨라질수록 더 가속하기 힘든 정도. 전력 질주까지 2초쯤 걸린다 */ drag: 0.8, /** 가까운 자리로 걸어서 옮기는 데 들이는 시간 */ drift: 3.2, /** 수비할 때 줄을 맞추러 움직이는 빠르기. 작을수록 빠르다 */ guard: 2.2, /** 몇 미터 안 되는 거리는 전력으로 뛰지 않는다 */ near: 0.62, /** 상대를 따라붙는 수비는 가까워도 덜 늦춘다 */ chase: 1, /** 한 선수가 공을 오래 끌수록 내주려는 마음(초당) */ linger: 0.006, /** 자리를 고쳐 잡을 때는 그 몇 할로 부드럽게 */ soft: 0.6,
  /** 20m 넘게 떨어졌을 때 자리로 돌아가는 빠르기 */ farRun: 0.57, /** 자리를 서둘러 잡는 빠르기 */ brisk: 0.69, /** 공이나 공간으로 전력 질주하는 빠르기 */ full: 0.93, /** 침투 중 전력 질주가 아닌 마지막 몫(초의 두 배) */ dart: 1.9,
  /** 슛이 한 선수에게 몰릴수록 본인이 아끼는 정도 */ hotShot: 0.02, /** 동료가 덜 찾는 정도 */ hotPass: 0.02, /** 중거리 슛 고집이 꺾이는 정도 */ hotFar: 1.4, /** 크로스가 그에게 덜 가는 정도 */ hotAir: 0.5,
  /** 짧은 패스 지침이 가까운 동료를 찾게 하는 정도 */ shortPull: 0.00006,
  /** 세트피스 헤더의 득점 확률 배수 */ headSet: 0.5, /** 흐름 속 헤더 */ headOpen: 0.4,
  /** 반대편 윙어가 먼 쪽 포스트로 좁혀 드는 정도 */ farPost: 0.6,
  /** 2선이 박스 앞까지 올라가는 정도 */ secondLine: 0.964,
  /** 수비가 붙어 있으면 먼 거리 슛을 접는 정도 */ crowded: 0.0644,
  /** 자기 진영에서 센터백이 앞으로 나와 붙는 정도 */ stepOut: 0.0978,
  /** 골문 바로 앞 슛의 득점 확률 */ finish: 0.91,
  /** 박스 안에서 판단이 빨라지는 배수. 작을수록 잡자마자 차거나 내준다 */ boxThink: 0.35, /** 박스 안에서 계속 몰고 가는 것을 접는 정도(1초마다) */ boxLinger: 0.06, /** 박스 안에서 슛을 아끼는 몫 */ boxShot: 1.2, /** 앞이 열렸거나 방금 받은 공이면 아끼지 않고 때린다 */ openShot: 0.7,
  /** 박스 안에서 시간을 끌수록 수비가 몸을 던지는 정도(1초마다) */ boxSwarm: 1.2, /** 골키퍼가 발밑의 공을 덮치는 비율(1초에) */ smother: 0.9,
  /** 측면 깊은 곳에서 공을 잡았을 때 박스로 뛰어드는 정도와 사람 수 */ boxRush: 1, boxMen: 3.6, /** 측면이 뚫렸을 때 수비가 박스 안 자리를 채우는 정도 */ boxCover: 0.85, /** 그 가운데 컷백이 오는 박스 앞쪽을 지키는 정도. 낮을수록 비어 있는 때가 많다 */ cutCover: 0.36,
  /** 풀백이 공 반대편에서 박스 모서리로 들어오는 정도 */ fullBackIn: 0.8,
  /** 박스 모서리에 비어 있는 풀백에게 내주는 정도 */ fullBackPass: 0.06,
  /** 스트라이커가 먼 거리에서 때리는 정도 */ topFar: 0.25,
  /** 등지고 있는 스트라이커의 발밑을 덜 찾는 정도 */ topPass: 0.0195,
  /** 측면에서 안으로 파고드는 정도 */ cutIn: 0.7,
  /** 박스 안에서 수비가 몰린 곳을 덜 찾는 정도 */ boxMarked: 0.906,
  /** 측면에서 크로스를 올리고 싶은 정도 */ crossBase: -0.015,
  /** 긴 공이 이어질 것이라고 믿는 정도 */ airTrust: 1.5,
  /** 길게 찌르는 패스를 꺼리는 정도 */ longCost: 0.0108,
  /** 막힌 수비 앞에서 중거리 슛을 고르는 정도 */ longShot: 0.17,
  /** 수비 뒤로 뛰어드는 빈도 */ runFreq: 0.36,
  /** 뒷공간 패스의 위험을 얕보지 않는 정도 */ runRisk: 0,
  /** 자기 골문 앞에서 몸을 던져 막는 정도 */ boxTackle: 6,
  /** 판단의 흔들림. 클수록 덜 좋은 선택을 자주 한다 */ noise: 1.03,
  /** 패스가 빗나가는 정도 */ passErr: 1.4,
  /** 자기 진영과 중원에서 공을 잃는 것을 더 꺼리는 정도 */ buildSafe: 0.3,
  /** 받는 사람 옆에 상대가 붙어 있을 때 꺼리는 정도 */ markedCost: 0.00626,
  /** 옆줄 가까이에서 부딪힌 공이 밖으로 나갈 확률 */ touchOut: 0.56,
  /** 전력 질주가 아닐 때의 움직임 */ cruise: 0.7,
  /** 공중볼에서 수비가 가지는 이점 */ aerialDef: 1.85,
  /** 슛이 아닌 상황의 파울 비율 */ foulRate: 0.25,
  /** 압박하던 선수가 공이 빠져나간 뒤 늦는 시간(초, 강도 1단계당) */ presserLag: 0.09,
  /** 지쳤을 때 기술이 떨어지는 정도 */ fatigueSkill: 0.45,
  /** 높은 수비선 뒤로 찌르는 패스의 매력 */ behindBonus: 0.000632,
  /** 슛 길을 막은 수비 한 명당 xG 배수 */ blockerXg: 0.56,
  /** 공을 잃을 때 내주는 위험의 무게 */ loseCost: 0.742,
  /** 압박받을 때 길게 차는 경향 */ longUnderPress: 0.159,
  /** 판단하는 데 걸리는 시간 배수 */ think: 1.42,
  /** 패스 차단 확률 배수 */ intercept: 2.3,
  /** 드리블을 고를 때 드는 값 */ dribbleCost: 0.00709,
  /** 뛰는 동료를 보고 바로 찔러 줄 확률 */ seeRun: 0.569,
  /** 역할이 어울릴 때 얻는 것 */ suit: 0.02, /** 역할을 맡은 것만으로 분명해지는 몫 */ job: 0.012, /** 압박하는 역할이 먼저 나서는 거리(m) */ pressNear: 1, pressFar: 3, /** 플레이메이커를 찾는 정도 */ hub: 0.0034,
  /** 슛을 아끼는 정도 */ shotCost: 0.155,
  /** 상대 수비선이 높을 때 침투가 느는 정도 */ runsHighLine: 1.18,
  /** 기본 모험심 */ riskBase: 0,
  /** 상대 진영에서 앞을 보는 정도 */ forwardBias: 5.75e-06,
  /** 공격적 성향 위 단계의 효과 */ mentalityTop: 0.5,
  /** 기본 침투 빈도 */ runsBase: 0.143,
  /** 전개가 길어질 때 과감해지는 정도 */ urge: 1.51,
  /** 그때 슛을 서두르는 정도 */ urgeShot: 1.09,
  /** 뒷공간 공에서 뛰어든 선수의 이점 */ thruEdge: 1.48,
  /** 패스 길이 지침의 세기 */ directScale: 0.526,
  /** 역습 때 앞을 보는 정도 */ counterForward: 0.0003,
  /** 압박 강도 5, 4단계에서 공에 달려드는 사람 수 */ press5: 1.6, press4: 1.55, /** 뺏긴 직후 재압박 때 더 달려드는 사람 수 */ cpress: 0.5,
  /** 뒤돌아 뛰는 수비의 지연(초) */ turnLag: 0.6,
  /** 수비 라인 4, 5단계의 간격(m) */ highLineStep: 3.83,
  /** 태클 시도율 */ tackleRate: 0.22,
  /** 수비 숫자에 따른 슛 차단 */ wallBlock: 0.09,
  /** 역습 때 침투 확률 */ counterRun: 0.105,
  /** 역습 때 판단 시간 */ counterThink: 0.349,
  /** 이 체력 아래부터 느려진다 */ tiredFrom: 94,
  /** 완전히 지쳤을 때의 속도 비율 */ tiredSpeed: 0.6,
  /** 역습 때 몰고 가는 정도 */ counterDribble: 0.00912,
  /** 앞에 나간 팀이 수비로 돌아오는 데 더 걸리는 시간 */ regroupExtra: 1,
  /** 공을 잃은 직후 높은 수비선이 비는 정도 */ highLineExposed: 2.6,
  /** 두 팀 선발의 평균 능력 차를 경기 안에서 남기는 비율 */ gap: 0.62,
  /** 측면에서 골라인까지 파고드는 정도 */ byline: 0.5, /** 컷백을 노리는 정도 */ cutPull: 0.012, /** 컷백을 그대로 찰 때의 득점 확률 배수 */ cutXg: 1.5, /** 골키퍼가 쳐낸 공이 앞에 떨어질 확률 */ parry: 0.24, /** 골대를 맞힐 확률 */ post: 0.055, /** 낮은 크로스를 걷어내다 자책골이 될 확률 */ ownLow: 0.09, ownHigh: 0.014, /** 공격 진영 스로인을 길게 던지는 정도 */ longThrow: 3.8,
  /** 전환 지침이 균형일 때 역습으로 나가는 시간 비율 */ balancedRush: 0.3,
  /** 경기 전체 수준을 기준점으로 옮기는 정도 */ lift: 0.8,
  /** 두 골 앞선 팀이 힘을 빼는 정도 */ easeOff: 2, /** 그때 슛을 아끼는 정도와 공을 돌리는 시간 */ easeShot: 0.045, easeThink: 0.3, /** 능력치 차이가 경기에 드러나는 폭 */ spread: 0.8,
  /** 지구력 1점이 체력 소모를 줄이는 비율 */ enStam: 0.075, /** 체력이 드는 몫: 이동, 고속 달리기, 전력 질주, 급가속 */ enRun: 0.0036, enHigh: 0.011, enSprint: 0.013, enTurn: 0.00052, /** 공 없이 전력으로 쫓는 선수가 압박 강도 한 단계마다 더 쓰는 몫 */ enPress: 0.006,
};
/** 엔진을 맞춘 기준: 아스날과 리버풀 선발 필드 선수의 평균 능력치 */
const REF = { corners: 10.5, crossing: 12.4, dribbling: 12.3, finishing: 10.8, firstTouch: 13.8, freeKicks: 10.3, heading: 11.6, longShots: 11.1, longThrows: 12.8, marking: 9.8, passing: 14.3, penalties: 11.2, tackling: 11.1, technique: 14.0, aggression: 13.2, anticipation: 13.8, bravery: 12.7, composure: 13.6, concentration: 13.5, decisions: 13.8, determination: 13.1, flair: 12.5, leadership: 14.3, offTheBall: 13.2, positioning: 11.3, teamwork: 13.7, vision: 14.2, workRate: 14.3, acceleration: 14.0, agility: 13.5, balance: 12.6, jumping: 11.8, naturalFitness: 12.2, pace: 14.3, stamina: 14.2, strength: 13.0, aerial: 2.1, command: 2.0, handling: 2.1, kicking: 2.1, oneOnOnes: 1.9, reflexes: 1.9, rushing: 1.9, throwing: 2.1 } as Attrs;
/** 공을 뺏은 뒤 곧장 앞을 보는 시간(초). '상황 봐서'도 빈틈이 보이는 첫 순간에는 나간다 */
const rush = (tac: Tactic, full: number) => (tac.trans.win === 'counter' ? full : tac.trans.win === 'balanced' ? full * K.balancedRush : 0);
/** 이름 끝에 받침이 있나 */
const jong = (n: string) => (n.charCodeAt(n.length - 1) - 0xac00) % 28 > 0;
const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
/** 성향의 효과: 공격 쪽은 갈수록 덜 는다 */
/** 수비 라인 단계 → 높이(m) */
export const lineAt = (v: number) => 19 + Math.min(v, 3) * 6.2 + Math.max(0, v - 3) * K.highLineStep;
export const bend = (v: number) => (v > 3 ? (v - 3) * K.mentalityTop : v - 3);
/** 지치거나 다치면 기술이 떨어지고, 사기와 컨디션이 조금 거든다 (합쳐서 ±6% 안쪽) */
const fresh01 = (p: P) => (1 + p.know + p.mood * 0.04 + (p.cond - 0.6) * 0.05) * (p.hurt ? 0.85 : 1) * (1 - K.fatigueSkill * clamp((K.tiredFrom - 10 - p.energy) / 45, 0, 1));
const sig = (v: number) => 1 / (1 + exp(-v));
const newStats = (): Stats => ({ poss: 0, passes: 0, passOk: 0, shots: 0, sot: 0, xg: 0, goals: 0, corners: 0, fouls: 0, offsides: 0, yellow: 0, red: 0, tackles: 0, high: 0, long: 0, crosses: 0, lowX: 0, run: 0, seqs: 0, highShots: 0, farShots: 0, stShots: 0, gkLong: 0, setGoals: 0, headGoals: 0 });
const newSeg = (t: number): Segment => ({ from: t, to: t, inPos: Array.from({ length: 11 }, () => [0, 0]), outPos: Array.from({ length: 11 }, () => [0, 0]), inN: 0, outN: 0, passes: [], regains: [], shots: 0, xg: 0, line: 0, width: 0, press: 0, mark: 0 });

/** 지금 공을 갖고 있으면 얼마나 유리한 자리인가 (공격 방향 기준) */
const value = (x: number, y: number) => 0.012 + 0.05 * pow(x / W, 1.6) + 0.15 * exp(-hypot(W - x, (y - H / 2) * 1.15) / 10);

export function bestEleven(players: PlayerData[], shape: Shape): PlayerData[] {
  const roles = rolesOf(shape), left = new Set(players), out = Array<PlayerData>(11);
  const pairs = roles.flatMap((r, i) => players.map((p) => ({ i, p, s: p.ca * (0.35 + 0.65 * fit(p, r)) }))).sort((a, b) => b.s - a.s);
  for (const { i, p } of pairs) if (!out[i] && left.has(p)) { out[i] = p; left.delete(p); }
  return out;
}

/** 수비에서 공격까지 얼마나 앞에 서는지 0..3. 전문 선수가 모자라면 원래 자리와 가까운 선수가 메우게 한다 */
const DEPTH: Record<Role, number> = { GK: 0, CB: 0, LB: 0.5, RB: 0.5, DM: 1, CM: 1.5, AM: 2.2, LW: 2.3, RW: 2.3, ST: 3 }, depthOf = (sub: string) => (/Centre-Back/.test(sub) ? 0 : /Back/.test(sub) ? 0.5 : /Defensive/.test(sub) ? 1 : /Central/.test(sub) ? 1.5 : /Attacking/.test(sub) ? 2.2 : /Midfield|Wing|Second/.test(sub) ? 2.3 : /Goal/.test(sub) ? 0 : 3);
/** 대형을 바꿨을 때 지금 11명이 설 자리. 기본 자리에 앉힌 뒤, 공을 가졌을 때와 잃었을 때 가게 될 자리까지 보고 바꾸는 편이 나으면 맞바꾼다 (예: 투톱에서 누가 끝까지 전방에 남는지) */
export function seat(l: PlayerData[], t: Tactic): PlayerData[] {
  const R = rolesOf(t.base), I = slotsOf(t, 'in'), O = slotsOf(t, 'out'), out = arrange(l, t.base), v = (p: PlayerData, i: number) => p.ca * (fit(p, R[i]) + 0.5 * fit(p, I[i - 1][0]) + 0.3 * fit(p, O[i - 1][0])) + (R[i] === 'ST' ? 4 * (p.attrs.finishing + p.attrs.offTheBall) : 0) - 28 * Math.abs(DEPTH[R[i]] - depthOf(p.sub)) ** 2;
  for (let go = true, n = 0; go && n < 20; n++) { go = false; for (let i = 1; i < 11; i++) for (let j = i + 1; j < 11; j++) if (v(out[j], i) + v(out[i], j) > v(out[i], i) + v(out[j], j) + 1) { [out[i], out[j]] = [out[j], out[i]]; go = true; } }
  return out;
}
/** 정해진 11명을 대형의 자리에 가장 잘 맞게 앉힌다 */
export function arrange(eleven: PlayerData[], shape: Shape): PlayerData[] {
  const roles = rolesOf(shape), gk = eleven.find((p) => p.sub === 'Goalkeeper') ?? eleven[0], F = eleven.filter((p) => p !== gk), N = 1 << 10, best = new Float64Array(N).fill(-1), pick = new Int8Array(N); best[0] = 0;
  for (let k = 0; k < N - 1; k++) { let i = 0; for (let q = k; q; q &= q - 1) i++; for (let j = 0; j < 10; j++) if (!(k >> j & 1)) { const y = SHAPES[shape][i][2], v = best[k] + F[j].ca * (0.35 + 0.65 * fit(F[j], roles[i + 1])) + ((F[j].foot === 'left' ? y < -0.1 : F[j].foot === 'right' && y > 0.1) ? 3 : 0), n = k | 1 << j; if (v > best[n]) { best[n] = v; pick[n] = j; } } }
  const out = Array<PlayerData>(11); out[0] = gk; for (let k = N - 1, i = 10; i > 0; i--) { out[i] = F[pick[k]]; k ^= 1 << pick[k]; } return out;
}
/** 경기 전 컨디션 0..1. 같은 경기라면 누가 계산해도 같다 */
export function condition(d: PlayerData, salt: number): number { let h = salt ^ Math.imul(d.id, 2654435761); h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; const u = (h >>> 0) / 4294967296; return clamp(0.18 + u * 0.72 + (d.attrs.naturalFitness - 11) * 0.02, 0, 1); }
export const CONDS = ['나쁨', '보통', '좋음', '최상'];
export const condName = (v: number) => CONDS[v < 0.32 ? 0 : v < 0.6 ? 1 : v < 0.85 ? 2 : 3];

/** 교체로 나가는 길: 어디로 나가고 몇 초 걸리나. 보통은 벤치 앞 중앙선으로, 너무 멀거나 다쳤으면 가까운 옆줄로 나간다 */
export const exitWay = (p: { x: number; y: number; hurt: number }, t: number): [number, number, number] => { const mx = W / 2 + (t ? 5 : -5), far = Math.sqrt((p.x - mx) ** 2 + (p.y - H) ** 2), up = p.y < H / 2, near = up ? p.y : H - p.y; if (p.hurt === 2) return [p.x, up ? -1 : H + 1, near / 3]; return far < 36 ? [mx, H + 1, far / 5.4] : [p.x, up ? -1 : H + 1, near / 5.4]; };
export class Side {
  ps: P[]; bench: PlayerData[]; used: PlayerData[] = []; subs = 5; /** 지시했지만 아직 경기가 멈추지 않아 기다리는 교체: 나갈 선수, 들어갈 선수 */ wait: { o: number; i: number }[] = []; /** 교체 기회. 한 번 멈췄을 때 여럿을 바꾸면 한 번으로 치고, 하프타임은 세지 않는다 */ wins = 3; winAt = -999; st = newStats(); segs: Segment[] = [newSeg(0)];
  inS: Slot[] = []; outS: Slot[] = [];
  data: TeamData; tac: Tactic;
  /** 이 경기에서 능력치마다 더하는 값. 두 팀 평균의 격차를 좁힌다 */ adj: Partial<Attrs> = {};
  constructor(data: TeamData, tac: Tactic, eleven?: PlayerData[]) {
    this.data = data; this.tac = tac;
    const xi = eleven ?? bestEleven(data.players, tac.base), roles = rolesOf(tac.base);
    this.ps = xi.map((d, i) => this.make(d, roles[i]));
    this.bench = data.players.filter((p) => !xi.includes(p)).sort((a, b) => b.ca - a.ca).slice(0, 12);
    this.remap();
  }
  make(d: PlayerData, role: Role): P {
    const f = 0.8 + 0.2 * fit(d, role), a = {} as Attrs;
    for (const k in d.attrs) a[k as keyof Attrs] = (12.5 + (d.attrs[k as keyof Attrs] - 12.5) * K.spread) * f + (this.adj[k as keyof Attrs] ?? 0);
    return { d, a, role, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, effort: 0.5, energy: 100, stun: 0, run: 0, cards: 0, off: false, down: false, out: false, held: 0, goals: 0, assists: 0, rating: 6.5, e: effOf(undefined, role, role), mood: 0, know: 0, share: 0.09, cond: 0.6, hurt: 0, hurtAt: 0, fouls: 0, shots: 0 };
  }
  remap() { this.inS = slotsOf(this.tac, 'in'); this.outS = slotsOf(this.tac, 'out'); this.ps.forEach((p, i) => { const a: Role = i ? this.inS[i - 1][0] : 'GK', b: Role = i ? this.outS[i - 1][0] : 'GK', id = p.d.id; const [ik, ir] = roleIn(this.tac, 'in', i, id), [ok, or] = roleIn(this.tac, 'out', i, id), own = (o: object) => (Object.keys(o).length ? K.job / 2 : 0);
    p.e = effOf(this.tac.players[id], a, b, i ? traitFx(p.d, a) : {}, ir.fx, or.fx); p.know = clamp((suits(p.d, 'in', a, ik) + suits(p.d, 'out', b, ok)) * 0.5 * K.suit + own(ir.fx) + own(or.fx), -0.05, 0.08); }); }
  /** 준비 화면에서 선발을 바꾼다 */
  pick(outId: number, inId: number): boolean {
    const i = this.ps.findIndex((p) => p.d.id === outId), d = this.data.players.find((p) => p.id === inId); if (i < 0 || !d || this.ps.some((p) => p.d === d) || (i === 0) !== (d.sub === 'Goalkeeper')) return false;
    this.ps[i] = this.make(d, this.ps[i].role); this.remap(); return true;
  }
  get seg() { return this.segs[this.segs.length - 1]; }
}

export class Match {
  sides: [Side, Side]; ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, z: 0 };
  owner: P | null = null; ot: 0 | 1 = 0; poss: 0 | 1 = 0; flight: Flight | null = null; dead: Dead | null = null;
  t = 0; half = 1; over = false; events: Ev[] = []; since = 99; think = 0; lastPasser: P | null = null; private assist: P | null = null; /** 방금 장면을 만든 공 */ private via: { k: Via; p: P; t: number } | null = null; /** 흘러나온 공이 생긴 시각 */ private spill = -99; /** 이번 공격에서 혼자 제친 수비 */ private beat = 0; /** 손으로 던지는 공인가. 오프사이드가 없다 */ private hands = false; private playAt = -99;
  shotLog: Shot[] = []; talks: Talk[] = []; review: Review | null = null; /** 골 세레머니 */ party: Party | null = null; private shown: Kind[] = []; /** 판정에 따지는 팀: 카드나 페널티 직후 심판을 둘러싼다 */ fuss: { team: 0 | 1; x: number; y: number; at: number } | null = null; salt: number; led = [false, false]; private roll: { team: 0 | 1; from: P; rec?: Pass; clear?: boolean } | null = null; private tight: { p: number; by: number; t: number } | null = null; private hurtCheck: { p: number; team: 0 | 1 } | null = null;
  private s: number; tickN = 0; added = 0; /** 대기심이 알린 추가시간(분). 아직이면 0 */ extra = 0; private firstKick: 0 | 1; private lines = [30, 30]; private setShot = false; private setT = -99; private age = 0; private wall = 0; private last3 = 0; private high = false;
  constructor(home: Side, away: Side, seed: number) {
    tellApart([...home.data.players, ...away.data.players]); this.s = seed >>> 0 || 1; this.salt = this.s; this.sides = [home, away];
    this.level(); for (const s of this.sides) for (const p of s.ps) this.fit(p);
    this.firstKick = this.rnd() < 0.5 ? 0 : 1;
    this.added = 60 + this.rnd() * 120;
    this.kickoff(this.firstKick);
  }
  /** 선수끼리의 차이는 그대로 두고 두 팀 선발 평균의 격차만 K.gap 만큼 남긴다. 상대적인 우열은 바뀌지 않는다.
   * 두 팀이 함께 약하거나 강하면 실수와 슛 수가 실제 리그에서 벗어나므로 경기 전체 수준도 기준점 쪽으로 옮긴다 */
  private level() {
    const [A, B] = this.sides, keys = Object.keys(A.ps[0].d.attrs) as (keyof Attrs)[], mean = (s: Side, k: keyof Attrs) => { let n = 0; for (let i = 1; i < 11; i++) n += s.ps[i].d.attrs[k]; return n / 10; };
    for (const k of keys) { const a = mean(A, k), b = mean(B, k), d = ((a - b) / 2) * (1 - K.gap), up = (REF[k] - (a + b) / 2) * K.lift; A.adj[k] = up - d; B.adj[k] = up + d; }
    for (const s of this.sides) for (const p of s.ps) for (const k of keys) p.a[k] += s.adj[k]!;
  }
  /** 준비 화면에서 선발이 바뀐 뒤 컨디션을 다시 매긴다 */
  refit() { for (const s of this.sides) for (const p of s.ps) this.fit(p); }
  private fit(p: P) { p.cond = condition(p.d, this.salt); p.energy = 92 + p.cond * 8; }
  rnd() { let t = (this.s = (this.s + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  private gauss() { return Math.sqrt(-2 * log(1 - this.rnd())) * cos(6.2832 * this.rnd()); }
  /** 팀 기준 좌표(항상 +x로 공격) ↔ 경기장 좌표. 같은 식이 양방향으로 쓰인다 */
  fx(t: number, x: number) { return t ? W - x : x; }
  fy(t: number, y: number) { return t ? H - y : y; }
  get minute() { const m = this.t / 60; return this.half === 1 ? Math.min(45, Math.ceil(m)) : Math.min(90, 45 + Math.ceil(m - 45)); }
  private ev(team: 0 | 1, kind: Ev['kind'], text: string, x?: number, y?: number, xg = 0, p?: number) {
    const w = kind === 'goal' || kind === 'penalty' || kind === 'red' || kind === 'var' || kind === 'half' || kind === 'full' || kind === 'post' ? 3 : kind === 'added' ? 1 : kind === 'shot' || kind === 'save' || kind === 'block' ? (xg > 0.22 ? 3 : xg > 0.1 || kind === 'save' ? 2 : 1) : kind === 'yellow' || kind === 'injury' ? 2 : kind === 'tackle' ? (xg > 0.2 ? 3 : xg > 0.1 ? 2 : 1) : kind === 'offside' ? (xg ? 2 : 1) : kind === 'steal' ? 1 : 0;
    this.events.push({ t: this.t, h: this.half, p, team, kind, text, x, y, w, xg: xg || undefined, lead: kind === 'half' || kind === 'full' || kind === 'added' ? 3 : kind === 'yellow' || kind === 'red' ? 5 : clamp(this.age + 1, 7, 15) });
  }

  // ───────── 감독 조작 ─────────
  setTactic(team: 0 | 1, tac: Tactic, note?: string) {
    const s = this.sides[team], old = s.tac;
    s.tac = tac;
    if (old.base !== tac.base) { // 기본 대형이 바뀌면 지금 선수들을 새 자리에 다시 앉힌다
      const xi = seat(s.ps.map((p) => p.d), tac), roles = rolesOf(tac.base);
      s.ps = xi.map((d, i) => { const p = s.ps.find((q) => q.d === d)!; const n = s.make(d, roles[i]); return Object.assign(p, { a: n.a, role: roles[i] }); });
    }
    s.remap();
    s.seg.to = this.t; if (this.t - s.seg.from < 30 && s.segs.length > 1) s.segs.pop(); s.segs.push(newSeg(this.t));
    if (note) this.ev(team, 'tactic', note);
  }
  /** 두 선수의 자리를 통째로 맞바꾼다 (골키퍼 제외) */
  swap(team: 0 | 1, a: number, b: number): boolean {
    const s = this.sides[team], i = s.ps.findIndex((p) => p.d.id === a), j = s.ps.findIndex((p) => p.d.id === b);
    if (i < 1 || j < 1 || i === j) return false;
    const p = s.ps[i], q = s.ps[j], [rp, rq] = [p.role, q.role];
    s.ps[i] = q; s.ps[j] = p; p.role = rq; q.role = rp; p.a = s.make(p.d, rq).a; q.a = s.make(q.d, rp).a;
    this.setTactic(team, s.tac, `${p.d.name}, ${q.d.name} 자리를 바꿉니다.`); return true;
  }
  /** 지금 교체를 지시할 수 있나. 기다리는 교체까지 세고, 기회를 다 썼으면 마지막으로 바꾼 그 멈춤 안에서만 더 바꿀 수 있다 */
  canSub(s: Side) { return s.subs > s.wait.length && (s.wins > 0 || (!!this.dead && this.t - s.winAt < 45) || this.atBreak()); }
  /** 경기 전이나 하프타임. 이때는 바로 바뀌고 교체 기회에도 들어가지 않는다 */
  private atBreak() { return this.t < 1 || (this.half === 2 && this.t < 2701); }
  /** 교체 지시. 실제 경기처럼 공이 나가거나 휘슬이 불려 경기가 멈췄을 때 이뤄지고, 그때까지 선수는 옆줄에서 기다린다 */
  sub(team: 0 | 1, outId: number, inId: number): boolean {
    const s = this.sides[team]; if (!s.ps.some((p) => p.d.id === outId && !p.off) || !s.bench.some((p) => p.id === inId)) return false;
    const was = s.wait; s.wait = was.filter((q) => q.o !== outId && q.i !== inId); if (!this.canSub(s)) { s.wait = was; return false; }
    s.wait.push({ o: outId, i: inId }); this.changes(); return true;
  }
  /** 기다리는 교체를 거둔다 */
  cancel(team: 0 | 1, outId: number): boolean { const s = this.sides[team], n = s.wait.length; s.wait = s.wait.filter((q) => q.o !== outId); return s.wait.length < n; }
  /** 경기가 멈췄으면 기다리던 교체를 한다. 나가는 선수가 옆줄을 넘어야 새 선수가 들어오고, 그만큼 다시 시작하는 것도 늦춘다 */
  private changes() {
    const d = this.dead; if (!d || this.review || this.over) return; const quick = this.atBreak(), all = this.sides.flatMap((s) => s.ps);
    if (!quick && ((d.exit && d.gone < d.exit.T + 0.4) || (this.party && d.wait > 8) || all.some((p) => this.lying(p)))) return;
    for (const s of this.sides) for (const p of s.ps) if (p.down && !p.off && !s.wait.some((q) => q.o === p.d.id) && d.wait < 2.6 && (p === s.ps[0] || !this.canSub(s) || !s.bench.some((b) => b.sub !== 'Goalkeeper'))) this.carryOff(s, p, false); // 바꿀 수 없거나 골문이 비면 기다리지 않는다
    let need = 0; for (const t of [0, 1] as const) { const s = this.sides[t], L = s.wait; if (!L.length) continue; s.wait = [];
      L.forEach((q, k) => { const i = s.ps.findIndex((p) => p.d.id === q.o && !p.off), b = s.bench.find((p) => p.id === q.i); if (i < 0 || !b || !this.canSub(s)) return; if (!quick && this.t - s.winAt >= 45) { s.wins--; s.winAt = this.t; this.added += 20; }
        const o = s.ps[i], n = s.make(b, o.role); this.fit(n); n.x = n.tx = o.x; n.y = n.ty = o.y; if (!quick) { const T = exitWay(o, t)[2], h = T + 0.5 + k * 0.4, to = hypot(W / 2 - o.x, H - o.y); n.x = W / 2 + (t ? 1 : -1) * (3.3 + k * 1.7); n.y = H + 0.8; n.held = this.tickN + Math.round(h / DT); need = Math.max(need, h + (i ? Math.min(5, to / 12) : to / 6.5)); }
        s.ps[i] = n; s.bench = s.bench.filter((p) => p !== b); s.used.push(o.d); s.subs--; if (this.owner === o) this.owner = n; if (this.lastPasser === o) this.lastPasser = null;
        this.ev(t, 'sub', `교체. ${o.d.name} 빠지고 ${b.name} 들어갑니다.`); this.events[this.events.length - 1].io = [o.d.id, b.id]; }); s.remap(); }
    if (need > d.wait) { const clock = Math.max(0, d.wait) * d.k + 12; d.wait = need; d.k = Math.max(1, clock / need); }
  }

  // ───────── 진행 ─────────
  step() {
    if (this.over) return;
    this.t += DT * (this.dead?.k ?? 1); this.tickN++; this.since += DT;
    if (!this.extra && this.t >= 2700 * this.half - 15) { this.added = Math.min(510, this.added); this.extra = Math.max(1, Math.floor(this.added / 60)); this.ev(0, 'added', `대기심이 추가시간 판을 듭니다. 추가시간 ${this.extra}분!`); }
    if (this.t >= 2700 * this.half + this.added && !this.pushing() && !(this.flight?.shot || this.flight?.own) && this.dead?.kind !== 'penalty' && !this.review && !partying(this)) return this.endHalf(); // 마지막 순간의 골도 세레머니까지는 보고 끝낸다
    if (this.tickN % 2 === 0) { this.targets(0); this.targets(1); this.limp(); }
    this.move(); if (!this.dead) this.spread();
    if (this.dead) { this.changes(); const d = this.dead; d.gone += DT; d.wait -= DT; this.haul(d); if (d.wait <= 0) { const p = this.review || d.wait < -5 ? null : this.taker(d); if (!p || hypot(p.x - d.x, p.y - d.y) < 1.6) this.restart(); else d.k = 1; } return; }
    const st = this.sides[this.poss].st; st.poss += DT; this.age += DT; if (this.fx(this.poss, this.ball.x) > 66) this.last3 += DT;
    if (this.tickN % 10 === 0) this.sample();
    if (this.tickN % 25 === 0) { const k = Math.floor(this.rnd() * 22), T = k < 11 ? 0 : 1, p = this.sides[T].ps[k % 11]; if (!p.out && hypot(p.vx, p.vy) > 5.5) this.hurtBy(p, T, p.energy < 65 ? 0.0062 : 0.0027); }
    if (this.owner) this.held(); else if (this.flight) this.fly(); else this.loose();
  }
  /** 시간이 다 됐어도 코너킥이나 골문 앞 공격은 마저 보고 휘슬을 분다. 길어야 40초 */
  private pushing() { if (this.t > 2700 * this.half + this.added + 40) return false; if (this.dead) return this.dead.kind === 'corner' || (this.dead.kind === 'free' && this.goalDist(this.dead.team, this.dead.x, this.dead.y) < 30); return this.fx(this.poss, this.ball.x) > 76; }
  private endHalf() {
    this.party = this.fuss = null; if (this.hurtCheck) this.injure(); for (const s of this.sides) for (const p of s.ps) p.rating = clamp(p.rating, 3, 10);
    if (this.half === 1) {
      this.ev(0, 'half', `전반 종료 휘슬이 울립니다. ${this.score()}`); this.half = 2; this.t = 2700; this.extra = 0; this.added = 120 + this.rnd() * 180;
      for (const s of this.sides) s.winAt = -999; for (const s of this.sides) for (const p of s.ps) { p.energy = Math.min(100, p.energy + 5); p.hurtAt = Math.min(p.hurtAt, 2700); }
      this.kickoff(this.firstKick ? 0 : 1);
    } else { this.over = true; for (const s of this.sides) s.seg.to = this.t; this.ev(0, 'full', `경기 끝났습니다! ${this.score()}`); }
  }
  /** 두 화면이 같은 경기를 보고 있는지 견줄 값 */
  sum() { let h = this.s; const f = (v: number) => { h = Math.imul(h ^ Math.floor(v * 1e6), 16777619); }; f(this.ball.x); f(this.ball.y); for (const s of this.sides) for (const p of s.ps) { f(p.x); f(p.y); f(p.energy); } return h | 0; }
  /** 두 골 넘게 앞서면 무리하지 않는다 */
  private ease(t: 0 | 1) { const d = this.sides[t].st.goals - this.sides[1 - t].st.goals; return d > 2 ? K.easeOff * 2 : d === 2 ? K.easeOff : 0; }
  /** 두 골 앞서면 1, 세 골 넘게 앞서면 2 */
  private cruise(t: 0 | 1) { const d = this.sides[t].st.goals - this.sides[1 - t].st.goals; return d > 2 ? 2 : d === 2 ? 1 : 0; }
  score() { const [a, b] = this.sides; return `${a.data.name} ${a.st.goals} : ${b.st.goals} ${b.data.name}`; }

  private sample() {
    for (const s of this.sides) for (const p of s.ps) { p.mood *= 0.9985; p.rating = clamp(p.rating, 3, 10); if (p.hurt === 2 && p.down && this.t - p.hurtAt > 140 && !p.off) this.carryOff(s, p); }
    for (const t of [0, 1] as const) {
      const s = this.sides[t], g = s.seg, inn = this.poss === t, pos = inn ? g.inPos : g.outPos;
      let line = 0, lo = H, hi = 0;
      s.ps.forEach((p, i) => { const x = this.fx(t, p.x), y = this.fy(t, p.y); pos[i][0] += x; pos[i][1] += y; if (i && !p.out) { lo = Math.min(lo, y); hi = Math.max(hi, y); } });
      if (inn) { g.inN++; g.width += hi - lo; } else {
        line = this.lines[t]; g.outN++; g.line += line;
        if (this.owner) { let d = 99; for (const p of s.ps) d = Math.min(d, hypot(p.x - this.owner.x, p.y - this.owner.y)); g.press += d; }
        let sum = 0, n = 0; for (const q of this.sides[1 - t].ps.slice(1)) { if (q.out || q === this.owner) continue; let d = 99; for (const p of s.ps) if (!p.out) d = Math.min(d, hypot(p.x - q.x, p.y - q.y)); sum += d; n++; } g.mark += sum / n;
      }
    }
  }

  private setDead(kind: Dead['kind'], team: 0 | 1, x: number, y: number, wait: number) {
    this.roll = null;
    if (this.hurtCheck && kind !== 'var') wait += this.injure() ? 32 : 22;
    const w = this.sides[team].tac.in.waste && kind !== 'kick' && kind !== 'penalty' ? wait * 1.7 : wait, real = kind === 'kick' ? (w > 9 ? (this.party?.real ?? 22) : w) : Math.min(w, kind === 'throw' ? 2.6 + w * 0.11 : 3.5 + w * 0.2), f = this.flight, b = this.ball, v = f ? (f.shot ? 0.25 : 0.6) * f.speed / f.len : 0;
    if (f) { b.vx = (f.tx - f.x0) * v; b.vy = (f.ty - f.y0) * v; } else if (this.owner) { b.vx = this.owner.vx; b.vy = this.owner.vy; }
    this.dead = { kind, team, x, y, wait: real, k: w / real, gone: 0, at: this.t }; this.owner = null; this.flight = null; this.poss = team; if (kind === 'throw' && this.fx(team, x) > 70 && this.fx(team, x) < 101) { const q = this.thrower(team), T = this.sides[team].tac.in; if (this.rnd() < K.longThrow * clamp((q.d.attrs.longThrows - 9) * 0.05 + (T.direct - 3) * 0.1 + (T.cross - 3) * 0.05, 0, 0.85)) { Object.assign(this.dead, { long: true, wait: real + 3.5, k: (w + 12) / (real + 3.5) }); } } this.since = 99; if (w <= 3) Object.assign(b, { x, y, vx: 0, vy: 0, z: 0 });
  }
  /** 멈춘 동안의 공: 굴러가던 대로 조금 더 구르다가, 다시 시작할 자리로 옮겨진다 */
  private haul(d: Dead) {
    const b = this.ball; b.z *= 0.6; if (d.kind === 'var') return;
    if (d.exit) { // 맞고 굴절된 공이 골라인을 넘어가고, 광고판 앞을 따라 코너로 돌아온다
      const e = d.exit, k = Math.min(1, d.gone / e.T); b.vx = b.vy = 0; if (k < 1) { const q = k * (1.35 - 0.35 * k); b.x = e.x0 + (e.x - e.x0) * q; b.y = e.y0 + (e.y - e.y0) * q; b.z = 4 * k * (1 - k) * e.h; return; } if (d.gone < e.T + 1.2) return;
      const turn = Math.abs(b.y - d.y) > 1.6, tx = turn ? e.x : d.x, dx = tx - b.x, dy = d.y - b.y, n = hypot(dx, dy), q = Math.min(1, (Math.max(7, n / Math.max(0.5, d.wait - 2.8)) * DT) / (n || 1)); b.x += dx * q; b.y += dy * q; return;
    } const g = d.kind === 'kick' ? this.party : null;
    if (g?.kind === 'grab') { // 공을 집어 들고 중앙까지 뛴다
      const p = this.who(g.mate); if (p && !p.out) { if (!g.got && d.gone > 0.8 && hypot(p.x - b.x, p.y - b.y) < 1.7) g.got = true; if (g.got) { const n = hypot(p.x - d.x, p.y - d.y); if (n <= 1.5) g.down = true; /* 한번 내려놓은 공은 다시 들고 가지 않는다 */ if (!g.down && d.wait > 2.4) { b.x = p.x + (d.x > p.x ? 0.9 : -0.9); b.y = p.y + 0.3; } else { const bx = d.x - b.x, by = d.y - b.y, r = hypot(bx, by), q = Math.min(1, (Math.max(5, r / Math.max(0.3, d.wait - 0.5)) * DT) / (r || 1)); b.x += bx * q; b.y += by * q; } b.vx = b.vy = 0; return; } }
    } if (d.gone < (d.kind === 'kick' ? 13 : 1.2)) { b.x = clamp(b.x + b.vx * DT, -1.9, W + 1.9); b.y = clamp(b.y + b.vy * DT, -2.6, H + 2.6); b.vx *= 0.88; b.vy *= 0.88; return; }
    const dx = d.x - b.x, dy = d.y - b.y, n = hypot(dx, dy), q = Math.min(1, Math.max(7, n / Math.max(0.4, d.wait - 0.8)) * DT / (n || 1)); b.x += dx * q; b.y += dy * q; b.vx = b.vy = 0;
  }
  /** 찰 선수가 서는 곳. 공 몇 걸음 뒤에 섰다가 마지막 순간에 달려든다 */
  private runup(d: Dead): [number, number] {
    if (d.wait <= 0.8 || d.kind === 'throw' || d.kind === 'kick') return [d.x, d.y]; if (d.kind === 'corner') return [this.fx(d.team, W - 2.6), d.y < H / 2 ? -0.9 : H + 0.9];
    if (d.kind === 'goalkick') return [d.x + (d.team ? 3 : -3), d.y + 1]; const gx = d.team ? 0 : W, n = hypot(d.x - gx, d.y - H / 2) || 1, b = d.kind === 'penalty' ? 3.4 : this.goalDist(d.team, d.x, d.y) < 41 ? 2.8 : 1.2; return [d.x + ((d.x - gx) / n) * b, d.y + ((d.y - H / 2) / n) * b + (b > 2 ? 0.8 : 0)];
  }
  /** 가장 멀리 던지는 선수 */
  private thrower(t: 0 | 1): P { return this.sides[t].ps.slice(1).filter((p) => !p.out).sort((a, b) => b.d.attrs.longThrows - a.d.attrs.longThrows || a.d.id - b.d.id)[0]; }
  /** 멈춘 공을 다시 시작할 선수 */
  taker(d: { kind: string; team: 0 | 1; x: number; y: number; long?: boolean }): P {
    const t = d.team; if (d.long) return this.thrower(t); if (d.kind === 'goalkick') return this.sides[t].ps[0]; if (d.kind === 'corner') return dutyOf(this.sides[t], this.fy(t, d.y) < H / 2 ? 'cl' : 'cr'); if (d.kind === 'penalty') return dutyOf(this.sides[t], 'pen');
    return d.kind === 'free' && this.goalDist(t, d.x, d.y) < 41 ? dutyOf(this.sides[t], this.fy(t, d.y) < H / 2 ? 'fkl' : 'fkr') : this.near(t, d.x, d.y);
  }
  private cheer(t: 0 | 1, id: number, a: number) { this.added += 20; this.party = makeParty(this, t, id, a, this.setShot, this.shown); this.shown.push(this.party.kind); }
  private kickoff(team: 0 | 1) {
    this.setDead('kick', team, W / 2, H / 2, this.t < 1 || this.t === 2700 ? 3 : (this.party?.clock ?? 48)); const gd = this.sides[0].st.goals - this.sides[1].st.goals; if (gd) this.led[gd > 0 ? 0 : 1] = true;
    if (this.t < 1 || this.t === 2700) this.ev(team, 'kick', this.t < 1 ? `킥오프! ${this.sides[team].data.name}의 공으로 시작합니다.` : `후반전, ${this.sides[team].data.name}의 공으로 다시 시작합니다.`);
    for (const t of [0, 1] as const) if (this.t < 1 || this.t === 2700) this.sides[t].ps.forEach((p, i) => { const [x, y] = this.kickPos(t, i); p.x = x; p.y = p.down ? (y < H / 2 ? -1 : H + 1) : y; p.vx = p.vy = 0; });
  }
  private kickPos(t: 0 | 1, i: number): [number, number] {
    if (!i) return [this.fx(t, 5), H / 2];
    const s = SHAPES[this.sides[t].tac.base][i - 1];
    const y = s[2] * 27, out = this.dead?.kind === 'kick' && this.dead.team !== t && Math.abs(y) < 10.8, x = 16 + s[1] * (out ? 25.5 : 34); // 공을 차지 않는 팀의 가운데 선수들은 센터서클 밖에 줄지어 선다
    return [this.fx(t, x), this.fy(t, H / 2 + y)];
  }
  private near(t: number, x: number, y: number, gk = false): P {
    let b: P | null = null, d = 1e9;
    this.sides[t].ps.forEach((p, i) => { if (p.out || (!gk && !i)) return; const q = hypot(p.x - x, p.y - y); if (q < d) { d = q; b = p; } });
    return b!;
  }

  private who(id: number) { for (const s of this.sides) for (const p of s.ps) if (p.d.id === id) return p; return null; }
  private check(v: Review, text: string) { this.added += 40; this.review = v; this.ev(v.team, 'var', text, v.x, v.y); this.judged(v, 'ask'); this.setDead('var', v.team, v.x, v.y, 34); }
  private judged(v: Review, on: 'ask' | 'keep' | 'flip') { Object.assign(this.events[this.events.length - 1], { p: v.p, rv: { what: v.what, why: v.why, on } }); }
  /** 확인이 끝났다 */
  private verdict() {
    const v = this.review!, t = v.team, o = (1 - t) as 0 | 1, S = this.sides[t], p = this.who(v.p), name = p?.d.name ?? '선수'; this.review = null; this.dead = null;
    if (v.what === 'goal') {
      if (v.keep) { this.ev(t, 'var', `${v.why === 'foul' ? '반칙 없었습니다!' : '온사이드!'} ${name}의 골, 인정됩니다!`); this.judged(v, 'keep'); this.cheer(t, v.p, v.a); return this.kickoff(o); }
      const z = this.shotLog[this.shotLog.length - 1]; z.end = 'off'; S.st.goals--; /* 취소된 골은 실제 기록처럼 슛에도 넣지 않는다 */ S.st.shots--; S.st.sot--; S.st.xg = Math.max(0, S.st.xg - z.xg); if (p) p.shots--; if (S.seg.shots > 0) { S.seg.shots--; S.seg.xg = Math.max(0, S.seg.xg - z.xg); } if (v.why === 'foul') S.st.fouls++; else S.st.offsides++; if (v.head) S.st.headGoals--; if (v.set) S.st.setGoals--; if (p) { p.goals--; p.rating -= 1; } const a = this.who(v.a); if (a) { a.rating -= 0.5; a.assists--; } this.sides[o].ps[0].rating += 0.25;
      for (const q of S.ps) q.mood = clamp(q.mood - 0.25, -1, 1); for (const q of this.sides[o].ps) q.mood = clamp(q.mood + 0.15, -1, 1);
      this.ev(t, 'var', `골 취소! ${v.why === 'foul' ? '골 직전 공격자 반칙입니다.' : '간발의 차이로 오프사이드입니다.'} ${this.score()}`); this.judged(v, 'flip'); return this.setDead('free', o, v.x, v.y, 12);
    }
    if (v.what === 'red') {
      if (v.keep) { this.ev(t, 'var', `원심 유지! ${name}, 옐로카드로 끝납니다.`); this.judged(v, 'keep'); }
      else { S.st.yellow--; S.st.red++; if (p) { p.off = p.out = true; p.rating -= 0.8; } this.fuss = { team: t, x: v.x, y: v.y, at: this.tickN }; this.ev(t, 'red', `판정이 바뀝니다! ${name}, 레드카드!`, v.x, v.y, 0, v.p); }
      return this.setDead('free', o, v.x, v.y, 14);
    }
    if (v.what === 'pen' ? v.keep : !v.keep) { this.fuss = { team: o, x: v.x, y: v.y, at: this.tickN }; this.ev(t, v.what === 'pen' ? 'var' : 'penalty', v.what === 'pen' ? '원심 유지! 페널티킥입니다!' : `온필드 리뷰를 마친 주심, 페널티킥을 선언합니다! ${name}이 얻어냈습니다.`.replace(/(\S)이 얻/, (_m, c: string) => `${c}${(c.charCodeAt(0) - 0xac00) % 28 ? '이' : '가'} 얻`), v.x, v.y); this.judged(v, v.what === 'pen' ? 'keep' : 'flip'); return this.setDead('penalty', t, this.fx(t, W - 11), H / 2, 22); }
    if (v.what === 'pen') { // 반칙이 없던 일이 됐으니 그 반칙의 기록과 카드도 거둔다
      const q = this.who(v.a), O = this.sides[o].st; O.fouls--; if (q) q.rating += 0.05; if (v.card) { O.yellow--; if (q) { q.cards--; if (v.card === 'red') { O.red--; q.off = false; q.out = q.down; } } }
    }
    this.ev(t, 'var', v.what === 'pen' ? `페널티킥 취소! 정당한 몸싸움이었다는 판정입니다.${v.card === 'red' ? ` ${this.who(v.a)?.d.name ?? '수비수'}의 퇴장도 취소됩니다.` : v.card ? ' 옐로카드도 취소됩니다.' : ''}` : '문제없다는 판정입니다. 경기를 계속합니다.', v.x, v.y); this.judged(v, v.what === 'pen' ? 'flip' : 'keep'); this.setDead('goalkick', o, this.fx(o, 5.5), H / 2, 12);
  }
  /** 부상. 접촉이나 지친 몸에서 드물게 나온다 */
  private hurtBy(p: P, team: 0 | 1, chance: number) { if (!p.hurt && this.rnd() < chance * (0.4 + p.d.hidden.injuryProne * 0.055) * (1.35 - p.cond * 0.5)) this.hurtCheck = { p: p.d.id, team }; }
  private injure(): boolean {
    const c = this.hurtCheck!, p = this.who(c.p); this.hurtCheck = null; if (!p || p.off || p.hurt) return false; const bad = this.rnd() < 0.42; this.added += bad ? 60 : 30; p.hurt = bad ? 2 : 1; p.hurtAt = this.t; p.down = p.out = bad; p.mood = clamp(p.mood - 0.2, -1, 1);
    const part = ['허벅지 뒤쪽', '발목', '무릎', '종아리', '사타구니'][Math.floor(this.rnd() * 5)];
    this.ev(c.team, 'injury', bad ? `${p.d.name}, ${part}을 잡고 쓰러집니다. 의료진이 들어갑니다. 더 뛰기 어려워 보입니다.`.replace(/(무릎|발목|뒤쪽)을/, '$1을').replace('종아리을', '종아리를').replace('사타구니을', '사타구니를') : `${p.d.name}, ${part.replace(/ 뒤쪽$/, '')} 쪽이 불편해 보입니다. 일단 더 뛰겠다고 합니다.`, p.x, p.y, 0, p.d.id); return bad;
  }
  /** 쓰러져서 치료받는 중인가 */
  lying(p: P) { const d = this.dead; return p.down && !!d && d.wait > 2.6 && p.hurtAt >= d.at - 0.5; }
  /** 크게 다친 선수: 치료받는 동안 누워 있다가, 가까운 옆줄 밖으로 천천히 나가 교체를 기다린다 */
  private limp() {
    const L = this.dead ? this.sides.flatMap((s) => s.ps).filter((p) => this.lying(p)) : []; for (const p of L) for (const s of this.sides) for (const q of s.ps) if (q !== p && !q.out) { const dx = q.tx - p.x, dy = q.ty - p.y, d = hypot(dx, dy); if (d < 4.8) { q.tx = p.x + (d > 0.2 ? (dx / d) * 4.8 : 0); q.ty = p.y + (d > 0.2 ? (dy / d) * 4.8 : 4.8); } } // 치료하는 동안 둘레를 비워 준다
    for (const s of this.sides) for (const p of s.ps) if (p.held > this.tickN) { p.tx = p.x; p.ty = p.y; p.vx = p.vy = 0; p.effort = 0; } else if (p.held && this.tickN < p.held + 75) { if (hypot(p.tx - p.x, p.ty - p.y) > 5) p.effort = 0.97; } else if (p.down && !p.off) { const lie = this.lying(p); p.tx = p.x; p.ty = lie ? p.y : p.y < H / 2 ? -4 : H + 4; p.effort = lie ? 0 : 0.7; } }
  /** 감독이 바꿔 주지 않으면 벤치에서 가장 맞는 선수가 대신 들어간다. 교체를 다 썼으면 한 명 적게 뛴다 */
  private carryOff(s: Side, p: P, now = true) {
    if (s.wait.some((q) => q.o === p.d.id)) return; const t = s === this.sides[0] ? 0 : 1, gk = p === s.ps[0], b = s.bench.filter((d) => !s.wait.some((q) => q.i === d.id) && (d.sub === 'Goalkeeper') === gk).sort((x, y) => y.ca * fit(y, p.role) - x.ca * fit(x, p.role))[0];
    if (b && this.canSub(s)) { if (now) this.sub(t, p.d.id, b.id); else s.wait.push({ o: p.d.id, i: b.id }); } else if (gk) p.down = p.out = false; else { p.off = p.out = true; p.down = false; if (this.owner === p) { this.owner = null; } this.ev(t, 'injury', `${p.d.name}, 결국 더 뛰지 못합니다. 교체도 할 수 없어 ${['일곱', '여덟', '아홉', '열'][clamp(s.ps.filter((q) => !q.off).length - 7, 0, 3)]} 명으로 버텨야 합니다.`); }
  }
  /** 하프타임이나 경기 후 팀 대화. 한 번씩만 할 수 있다 */
  talk(team: 0 | 1, tone: Tone, v = Math.floor(this.rnd() * 49)): boolean {
    const when = this.when(); if (!when || !this.canTalk(team)) return false;
    const k = makeTalk(this, team, when, tone, v); this.talks.push(k);
    if (when !== 'full') for (const q of k.replies) { const p = this.who(q.id); if (p) p.mood = clamp(p.mood * 0.5 + FEELS[q.feel].d, -1, 1); }
    return true;
  }
  /** 지금 할 수 있는 대화 */
  when(): When | null { return this.over ? 'full' : this.half === 1 && this.t < 60 ? 'pre' : this.half === 2 && this.t < 2790 ? 'half' : null; }
  canTalk(team: 0 | 1) { const when = this.when(); return !!when && !this.talks.some((k) => k.team === team && k.when === when); }
  talkOne(team: 0 | 1, id: number, kind: One): boolean {
    const k = this.talks.find((q) => q.team === team && q.when === 'half'), p = this.sides[team].ps.find((q) => q.d.id === id); if (!k || !p || p.off || this.over || this.t > 2790 || k.ones.length >= 2 || k.ones.some((o) => o.id === id)) return false;
    const r = makeOne(this, p, kind); k.ones.push(r); p.mood = clamp(p.mood + FEELS[r.feel].d * 0.7, -1, 1); return true;
  }
  aiTalk(team: 0 | 1) { if (this.canTalk(team)) this.talk(team, aiTone(this, team, this.when()!)); }

  private restart() {
    if (this.review) return this.verdict();
    const d = this.dead!, t = d.team; this.dead = null; this.party = this.fuss = null; this.sides[t].st.seqs++; this.high = false; this.age = this.last3 = 0;
    if (d.kind !== 'kick' && d.kind !== 'goalkick' && this.fx(t, d.x) > 62) this.setT = this.t; else this.setT = -99;
    const p = this.taker(d); Object.assign(this.ball, { x: d.x, y: d.y, vx: 0, vy: 0, z: 0 });
    p.x = d.x; p.y = d.y; p.vx = p.vy = 0;
    this.take(p, t, false); this.lastPasser = null; this.think = 0.3; this.hands = d.kind === 'throw'; this.still = p;
    if (d.kind === 'penalty') this.shoot(p, false, 0.77, p.a.penalties * 0.8 + p.a.composure * 0.2 - 2.4); // 보통 키커(15~16)가 약 77%
    else if (d.kind === 'free' && this.goalDist(t, d.x, d.y) < 27 && this.rnd() < 0.45) this.shoot(p, false, 0.055 + (p.a.freeKicks - 12) * 0.005);
    else if (d.long) { this.ev(t, 'play', this.line(`${p.d.name}, 박스 안으로 길게 던집니다!`, `${p.d.name}의 롱스로인! 공이 골문 앞으로 갑니다!`), p.x, p.y, 0, p.d.id); this.crossIn(p, t); const f = this.flight as Flight | null; if (f) { f.speed *= 0.82; this.sides[t].st.crosses--; this.via = { k: '롱스로인', p, t: this.t }; } }
    else if (this.lofted(d) || (d.kind === 'corner' && this.rnd() > 0.15)) this.crossIn(p, t); // 코너 일곱에 하나는 짧게
  }
  /** 골문 근처지만 바로 차기에는 먼 프리킥. 장신들이 올라오고 키커가 띄워 준다 */
  private lofted(d: { kind: string; team: 0 | 1; x: number; y: number }) { const g = this.goalDist(d.team, d.x, d.y); return d.kind === 'free' && g >= 27 && g < 41; }
  private goalDist(t: number, x: number, y: number) { return hypot(W - this.fx(t, x), y - H / 2); }

  private take(p: P, t: 0 | 1, turnover = true) { for (const q of this.sides[t].ps) q.share += ((q === p ? 1 : 0) - q.share) * 0.03;
    const changed = turnover && this.poss !== t, g = this.roll; this.roll = null;
    if (g && g.team === t && g.from !== p && !g.clear) { this.sides[t].st.passOk++; if (g.rec) g.rec.ok = true; this.assist = g.from; } // 흘러간 공을 동료가 잡으면 이어진 패스다
    const fl = this.flight; if (p !== this.owner) this.beat = 0; this.still = null; this.owner = p; this.ot = t; this.flight = null; this.ball.z = 0; this.boxT = 0;
    if (changed) {
      const held = this.since; this.since = 0; this.lastPasser = null; this.sides[t].st.seqs++; this.setT = -99; this.age = this.last3 = 0;
      const x = this.fx(t, p.x); this.sides[t].seg.regains.push([x, this.fy(t, p.y)]);
      this.high = x > 65 && held > 1.7; if (this.high) this.sides[t].st.high++; // 상대가 걷어낸 공을 바로 다시 잡은 것은 탈취로 세지 않는다
      if (held > 5 && x < 42 && p !== this.sides[t].ps[0] && this.t - (this.events[this.events.length - 1]?.t ?? -9) > 1.5) { const A = p.d.name; this.play(t, p, fl && fl.team !== t ? this.line(`${A}, 패스 길목을 읽고 끊어냅니다!`, `${A}, 패스를 가로챕니다! 이제 반대로 나갑니다!`, `${A}, 한발 먼저 끊어냅니다! 역습 기회!`) : this.line(`${A}의 태클! 공을 뺏어냅니다!`, `${A}, 공을 뺏자마자 앞을 봅니다!`, `${A}, 정확한 태클! 공격권이 넘어갑니다!`)); }
      this.sides[t].ps.forEach((q) => (q.run = 0));
    }
    this.poss = t;
    const tac = this.sides[t].tac, pr = this.pressure(p, t);
    const counter = this.since < rush(tac, 8), hold = this.since < 6 && tac.trans.win === 'hold';
    this.think = K.think * (1.55 - tac.in.tempo * 0.21) * (counter ? K.counterThink + 0.2 : hold ? 1.5 : 1) * (1 - pr * 0.45) * (0.8 + this.rnd() * 0.5) * (1 + K.easeThink * this.cruise(t)) * (this.goalDist(t, p.x, p.y) < 19 ? K.boxThink : 1);
    const v = this.via; if (!v || v.p === p || this.t - v.t > 4 || this.sides[t].ps.indexOf(v.p) < 0) return; const px = this.fx(t, p.x);
    if (v.k === '컷백') this.think = Math.min(this.think, 0.2);
    if (!fl) return; const A = v.p.d.name, B = p.d.name;
    if (v.k === '스루패스' && px > 72) this.play(t, v.p, this.line(`${A}의 스루패스! ${B}, 수비 뒤로 빠져나갑니다!`, `${A}, 수비 사이로 찔러 줍니다! ${B}!`, `${B}, 뒷공간을 파고들어 받습니다! 패스는 ${A}.`));
    else if (v.k === '원투 패스' && px > 60) this.play(t, v.p, this.line(`${B}, ${A}와 주고받고 빠져나갑니다!`.replace(`${A}와`, `${A}${jong(A) ? '과' : '와'}`), `${A}, 원터치로 돌려줍니다. ${B}, 수비를 벗겨냅니다!`));
    else if (v.k === '방향 전환' && px > 62) this.play(t, v.p, this.line(`${A}, 반대편으로 길게 열어 줍니다. ${B}.`, `${A}의 긴 대각선 패스! 반대편에 ${B}.`));
  }
  /** 슛은 아니지만 눈여겨볼 장면. 짧은 사이에 말이 겹치지 않게 띄운다 */
  private play(t: 0 | 1, p: P, text: string) { if (this.t - this.playAt < 5) return; this.playAt = this.t; this.ev(t, 'play', text, p.x, p.y, 0, p.d.id); }
  /** 0(자유로움)..1(바로 앞에 상대) */
  private pressure(p: P, t: number) { let d = 99; for (const o of this.sides[1 - t].ps) if (!o.out && !o.stun) d = Math.min(d, hypot(o.x - p.x, o.y - p.y)); return clamp((5.5 - d) / 4.5, 0, 1); }

  // ───────── 위치 잡기: 전술이 눈에 보이는 곳 ─────────
  private targets(t: 0 | 1) {
    const s = this.sides[t], o = this.sides[1 - t], tac = s.tac, bx = this.fx(t, this.ball.x), by = this.fy(t, this.ball.y);
    // 상대 최종 수비선(내 공격 방향 기준) = 오프사이드 선
    let l1 = 0, l2 = 0;
    for (const p of o.ps) { if (p.out) continue; const x = this.fx(t, p.x); if (x > l1) { l2 = l1; l1 = x; } else if (x > l2) l2 = x; }
    const offside = Math.max(W / 2, l2); this.lines[1 - t] = W - l2;
    const set = (p: P, x: number, y: number, e: number) => { p.tx = this.fx(t, clamp(x, 1, W - 1)); p.ty = this.fy(t, clamp(y, 1, H - 1)); p.effort = e; };
    if (this.dead) { this.deadTargets(t, set); return this.argue(t); }
    const inn = this.poss === t, gk = s.ps[0];
    set(gk, inn ? clamp(bx - 38 + gk.e.fw * 7, 5, 24 + gk.e.fw * 6) : clamp(3 + (bx - 45) * 0.13 - gk.e.drop * clamp((bx - 25) * 0.12, 0, 5), 1.5, 4 + tac.out.line * 2.2 + Math.max(0, -gk.e.drop) * 4), H / 2 + (by - H / 2) * (inn ? 0.1 : 0.16), 0.6);
    const sh = this.flight; if (sh?.shot && sh.team !== t && !sh.shot.block) { set(gk, 2.6, 0, 1.3); gk.ty = clamp(sh.ty, H / 2 - 4.5, H / 2 + 4.5); } // 슛이 날아오는 쪽으로 몸을 던진다
    if (inn) {
      const fresh = this.since < 8, counter = this.since < rush(tac, 8), hold = fresh && tac.trans.win === 'hold';
      const mu = bend(tac.mentality) - this.ease(t), line = clamp(bx - 23, 11, 54 + (tac.out.line - 3) * 2), top = clamp(bx + 25 + tac.in.direct * 2.5 + mu * 2.5, 45, 97);
      const hw = 33 * (0.56 + tac.in.width * 0.088), cy = H / 2 + (by - H / 2) * 0.12, rush1 = this.boxRuns(t, bx, by, offside, mu);
      for (let i = 1; i < 11; i++) {
        const p = s.ps[i]; if (p.out || p === this.owner) continue;
        const [, dp, sy] = s.inS[i - 1], e = p.e;
        let x = line + dp * (top - line) + e.fw * 9 + (dp > 0.3 ? mu * 1.6 : 0) - e.come * 8, y = cy + sy * hw * (Math.abs(sy) > 0.6 ? 1 : 0.96);
        if (e.wd) { const o = Math.abs(sy) < 0.1 ? 0 : Math.sign(sy); y += e.wd * (e.wd > 0 ? 9 : 11) * o; if (o && (y - cy) * o < 3) y = cy + 3 * o; }
        if (e.come) y += (by - y) * 0.14 * e.come;
        // 가까운 동료는 받으러 온다 (짧은 빌드업일수록)
        const dx = bx - x, dy = by - y, dist = hypot(dx, dy);
        if (dist < 32 && dp < 0.9) { const k = (6 - tac.in.direct) * 0.035; x += dx * k; y += dy * k; }
        const att = dp > 0.68 || (e.run > 0.7 && (dp > 0.3 || (e.fw > 1.2 && bx > 55)));
        if (p.run > 0) { p.run -= DT * 2; x = Math.min(offside + 13, 100); y += (H / 2 - y) * 0.35; }
        else if (att && this.owner && this.rnd() < ((tac.in.runs - 0.6 + K.runsBase) * 0.0068 * K.runFreq * clamp(1 + (70 - offside) * 0.1 * K.runsHighLine, 0.5, 4) + (counter ? K.counterRun * clamp((W - offside - 14) / 24, 0.08, 1.3) /* 뒷공간이 넓을수록 뛰어든다. 상대가 이미 내려앉았으면 역습이 아니다 */ : 0)) * (0.5 + p.a.offTheBall / 22) * Math.max(0.1, 1 + e.run * 0.7) * (1 + K.urge * this.urge(t)) && offside < 93) { p.run = 2.8; if (offside < 80 && this.owner && this.owner !== this.sides[t].ps[0] && this.think > 0.2 && this.rnd() < K.seeRun * (0.25 + this.owner.a.vision * 0.035)) this.think = 0.2; } // 뛰는 순간을 보고 바로 찔러 준다
        const running = p.run > 0;
        // 침투 전에는 선을 지킨다
        if (this.fx(t, p.x) > offside - 0.4 || x > offside - 0.7) if (!running || this.ownerSlow()) x = Math.min(x, Math.max(offside - 0.9 - (20 - p.a.anticipation) * 0.03, bx - 0.5));
        if (counter && dp > 0.5 && e.come < 0.5) x = Math.max(x, Math.min(bx + 14, offside - 0.6));
        if (hold) x = Math.min(x, bx + 12);
        if (bx > 78 && dp > 0.65 && e.come < 1) x = Math.max(x, Math.min(94, offside - 0.5)); // 박스 채우기
        // 마지막 3분의 1: 반대편 윙어는 먼 쪽 포스트로 좁혀 들고, 2선은 컷백 받을 자리로 들어간다
        const near = clamp((bx - 66) / 14, 0, 1), side = Math.sign(sy); let push = 0.65;
        if (near > 0 && !running) {
          if (dp > 0.7 && Math.abs(sy) > 0.5) { const far = clamp(((H / 2 - by) * side + 9) / 14, 0, 1) * (e.wd > 0 ? 0.75 : 1); y += (H / 2 + side * 7 - y) * near * far * K.farPost; if (far > 0.5) { x = Math.max(x, Math.min(offside - 0.6, bx + 9, 95)); push = 0.85; } }
          else if (dp > 0.42 && dp <= 0.8 && Math.abs(sy) < 0.6 && e.fw > -0.5) { x += (Math.min(offside - 0.6, bx + 5, 90) - x) * near * K.secondLine * (0.7 + Math.max(0, e.run) * 0.4); y += (H / 2 + (side || (by < H / 2 ? 1 : -1)) * 6 - y) * near * 0.45; push = 0.8; }
          else if (dp < 0.6 && Math.abs(sy) > 0.6 && e.fw > -0.5) { // 풀백: 반대편에서 공이 돌 때 박스 모서리로 따라 들어온다
            const far = clamp(((H / 2 - by) * side + 6) / 14, 0, 1) * near * K.fullBackIn * clamp(0.6 + e.fw * 0.2 + mu * 0.1, 0.4, 1.3); x += (Math.min(offside - 0.8, bx + 3, 88) - x) * Math.min(1, far); y += (H / 2 + side * 12 - y) * Math.min(1, far) * 0.8; if (far > 0.4) push = 0.8;
          } else if (dp > 0.9 && bx > 78) y += (H / 2 + (by - H / 2) * 0.3 - y) * 0.4;
        }
        const go = rush1.get(i); if (go) { // 측면 깊은 곳에서 공을 잡으면 맡은 자리로 뛰어든다
          const [gx, gy, r] = go, far = hypot(gx - this.fx(t, p.x), gy - this.fy(t, p.y)); p.run = 0; set(p, x + (gx - x) * r, y + (gy - y) * r, far > 5 ? 0.97 : far > 1.5 ? 0.86 : 0.6); continue;
        }
        set(p, x, y, running ? (p.run > K.dart ? 1 : 0.92) : counter && dp > 0.4 ? 0.92 : push);
      }
      if (this.flight && !this.flight.shot && this.flight.team === t && this.flight.to >= 0) { const r = s.ps[this.flight.to], f = this.flight; r.tx = f.tx; r.ty = f.ty; r.effort = hypot(f.tx - r.x, f.ty - r.y) * f.speed > 4.6 * Math.max(1, f.len - f.gone) ? 1 : 0.9; } // 제때 닿을 공은 여유 있게 마중 나간다
    } else {
      const fresh = this.since < 5.5 + K.regroupExtra * Math.max(0, tac.out.pressLine + tac.out.line - 6), cp = fresh && tac.trans.loss === 'press', re = fresh && tac.trans.loss === 'regroup';
      const O = tac.out, limit = 38 + O.pressLine * 12;
      let line = clamp(bx - 15 - (3 - O.line) * 1.5 + (tac.mentality - 3) * 0.8, 7, lineAt(O.line) + (O.trap ? 2.5 : 0)); if (re) line -= 2.5;
      if (this.flight && !this.flight.cross && this.flight.len > 24 && this.fx(t, this.flight.tx) < line + 6) line = Math.max(6, this.fx(t, this.flight.tx) - 4);
      const top = Math.max(line + 23, Math.min(bx - 1, 12 + O.pressLine * 15.5)), hw = 34 * (0.44 + O.width * 0.065), cy = H / 2 + (by - H / 2) * 0.48;
      const own: number[] = [];
      const holder = this.owner ?? (this.flight && this.flight.to >= 0 ? o.ps[this.flight.to] : null);
      const hx = holder ? this.fx(t, this.owner ? holder.x : this.flight!.tx) : bx, hy = holder ? this.fy(t, this.owner ? holder.y : this.flight!.ty) : by;
      const hvx = this.owner ? (t ? -this.owner.vx : this.owner.vx) : 0, hvy = this.owner ? (t ? -this.owner.vy : this.owner.vy) : 0;
      const taken = new Set<P>(), cover = this.boxCover(t, hx, hy, holder);
      for (let i = 1; i < 11; i++) {
        const p = s.ps[i]; own.push(1e9); if (p.out) continue;
        const [, dp, sy] = s.outS[i - 1], e = p.e;
        let x = line + dp * (top - line) - e.drop * 8 * (dp > 0.2 ? 1 : 0.3), y = cy + sy * hw, eff = fresh ? 0.88 : 0.62; if (K.highLineExposed && this.since < 7) { const late = K.highLineExposed * Math.max(0, tac.out.line - 2) * (dp < 0.3 ? 1 : 0.5); x += late * (1 - this.since / 7) * 4; }
        if (e.side) y += e.side > 0 ? (by - y) * 0.4 * Math.min(2.3, e.side) : (H / 2 - y) * 0.36 * -e.side;
        // 마크할 상대
        let m: P | null = null;
        if (e.mark !== null) m = o.ps.find((q) => q.d.id === e.mark && !q.out) ?? null;
        if (m) { x = this.fx(t, m.x) - 1.3; y = this.fy(t, m.y) + (H / 2 - this.fy(t, m.y)) * 0.04; eff = 0.85; }
        else {
          const reach = O.marking === 'man' ? 15 : line < 22 ? 9 : 6.5; let bd = reach;
          for (let j = 1; j < 11; j++) { const q = o.ps[j]; if (q.out || taken.has(q) || q === holder) continue; const d = hypot(this.fx(t, q.x) - x, this.fy(t, q.y) - y) - (tac.foes?.[q.d.id]?.close ? 5 : 0); if (d < bd) { bd = d; m = q; } }
          if (m) {
            taken.add(m); const k = tac.foes?.[m.d.id]?.close ? 0.93 : O.marking === 'man' ? 0.82 : line < 22 ? 0.5 : 0.32;
            const mx = this.fx(t, m.x) - 1.4, my = this.fy(t, m.y);
            y += (my - y) * k; x += (dp < 0.12 && !(O.marking === 'man' && mx > x) ? (mx > x ? (line < 30 && hypot(mx - hx, my - hy) < 24 ? Math.min(7, mx - x) * K.stepOut : 0) : (mx - x) * (O.trap ? 0.12 : 0.7)) : (mx - x) * k);
            if (line < 30 && dp < 0.6) { y += (my - y) * K.stepOut * 0.7; eff = Math.max(eff, 0.8); }
            if (m.run > 0 && dp < 0.2) eff = 1;
          }
        }
        if (dp < 0.12 && O.trap && hx > 28) x = Math.max(x, line + (holder && this.owner && this.think < 0.6 ? 4 : 0));
        const at = e.mark === null ? cover.get(i) : undefined; if (at) { const [cx, cyy, r] = at, far = hypot(cx - this.fx(t, p.x), cyy - this.fy(t, p.y)); x += (cx - x) * r; y += (cyy - y) * r; eff = Math.max(eff, far > 5 ? 0.97 : far > 2 ? 0.85 : 0.65); }
        set(p, x, y, eff);
        own[i - 1] = hypot(this.fx(t, p.x) - hx, this.fy(t, p.y) - hy) - e.press * (hx < 30 ? K.pressNear : K.pressFar) - (p.a.workRate - 11) * 0.12 + (e.mark !== null ? 25 : 0) + (dp < 0.12 && hx > line + 14 ? 10 : 0);
      }
      if (this.owner && hypot(hx, hy - H / 2) < 17) { const free = s.ps.every((p, i) => !i || p.out || hypot(this.fx(t, p.x), this.fy(t, p.y) - H / 2) > hypot(hx, hy - H / 2) - 1); set(gk, free ? hx - 1 : hx * 0.3, free ? hy : H / 2 + (hy - H / 2) * 0.35, 1); }
      const foe = holder && tac.foes?.[holder.d.id], press = (hx < limit + (foe?.press ? 14 : 0) || cp) && !(re && hx > 38);
      let n = press ? (O.intensity >= 5 ? K.press5 : O.intensity >= 4 ? K.press4 : O.intensity >= 3 ? 1.5 : 1) + (cp ? K.cpress : 0) + (foe?.press ? 0.9 : 0) : 1; if (re && hx > 38) n = 1;
      if (hx < 26) n = Math.max(n, 2);
      n = Math.floor(n + (this.tickN >> 4 & 1) * (n % 1 > 0.4 ? 0.6 : 0));
      const order = own.map((d, i) => [d, i + 1] as const).sort((a, b) => a[0] - b[0]);
      for (let k = 0; k < n; k++) {
        const p = s.ps[order[k][1]]; if (order[k][0] > 1e8) break;
        const ins = p.e.press * 0.6;
        if (order[k][0] > (press ? 16 + O.intensity * 2 : 14)) break;
        if (k === 0 && (press || hx < 32)) set(p, hx - 1.1 + hvx * 0.55, hy + (H / 2 - hy) * 0.04 + hvy * 0.55 + (foe?.weak ? (holder!.d.foot === 'right' ? -0.35 : holder!.d.foot === 'left' ? 0.35 : 0) : 0), hx < 32 ? 1 : 0.78 + O.intensity * 0.03 + ins * 0.06);
        else if (k === 0) set(p, hx - 5.5, hy + (H / 2 - hy) * 0.08, 0.7);
        else { const a = atan2(H / 2 - hy, -(hx - 0)) + (k === 1 ? 0.5 : -0.5), near = hypot(hx, hy - H / 2) < 24 ? 1.5 : 3.2; set(p, hx + cos(a) * near, hy + sin(a) * near, near < 2 ? 1 : 0.74 + O.intensity * 0.05); } // 골문 앞에서는 두 번째 수비도 바짝 붙는다
      }
    }
  }
  /** 측면이 뚫렸을 때의 수비: 가까운 쪽 골대, 골문 앞, 먼 쪽 골대, 컷백 길목, 박스 앞을 나눠 지키고, 가까이 온 상대는 골문 쪽에서 막아선다. 공에 붙는 한 명은 빼 둔다 */
  private boxCover(t: 0 | 1, bx: number, by: number, holder: P | null): Map<number, [number, number, number]> {
    const out = new Map<number, [number, number, number]>(), s = this.sides[t], C = H / 2, side = by < C ? -1 : 1, r = clamp((36 - bx) / 11, 0, 1) * clamp((Math.abs(by - C) - 8) / 6, 0, 1) * K.boxCover; if (r < 0.15 || this.flight?.shot) return out;
    let near = 0, nd = 1e9; const L: [P, number, number][] = []; for (let i = 1; i < 11; i++) { const p = s.ps[i]; if (p.out) continue; const d = hypot(this.fx(t, p.x) - bx, this.fy(t, p.y) - by); if (d < nd) { nd = d; near = i; } if (s.outS[i - 1][1] < 0.72) L.push([p, i, s.outS[i - 1][1]]); }
    const up = clamp(bx - 10, 0, 22) * 0.36, slots: [number, number][] = [[5.5 + up, C + side * 5.5], [6 + up, C - side * 0.5], [6.5 + up, C - side * 7.5], [12.5 + up * 0.8, C + side * 2], [16 + up * 0.5, C - side * 5], [17 + up * 0.5, C + side * 9]], foes = this.sides[1 - t].ps.filter((q, i) => i && !q.out && q !== holder), seen = new Set<P>();
    slots.forEach(([x, y], k) => { let b = -1, bc = 1e9; for (const [p, i, dp] of L) { if (i === near || out.has(i)) continue; const c = hypot(this.fx(t, p.x) - x, this.fy(t, p.y) - y) + (k < 3 ? dp * 22 : Math.abs(dp - 0.35) * 14); if (c < bc) { bc = c; b = i; } } if (b < 0) return;
      let m: P | null = null, md = 6.5; for (const q of foes) { if (seen.has(q)) continue; const d = hypot(this.fx(t, q.x) - x, this.fy(t, q.y) - y); if (d < md) { md = d; m = q; } } if (m) { seen.add(m); const qx = this.fx(t, m.x), qy = this.fy(t, m.y); x += (Math.max(1.5, qx - 1.1) - x) * 0.65; y += (qy + (C - qy) * 0.08 - y) * 0.65; } out.set(b, [x, y, k < 3 ? r : r * K.cutCover]); });
    return out;
  }
  /** 측면 깊은 곳의 공격: 가까운 쪽 골대, 먼 쪽 골대, 페널티 지점, 컷백 받을 박스 앞을 나눠 맡는다. 공 옆의 한 명과 수비에 남을 선수는 부르지 않는다 */
  private boxRuns(t: 0 | 1, bx: number, by: number, offside: number, mu: number): Map<number, [number, number, number]> {
    const out = new Map<number, [number, number, number]>(), s = this.sides[t], f = this.flight; if (f && (f.shot || f.team !== t)) return out; if (f?.cross) { bx = this.fx(t, f.x0); by = this.fy(t, f.y0); }
    const side = by < H / 2 ? -1 : 1, off = Math.abs(by - H / 2), r = clamp((bx - 73) / 9, 0, 1) * clamp((off - 10) / 5, 0, 1) * K.boxRush; if (r < 0.15) return out;
    const keep = this.owner ?? (f ? s.ps[f.from] : null), L: [P, number, number][] = []; for (let i = 1; i < 11; i++) { const p = s.ps[i], [, dp, sy] = s.inS[i - 1]; if (p.out || p === keep || (f && f.to === i && !f.cross) || dp < 0.3 || (dp < 0.45 && p.e.fw < 0.2) || (dp < 0.6 && Math.abs(sy) > 0.6)) continue; L.push([p, i, dp]); }
    let mate = -1, md = 16; L.forEach(([p, i, dp]) => { if (dp > 0.88) return; const d = hypot(this.fx(t, p.x) - bx, this.fy(t, p.y) - by); if (d < md) { md = d; mate = i; } }); // 공 옆에서 받아 줄 한 명
    const X = Math.max(offside - 0.7, bx - 0.4), C = H / 2, slots: [number, number][] = [[Math.min(98.5, X), C + side * 4], [Math.min(97, X), C - side * 6.5], [Math.min(93, X), C + side * 0.5], [87, C - side * 5], [85.5, C + side * 8]], n = Math.round(K.boxMen + mu * 0.35 + (s.tac.in.runs - 3) * 0.35);
    let wing = -1, wc = 0.25; L.forEach(([, i, dp]) => { const w = -s.inS[i - 1][2] * side; if (dp > 0.6 && i !== mate && w > wc) { wc = w; wing = i; } }); // 반대편 윙어는 먼 쪽 골대로 들어간다
    if (wing > 0) out.set(wing, [slots[1][0], slots[1][1], Math.max(r, clamp((bx - 66) / 9, 0, 1) * clamp((off - 10) / 5, 0, 1) * K.boxRush)]);
    slots.slice(0, clamp(n, 2, 5)).forEach(([x, y], k) => { if (k === 1 && wing > 0) return; let b = -1, bc = 1e9; L.forEach(([p, i, dp]) => { if (out.has(i) || i === mate) return; const c = hypot(this.fx(t, p.x) - x, this.fy(t, p.y) - y) + (k < 3 ? (1 - dp) * 16 + (k < 2 && p.e.come > 0.5 ? 7 : 0) : dp * 8) - p.e.run * 2 - p.e.fw * 1.5; if (c < bc) { bc = c; b = i; } }); if (b > 0) out.set(b, [x, y, r]); });
    return out;
  }
  /** 지금 공을 가진 선수가 상대 골문 앞에서 보낸 시간(초) */ private boxT = 0; /** 지금 공을 가진 선수와 그 선수가 잡고 있은 시간 */ private kept: P | null = null; /** 멈춘 공을 다시 차거나 던지는 선수. 동료에게 보내기 전에는 몰고 갈 수 없다 */ private still: P | null = null; private keptT = 0;
  private ownerSlow() { return this.owner ? this.think > 0.9 : false; }

  /** 억울한 쪽 두세 명이 주심에게 다가가고, 다친 선수는 치료받는 동안 그 자리에 머문다 */
  private argue(t: 0 | 1) {
    const f = this.fuss, d = this.dead!, s = this.sides[t]; if (f && f.team === t && (this.tickN - f.at) * DT < 3.6 && d.kind !== 'var') s.ps.map((p, i) => [hypot(p.x - f.x, p.y - f.y), i] as const).filter(([q, i]) => i && !s.ps[i].out && q < 30).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 3).forEach(([, i], k) => { const p = s.ps[i]; p.tx = f.x + cos(k * 1.1 + 2) * 2.6; p.ty = f.y + sin(k * 1.1 + 2) * 2.6; p.effort = 0.8; });
    if (d.kind !== 'kick' && d.gone < 4.5) for (const p of s.ps) if (p.hurt && this.t - p.hurtAt <= d.gone * d.k + 0.5) { p.tx = p.x; p.ty = p.y; p.effort = 0.1; }
  }
  private deadTargets(t: 0 | 1, set: (p: P, x: number, y: number, e: number) => void) {
    const d = this.dead!, s = this.sides[t], att = d.team === t;
    if (d.kind === 'var') return s.ps.forEach((p) => { p.tx = p.x; p.ty = p.y; p.effort = 0.2; });
    const G = partying(this); if (G) return partyMove(this, G, t, (i) => this.kickPos(t, i));
    if (d.kind === 'kick') { s.ps.forEach((p, i) => { const [x, y] = this.kickPos(t, i); p.tx = x; p.ty = y; p.effort = 0.6; }); if (att && d.wait < 3.2) { const p = this.taker(d); p.tx = d.x - (t ? -0.5 : 0.5); p.ty = d.y; p.effort = 0.95; } return; } // 찰 선수는 미리 공 앞에 선다
    const bx = this.fx(t, d.x), by = this.fy(t, d.y);
    if (d.kind === 'corner' || d.long || (d.kind === 'free' && this.goalDist(d.team, d.x, d.y) < 41) || d.kind === 'penalty') {
      const tall = s.ps.map((p, i) => [p.a.jumping + p.a.heading, i] as const).filter((q) => q[1] && !s.ps[q[1]].out).sort((a, b) => b[0] - a[0]).map((q) => q[1]);
      const spots = d.kind === 'penalty' ? [[86, 22], [85, 30], [85, 38], [86, 46], [80, 26], [80, 42], [76, 34], [60, 34], [54, 26], [54, 42]] : [[98, 34], [97, 29], [96, 38], [93, 32], [93, 40], [88, 34], [86, 22], [84, 46], [58, 28], [56, 40]];
      tall.forEach((i, k) => { const [x, y] = spots[k]; if (att) set(s.ps[i], x, y, 0.85); else set(s.ps[i], k > 8 ? 40 : W - x - 1.2, H - y + 0.5, 0.85); });
      // 직접 노릴 만한 프리킥에는 벽을 선다. 가운데일수록 많이 서고, 공에서 9.15m 떨어진다
      if (!att && d.kind === 'free') { const g = this.goalDist(d.team, d.x, d.y), wide = Math.abs(d.y - H / 2) > 17, n = g > 34 ? 0 : wide ? 2 : g < 28 ? 4 : 3, gx = this.fx(d.team, W), D = hypot(gx - d.x, H / 2 - d.y) || 1, ux = (gx - d.x) / D, uy = (H / 2 - d.y) / D; tall.filter((_, k) => k <= 8).slice(-n || 99).forEach((i, k) => { const p = s.ps[i], q = (k - (n - 1) / 2) * 1.9; p.tx = d.x + ux * 9.5 - uy * q; p.ty = clamp(d.y + uy * 9.5 + ux * q, 1, H - 1); p.effort = 0.85; }); }
      set(s.ps[0], att ? 30 : 1.5, H / 2, 0.6); if (att) { const p = this.taker(d); [p.tx, p.ty] = this.runup(d); p.effort = 0.95; }
      return;
    }
    const tac = s.tac, sl = att ? s.inS : s.outS, K = this.sides[d.team].tac.in, short = d.kind === 'goalkick' && (K.keeper === 'short' || (K.keeper === 'auto' && K.direct <= 3));
    const line = att ? clamp(bx - 22, 13, 50) : clamp(bx - 20, 8, lineAt(tac.out.line)), top = att ? clamp(bx + 34, short ? 48 : 60, 94) : Math.max(line + 22, Math.min(bx - 3, 12 + tac.out.pressLine * 15.5));
    set(s.ps[0], att && d.kind === 'goalkick' ? bx : 5, H / 2, 0.5);
    for (let i = 1; i < 11; i++) { const [, dp, sy] = sl[i - 1]; set(s.ps[i], line + dp * (top - line), H / 2 + sy * (att ? 27 : 20) + (by - H / 2) * (d.kind === 'throw' ? 0.35 : 0.1), 0.72); }
    if (d.kind === 'throw') this.nearThrow(d, bx, by, att);
    if (att) { const p = this.taker(d); [p.tx, p.ty] = this.runup(d); p.effort = 0.95; }
  }
  /** 스로인: 세 명이 받으러 다가오고, 수비는 골문 쪽에서 한 명씩 붙는다 */
  private nearThrow(d: Dead, bx: number, by: number, att: boolean) {
    const A = this.sides[d.team], D = this.sides[1 - d.team], up = by < H / 2 ? 1 : -1, by0 = this.taker(d), used = new Set<P>([by0]), sp: [number, number][] = [[bx + 10, by + up * 4], [bx + 1, by + up * 10.5], [bx - 9, by + up * 7]];
    const pick = (ps: P[], x: number, y: number, slots: Side['inS']) => { let b: P | null = null, bd = 1e9; ps.forEach((p, i) => { if (!i || p.out || used.has(p) || (bx > 38 && slots[i - 1][1] < 0.12)) return; const q = hypot(this.fx(d.team, p.x) - x, this.fy(d.team, p.y) - y); if (q < bd) { bd = q; b = p; } }); return b as P | null; };
    for (const [x, y] of sp) { if (x > W - 3 || x < 3) continue; const a = pick(A.ps, x, y, A.inS); if (!a) continue; used.add(a); if (att) { a.tx = this.fx(d.team, x); a.ty = this.fy(d.team, y); a.effort = 0.84; continue; } const m = pick(D.ps, x + 1.5, y, D.outS); if (!m) continue; used.add(m); m.tx = this.fx(d.team, Math.min(W - 1, x + 2.2)); m.ty = this.fy(d.team, y + up * 0.8); m.effort = 0.84; }
  }

  private move() {
    const rest = 1 + ((this.dead?.k ?? 1) - 1) * 0.55; // 멈춘 동안 줄여 보여준 시간만큼 체력도 더 쓴 것으로 친다
    for (const s of this.sides) for (let i = 0; i < 11; i++) {
      const p = s.ps[i]; if (p.off) continue;
      const short = p.effort >= 0.8 && p !== this.owner ? clamp((s === this.sides[this.poss] ? K.near : K.chase) + hypot(p.tx - p.x, p.ty - p.y) * 0.04, 0, 1) : 1, tired = K.tiredSpeed + (1 - K.tiredSpeed) * Math.min(1, p.energy / K.tiredFrom), vmax = (5.9 + p.a.pace * 0.17) * (p.hurt === 2 ? 0.45 : p.hurt ? 0.9 : 1) * tired * (p === this.owner ? 0.82 * 0.94 + p.a.dribbling * 0.005 : 1);
      if (p === this.still && p === this.owner) { p.vx = p.vy = 0; continue; } if (p.stun > 0) { p.stun = Math.max(0, p.stun - DT); p.vx *= 0.78; p.vy *= 0.78; }
      const dx = p.tx - p.x, dy = p.ty - p.y, d = hypot(dx, dy) || 1e-6;
      const far = p === this.owner ? p.effort : p.effort < 0.8 ? Math.max(p.effort * K.cruise, d > 20 ? K.farRun : 0) : p.effort < 0.93 ? p.effort * K.brisk : p.effort * K.full, v = p.stun || (d < K.settle && p.effort < 0.8 && p !== this.owner) ? 0 : Math.min(vmax * far * short, p.effort > 0.8 || p === this.owner ? Math.min(d / 0.45, Math.sqrt(9 * d)) : d / (s === this.sides[this.poss] ? K.drift : K.guard)); // 자리에 닿기 전에 미리 속도를 줄인다
      let ax = (dx / d) * v - p.vx, ay = (dy / d) * v - p.vy; const am = hypot(ax, ay), lim = (4.2 + p.a.acceleration * 0.22) * tired * DT * K.grip * (p.effort < 0.8 && p !== this.owner ? K.soft : 1) * (1 - K.drag * Math.max(0, (ax * p.vx + ay * p.vy) / (am * vmax || 1)));
      if (am > lim) { ax *= lim / am; ay *= lim / am; }
      p.vx += ax; p.vy += ay; p.x = clamp(p.x + p.vx * DT, -1, W + 1); p.y = clamp(p.y + p.vy * DT, -1, H + 1);
      const sp = hypot(p.vx, p.vy); s.st.run += sp * DT;
      // 체력은 몸을 쓴 만큼만 준다: 걷는 속도를 넘는 이동, 고속 달리기, 전력 질주, 급가속과 급정지. 압박을 세게 걸면 더 뛰므로 저절로 더 든다
      p.energy = Math.max(20, p.energy - (K.enRun * Math.max(0, sp - 1.5) + (sp > 5.5 ? K.enHigh : 0) + (sp > 7 ? K.enSprint : 0) + K.enTurn * (hypot(ax, ay) / DT) + (!this.dead && s !== this.sides[this.poss] && p.effort > 0.8 ? K.enPress * Math.max(0, s.tac.out.intensity - 2) : 0)) * (1 + K.enStam * (13.5 - p.a.stamina)) * DT * rest);
    }
  }

  /** 몸이 겹치지 않게 서로 밀어낸다 */
  private spread() {
    for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) {
      const p = this.sides[i < 11 ? 0 : 1].ps[i % 11], q = this.sides[j < 11 ? 0 : 1].ps[j % 11]; if (p.out || q.out) continue;
      const dx = q.x - p.x, dy = q.y - p.y, lim = (i < 11) === (j < 11) ? 2.6 : 1.15, d2 = dx * dx + dy * dy; if (d2 >= lim * lim) continue;
      const d = Math.sqrt(d2) || 0.01, k = ((lim - d) / d) * 0.12; if (p !== this.owner) { p.x -= dx * k; p.y -= dy * k; } if (q !== this.owner) { q.x += dx * k; q.y += dy * k; }
    }
  }

  // ───────── 공을 가졌을 때 ─────────
  private held() {
    const p = this.owner!, t = this.ot, b = this.ball, sp = hypot(p.vx, p.vy);
    const dir = t ? -1 : 1;
    b.x = p.x + (sp > 0.6 ? p.vx / sp : dir) * 0.7; b.y = p.y + (sp > 0.6 ? p.vy / sp : 0) * 0.7;
    if (this.out()) return;
    const gk = this.sides[1 - t].ps[0], gd = this.goalDist(t, p.x, p.y), keeps = p === this.sides[t].ps[0]; if (gd < 20) this.boxT += DT; else this.boxT = 0; if (p === this.kept) this.keptT += DT; else { this.kept = p; this.keptT = 0; }
    // 골문 앞까지 몰고 오면 골키퍼가 나와 발밑의 공을 덮친다
    if (!keeps && gd < 9 && this.boxT > 0.4 && !gk.stun && hypot(gk.x - b.x, gk.y - b.y) < 2.2 && this.rnd() < K.smother * (0.6 + gk.a.oneOnOnes * 0.035) * DT) { gk.rating += 0.08; this.ev((1 - t) as 0 | 1, 'tackle', this.line(`${gk.d.name}, 뛰쳐나와 ${p.d.name}의 발밑에서 공을 덮칩니다!`, `${p.d.name}, 너무 끌었습니다. ${gk.d.name}에게 막힙니다.`), p.x, p.y, 0.15, gk.d.id); p.stun = 0.5; this.take(gk, (1 - t) as 0 | 1); this.think = 3; return; }
    if (p === this.still) { this.think -= DT; if (this.think <= 0) this.decide(p, t); return; } // 멈춘 공은 뺏으러 들어갈 수 없다
    // 태클
    if (p !== this.sides[t].ps[0]) for (const o of this.sides[1 - t].ps) {
      if (o.out || o.stun || hypot(o.x - p.x, o.y - p.y) > 1.7) continue;
      const T = this.sides[1 - t].tac.out, skill = o.a.tackling * 0.6 + o.a.anticipation * 0.25 + o.a.strength * 0.15, evade = p.a.dribbling * 0.5 + p.a.agility * 0.2 + p.a.balance * 0.15 + p.a.composure * 0.15;
      const last = 1 + K.boxTackle * clamp((26 - gd) / 8, 0, 1) * (1 + K.boxSwarm * Math.min(3, this.boxT)); if (this.rnd() > (K.tackleRate + T.tackle * 0.002) * last * 0.55 * DT) continue;
      const box = this.goalDist(t, p.x, p.y) < 17 && this.fx(t, p.x) > W - 16.5 && Math.abs(p.y - H / 2) < 20;
      const win = sig((skill * fresh01(o) - evade * fresh01(p)) * 0.16 - 0.05), foul = (K.foulRate + T.tackle * 0.05 + (o.a.aggression - 11) * 0.007) * (box ? 0.085 : 1 / last) / (1 + o.fouls * 0.3) * (o.cards ? 0.6 : 1), r = this.rnd();
      if (r < foul) { this.hurtBy(p, t, 0.02); return this.foul(o, p, t, box); }
      if (box && r < foul * 2) return this.check({ what: 'missed', team: t, keep: this.rnd() < 0.5, p: p.d.id, a: o.d.id, head: false, set: false, x: p.x, y: p.y }, `${p.d.name}, 박스 안에서 넘어집니다! 주심은 휘슬을 불지 않았지만 VAR이 확인합니다.`);
      if (this.rnd() < win) {
        this.sides[1 - t].st.tackles++; o.rating += 0.06; const risk = gd < 20 ? this.xg(p, t, false) : 0;
        if (risk > 0.07) { o.rating += 0.1; const A = o.d.name, B = p.d.name; this.ev((1 - t) as 0 | 1, 'tackle', risk > 0.2 ? this.line(`${A}, 몸을 던져 막아냅니다! 한 골을 막은 태클!`, `${B}, 슛하려는 순간! ${A}의 결정적인 태클!`, `${A}의 슬라이딩 태클! ${B}에게서 공을 빼냅니다!`) : this.line(`${A}, 박스 안에서 정확하게 공만 걷어냅니다!`, `${A}의 깔끔한 태클! ${B}의 돌파가 막힙니다.`, `${B}, 슛 각도를 찾다가 ${A}에게 뺏깁니다.`), o.x, o.y, risk, o.d.id); }
        if (this.touch(this.rnd() < 0.75 ? t : ((1 - t) as 0 | 1), o)) return;
        if (this.rnd() < 0.8) { this.take(o, (1 - t) as 0 | 1); if (this.fx(1 - t, o.x) > 62) this.ev((1 - t) as 0 | 1, 'steal', this.line(`${o.d.name}, 전방에서 끊어냅니다! 역습 찬스!`, `압박 성공! ${o.d.name}, 곧바로 역습입니다!`), o.x, o.y); }
        else { this.owner = null; const a = this.rnd() * 6.283; b.vx = cos(a) * 5; b.vy = sin(a) * 5; }
        p.stun = 0.5; return;
      }
      if (++this.beat === 2 && this.fx(t, p.x) > 55) this.play(t, p, this.line(`${p.d.name}, 두 명을 제칩니다!`, `${p.d.name}, 수비 사이를 빠져나갑니다!`));
      o.stun = gd < 20 ? 0.6 : 0.9; // 제쳤다. 골문 앞에서는 수비가 금방 다시 붙는다
    }
    this.think -= DT;
    if (this.think <= 0) this.decide(p, t); else this.carry(p, t);
  }
  private carry(p: P, t: 0 | 1) {
    const x = this.fx(t, p.x), y = this.fy(t, p.y), dr = p.e.dr + (this.sides[t].tac.in.dribble - 3) * 0.35;
    let bx = 0, by = 0, best = -1e9;
    const pr = this.pressure(p, t);
    for (let k = -3; k <= 3; k++) {
      const a = k * 0.5, nx = x + cos(a) * 6, ny = y + sin(a) * 6; if (ny < 1.5 || ny > H - 1.5 || nx > W - 1) continue;
      let c = 99; for (const o of this.sides[1 - t].ps) if (!o.out) c = Math.min(c, hypot(this.fx(t, o.x) - nx, this.fy(t, o.y) - ny));
      const u = value(nx, ny) * 14 + Math.min(c, 9) * 0.14 + (x > 82 ? -Math.abs(ny - H / 2) * 0.012 : 0) + (x > 68 && Math.abs(y - H / 2) > 8 ? (Math.abs(y - H / 2) - Math.abs(ny - H / 2)) * 0.05 * K.cutIn * Math.max(0, 1 - (this.sides[t].tac.in.cross - 3 + p.e.cr) * 0.45) : 0) + (x > 72 && x < 100 && Math.abs(y - H / 2) > 13 && p.role !== 'ST' ? (cos(a) * 0.5 - Math.max(0, sin(a) * Math.sign(H / 2 - y)) * 0.25) * K.byline * (1 + Math.max(-0.6, p.e.cr * 0.4 + (this.sides[t].tac.in.cross - 3) * 0.15)) : 0);
      if (u > best) { best = u; bx = nx; by = ny; }
    }
    const gk = p === this.sides[t].ps[0]; let jockey = false;
    for (const o of this.sides[1 - t].ps) if (!o.out && !o.stun) { const ox = this.fx(t, o.x) - x, oy = this.fy(t, o.y) - y, d = hypot(ox, oy); if (d < 3 && (ox * (bx - x) + oy * (by - y)) / (d * 6 + 1e-6) > 0.25) jockey = true; }
    p.tx = this.fx(t, gk ? Math.min(bx, 14) : bx); p.ty = this.fy(t, by); p.effort = gk ? 0.2 : clamp(0.43 + this.sides[t].tac.in.tempo * 0.025 + (this.since < rush(this.sides[t].tac, 6) ? 0.14 : 0) + dr * 0.1 + (pr < 0.1 ? 0.1 : 0), 0.3, 1) * (jockey ? 0.42 : 1);
  }

  /** 전개가 길어질수록 과감해진다 0..1. 짧은 패스 전술은 더 오래 참는다 */
  private urge(t: 0 | 1) { const T = this.sides[t].tac, k = 1.5 - T.in.direct * 0.16 - (T.mentality - 3) * 0.08; return Math.max(clamp((this.age - 9 * k) / (22 * k), 0, 1) * 0.7, clamp((this.last3 - 3 * k) / (9 * k), 0, 1)); }
  private decide(p: P, t: 0 | 1) {
    const s = this.sides[t], o = this.sides[1 - t], tac = s.tac.in, e = p.e, mu = bend(s.tac.mentality) - this.ease(t), x = this.fx(t, p.x), y = this.fy(t, p.y);
    const pr = this.pressure(p, t) * clamp(1.35 - p.a.composure * 0.035, 0.6, 1.2), counter = this.since < rush(s.tac, 7), hold = this.since < 6 && s.tac.trans.win === 'hold';
    const T = K.noise * 0.0024 * (1.75 - p.a.decisions / 20) * (1 + pr * 0.4), risk = 1 + K.riskBase + e.rk * 0.25 + mu * 0.12 + (counter ? 0.15 : 0) - (hold ? 0.3 : 0);
    let bu = -1e9, bi = -3, bt: [number, number, boolean, boolean] = [0, 0, false, false];
    const consider = (u: number, i: number, a: typeof bt) => { const v = u - T * log(-log(this.rnd() * 0.999998 + 1e-6)); if (v > bu) { bu = v; bi = i; bt = a; } };
    const gk = p === s.ps[0], still = p === this.still, hands = still && this.hands, urge = gk || x < 38 ? 0 : this.urge(t);
    // 슛
    const gd = this.goalDist(t, p.x, p.y);
    if (gd < 32 && !gk && !still) { const xg = this.xg(p, t, false); consider(xg * (0.95 + tac.shoot * 0.05 + e.sh * 0.25) - K.shotCost * (gd < 17 ? (this.wall < 2 && (!this.wall || (this.via && this.t - this.via.t < 2.6) || this.t - this.spill < 3.5) ? K.openShot : K.boxShot) : 1) - K.easeShot * this.cruise(t) - (gd > 11 ? K.crowded * pr * Math.min(1, (gd - 11) / 6) : 0) + (gd > 16.5 && gd < 29 ? K.longShot * (p.role === 'ST' ? K.topFar : 1.3) * (1 - pr * 0.6) * (p.a.longShots / 13) * (1 + Math.min(0.6, e.sh) * 0.8) * (0.4 + urge) / (1 + this.hot(p) * K.hotFar) : 0) - this.hot(p) * K.hotShot + (tac.shoot - 3) * 0.022 * (gd < 28 ? 1 : 0.3) + mu * 0.018 * (gd < 28 ? 1 : 0.3) + e.sh * (gd < 15 ? 0.015 : 0.005) + K.urgeShot * urge * 0.004 * (gd < 25 ? 1 : 0.4), -1, bt); }
    // 드리블
    let ahead = 99; for (const q of o.ps) { if (q.out) continue; const qx = this.fx(t, q.x), qy = this.fy(t, q.y); if (qx > x - 1 && Math.abs(qy - y) < 5 + (qx - x) * 0.3) ahead = Math.min(ahead, hypot(qx - x, qy - y)); }
    const keep = clamp(1 - pr * (0.62 - p.a.dribbling * 0.018), 0.2, 1);
    if (!gk && !still) consider((counter && ahead > 9 ? K.counterDribble : 0) + keep * (Math.max(value(Math.min(x + 2.5, W - 3), y), x > 64 ? value(Math.min(x + 1.6, W - 3), y + Math.sign(H / 2 - y) * Math.min(2.2, Math.abs(H / 2 - y))) : 0) + Math.min(ahead, 14) * 0.0004) - (1 - keep) * 0.022 + (e.dr + (tac.dribble - 3) * 0.2) * 0.006 - tac.tempo * 0.0006 - K.dribbleCost - (gd < 20 ? K.boxLinger * this.boxT : 0) - K.linger * Math.max(0, this.keptT - 2.5) * (ahead > 12 ? 0.4 : 1), -2, bt);
    // 패스
    const off = Math.max(W - this.lines[1 - t], W / 2), cr = tac.cross - 3 + e.cr; // 크로스 성향은 겹칠수록 덜 늘어난다
    for (let i = 0; i < 11; i++) {
      const q = s.ps[i]; if (q === p || q.out) continue;
      const qx = this.fx(t, q.x), qy = this.fy(t, q.y);
      if (!hands && qx > off + 0.25 && qx > x && this.rnd() < 0.955 + p.a.decisions * 0.0015) continue;
      const d0 = hypot(qx - x, qy - y); if (d0 < 4 || d0 > (hands ? 27 : 58)) continue;
      const lead = Math.min(1.5, d0 / 17), run = q.run > 0;
      const vx = t ? -q.vx : q.vx, vy = t ? -q.vy : q.vy;
      let tx = qx + vx * lead * (run ? 1 : 0.55), ty = qy + vy * lead * (run ? 1 : 0.55);
      let late = 0; if (run) { // 뛰는 선수가 공과 함께 닿을 수 있는 곳까지만 찌른다
        const vr = (5.9 + q.a.pace * 0.17) * 0.92, reach = (z: number) => { const dz = hypot(z - x, ty - y); return vr * (dz / this.passSpeed(dz, dz > 27) + 0.1) - 0.6; }; tx = Math.max(qx, Math.min(off + 5, 97)); for (let k = 0; k < 3; k++) tx = Math.min(tx, qx + reach(tx)); ty = qy + (ty - qy) * 0.6; late = Math.max(0, hypot(tx - qx, ty - qy) - reach(tx));
      }
      if (tx > W - 2 || tx < 1 || ty < 1 || ty > H - 1) continue;
      const side = Math.abs(y - H / 2) > 15 && x > 76, cut = side && x > 86 && tac.ball !== 'high' && tx > 86 && tx < x + 1 && Math.abs(ty - H / 2) < 11, wide = cut || (side && tx > 88 && Math.abs(ty - H / 2) < 12);
      const flat = cut || (wide && tac.ball === 'low'); // 섞어서 올릴 때는 뒤로 내주는 컷백만 땅으로 깐다
      const d = hypot(tx - x, ty - y), air = !flat && (wide || d > 27), v = this.passSpeed(d, air);
      let c = 1, near = 9, crowd = 0;
      for (const g of o.ps) {
        if (g.out) continue; const gx = this.fx(t, g.x), gy = this.fy(t, g.y); const dg = hypot(gx - tx, gy - ty); near = Math.min(near, dg); if (dg < 10) crowd += 1 - dg / 10;
        const k = air ? 1 : clamp(((gx - x) * (tx - x) + (gy - y) * (ty - y)) / (d * d), 0.08, 1);
        const m = (hypot(gx - x - (tx - x) * k, gy - y - (ty - y) * k) - 0.9) / 6.8 - (k * d) / v;
        c = Math.min(c, sig(m * 4.6 + (air ? 2 : 1.9)));
      }
      const pass = (p.a.passing * 0.6 + p.a.technique * 0.2 + p.a.vision * 0.2) * fresh01(p);
      let ok = c * clamp(1.0 - d * (0.0098 - pass * 0.00026) - pr * 0.05, 0.2, 0.985); if (wide) ok = Math.min(ok, flat ? 0.62 : 0.3); else if (air) ok *= K.airTrust * clamp(0.86 - (d - 27) * 0.011, 0.45, 0.86) * (run ? clamp(0.62 + (70 - off) * 0.02, 0.55, 0.95) : 0.85);
      if (run && tx > off) ok *= 1 - K.runRisk;
      if (late) ok *= Math.max(0.1, 1 - late * 0.3);
      const gain = value(tx, ty) * (tx > 62 && !wide ? 1 / (1 + K.boxMarked * crowd) : 1), lose = 0.011 + value(W - tx, ty) * K.loseCost + (x < 35 ? 0.012 : 0) + (x < 66 ? 0.02 * K.buildSafe : 0);
      let u = ok * (gain + 0.004) - ((1 - ok) * lose * (1 - K.urge * urge * 0.55)) / risk;
      if (urge) u += K.urge * urge * clamp((tx - x) / 14, -1, 1) * 0.0045;
      u += (tx - x) * (0.00004 + 0.000084 * (1 - K.directScale) + (x > 45 ? K.forwardBias : 0) + tac.direct * 0.000028 * K.directScale + (counter ? K.counterForward : 0) + e.rk * 0.0001 + mu * 0.00007);
      u += d > 25 ? (tac.direct - 3) * 0.0045 * K.directScale - K.longCost * (x < 45 ? 1 - pr * (0.7 + K.longUnderPress) : 1) : (3 - tac.direct) * (tac.direct < 3 ? K.shortPull : 0.0002) * (25 - d);
      u += q.e.hub * (q.role === 'ST' ? 0.62 : 1) * K.hub * (q.e.hub > 0 ? clamp(1.6 - q.share * 5.5, -0.6, 1) : 1) + (air ? q.e.aim * 0.006 : 0);
      if (gk) u += (d > 30 ? 1 : -1) * ((tac.keeper === 'long' ? 0.04 : tac.keeper === 'short' ? -0.05 : 0) - e.rk * 0.014);
      if (wide) u += (cr > 0 ? (1.5 * cr) / (cr + 0.5) : cr) * 0.017 + K.crossBase + K.urge * urge * 0.008; if (cut) u += K.cutPull * (1 - Math.min(1, crowd * 0.35)); if (!wide && Math.abs(ty - H / 2) > 20 && x > 55) u += (tac.cross - 3) * 0.0011;
      if (tac.focus !== 'none') { const z = ty < 24 ? 'left' : ty > 44 ? 'right' : 'center'; u += z === tac.focus ? 0.0032 : -0.0008; }
      if (run && tx > off) u += K.behindBonus * Math.max(0, 72 - off);
      if (near < 3 && !wide) u -= K.markedCost * (1 - near / 3);
      if (q.role === 'ST' && !run && !wide && tx > 58) u -= K.topPass * Math.max(-1, 1 - Math.max(0, q.e.aim) * 0.6 - Math.max(0, q.e.hub) * 0.4);
      if ((q.role === 'LB' || q.role === 'RB') && !wide && tx > 79 && Math.abs(ty - H / 2) < 21 && near > 2) u += K.fullBackPass;
      if (tx > 72) u -= Math.min(5, this.hot(q)) * K.hotPass * ok;
      if (q === this.lastPasser) u -= 0.0042;
      if (hold && tx > x + 12) u -= 0.006;
      if (i === 0) u -= x < 38 ? 0.001 : 0.006;
      consider(u, i, [tx, ty, air, wide]);
    }
    if (gk || (pr > 0.8 - K.longUnderPress * 0.5 && x < 22 + K.longUnderPress * 25)) consider(0.004 + tac.direct * 0.0012 + (gk ? (tac.keeper === 'long' ? 0.09 : tac.keeper === 'short' ? -0.08 : 0) - e.rk * 0.012 : 0), -4, [Math.min(x + 45, 70), clamp(y + this.gauss() * 14, 8, H - 8), true, false]);
    if (bi === -1) this.shoot(p, false);
    else if (bi === -4) this.punt(p, t, pr > 0.45 && !gk);
    else if (bi >= 0) this.pass(p, t, bi, this.fx(t, bt[0]), this.fy(t, bt[1]), bt[2], bt[3]);
    else if (still) { let n = -1, nd = 1e9; if (this.keptT > 2.4) s.ps.forEach((q, i) => { const d = hypot(q.x - p.x, q.y - p.y); if (i && q !== p && !q.out && d > 3 && d < nd) { nd = d; n = i; } }); if (n > 0) this.pass(p, t, n, clamp(s.ps[n].x, 1, W - 1), clamp(s.ps[n].y, 1, H - 1), nd > 27, false); else this.think = 0.3; } // 받을 동료가 없으면 기다렸다가 가장 가까운 동료에게
    else { this.think = K.think * (0.45 + this.rnd() * 0.5) * (gd < 19 ? K.boxThink : 1); this.carry(p, t); }
  }
  /** 길게 차기: 앞쪽에서 공중볼에 강한 동료를 보고 찬다. 쫓기며 걷어낸 공은 패스로 세지 않는다 */
  private punt(p: P, t: 0 | 1, clear: boolean) {
    const s = this.sides[t], x = this.fx(t, p.x), y = this.fy(t, p.y); let b = -1, bu = -1e9;
    for (let i = 1; i < 11; i++) { const q = s.ps[i]; if (q === p || q.out) continue; const d = this.fx(t, q.x) - x; if (d < 16 || d > 60) continue; const u = q.e.aim * 4 + q.a.heading * 0.25 + q.a.jumping * 0.25 - Math.abs(d - 40) * 0.12 - Math.abs(this.fy(t, q.y) - y) * 0.04 + this.gauss() * 1.6; if (u > bu) { bu = u; b = i; } }
    const q = b < 0 ? null : s.ps[b], w = clear ? 2.2 : 1, tx = q ? this.fx(t, q.x) + this.gauss() * 2 * w : Math.min(x + 45, 70), ty = q ? this.fy(t, q.y) + this.gauss() * 2 * w : y + this.gauss() * 14;
    this.pass(p, t, b, this.fx(t, clamp(tx, 5, W - 4)), this.fy(t, clamp(ty, 4, H - 4)), true, false); if (clear) { s.st.passes--; if (this.flight) { if (this.flight.len >= 32) s.st.long--; this.flight.clear = true; } s.seg.passes.pop(); }
  }
  private passSpeed(d: number, air: boolean) { return air ? 17 + d * 0.12 : clamp(9.5 + d * 0.42, 11, 21); }

  private pass(p: P, t: 0 | 1, to: number, tx: number, ty: number, air: boolean, cross: boolean) {
    const s = this.sides[t], pr = this.pressure(p, t), d0 = hypot(tx - p.x, ty - p.y), hands = this.hands, sk = (cross ? (hands ? p.a.longThrows : this.t - this.setT < 0.5 ? p.a.corners * 0.7 + p.a.crossing * 0.3 : p.a.crossing) : p.a.passing * 0.7 + p.a.technique * 0.3) * fresh01(p);
    const hurry = 1 + (s.tac.in.tempo - 3) * 0.3 + (this.since < rush(s.tac, 7) ? 0.3 : 0);
    const err = K.passErr * hurry * (0.026 + (20 - sk) * 0.0026) * (1 + pr * 0.4) * (air ? 1.55 : 1) * (cross && !this.dead && this.t - this.setT > 0.5 && this.weak(p, t) ? 1.25 : 1) * d0;
    tx += this.gauss() * err; ty += this.gauss() * err;
    const q = to >= 0 ? s.ps[to] : null, off = this.lines[1 - t];
    const beyond = q && this.fx(t, q.x) > this.fx(t, p.x) ? this.fx(t, q.x) - Math.max(W - off, W / 2) - 0.25 : -9; if (this.age < 0.5) this.tight = null;
    this.hands = false; if (q && !hands && beyond > -0.8 && beyond < 0.8) this.tight = { p: q.d.id, by: beyond, t: this.t };
    if (q && !hands && beyond > 0 && !(beyond < 0.8 && this.rnd() < 0.75)) { // 아슬아슬하면 부심이 놓칠 수 있다
      s.st.offsides++; s.st.passes++; this.ev(t, 'offside', this.line(`부심의 깃발이 올라갑니다. ${q.d.name}, 오프사이드입니다.`, `${q.d.name}, 반 발 빨랐습니다. 오프사이드입니다.`, `${q.d.name}, 수비보다 먼저 뛰어나갔습니다. 오프사이드입니다.`), q.x, q.y, this.goalDist(t, q.x, q.y) < 34 ? 1 : 0, q.d.id); q.run = 0;
      return this.setDead('free', (1 - t) as 0 | 1, q.x, q.y, 20);
    }
    const len = hypot(tx - p.x, ty - p.y) || 1, rec: Pass = { x: this.fx(t, p.x), y: this.fy(t, p.y), tx: this.fx(t, tx), ty: this.fy(t, ty), ok: false, a: p.d.id, b: q?.d.id ?? 0 };
    s.st.passes++; if (len >= 32) { s.st.long++; if (p === s.ps[0]) s.st.gkLong++; } if (cross) { s.st.crosses++; if (!air) s.st.lowX++; } s.seg.passes.push(rec);
    this.flight = { team: t, from: s.ps.indexOf(p), to, x0: this.ball.x, y0: this.ball.y, tx, ty, len: hypot(tx - this.ball.x, ty - this.ball.y) || 1, speed: this.passSpeed(len, air), gone: 0, air, cross, tried: 0, thru: !!q && q.run > 0 && this.fx(t, tx) > W - off + 1, rec, shot: null };
    // 달려들던 상대는 공이 빠져나가면 한 박자 늦는다. 세게 압박할수록 더 늦는다
    const I = this.sides[1 - t].tac.out.intensity; if (I > 1) for (const o of this.sides[1 - t].ps) if (!o.out && !o.stun && o.effort > 0.8 && hypot(o.x - p.x, o.y - p.y) < 4) o.stun = K.presserLag * (I - 1);
    // 뒤로 돌아 뛰어야 하는 수비수는 출발이 늦다
    if (this.flight.thru && K.turnLag) { const D = this.sides[1 - t]; D.ps.forEach((o, i) => { if (i && !o.out && D.outS[i - 1][1] < 0.16 && this.fx(t, o.x) < this.fx(t, tx)) o.stun = Math.max(o.stun, K.turnLag * (1.5 - o.a.anticipation * 0.045)); }); }
    const X = this.fx(t, tx), x0 = this.fx(t, p.x), set = this.t - this.setT < 0.5, n = p.d.name, was = this.lastPasser;
    const k: Via | null = cross ? (set ? null : !air && X < x0 + 1.5 ? '컷백' : x0 < 85 ? '얼리 크로스' : air ? '크로스' : '낮은 크로스') : this.flight.thru ? '스루패스' : q && q === was && q.effort > 0.7 && X > x0 + 3 ? '원투 패스' : air && Math.abs(ty - p.y) > 32 ? '방향 전환' : null;
    this.via = k ? { k, p, t: this.t } : null;
    if (k === '컷백') this.play(t, p, this.line(`${n}, 골라인 앞에서 뒤로 내줍니다! 컷백!`, `${n}의 컷백! 박스 안으로 낮게 들어갑니다!`, `${n}, 끝까지 파고들어 컷백!`)); else if (k === '얼리 크로스') this.play(t, p, this.line(`${n}, 한발 빠르게 올립니다! 얼리 크로스!`, `${n}의 얼리 크로스! 수비가 자리 잡기 전에 올렸습니다.`)); else if (k === '크로스') this.play(t, p, this.line(`${n}, 골문 앞으로 띄웁니다!`, `${n}의 크로스! 공이 박스로 향합니다!`, `${n}, 측면에서 크로스!`)); else if (k === '낮은 크로스') this.play(t, p, this.line(`${n}, 골문 앞으로 낮고 빠르게 깔아 줍니다!`, `${n}의 낮은 크로스!`));
    this.lastPasser = p; this.owner = null; if (q) q.run = 0;
  }
  /** 약한 발로 몰린 상태인가: 지시가 있고, 양발이 아니며, 수비가 앞에 붙어 있을 때 */
  /** 평소 몫(90분에 네 개쯤)보다 더 쏜 슛 수. 많이 쏜 선수에게는 수비가 더 붙고 동료도 다른 길을 찾는다 */
  private hot(p: P) { return Math.max(0, p.shots - 1.2 - this.t / 2000); }
  private weak(p: P, t: 0 | 1) { return !!this.sides[1 - t].tac.foes?.[p.d.id]?.weak && p.d.foot !== 'both' && this.pressure(p, t) > 0.35; }
  private crossIn(p: P, t: 0 | 1) {
    const s = this.sides[t], c = s.ps.map((q, i) => [q, i] as const).filter(([q, i]) => i && q !== p && !q.out && this.goalDist(t, q.x, q.y) < 17);
    if (!c.length) return; // 짧게 시작
    const w = c.map(([q]) => { return (q.role === 'CB' ? 0.7 : 1) * (q.a.heading + q.a.jumping) / (1 + this.hot(q) * K.hotAir); }); let r = this.rnd() * w.reduce((a, b) => a + b, 0), k = 0; while ((r -= w[k]) > 0 && k < c.length - 1) k++;
    this.pass(p, t, c[k][1], c[k][0].x, c[k][0].y, true, true);
  }

  // ───────── 공이 움직일 때 ─────────
  private fly() {
    const f = this.flight!, b = this.ball, t = f.team;
    f.gone += f.speed * DT; if (!f.shot && !f.air) f.speed = Math.max(6, f.speed - 2.4 * DT);
    const k = f.gone / f.len; b.x = f.x0 + (f.tx - f.x0) * k; b.y = f.y0 + (f.ty - f.y0) * k; b.z = f.air ? Math.max(0, 4 * k * (1 - k)) * Math.min(7, f.len * 0.16) : 0;
    if (f.own) { if (k >= 1) this.ownGoal(t, f.own.o, f.own.by); return; }
    if (f.shot) { const q = f.shot.by; if (q && !q.out && k < 1) { const dx = f.tx - q.x, dy = f.ty - q.y, d = hypot(dx, dy), n = Math.ceil((f.len - f.gone) / (f.speed * DT)) + 1; if (n <= 4 && d > 0.9) { const z = Math.max(0, Math.min(1.5, (d - 0.9) / n) - Math.max(0, (q.vx * dx + q.vy * dy) / d) * DT) / d; q.x += dx * z; q.y += dy * z; } } if (k >= 1) this.shotEnd(); return; } // 막으러 가는 선수는 공이 닿기 전부터 몸을 날린다
    if (this.out()) return;
    if (!f.air) {
      const os = this.sides[1 - t].ps;
      for (let i = 0; i < 11; i++) {
        const o = os[i]; if (o.out || o.stun || f.tried >> i & 1 || hypot(o.x - b.x, o.y - b.y) > 1.35) continue;
        f.tried |= 1 << i;
        if (this.rnd() < K.intercept * (f.thru ? 1 - K.thruEdge * 0.25 : 1) * fresh01(o) * clamp(0.3 + o.a.anticipation * 0.019 + o.a.positioning * 0.006 - f.speed * 0.008, 0.15, 0.85)) { o.rating += 0.03; if (f.cross && i && this.goalDist(t, b.x, b.y) < 9 && this.rnd() < K.ownLow) return this.slice(t, o, this.sides[t].ps[f.from]); const q = f.to >= 0 ? this.sides[t].ps[f.to] : null, near = q ? this.goalDist(t, f.tx, f.ty) : 99; if (near < 13 && !f.cross) { o.rating += 0.07; this.ev((1 - t) as 0 | 1, 'tackle', this.line(`${o.d.name}, 골문 앞으로 가는 패스를 끊어냅니다!`, `${o.d.name}, 마지막 순간에 발을 뻗어 막습니다!`), o.x, o.y, near < 9 ? 0.15 : 0.08, o.d.id); } if (this.touch(t, o)) return; return this.take(o, (1 - t) as 0 | 1); }
      }
    }
    if (f.air ? k >= 0.97 : f.gone > 2.5) {
      if (f.air) return this.aerial(f);
      const mine = this.sides[t].ps;
      for (let i = 0; i < 11; i++) { const q = mine[i]; if (i === f.from || q.out || hypot(q.x - b.x, q.y - b.y) > (i === f.to ? 1.6 : 1)) continue; return this.receive(q, t, f); }
      if (k >= 1.12) { this.roll = { team: t, from: this.sides[t].ps[f.from], rec: f.rec ?? undefined, clear: f.clear }; this.flight = null; const v = f.speed * 0.75; b.vx = ((f.tx - f.x0) / f.len) * v; b.vy = ((f.ty - f.y0) / f.len) * v; }
    }
  }
  private receive(q: P, t: 0 | 1, f: Flight) {
    const pr = this.pressure(q, t);
    if (this.rnd() < clamp(0.02 + pr * 0.07 - q.a.firstTouch * 0.003, 0.003, 0.15)) { this.flight = null; this.ball.vx = this.gauss() * 3; this.ball.vy = this.gauss() * 3; return; }
    if (!f.clear) this.sides[t].st.passOk++; if (f.rec) { f.rec.ok = true; f.rec.b = q.d.id; }
    this.assist = this.sides[t].ps[f.from]; this.assist.rating += 0.004; this.take(q, t);
  }
  private aerial(f: Flight) {
    const b = this.ball, t = f.team; let bs = -1e9, w: P | null = null, wt: 0 | 1 = t;
    for (const s of [0, 1] as const) this.sides[s].ps.forEach((p, i) => {
      if (p.out || p.stun) return; const d = hypot(p.x - b.x, p.y - b.y), gk = i === 0, reach = gk && this.fx(s, p.x) < 17 ? 4.5 : 3; if (d > reach) return;
      const u = (gk && reach > 4 ? p.a.aerial * 0.5 + 5.5 : f.cross ? p.a.jumping * 0.28 + p.a.heading * 0.28 + p.a.bravery * 0.08 : p.a.jumping * 0.15 + p.a.firstTouch * 0.15 + p.a.anticipation * 0.2) - d * 1.7 + this.gauss() * 2.2 + (s === t && this.sides[t].ps[f.to] === p ? (f.thru ? 1 + K.thruEdge + p.a.pace * 0.05 : 1) : 0) + (s !== t && !gk ? (f.cross ? (this.t - this.setT < 4 ? K.aerialDef - 1.7 : K.aerialDef + 0.2) : K.aerialDef) : 0);
      if (u > bs) { bs = u; w = p; wt = s; }
    });
    const p = w as P | null;
    if (!p) { this.roll = { team: t, from: this.sides[t].ps[f.from], rec: f.rec ?? undefined, clear: f.clear }; this.flight = null; b.z = 0; b.vx = ((f.tx - f.x0) / f.len) * 6; b.vy = ((f.ty - f.y0) / f.len) * 6; return; }
    if (wt === t) {
      if (!f.clear) this.sides[t].st.passOk++; if (f.rec) f.rec.ok = true; this.assist = this.sides[t].ps[f.from];
      if (f.cross && this.goalDist(t, p.x, p.y) < 15) { this.owner = p; this.ot = t; this.flight = null; return this.shoot(p, this.rnd() < 0.75); }
      return this.take(p, t);
    }
    if (f.cross && p !== this.sides[wt].ps[0]) { // 걷어내기
      if (this.goalDist(t, b.x, b.y) < 9 && this.rnd() < K.ownHigh) return this.slice(t, p, this.sides[t].ps[f.from]);
      this.flight = null; b.z = 0; if (this.rnd() < 0.27) return this.corner(t); this.spill = this.t;
      const a = (this.rnd() - 0.5) * 2.2; b.vx = (wt ? -1 : 1) * cos(a) * 14; b.vy = sin(a) * 14; return;
    }
    if (this.touch(this.rnd() < 0.7 ? t : wt, p)) return; this.take(p, wt);
  }
  /** 옆줄 근처의 경합은 자주 스로인으로 끝난다. t는 공을 던지는 팀 */
  private touch(t: 0 | 1, p: P): boolean {
    const d = Math.min(p.y, H - p.y); if (d > 14 || this.rnd() > K.touchOut * (1 - d / 16)) return false;
    this.flight = null; this.owner = null; this.ball.z = 0; this.ball.vx = this.ball.vy = 0; this.setDead('throw', t, clamp(p.x, 2, W - 2), p.y < H / 2 ? 0.3 : H - 0.3, 17); return true;
  }
  private loose() {
    const b = this.ball; b.x += b.vx * DT; b.y += b.vy * DT; const k = exp(-0.9 * DT); b.vx *= k; b.vy *= k;
    if (this.out()) return;
    let w: P | null = null, wt: 0 | 1 = 0, bd = 1.5;
    for (const t of [0, 1] as const) {
      const n = this.near(t, b.x + b.vx * 0.5, b.y + b.vy * 0.5, true); n.tx = b.x + b.vx * 0.4; n.ty = b.y + b.vy * 0.4; n.effort = 1;
      for (const p of this.sides[t].ps) { if (p.out || p.stun) continue; const d = hypot(p.x - b.x, p.y - b.y) - this.rnd() * 0.3; if (d < bd) { bd = d; w = p; wt = t; } }
    }
    if (w) this.take(w, wt);
  }
  private out(): boolean {
    const b = this.ball; if (b.x >= 0 && b.x <= W && b.y >= 0 && b.y <= H) return false;
    const last = this.flight ? this.flight.team : this.owner ? this.ot : this.poss, other = (1 - last) as 0 | 1;
    if (b.y < 0 || b.y > H) this.setDead('throw', other, clamp(b.x, 2, W - 2), b.y < 0 ? 0.3 : H - 0.3, 17);
    else if ((b.x > W) === (last === 0)) this.goalKick(other); else this.corner(other);
    return true;
  }
  private goalKick(t: 0 | 1) { this.setDead('goalkick', t, this.fx(t, 5.5), H / 2, 29); }
  /** 같은 말만 반복하지 않게 시각으로 고른다. 난수를 쓰지 않아 경기에 영향이 없다 */
  /** 같은 상황의 말은 바로 앞에 쓴 표현을 피해서 고른다. 끝말로 어떤 상황인지 구분한다 */
  private said = new Map<string, number>();
  private line(...a: string[]) { const k = a[0].slice(-8); let i = Math.floor(this.t * 5) % a.length; if (this.said.get(k) === i) i = (i + 1) % a.length; this.said.set(k, i); return a[i]; }
  /** 골라인 밖으로 나가는 길. 골대 사이로는 지나가지 않는다 */
  private exit(t: 0 | 1): NonNullable<Dead['exit']> {
    const b = this.ball, f = this.flight, up = b.y < H / 2, X0 = this.fx(t, b.x); if (X0 >= W - 0.05) { const n = f ? f.len : 1; return { x0: b.x, y0: b.y, x: this.fx(t, W + 1.9), y: clamp(b.y + (f ? ((f.ty - f.y0) / n) * 2.5 : 0), -1, H + 1), T: 0.4, h: 0 }; }
    const X = Math.min(X0, W - 2.2), cross = up ? Math.min(b.y - 0.8, 28.8) : Math.max(b.y + 0.8, 39.2), y = clamp(b.y + ((cross - b.y) * (W + 1.9 - X)) / (W - X), -1, H + 1), len = hypot(W + 1.9 - X, y - b.y); return { x0: this.fx(t, X), y0: b.y, x: this.fx(t, W + 1.9), y, T: clamp(len / 12, 0.6, 1.5), h: len > 7 ? 1.8 : 0.7 };
  }
  /** 막은 선수를 공이 맞은 자리로 당겨, 몸에 맞고 굴절되는 모습이 보이게 한다 */
  private body(t: 0 | 1, gk = false, by: P | null = null) { const b = this.ball, p = gk ? this.sides[t].ps[0] : by && !by.out ? by : this.near(t, b.x, b.y), dx = b.x - p.x, dy = b.y - p.y, d = hypot(dx, dy); if (d < 0.9) return; const k = Math.min(1.4, d - 0.9) / d; p.x += dx * k; p.y += dy * k; p.vx *= 0.3; p.vy *= 0.3; }
  private corner(t: 0 | 1) { const top = this.ball.y < H / 2, e = this.exit(t); this.sides[t].st.corners++; this.ev(t, 'corner', this.line(`${this.sides[t].data.name}, 코너킥을 얻어냅니다.`, `${this.sides[t].data.name}의 코너킥입니다.`, `코너킥. ${this.sides[t].data.name} 선수들이 박스로 올라갑니다.`)); this.setDead('corner', t, this.fx(t, W - 0.4), top ? 0.4 : H - 0.4, 38); this.dead!.exit = e; Object.assign(this.ball, { x: e.x0, y: e.y0 }); }

  private foul(o: P, p: P, t: 0 | 1, box: boolean) {
    const f = (1 - t) as 0 | 1, S = this.sides[f]; S.st.fouls++; o.fouls++; o.rating -= 0.05;
    const danger = this.goalDist(t, p.x, p.y) < 30 || (this.since < 7 && this.fx(t, p.x) > 45), gk = o === S.ps[0]; let card: Review['card'];
    const sent = !box && this.rnd() < 0.0035 + (o.a.aggression - 11) * 0.0003 && !o.cards && !gk; // 골키퍼는 퇴장시키지 않는다. 골문이 비면 경기가 되지 않는다
    if (sent) {
      S.st.yellow++; o.cards = Math.max(1, o.cards); this.ev(f, 'yellow', `${o.d.name}, 발이 높았습니다! 옐로카드입니다.`, o.x, o.y);
      return this.check({ what: 'red', team: f, keep: this.rnd() < 0.4, p: o.d.id, a: p.d.id, head: false, set: false, x: p.x, y: p.y }, 'VAR이 가동됩니다. 레드카드 여부를 확인합니다.');
    }
    if (this.rnd() < ((danger ? 0.23 : 0.088) + Math.min(0.24, (o.fouls - 1) * 0.08) + (o.a.aggression - 11) * 0.007) * (o.cards ? 0.24 : 1) && !(gk && o.cards)) {
      card = o.cards ? 'red' : 'yellow'; o.cards++; S.st.yellow++; if (o.cards === 2) { S.st.red++; o.off = o.out = true; this.fuss = { team: f, x: p.x, y: p.y, at: this.tickN }; this.ev(f, 'red', `${o.d.name}, 두 번째 옐로카드! 퇴장입니다!`, o.x, o.y, 0, o.d.id); } else this.ev(f, 'yellow', `${o.d.name}, ${this.since < 7 && danger ? '전술적인 파울로 역습을 끊습니다. 옐로카드!' : danger ? this.line('위험한 위치에서 상대를 잡아당깁니다. 옐로카드입니다.', '골문 가까이에서 발을 걸었습니다. 옐로카드입니다.', '돌파하려는 상대를 몸으로 막아섭니다. 주심이 옐로카드를 꺼냅니다.') : this.rnd() < 0.5 ? '태클이 늦었습니다. 옐로카드입니다.' : '깊은 태클! 주심이 옐로카드를 꺼내 듭니다.'}`, o.x, o.y);
    } else { const A = o.d.name, B = p.d.name; this.ev(f, 'foul', this.line(`${A}의 파울입니다.`, `휘슬이 울립니다. ${A}의 반칙입니다.`, `${A}, ${B}의 발을 걸었습니다. 파울입니다.`, `${A}의 태클이 늦었습니다. 프리킥입니다.`, `${A}, ${B}의 유니폼을 잡아당깁니다. 파울입니다.`, `${B}의 발이 공에 먼저 닿았습니다. ${A}의 파울입니다.`, `${A}, 몸싸움이 과했다는 판정입니다.`), o.x, o.y); }
    if (box) {
      this.ev(t, 'penalty', `페널티킥! ${o.d.name}의 반칙, ${p.d.name} 넘어집니다!`, o.x, o.y); this.fuss = { team: f, x: p.x, y: p.y, at: this.tickN }; const v = this.rnd();
      if (v < 0.5) return this.check({ what: 'pen', team: t, keep: v > 0.14, card, p: p.d.id, a: o.d.id, head: false, set: false, x: p.x, y: p.y }, 'VAR이 페널티킥 여부를 확인합니다.');
      return this.setDead('penalty', t, this.fx(t, W - 11), H / 2, 35);
    }
    this.setDead('free', t, p.x, p.y, this.goalDist(t, p.x, p.y) < 27 ? 56 : 37);
  }

  // ───────── 슛 ─────────
  private xg(p: P, t: 0 | 1, head: boolean) {
    const x = this.fx(t, p.x), dx = W - x, dy = Math.abs(p.y - H / 2), d = hypot(dx, dy);
    let g = K.finish * exp(-Math.max(0, d - 2) / 7) * pow(clamp(dx / d + 0.08, 0.03, 1), 0.8) + 0.004; this.wall = 0;
    for (const o of this.sides[1 - t].ps.slice(1)) { if (o.out) continue; const ox = this.fx(t, o.x), k = (ox - x) / (dx || 1); if (k > 0.02 && k < 1 && Math.abs(o.y - (p.y + (H / 2 - p.y) * k)) < 1.2 + k * 1.6) { g *= head ? 0.8 : K.blockerXg; this.wall++; } }
    const v = this.via; if (v && v.k === '컷백' && v.p !== p && !head && this.t - v.t < 2.6 && this.sides[t].ps.includes(v.p)) g *= K.cutXg; // 골문 쪽으로 물러나던 수비는 뒤로 내준 공에 늦는다
    return g * (!head && this.weak(p, t) ? 0.8 : 1) * (1 - this.pressure(p, t) * 0.25) * (head ? (this.t - this.setT < 6 ? K.headSet : K.headOpen) : 1);
  }
  private shoot(p: P, head: boolean, fixed?: number, skill?: number) {
    const t = this.ot, s = this.sides[t], gk = this.sides[1 - t].ps[0], xg = fixed ?? this.xg(p, t, head);
    const sk = skill ?? (head ? p.a.heading : this.goalDist(t, p.x, p.y) > 18 ? p.a.longShots : p.a.finishing * 0.75 + p.a.composure * 0.25), gs = gk.a.reflexes * 0.5 + gk.a.handling * 0.2 + gk.a.oneOnOnes * 0.3;
    const out = this.fx((1 - t) as 0 | 1, gk.x), goal = this.rnd() < clamp(xg * (1 + clamp((out - 10) * 0.05, 0, 0.5)) * (1 + (sk - 13) * 0.05) * (1 - (gs - 15) * 0.03), 0.002, 0.92), r = this.rnd(), block = !goal && !fixed && r < 0.27 + K.wallBlock * this.wall, on = goal || (!block && r > 0.755);
    if (p.role === 'ST') s.st.stShots++;
    if (this.fx(t, p.x) < W - 16.5 || Math.abs(p.y - H / 2) > 20.16) s.st.farShots++;
    if (this.high) { s.st.highShots++; this.high = false; }
    s.st.shots++; p.shots++; s.st.xg += xg; s.seg.shots++; s.seg.xg += xg; if (on) s.st.sot++; this.setShot = !!fixed;
    if (fixed === undefined && this.lastPasser === null) this.assist = null;
    const gx = this.fx(t, W + (goal ? 1.4 : 0)), side = this.rnd() < 0.5 ? -1 : 1, ty = H / 2 + side * (on ? this.rnd() * 3.2 : 4.4 + this.rnd() * 4);
    let ex = gx, ey = ty, by: P | null = null; if (block) { // 슛 길목에 가장 가까운 수비가 막는다. 그 선수가 몸을 던져 닿을 만한 곳에서 걸린다
      const k0 = 0.25 + this.rnd() * 0.2, lx = gx - p.x, ly = ty - p.y, L = lx * lx + ly * ly || 1; let bd = 1e9, bk = k0; for (const o of this.sides[1 - t].ps.slice(1)) { if (o.out || o.stun) continue; const k = clamp(((o.x - p.x) * lx + (o.y - p.y) * ly) / L, 0.12, 0.8), d = hypot(p.x + lx * k - o.x, p.y + ly * k - o.y); if (d < bd) { bd = d; by = o; bk = k; } }
      ex = p.x + lx * bk; ey = p.y + ly * bk; if (by && bd > 1.5) { const q = (bd - 1.5) / bd; ex += (by.x - ex) * q; ey += (by.y - ey) * q; }
    }
    this.flight = { team: t, from: s.ps.indexOf(p), to: -1, x0: this.ball.x, y0: this.ball.y, tx: ex, ty: ey, len: hypot(ex - this.ball.x, ey - this.ball.y) || 1, speed: head ? 15 : 24, gone: 0, air: false, cross: false, tried: 0, thru: false, rec: null, shot: { pk: (fixed ?? 0) > 0.5, by: by ?? (on && !goal ? gk : null), goal, on, block, head, xg, post: !goal && !on && !block && this.rnd() < K.post, from: this.story(p, t, head, fixed !== undefined) } };
    this.owner = null;
  }
  /** 이 슛이 어떻게 나왔는지. 중계에서 골과 슛을 설명할 때 쓴다 */
  private story(p: P, t: 0 | 1, head: boolean, fixed: boolean): NonNullable<Flight['shot']>['from'] {
    const v = this.via, d = this.goalDist(t, p.x, p.y); if (fixed) return '세트피스'; if (v && v.p !== p && this.t - v.t < (v.k === '스루패스' ? 5 : 3.5) && this.sides[t].ps.includes(v.p) && this.beat < 2) return v.k;
    if (this.t - this.spill < 3.5) return '흘러나온 공'; if (this.t - this.setT < 10) return '세트피스'; if (this.beat > 1) return '단독 돌파'; if (!this.wall && !head && d > 6 && d < 17) return '일대일'; if (d > 18) return '중거리'; return this.age < 14 ? '역습' : null;
  }
  /** 골이 만들어진 과정 한마디 */
  private made(k: NonNullable<Flight['shot']>['from'], a: P | null): string {
    const A = a?.d.name; if (A && this.via?.p === a) { if (k === '컷백') return `${A}의 컷백을 놓치지 않았습니다.`; if (k === '얼리 크로스') return `${A}의 얼리 크로스가 정확했습니다.`; if (k === '크로스') return `${A}의 크로스를 마무리합니다.`; if (k === '낮은 크로스') return `${A}의 낮은 크로스를 밀어 넣습니다.`; if (k === '스루패스') return `${A}의 스루패스가 수비를 무너뜨렸습니다.`; if (k === '원투 패스') return `${A}${jong(A) ? '과' : '와'} 주고받아 길을 열었습니다.`; if (k === '롱스로인') return `${A}의 롱스로인에서 나온 골입니다.`; if (k === '방향 전환') return `${A}의 긴 패스가 기회를 만들었습니다.`; }
    const how = k === '흘러나온 공' ? (A ? '세컨드볼 상황을 골로 연결합니다.' : '흘러나온 공을 놓치지 않았습니다.') : k === '단독 돌파' ? (A ? '수비를 제치고 골망을 흔듭니다!' : '혼자 수비를 제치고 만들어 낸 골입니다!') : k === '중거리' ? '먼 거리에서 꽂아 넣습니다!' : k === '역습' ? '빠른 역습이 통했습니다.' : k === '일대일' ? '골키퍼와의 일대일을 놓치지 않습니다.' : ''; return [A ? `${A}의 도움.` : '', how].filter(Boolean).join(' ');
  }
  /** 걷어내려던 공이 빗맞아 골문으로 꺾인다. 골키퍼가 없는 쪽 구석으로 굴러가고, 골라인을 넘으면 자책골 */
  private slice(t: 0 | 1, o: P, by: P) {
    const b = this.ball, tx = this.fx(t, W + 1.4), ty = H / 2 + (this.sides[1 - t].ps[0].y > H / 2 ? -2.6 : 2.6); b.z = 0;
    this.flight = { team: t, from: 0, to: -1, x0: b.x, y0: b.y, tx, ty, len: Math.max(0.5, hypot(tx - b.x, ty - b.y)), speed: 15, gone: 0, air: false, cross: false, tried: 0, thru: false, rec: null, shot: null, own: { o, by } };
  }
  /** 걷어내려던 공이 자기 골문으로 들어갔다 */
  private ownGoal(t: 0 | 1, o: P, by: P) {
    const s = this.sides[t], other = (1 - t) as 0 | 1, b = this.ball, f = this.flight; this.flight = null; s.st.goals++; o.rating = Math.max(3, o.rating - 0.8); by.rating += 0.25; for (const q of s.ps) q.mood = clamp(q.mood + 0.12, -1, 1); for (const q of this.sides[other].ps) q.mood = clamp(q.mood - (q === o ? 0.4 : 0.15), -1, 1);
    this.shotLog.push({ team: t, h: this.half, p: by.d.id, t: this.t, x: this.fx(t, f?.x0 ?? b.x), y: this.fy(t, f?.y0 ?? b.y), xg: 0, end: 'goal', own: true }); this.setShot = true;
    this.ev(t, 'goal', `자책골! ${o.d.name}, 걷어내려던 공이 그대로 골문 안으로! ${this.score()}`, f?.x0 ?? b.x, f?.y0 ?? b.y); Object.assign(this.events[this.events.length - 1], { p: by.d.id, own: o.d.id }); 
    this.cheer(t, by.d.id, -1); { const g = this.party; if (g && g.gap >= 0) { g.kind = 'calm'; g.who = g.who.slice(0, 3); } } return this.kickoff(other);
  }
  /** 골의 무게: 선제골, 동점골, 역전골, 추가골, 추격골, 극장골 */
  private goalWord(t: 0 | 1) {
    const a = this.sides[t].st.goals, b = this.sides[1 - t].st.goals, last = this.t > 5160 && a >= b && a - b < 2, led = this.led[1 - t];
    if (last) return a === b ? '극적인 동점골!' : '극장골!'; if (a + b === 1) return '선제골!'; if (a === b) return '동점골!';
    return a - b === 1 ? (led ? '역전골!' : '다시 앞서갑니다!') : a > b ? (a - b > 2 ? '골! 승부가 기웁니다!' : '추가골!') : b - a === 1 ? '추격골! 한 골 차!' : '만회골!';
  }
  private shotEnd() {
    const f = this.flight!, t = f.team, h = f.shot!, s = this.sides[t], p = s.ps[f.from], gk = this.sides[1 - t].ps[0], b = this.ball, other = (1 - t) as 0 | 1, how = h.head ? '헤더' : '슛'; this.flight = null; b.x = clamp(b.x, -1.9, W + 1.9); this.shotLog.push({ team: t, h: this.half, p: p.d.id, t: this.t, x: this.fx(t, f.x0), y: this.fy(t, f.y0), xg: h.xg, end: h.goal ? 'goal' : h.block ? 'block' : h.on ? 'save' : 'miss' });
    if (h.goal) {
      if (!this.setShot && this.t - this.setT < 14) s.st.setGoals++; if (h.head) s.st.headGoals++;
      s.st.goals++; p.goals++; p.rating = Math.min(10, p.rating + 1); for (const q of s.ps) q.mood = clamp(q.mood + (q === p ? 0.4 : 0.15), -1, 1); const calm = clamp((dutyOf(this.sides[other], 'cap').a.leadership - 8) / 12, 0, 1); for (const q of this.sides[other].ps) q.mood = clamp(q.mood - 0.15 * (1 - calm * 0.7), -1, 1); const a = !this.setShot && this.assist && this.assist !== p && s.ps.includes(this.assist) ? this.assist : null; if (a) a.rating += 0.5;
      this.ev(t, 'goal', `${this.goalWord(t)} ${p.d.name}${h.head ? '의 헤더' : ''}! ${h.pk ? '페널티킥을 성공시킵니다.' : this.made(h.from, a)} ${this.score()}`.replace('  ', ' '), f.x0, f.y0); Object.assign(this.events[this.events.length - 1], { p: p.d.id, a: a?.d.id, pk: h.pk || undefined }); if (a) a.assists++; gk.rating -= 0.25;
      const T = this.tight; if (T && this.t - T.t < 12 && !this.setShot) return this.check({ what: 'goal', team: t, keep: T.by <= 0, p: p.d.id, a: a?.d.id ?? -1, head: h.head, set: this.t - this.setT < 14, x: this.fx(t, W - 12), y: f.y0 }, '잠깐만요, VAR 확인에 들어갑니다. 오프사이드 여부를 봅니다.');
      if (!this.setShot && this.rnd() < 0.15) return this.check({ what: 'goal', why: 'foul', team: t, keep: this.rnd() < 0.42, p: p.d.id, a: a?.d.id ?? -1, head: h.head, set: this.t - this.setT < 14, x: this.fx(t, W - 12), y: f.y0 }, 'VAR 확인에 들어갑니다. 골 장면 직전의 반칙 여부를 봅니다.');
      this.cheer(t, p.d.id, a?.d.id ?? -1); return this.kickoff(other);
    }
    p.rating += h.on ? 0.05 : -0.02;
    if (h.block) { this.body(other, false, h.by); this.ev(t, 'block', h.xg > 0.3 ? this.line(`${p.d.name}의 ${how}! 수비가 골라인 앞에서 걷어냅니다!`, `들어가나요! 아, 수비가 몸을 던져 막아냅니다! ${p.d.name}, 머리를 감싸쥡니다.`) : this.line(`${p.d.name}의 ${how}, 수비가 몸으로 막습니다.`, `${p.d.name}, 슛! 수비에 맞고 굴절됩니다.`, `${p.d.name}의 ${how}! 수비에 걸립니다.`), f.x0, f.y0, h.xg); if (this.rnd() < 0.44) return this.corner(t); b.vx = this.gauss() * 6; b.vy = this.gauss() * 6; this.spill = this.t; return; }
    if (h.post) { p.rating += 0.05; const bar = this.rnd() < 0.4; this.ev(t, 'post', bar ? this.line(`${p.d.name}의 ${how}! 크로스바를 때립니다!`, `크로스바! ${p.d.name}, 아쉬워합니다!`) : this.line(`${p.d.name}의 ${how}! 골대를 맞고 나옵니다!`, `골대! ${p.d.name}, 아주 조금 빗나갔습니다!`), f.x0, f.y0, h.xg, p.d.id); if (this.rnd() < 0.45) return this.goalKick(other); b.x = this.fx(t, W - 2); b.vx = (t ? 1 : -1) * (5 + this.rnd() * 6); b.vy = this.gauss() * 6; this.spill = this.t; return; }
    if (!h.on) { this.ev(t, 'shot', h.xg > 0.2 ? this.line(`${p.d.name}! 이걸 놓칩니다!`, `${p.d.name}의 ${how}, 골대 옆으로 살짝 빗나갑니다! 무척 아쉬워합니다.`, `완벽한 기회였는데요! ${p.d.name}, 빗나갑니다.`, ...(h.from === '일대일' || h.from === '스루패스' ? [`골키퍼와 일대일! ${p.d.name}, 골문을 벗어납니다!`] : []), ...(h.from === '컷백' ? [`컷백을 받은 ${p.d.name}! 골문 위로 띄우고 맙니다!`] : [])) : this.line(`${p.d.name}의 ${how}, 골대를 벗어납니다.`, `${p.d.name}, 과감하게 노려 봤지만 빗나갑니다.`, `${p.d.name}의 ${how}, 골대 위로 크게 뜹니다.`, `${p.d.name}의 ${how}, 골대 옆으로 빗나갑니다.`, `${p.d.name}의 ${how}, 골키퍼가 지켜보는 가운데 밖으로 나갑니다.`), f.x0, f.y0, h.xg); return this.goalKick(other); }
    // 어떻게 막았는지를 먼저 정하고 그대로 중계한다. 쳐냈는데 '잡아냅니다'라고 하지 않게 한다
    const r = this.rnd(), out = r < 0.36, loose = !out && r < 0.36 + K.parry + h.xg * 0.25, G = gk.d.name, S = p.d.name; gk.rating += 0.12;
    this.ev(t, 'save', (out ? (h.xg > 0.2 ? this.line(`${S}의 ${how}! ${G}, 슈퍼세이브! 코너킥입니다.`, `${G}! 손끝으로 쳐냅니다! ${S}, 머리를 감싸쥡니다.`) : this.line(`${S}의 ${how}, ${G} 골키퍼가 골라인 밖으로 쳐냅니다.`, `${G}, ${S}의 ${how}을 쳐냅니다. 코너킥입니다.`, `${S}의 유효 슛! ${G}, 몸을 날려 걷어냅니다.`))
      : loose ? this.line(`${S}의 ${how}! ${G}, 쳐냈지만 공이 앞으로 흐릅니다!`, `${G}, 일단 막았습니다! 세컨드볼!`, `${S}의 ${how}을 ${G} 골키퍼가 쳐냅니다! 공은 아직 살아 있습니다!`)
      : h.xg > 0.2 ? this.line(`${S}의 ${how}! ${G}, 슈퍼세이브!`, `${G}! 팀을 구해냅니다! ${S}, 머리를 감싸쥡니다.`) : this.line(`${S}의 ${how}, ${G} 정면입니다.`, `${S}의 유효 슛. ${G}, 안정적으로 잡아냅니다.`, `${G}, ${S}의 ${how}을 품에 안습니다.`)).replace('헤더을', '헤더를'), f.x0, f.y0, h.xg);
    if (out) { b.x = this.fx(t, W - 2.2); this.body(other, true); return this.corner(t); } if (loose) { b.x = this.fx(t, W - 4); b.vx = (t ? 1 : -1) * (3 + this.rnd() * 5); b.vy = this.gauss() * 4; gk.stun = 0.9; this.spill = this.t; return; }
    { const gx = this.fx(t, clamp(this.fx(t, gk.x), W - 7, W - 0.8)) - gk.x, gy = clamp(b.y, H / 2 - 5, H / 2 + 5) - gk.y, d = hypot(gx, gy), z = d > 0.9 ? 0.9 / d : 1; gk.x += gx * z; gk.y += gy * z; } // 몸을 날린 자리에서 잡는다. 골문 앞으로 순간 이동하지 않는다
    this.take(gk, other); this.think = this.sides[other].tac.trans.win === 'counter' ? 2.4 : 3.6 + this.rnd() * 1.6; /* 품에 안고 동료들이 올라갈 때까지 기다린다 */
  }
}
export { noIns };
