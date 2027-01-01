/** 구단 정보. 유니폼은 [몸통, 번호, 소매]이고 올 시즌 홈 색과, 겹칠 때 쓰는 다른 색이다(다른 색은 구단이 자주 쓰는 색으로 고른 것) */
export type Kit = [string, string, string];
export interface Club { id: string; name: string; short: string; wiki: string; /** 문장 그림 번호 */ tm: number; home: Kit; away: Kit }
const c = (id: string, name: string, short: string, wiki: string, tm: number, home: Kit, away: Kit): Club => ({ id, name, short, wiki, tm, home, away });
export const CLUBS: Club[] = [
  c('ars', '아스널', 'ARS', 'Arsenal F.C.', 11, ['#c8102e', '#ffffff', '#ffffff'], ['#2f4a86', '#ffffff', '#c9a54c']),
  c('liv', '리버풀', 'LIV', 'Liverpool F.C.', 31, ['#b5121f', '#ffffff', '#8f0d18'], ['#1f9e8f', '#ffffff', '#16766b']),
  c('avl', '아스톤 빌라', 'AVL', 'Aston Villa F.C.', 405, ['#7a2145', '#ffffff', '#a3c5e9'], ['#e9e6dc', '#7a2145', '#a3c5e9']),
  c('bou', '본머스', 'BOU', 'AFC Bournemouth', 989, ['#cf1b22', '#ffffff', '#1f1f22'], ['#e9e6dc', '#1f1f22', '#cf1b22']),
  c('bre', '브렌트퍼드', 'BRE', 'Brentford F.C.', 1148, ['#d81e26', '#ffffff', '#ece9e1'], ['#33456e', '#ffffff', '#5b74a8']),
  c('bha', '브라이턴', 'BHA', 'Brighton & Hove Albion F.C.', 1237, ['#1f6fd0', '#ffffff', '#ece9e1'], ['#e5c23c', '#1f1f22', '#c9a421']),
  c('che', '첼시', 'CHE', 'Chelsea F.C.', 631, ['#1c4fb8', '#ffffff', '#163f94'], ['#e9e6dc', '#1c4fb8', '#1c4fb8']),
  c('cov', '코번트리 시티', 'COV', 'Coventry City F.C.', 990, ['#6cb8ea', '#10233f', '#ece9e1'], ['#3a3f4d', '#ffffff', '#6cb8ea']),
  c('cry', '크리스털 팰리스', 'CRY', 'Crystal Palace F.C.', 873, ['#1d54b5', '#ffffff', '#c4122e'], ['#e8cd35', '#1f1f22', '#1d54b5']),
  c('eve', '에버턴', 'EVE', 'Everton F.C.', 29, ['#1a4aa8', '#ffffff', '#ece9e1'], ['#e9e6dc', '#1a4aa8', '#1a4aa8']),
  c('ful', '풀럼', 'FUL', 'Fulham F.C.', 931, ['#ece9e1', '#1f1f22', '#1f1f22'], ['#3a3c44', '#ffffff', '#cc1f1f']),
  c('hul', '헐 시티', 'HUL', 'Hull City A.F.C.', 3008, ['#ee8a22', '#1f1f22', '#1f1f22'], ['#ece9e1', '#1f1f22', '#ee8a22']),
  c('ips', '입스위치 타운', 'IPS', 'Ipswich Town F.C.', 677, ['#2a5fc4', '#ffffff', '#ece9e1'], ['#e9e6dc', '#2a5fc4', '#c2410c']),
  c('lee', '리즈 유나이티드', 'LEE', 'Leeds United F.C.', 399, ['#ece9e1', '#1d428a', '#f2c230'], ['#e8bd2e', '#1d428a', '#1d428a']),
  c('mci', '맨체스터 시티', 'MCI', 'Manchester City F.C.', 281, ['#7cc0ea', '#10233f', '#ece9e1'], ['#343948', '#ffffff', '#e5c23c']),
  c('mun', '맨체스터 유나이티드', 'MUN', 'Manchester United F.C.', 985, ['#d4181f', '#ffffff', '#1f1f22'], ['#e9e6dc', '#1f1f22', '#d4181f']),
  c('new', '뉴캐슬 유나이티드', 'NEW', 'Newcastle United F.C.', 762, ['#2f3138', '#ffffff', '#ece9e1'], ['#ece9e1', '#1f1f22', '#3b7f86']),
  c('nfo', '노팅엄 포리스트', 'NFO', 'Nottingham Forest F.C.', 703, ['#c91022', '#ffffff', '#9d0c1a'], ['#ece9e1', '#c91022', '#c91022']),
  c('sun', '선덜랜드', 'SUN', 'Sunderland A.F.C.', 289, ['#d9202a', '#ffffff', '#ece9e1'], ['#34587d', '#ffffff', '#7fa7c9']),
  c('tot', '토트넘 홋스퍼', 'TOT', 'Tottenham Hotspur F.C.', 148, ['#ece9e1', '#132257', '#132257'], ['#33416f', '#ffffff', '#8a97c4']),
];
export const clubOf = (id: string) => CLUBS.find((x) => x.id === id) ?? CLUBS[0];
/** 선수 자료에 적힌 지난 시즌 소속 이름 */
export const PREV: Record<string, string> = { ars: 'Arsenal FC', liv: 'Liverpool FC', avl: 'Aston Villa', bou: 'AFC Bournemouth', bre: 'Brentford FC', bha: 'Brighton & Hove Albion', che: 'Chelsea FC', cov: 'Coventry City', cry: 'Crystal Palace', eve: 'Everton FC', ful: 'Fulham FC', hul: 'Hull City', ips: 'Ipswich Town', lee: 'Leeds United', mci: 'Manchester City', mun: 'Manchester United', new: 'Newcastle United', nfo: 'Nottingham Forest', sun: 'Sunderland AFC', tot: 'Tottenham Hotspur' };
