import type { Duty } from './duty.ts';
export type Role = 'GK' | 'LB' | 'CB' | 'RB' | 'DM' | 'CM' | 'AM' | 'LW' | 'RW' | 'ST';
/** [역할, 깊이 0(수비선)..1(최전방), 좌우 -1(왼쪽)..1(오른쪽)] */
export type Slot = readonly [Role, number, number];
export const SHAPES = {
  '4-3-3': [['LB', 0.1, -0.85], ['CB', 0, -0.3], ['CB', 0, 0.3], ['RB', 0.1, 0.85], ['DM', 0.33, 0], ['CM', 0.52, -0.42], ['CM', 0.52, 0.42], ['LW', 0.88, -0.85], ['ST', 1, 0], ['RW', 0.88, 0.85]],
  '4-2-3-1': [['LB', 0.1, -0.85], ['CB', 0, -0.3], ['CB', 0, 0.3], ['RB', 0.1, 0.85], ['DM', 0.38, -0.28], ['DM', 0.38, 0.28], ['LW', 0.76, -0.82], ['AM', 0.72, 0], ['RW', 0.76, 0.82], ['ST', 1, 0]],
  '4-4-2': [['LB', 0.04, -0.8], ['CB', 0, -0.27], ['CB', 0, 0.27], ['RB', 0.04, 0.8], ['LW', 0.48, -0.85], ['CM', 0.42, -0.27], ['CM', 0.42, 0.27], ['RW', 0.48, 0.85], ['ST', 1, -0.22], ['ST', 1, 0.22]],
  '4-2-4': [['LB', 0.08, -0.82], ['CB', 0, -0.28], ['CB', 0, 0.28], ['RB', 0.08, 0.82], ['CM', 0.42, -0.3], ['CM', 0.42, 0.3], ['LW', 0.93, -0.8], ['ST', 1, -0.25], ['ST', 1, 0.25], ['RW', 0.93, 0.8]],
  '4-1-4-1': [['LB', 0.05, -0.82], ['CB', 0, -0.28], ['CB', 0, 0.28], ['RB', 0.05, 0.82], ['DM', 0.27, 0], ['LW', 0.56, -0.85], ['CM', 0.54, -0.3], ['CM', 0.54, 0.3], ['RW', 0.56, 0.85], ['ST', 1, 0]],
  '3-2-5': [['CB', 0, -0.5], ['CB', 0, 0], ['CB', 0, 0.5], ['DM', 0.36, -0.27], ['DM', 0.36, 0.27], ['LW', 0.95, -0.98], ['AM', 0.82, -0.44], ['ST', 1, 0], ['AM', 0.82, 0.44], ['RW', 0.95, 0.98]],
  '2-3-5': [['CB', 0, -0.3], ['CB', 0, 0.3], ['LB', 0.34, -0.55], ['DM', 0.3, 0], ['RB', 0.34, 0.55], ['LW', 0.95, -0.98], ['AM', 0.82, -0.42], ['ST', 1, 0], ['AM', 0.82, 0.42], ['RW', 0.95, 0.98]],
  '3-4-3': [['CB', 0, -0.5], ['CB', 0, 0], ['CB', 0, 0.5], ['LB', 0.45, -0.95], ['CM', 0.42, -0.27], ['CM', 0.42, 0.27], ['RB', 0.45, 0.95], ['LW', 0.86, -0.5], ['ST', 1, 0], ['RW', 0.86, 0.5]],
  '3-5-2': [['CB', 0, -0.5], ['CB', 0, 0], ['CB', 0, 0.5], ['LB', 0.45, -0.95], ['CM', 0.5, -0.36], ['DM', 0.32, 0], ['CM', 0.5, 0.36], ['RB', 0.45, 0.95], ['ST', 1, -0.22], ['ST', 1, 0.22]],
  '5-3-2': [['LB', 0.07, -0.9], ['CB', 0, -0.42], ['CB', 0, 0], ['CB', 0, 0.42], ['RB', 0.07, 0.9], ['CM', 0.45, -0.45], ['DM', 0.4, 0], ['CM', 0.45, 0.45], ['ST', 1, -0.25], ['ST', 1, 0.25]],
  '5-4-1': [['LB', 0.05, -0.88], ['CB', 0, -0.42], ['CB', 0, 0], ['CB', 0, 0.42], ['RB', 0.05, 0.88], ['LW', 0.48, -0.8], ['CM', 0.44, -0.25], ['CM', 0.44, 0.25], ['RW', 0.48, 0.8], ['ST', 1, 0]],
} as const satisfies Record<string, readonly Slot[]>;
export type Shape = keyof typeof SHAPES;
export type Level = 1 | 2 | 3 | 4 | 5;
export type Mod = -1 | 0 | 1;

/** 역할과 개인 지침이 합쳐진 실제 행동값 */
export interface Eff { fw: number; wd: number; dr: number; sh: number; rk: number; come: number; run: number; cr: number; hub: number; aim: number; press: number; drop: number; /** 수비할 때 +면 공 쪽 측면으로 나가고, -면 중앙으로 좁힌다 */ side: number; mark: number | null }
export type Fx = Partial<Omit<Eff, 'mark'>>;
export type Group = 'GK' | 'CB' | 'FB' | 'MF' | 'AM' | 'W' | 'ST';
export const groupOf = (r: Role): Group => (r === 'LB' || r === 'RB' ? 'FB' : r === 'DM' || r === 'CM' ? 'MF' : r === 'LW' || r === 'RW' ? 'W' : r);
export interface RoleDef { name: string; desc: string; fx: Fx }
/** 공 소유 시 역할. 각 묶음의 첫 번째가 기본값 */
export const IN_ROLES: Record<Group, Record<string, RoleDef>> = {
  GK: { gk: { name: '골키퍼', desc: '팀 전술에 맞춰 빌드업에 참여합니다.', fx: {} }, bpgk: { name: '볼 플레잉 골키퍼', desc: '박스 밖까지 나와 짧은 패스로 빌드업을 시작합니다.', fx: { rk: 1, fw: 1, hub: 1.2 } }, ngk: { name: '안전 우선 골키퍼', desc: '무리한 빌드업 없이 멀리 걷어냅니다.', fx: { rk: -1.4, fw: -0.6, hub: -1 } } },
  CB: { cb: { name: '센터백', desc: '자리를 지키며 공을 안전하게 돌립니다.', fx: {} }, bpd: { name: '볼 플레잉 센터백', desc: '라인 사이로 전진 패스를 자주 찔러 줍니다.', fx: { rk: 1.2, hub: 0.6 } }, libero: { name: '전진형 센터백', desc: '공을 몰고 중원까지 올라갑니다.', fx: { fw: 1.1, dr: 1 } }, wcb: { name: '넓은 센터백', desc: '측면으로 벌려 서서 패스 길을 만듭니다.', fx: { wd: 1 } }, ncb: { name: '안전 우선 센터백', desc: '위험하면 망설이지 않고 걷어냅니다.', fx: { rk: -1.3, dr: -1 } }, ocb: { name: '오버래핑 센터백', desc: '윙어 바깥으로 오버래핑해 측면 공격을 돕습니다.', fx: { fw: 1.5, wd: 1.2, run: 0.5 } } },
  FB: { fb: { name: '풀백', desc: '수비를 지키다가 기회가 나면 오버래핑합니다.', fx: {} }, wb: { name: '윙백', desc: '측면을 따라 높이 올라가 크로스합니다.', fx: { fw: 2.2, wd: 0.6, run: 0.8, cr: 1 } }, ifb: { name: '인버티드 풀백', desc: '안쪽으로 들어와 중원에서 숫자를 늘립니다.', fx: { wd: -1.6, fw: 1, hub: 0.4 } }, nfb: { name: '수비형 풀백', desc: '공격에 나서지 않고 뒤에 남습니다.', fx: { fw: -1.2, rk: -0.6 } }, inf2: { name: '안쪽 풀백', desc: '센터백 옆으로 좁혀 스리백처럼 빌드업합니다.', fx: { wd: -1.4, fw: -0.6 } }, awb: { name: '전진 윙백', desc: '윙어처럼 높고 넓은 곳에 섭니다.', fx: { fw: 3, wd: 0.9, run: 1.8, cr: 1.2 } }, pwb: { name: '플레이메이킹 윙백', desc: '측면에서 공을 많이 받아 기회를 만듭니다.', fx: { fw: 1.5, hub: 1.2, rk: 1.1, come: 0.2 } } },
  MF: { cm: { name: '중앙 미드필더', desc: '자리를 지키며 공격과 수비를 고르게 돕습니다.', fx: {} }, anchor: { name: '앵커', desc: '포백 앞에 머물며 수비를 보호하고 간결하게 연결합니다.', fx: { fw: -1.1, rk: -0.7 } }, dlp: { name: '딥라잉 플레이메이커', desc: '수비진 앞까지 내려와 공을 받고 템포를 조율합니다.', fx: { fw: -0.6, come: 1, hub: 1.5, rk: 1 } }, b2b: { name: '박스 투 박스', desc: '양쪽 박스를 오가며 공수 모두에 가담합니다.', fx: { fw: 0.9, run: 1.6 } }, chan: { name: '채널 미드필더', desc: '하프스페이스에서 풀백과 센터백 사이로 침투합니다.', fx: { fw: 1.1, wd: 1, run: 1.2 } }, hb: { name: '하프백', desc: '센터백 사이로 내려가 스리백 형태로 빌드업합니다.', fx: { fw: -2, rk: -0.3, hub: 0.4 } }, mpm: { name: '중원 플레이메이커', desc: '중원에서 공을 받아 앞으로 연결합니다.', fx: { hub: 1.8, rk: 0.8, come: 0.3 } }, bbp: { name: '박스 투 박스 플레이메이커', desc: '내려와 공을 받아 내주고 다시 앞으로 올라갑니다.', fx: { hub: 2.6, run: 0.9, rk: 0.6 } } },
  AM: { am: { name: '공격형 미드필더', desc: '최전방 뒤 2선에서 공격을 연결합니다.', fx: {} }, ap: { name: '전진 플레이메이커', desc: '공을 많이 잡고 키패스를 노립니다.', fx: { come: 1.2, hub: 1.5, rk: 1 } }, ss: { name: '섀도 스트라이커', desc: '2선에서 박스로 침투해 직접 골을 노립니다.', fx: { fw: 1.2, run: 2, sh: 0.8 } }, free: { name: '프리 롤', desc: '정해진 자리 없이 자유롭게 움직입니다.', fx: { hub: 1.8, rk: 0.8, dr: 0.9, run: 0.8, come: 0.4 } } },
  W: { w: { name: '윙어', desc: '측면에서 상황에 맞게 돌파하고 연결합니다.', fx: {} }, tw: { name: '터치라인 윙어', desc: '옆줄 가까이에서 돌파하고 크로스합니다.', fx: { wd: 0.9, dr: 1, cr: 1.4 } }, inf: { name: '인사이드 포워드', desc: '안쪽으로 커트인해 직접 슛을 노립니다.', fx: { wd: -1.3, run: 1.2, sh: 1, dr: 0.5 } }, wp: { name: '측면 플레이메이커', desc: '안쪽으로 들어와 공을 받아 나눠 줍니다.', fx: { wd: -1, fw: -0.6, come: 1.1, hub: 1.5, rk: 0.8, run: -0.5 } }, hsw: { name: '하프스페이스 윙어', desc: '측면은 풀백에게 맡기고 하프스페이스에서 공을 받습니다.', fx: { wd: -1.6, hub: 0.6, rk: 0.4 } }, wf: { name: '와이드 포워드', desc: '넓게 서 있다가 박스로 뛰어듭니다.', fx: { fw: 1.1, run: 1.7, wd: 0.3 } } },
  ST: { st: { name: '스트라이커', desc: '최전방에서 기회를 노립니다.', fx: {} }, af: { name: '침투형 스트라이커', desc: '수비 뒷공간으로 계속 달립니다.', fx: { run: 1.8, fw: 0.3 } }, tm: { name: '타깃맨', desc: '롱볼을 등지고 지켜 2선에 내줍니다.', fx: { run: -0.8, come: 0.4, aim: 1.5 } }, f9: { name: '가짜 9번', desc: '중원으로 내려와 상대 센터백을 끌어냅니다.', fx: { come: 1.8, hub: 1.2, run: -0.7, rk: 0.6 } }, poach: { name: '포처', desc: '골문 앞에 머물며 마무리에 집중합니다.', fx: { fw: 0.4, run: 0.8, sh: 1.2, hub: -0.6 } }, dlf: { name: '처진 스트라이커', desc: '조금 내려와 등지고 받아 2선에 연결합니다.', fx: { come: 1, hub: 1.3, run: -0.3 } }, sst: { name: '세컨드 스트라이커', desc: '공격수 뒤에서 출발해 박스로 침투합니다.', fx: { come: 1.5, run: 1.8, sh: 0.7 } } },
};
/** 공 미소유 시 역할 */
export const OUT_ROLES: Record<Group, Record<string, RoleDef>> = {
  GK: { gk: { name: '골키퍼', desc: '수비 라인에 맞춰 자리를 잡습니다.', fx: {} }, swk: { name: '스위퍼 키퍼', desc: '앞으로 나와 수비 뒤로 온 공을 처리합니다. 골문이 비어 먼 거리 슛에 약합니다.', fx: { drop: -1.6 } }, lhk: { name: '골라인 지키기', desc: '골문을 비우지 않습니다. 수비 뒤로 온 공은 수비수가 처리해야 합니다.', fx: { drop: 1.4 } } },
  CB: { cb: { name: '센터백', desc: '동료들과 줄을 맞춰 수비 라인을 지킵니다.', fx: {} }, stop: { name: '스토퍼', desc: '앞으로 나가 공을 먼저 끊습니다.', fx: { press: 0.8, drop: -0.2 } }, cover: { name: '커버', desc: '한 발 뒤에 서서 뒷공간을 지킵니다.', fx: { drop: 0.7, press: -0.5 } }, wcov: { name: '넓은 커버', desc: '풀백이 앞으로 나가면 빈 측면을 메웁니다.', fx: { drop: 0.3, side: 0.6 } } },
  FB: { fb: { name: '풀백', desc: '동료들과 줄을 맞춰 측면 수비를 맡습니다.', fx: {} }, pfb: { name: '전진 압박 풀백', desc: '앞으로 나가 상대 윙어에게 바짝 붙습니다.', fx: { press: 0.8, drop: -0.2 } }, hfb: { name: '자리 지키는 풀백', desc: '상대를 따라 나가지 않고 자리를 지킵니다.', fx: { drop: 0.9, press: -0.6 } }, tuck: { name: '안으로 좁히기', desc: '센터백 옆을 지킵니다. 대신 측면이 빕니다.', fx: { side: -0.7, press: -0.2 } } },
  MF: { cm: { name: '중앙 미드필더', desc: '미드필드 라인을 지키며 중앙을 막습니다.', fx: {} }, bwm: { name: '볼 위너', desc: '공을 가진 상대에게 먼저 달려듭니다.', fx: { press: 1 } }, screen: { name: '수비 라인 보호', desc: '포백 앞 공간을 지킵니다.', fx: { drop: 0.4, press: -0.6 } }, dropm: { name: '수비진 합류', desc: '수비 라인까지 내려가 파이브백을 만듭니다.', fx: { drop: 1.6, press: -0.6 } }, wcm: { name: '측면 커버', desc: '공이 있는 쪽 측면 수비를 돕습니다.', fx: { side: 1.7 } } },
  AM: { am: { name: '공격형 미드필더', desc: '공격수 뒤에 서서 가운데 패스 길을 막습니다.', fx: {} }, pam: { name: '전방 압박', desc: '전방에서부터 상대 빌드업을 방해합니다.', fx: { press: 1, drop: -0.3 } }, tam: { name: '중원 가담', desc: '중원으로 내려와 수비를 돕습니다.', fx: { drop: 0.8 } }, outam: { name: '역습 대기', desc: '내려오지 않고 앞에서 역습을 준비합니다.', fx: { drop: -1.2, press: -1 } } },
  W: { w: { name: '윙어', desc: '미드필더와 줄을 맞춰 측면을 막습니다.', fx: {} }, pw: { name: '전방 압박', desc: '상대 풀백과 센터백을 압박합니다.', fx: { press: 1, drop: -0.3 } }, tw: { name: '깊은 수비 가담', desc: '풀백 옆까지 내려와 수비합니다.', fx: { drop: 1 } }, out: { name: '역습 대기', desc: '앞에 남아 역습을 준비합니다.', fx: { drop: -1.3, press: -1 } }, iout: { name: '안쪽 역습 대기', desc: '안쪽으로 들어와 앞에 남습니다.', fx: { drop: -1.2, press: -1, side: -0.9 } } },
  ST: { st: { name: '스트라이커', desc: '최전방에서 패스 길목을 막습니다.', fx: {} }, pf: { name: '압박형 공격수', desc: '상대 수비수와 골키퍼까지 쫓아가 압박합니다.', fx: { press: 1.1 } }, tf: { name: '수비 가담', desc: '중원까지 내려와 수비를 돕습니다.', fx: { drop: 0.9 } }, out: { name: '역습 대기', desc: '최전방에 남아 체력을 아끼며 역습을 기다립니다.', fx: { drop: -1, press: -1.3 } }, sout: { name: '측면 역습 대기', desc: '공이 있는 쪽 측면으로 빠져 역습을 기다립니다.', fx: { drop: -0.9, press: -1.2, side: 1.6 } } },
};

export interface PlayerIns {
  inRole?: string; outRole?: string;
  in: { forward: Mod; wide: Mod; dribble: Mod; shoot: Mod; risk: Mod };
  out: { press: Mod; drop: Mod; mark: number | null };
}
/** 상대 선수 한 명에게 하는 대응: 바짝 붙기, 공 잡으면 강하게 압박, 약한 발로 몰기 */
export interface Foe { close?: boolean; press?: boolean; weak?: boolean }
export const FOE_MAX = 3;
export const FOES: Record<keyof Foe, { name: string; desc: string }> = {
  close: { name: '바짝 붙기', desc: '공을 받기 전부터 가까이 붙습니다. 대신 따라붙은 선수의 자리가 빕니다.' },
  press: { name: '강하게 압박', desc: '공을 잡으면 두 명이 달려듭니다. 대신 다른 선수가 비고 체력도 더 씁니다.' },
  weak: { name: '약한 발로 몰기', desc: '잘 쓰는 발 쪽을 막아 약한 발을 쓰게 합니다. 슛과 크로스는 약해지지만 반대쪽으로는 지나갈 수 있습니다.' },
};
export interface Tactic {
  base: Shape;
  /** 1 아주 수비적 .. 5 아주 공격적 */
  mentality: Level;
  /** 전술판에서 끌어 옮긴 자리: 기본 대형의 몇 번째 선수 → [깊이, 좌우] */
  pos: { in: Record<number, [number, number]>; out: Record<number, [number, number]> };
  in: { shape: Shape; direct: Level; tempo: Level; width: Level; runs: Level; cross: Level; shoot: Level; dribble: Level; keeper: 'short' | 'auto' | 'long'; waste: boolean; focus: 'none' | 'left' | 'center' | 'right'; /** 크로스를 낮게 깔지 띄울지 */ ball: 'low' | 'mix' | 'high' };
  out: { shape: Shape; line: Level; pressLine: Level; intensity: Level; width: Level; marking: 'zone' | 'man'; trap: boolean; tackle: Level };
  trans: { win: 'counter' | 'balanced' | 'hold'; loss: 'press' | 'balanced' | 'regroup' };
  /** 선수 id별 지침 */
  players: Record<number, PlayerIns>;
  /** 자리마다 정해 둔 역할. 0은 골키퍼, 그다음은 기본 대형 순서. 선수를 바꿔도 역할은 자리에 남는다 */
  roles?: { in: string[]; out: string[] };
  /** 상대 선수별 대응. 세 명까지 */
  foes?: Record<number, Foe>;
  /** 직접 고른 주장과 키커의 선수 id. 없으면 원래 순서대로 */
  duty?: Partial<Record<Duty, number>>;
}
export const noIns = (): PlayerIns => ({ in: { forward: 0, wide: 0, dribble: 0, shoot: 0, risk: 0 }, out: { press: 0, drop: 0, mark: null } });
export const neutral = (): Tactic => ({
  base: '4-3-3', mentality: 3, pos: { in: {}, out: {} },
  in: { shape: '4-3-3', direct: 3, tempo: 3, width: 3, runs: 3, cross: 3, shoot: 3, dribble: 3, keeper: 'auto', waste: false, focus: 'none', ball: 'mix' },
  out: { shape: '4-4-2', line: 3, pressLine: 3, intensity: 3, width: 3, marking: 'zone', trap: false, tackle: 3 },
  trans: { win: 'balanced', loss: 'balanced' }, players: {},
});

export { MANAGERS, type Manager } from './managers.ts';
/** 한 번에 바꾸는 전술 스타일 */
export const STYLES: Record<string, { name: string; desc: string; set: (t: Tactic) => void }> = {
  poss: { name: '점유 축구', desc: '짧은 패스로 점유하며 상대를 가둬 놓고 공격합니다.', set: (t) => { Object.assign(t.in, { direct: 2, tempo: 3, width: 4, runs: 3, cross: 3, shoot: 2, dribble: 3, keeper: 'short' }); Object.assign(t.out, { line: 4, pressLine: 4, intensity: 4, marking: 'zone' }); t.trans = { win: 'hold', loss: 'press' }; t.mentality = 3; } },
  gegen: { name: '게겐프레싱', desc: '공을 뺏기면 즉시 재압박해 되찾고 빠르게 몰아칩니다.', set: (t) => { Object.assign(t.in, { direct: 3, tempo: 5, width: 3, runs: 3, cross: 3, shoot: 3, dribble: 3, keeper: 'auto' }); Object.assign(t.out, { line: 5, pressLine: 5, intensity: 5, marking: 'zone' }); t.trans = { win: 'counter', loss: 'press' }; t.mentality = 3; } },
  counter: { name: '선수비 후역습', desc: '라인을 내려 막다가 뒷공간으로 빠르게 역습합니다.', set: (t) => { Object.assign(t.in, { direct: 4, tempo: 4, width: 3, runs: 5, cross: 3, shoot: 3, dribble: 4, keeper: 'long' }); Object.assign(t.out, { line: 2, pressLine: 3, intensity: 3, marking: 'zone' }); t.trans = { win: 'counter', loss: 'regroup' }; t.mentality = 3; } },
  wing: { name: '측면 공략', desc: '측면을 넓게 쓰고 크로스로 골을 노립니다.', set: (t) => { Object.assign(t.in, { direct: 3, tempo: 4, width: 5, runs: 3, cross: 5, shoot: 3, dribble: 4, keeper: 'auto' }); Object.assign(t.out, { line: 3, pressLine: 3, intensity: 3, marking: 'zone' }); t.trans = { win: 'balanced', loss: 'balanced' }; t.mentality = 4; } },
  route: { name: '롱볼 축구', desc: '길게 붙이고 세컨드볼을 따내 공격합니다.', set: (t) => { Object.assign(t.in, { direct: 5, tempo: 4, width: 3, runs: 4, cross: 4, shoot: 3, dribble: 2, keeper: 'long', ball: 'high' }); Object.assign(t.out, { line: 3, pressLine: 2, intensity: 4, marking: 'zone' }); t.trans = { win: 'counter', loss: 'balanced' }; t.mentality = 3; } },
  bus: { name: '골문 잠그기', desc: '모두 내려와 골문 앞을 걸어 잠급니다.', set: (t) => { Object.assign(t.in, { direct: 4, tempo: 3, width: 3, runs: 4, cross: 2, shoot: 3, dribble: 3, keeper: 'long', waste: true }); Object.assign(t.out, { shape: '5-4-1', line: 2, pressLine: 1, intensity: 2, width: 2, marking: 'zone' }); t.pos.out = {}; t.trans = { win: 'counter', loss: 'regroup' }; t.mentality = 2; } },
};
const sq = (v: number) => v * v;
/** 옮긴 자리를 어느 포지션으로 볼지 */
export const roleAt = (d: number, y: number): Role => (Math.abs(y) > 0.62 ? (d < 0.42 ? (y < 0 ? 'LB' : 'RB') : y < 0 ? 'LW' : 'RW') : d < 0.16 ? 'CB' : d < 0.42 ? 'DM' : d < 0.66 ? 'CM' : d < 0.93 ? 'AM' : 'ST');
/** 기본 대형 순서로 늘어놓은, 그 국면에서 실제로 설 자리 열 개 */
export function slotsOf(t: Tactic, ph: 'in' | 'out'): Slot[] {
  const map = assign(t.base, t[ph].shape), sh = SHAPES[t[ph].shape] as readonly Slot[];
  return map.map((j, i) => { const c = t.pos[ph][i]; return c ? [roleAt(c[0], c[1]), c[0], c[1]] as const : sh[j]; });
}
export const roleOf = (ph: 'in' | 'out', slot: Role, ins?: PlayerIns): [string, RoleDef] => { const set = (ph === 'in' ? IN_ROLES : OUT_ROLES)[groupOf(slot)], k = ph === 'in' ? ins?.inRole : ins?.outRole; return k && set[k] ? [k, set[k]] : [Object.keys(set)[0], Object.values(set)[0]]; };
/** 전술 지침에 어울리는 역할. 대형을 바꾸거나 자리를 옮겨 정해 둔 역할을 쓸 수 없을 때 채운다 */
export function suggest(t: Tactic, ph: 'in' | 'out'): string[] {
  const S = slotsOf(t, ph), n: Partial<Record<Group, number>> = {}, all = (g: Group) => S.filter((q) => groupOf(q[0]) === g).length, { in: I, out: O } = t, one = (g: Group) => (n[g] = (n[g] ?? 0) + 1) - 1;
  const gk = ph === 'in' ? (I.keeper === 'long' ? 'ngk' : I.keeper === 'short' ? 'bpgk' : 'gk') : O.line >= 4 ? 'swk' : O.line <= 2 ? 'lhk' : 'gk';
  return [gk, ...S.map(([r, d, y]) => {
    const g = groupOf(r), i = one(g), N = all(g), wide = Math.abs(y) > 0.3;
    if (ph === 'in') switch (g) {
      case 'CB': return N > 2 ? (wide ? (y < 0 || I.width < 4 ? 'wcb' : 'ocb') : I.direct > 3 ? 'ncb' : 'bpd') : i ? (I.direct > 3 ? 'ncb' : 'cb') : 'bpd';
      case 'FB': return Math.abs(y) < 0.7 ? 'ifb' : all('CB') > 2 ? (i ? 'wb' : 'awb') : I.width < 3 ? 'ifb' : (I.focus === 'right') === y > 0 ? 'wb' : 'fb';
      case 'MF': return N === 1 ? (I.direct < 3 ? 'dlp' : 'anchor') : N > 2 && !wide ? 'anchor' : i ? (I.runs > 3 ? 'b2b' : 'mpm') : I.direct > 3 ? 'anchor' : 'dlp';
      case 'AM': return i ? 'ss' : I.runs > 3 && N === 1 ? 'ss' : 'ap';
      case 'W': return Math.abs(y) < 0.6 ? (i ? 'inf' : 'hsw') : I.width > 4 || I.cross > 3 ? (i ? 'inf' : 'tw') : i ? 'wf' : 'inf';
      default: return N > 1 ? (i ? 'af' : I.direct > 3 ? 'tm' : 'dlf') : I.direct > 3 || I.runs > 3 ? 'af' : I.direct < 3 ? 'f9' : 'dlf';
    }
    switch (g) {
      case 'CB': return N > 2 ? (wide ? (i ? 'wcov' : 'stop') : 'cover') : i ? 'cover' : 'stop';
      case 'FB': return O.width < 3 && i ? 'tuck' : O.intensity > 3 ? 'pfb' : 'hfb';
      case 'MF': return N === 1 || (N > 2 && !wide) ? 'screen' : N > 2 ? (i ? 'bwm' : 'wcm') : i ? 'screen' : 'bwm';
      case 'AM': return O.pressLine > 3 ? 'pam' : 'tam';
      case 'W': return O.pressLine > 3 ? 'pw' : t.trans.win === 'counter' && i ? 'w' : 'tw';
      default: return O.intensity > 3 && !i ? 'pf' : t.trans.win === 'counter' ? 'out' : N > 1 && i ? 'tf' : 'pf';
    }
  })];
}
/** 실제로 맡는 역할. 선수에게 직접 준 것, 자리에 정해 둔 것, 전술에 어울리는 것 순으로 찾는다. i는 0이 골키퍼 */
export function roleIn(t: Tactic, ph: 'in' | 'out', i: number, id: number): [string, RoleDef] {
  const slot: Role = i ? slotsOf(t, ph)[i - 1][0] : 'GK', set = (ph === 'in' ? IN_ROLES : OUT_ROLES)[groupOf(slot)], mine = t.players[id]?.[ph === 'in' ? 'inRole' : 'outRole'];
  for (const k of [mine, t.roles?.[ph][i], t.roles && suggest(t, ph)[i]]) if (k && Object.hasOwn(set, k)) return [k, set[k]];
  return Object.entries(set)[0];
}
export function effOf(ins: PlayerIns | undefined, inSlot: Role, outSlot: Role, tr: Fx = {}, a: Fx = roleOf('in', inSlot, ins)[1].fx, b: Fx = roleOf('out', outSlot, ins)[1].fx): Eff {
  const i = ins?.in, o = ins?.out;
  // 특성이 역할과 같은 방향이면 겹친 만큼 덜 더한다. 둘 다 온전히 더하면 한 선수에게 공과 슛이 지나치게 몰린다
  const mix = (k: keyof Fx, r: number) => { const q = tr[k] ?? 0; return r + (r * q > 0 ? q * Math.max(0.25, 1 - Math.abs(r) * 0.45) : q); }, n = (k: keyof Fx) => mix(k, a[k] ?? 0), u = (k: keyof Fx) => mix(k, b[k] ?? 0);
  return { fw: n('fw') + (i?.forward ?? 0), wd: n('wd') + (i?.wide ?? 0), dr: n('dr') + (i?.dribble ?? 0), sh: n('sh') + (i?.shoot ?? 0), rk: n('rk') + (i?.risk ?? 0), come: n('come'), run: n('run'), cr: n('cr'), hub: n('hub'), aim: n('aim'), press: u('press') + (o?.press ?? 0), drop: u('drop') + (o?.drop ?? 0), side: u('side'), mark: o?.mark ?? null };
}

/** 기본 대형의 i번째 선수가 다른 대형에서 맡을 자리: 이동 거리 합이 가장 작은 배정 */
const memo = new Map<string, number[]>();
export function assign(from: Shape, to: Shape): number[] {
  const key = from + '>' + to;
  const hit = memo.get(key);
  if (hit) return hit;
  const a = SHAPES[from], b = SHAPES[to], N = 1 << 10;
  const best = new Float64Array(N).fill(Infinity), pick = new Int8Array(N);
  best[0] = 0;
  for (let m = 0; m < N - 1; m++) {
    if (best[m] === Infinity) continue;
    let i = 0; for (let k = m; k; k &= k - 1) i++;
    for (let j = 0; j < 10; j++) if (!(m >> j & 1)) {
      const c = best[m] + sq((a[i][1] - b[j][1]) * 45) + sq((a[i][2] - b[j][2]) * 42), n = m | 1 << j;
      if (c < best[n]) { best[n] = c; pick[n] = j; }
    }
  }
  const r = Array<number>(10);
  for (let m = N - 1, i = 9; i >= 0; i--) { r[i] = pick[m]; m ^= 1 << pick[m]; }
  // 센터백 대신 풀백이 중원으로 들어간다 (인버티드 풀백)
  for (let c = 0; c < 10; c++) if (a[c][0] === 'CB' && b[r[c]][1] > 0.2) {
    const f = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((i) => (a[i][0] === 'LB' || a[i][0] === 'RB') && b[r[i]][1] < 0.12).sort((i, j) => Math.abs(a[i][2] - a[c][2]) - Math.abs(a[j][2] - a[c][2]))[0];
    if (f !== undefined) [r[c], r[f]] = [r[f], r[c]];
  }
  memo.set(key, r);
  return r;
}

const FIT: Record<Role, Record<string, number>> = {
  GK: { Goalkeeper: 1 },
  CB: { 'Centre-Back': 1, 'Defensive Midfield': 0.6, 'Left-Back': 0.55, 'Right-Back': 0.6 },
  LB: { 'Left-Back': 1, 'Right-Back': 0.65, 'Left Midfield': 0.6, 'Centre-Back': 0.5 },
  RB: { 'Right-Back': 1, 'Left-Back': 0.65, 'Right Midfield': 0.6, 'Centre-Back': 0.5 },
  DM: { 'Defensive Midfield': 1, 'Central Midfield': 0.92, 'Centre-Back': 0.4, 'Attacking Midfield': 0.5 },
  CM: { 'Central Midfield': 1, 'Defensive Midfield': 0.88, 'Attacking Midfield': 0.88 },
  AM: { 'Attacking Midfield': 1, 'Second Striker': 0.95, 'Central Midfield': 0.75, 'Left Winger': 0.7, 'Right Winger': 0.7, 'Centre-Forward': 0.5 },
  LW: { 'Left Winger': 1, 'Left Midfield': 0.95, 'Right Winger': 0.85, 'Attacking Midfield': 0.7, 'Centre-Forward': 0.6 },
  RW: { 'Right Winger': 1, 'Right Midfield': 0.95, 'Left Winger': 0.85, 'Attacking Midfield': 0.7, 'Centre-Forward': 0.6 },
  ST: { 'Centre-Forward': 1, 'Second Striker': 0.9, 'Left Winger': 0.6, 'Right Winger': 0.6, 'Attacking Midfield': 0.5 },
};
/** 등록 포지션으로 보되, 이번 시즌 실제로 선발로 선 자리(at)면 그 자리를 제 자리로 친다 */
export const fit = (d: { sub: string; at?: Partial<Record<Role, number>> }, role: Role) => Math.max(d.at?.[role] ?? 0, FIT[role][d.sub] ?? (role === 'GK' || d.sub === 'Goalkeeper' ? 0.05 : 0.3));
export const rolesOf = (s: Shape): Role[] => ['GK', ...SHAPES[s].map((x) => x[0])];

/** 전술판 카드에 쓰는 역할 약자 */
const CODE: Record<string, string> = { gk: 'GK', bpgk: 'BGK', ngk: 'NGK', swk: 'SK', lhk: 'LK', cb: 'CB', bpd: 'BPD', libero: 'LIB', wcb: 'WCB', ncb: 'NCB', ocb: 'OCB', fb: 'FB', wb: 'WB', ifb: 'IFB', nfb: 'NFB', inf2: 'IFB2', awb: 'AWB', pwb: 'PWB', cm: 'CM', anchor: 'ANC', dlp: 'DLP', b2b: 'BBM', chan: 'CHM', hb: 'HB', mpm: 'MPM', bbp: 'BBP', am: 'AM', ap: 'AP', ss: 'SS', free: 'FR', w: 'W', inf: 'IF', wp: 'WP', hsw: 'HSW', wf: 'WF', st: 'ST', af: 'AF', tm: 'TM', f9: 'F9', poach: 'PO', dlf: 'DLF', sst: 'SST', stop: 'STP', cover: 'COV', wcov: 'WCV', pfb: 'PFB', hfb: 'HFB', tuck: 'TFB', bwm: 'BWM', screen: 'SCR', dropm: 'DRM', wcm: 'WCM', pam: 'PAM', tam: 'TAM', outam: 'OAM', pw: 'PW', out: 'OUT', iout: 'IOW', pf: 'PF', tf: 'TF', sout: 'SOF' };
/** 터치라인 윙어와 깊은 수비 가담은 키가 같다 */
export const codeOf = (ph: 'in' | 'out', key: string, slot: Role) => (key === 'tw' ? (ph === 'in' ? 'TW' : 'DW') : slot === 'DM' && key === 'cm' ? 'DM' : CODE[key] ?? key.toUpperCase().slice(0, 4));
