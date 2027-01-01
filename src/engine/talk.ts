import { starOf } from './stars.ts';
import { shortName as last } from './names.ts';
import { derby, former, specials } from './special.ts';
/** 팀 대화: 상황을 읽고, 감독의 말과 선수마다 다른 반응을 만든다. 성향은 추정값이다 */
import type { Match, P } from './match.ts';
export type Tone = 'praise' | 'calm' | 'fire' | 'demand' | 'anger' | 'trust';
export type When = 'pre' | 'half' | 'full';
export type One = 'lift' | 'push' | 'ease';
export type Feel = 'blaze' | 'up' | 'focus' | 'flat' | 'worry' | 'upset';
export type Sit = 'big' | 'lead' | 'levelGood' | 'level' | 'levelBad' | 'behindGood' | 'behind' | 'bad';
export interface Reply { id: number; feel: Feel; text: string }
export interface Talk { team: 0 | 1; when: When; tone: Tone; say: string; replies: Reply[]; ones: (Reply & { kind: One; say: string })[] }
export const TONES: Record<Tone, string> = { praise: '칭찬한다', calm: '차분히 정리한다', fire: '불을 붙인다', demand: '더 요구한다', anger: '크게 질책한다', trust: '믿음을 준다' };
export const ONES: Record<One, string> = { lift: '따로 칭찬', push: '자극 주기', ease: '부담 덜어주기' };
export const FEELS: Record<Feel, { name: string; d: number }> = { blaze: { name: '투지', d: 0.7 }, up: { name: '자신감', d: 0.45 }, focus: { name: '집중', d: 0.2 }, flat: { name: '덤덤함', d: 0 }, worry: { name: '부담', d: -0.22 }, upset: { name: '불만', d: -0.42 } };

const SITS: Sit[] = ['big', 'lead', 'levelGood', 'level', 'levelBad', 'behindGood', 'behind', 'bad'];
export function situation(m: Match, team: 0 | 1): Sit {
  const a = m.sides[team].st, b = m.sides[1 - team].st, d = a.goals - b.goals, x = a.xg - b.xg;
  return d >= 2 ? 'big' : d === 1 ? 'lead' : d === 0 ? (x > 0.35 ? 'levelGood' : x < -0.35 ? 'levelBad' : 'level') : d === -1 ? (x > 0.15 ? 'behindGood' : 'behind') : 'bad';
}
/** 그 상황에 그 말이 얼마나 맞는지 -1..1. 순서는 SITS */
const FIT: Record<Tone, number[]> = {
  praise: [0.5, 0.4, 0.6, 0.15, -0.5, 0.45, -0.3, -0.7], calm: [0.2, 0.5, 0.3, 0.3, 0.35, 0.4, 0.3, 0.3], fire: [0.05, 0.3, 0.5, 0.5, 0.4, 0.45, 0.6, 0.4],
  demand: [0.4, 0.4, 0.3, 0.4, 0.4, 0.05, 0.3, 0.1], anger: [-0.8, -0.6, -0.7, -0.3, 0.15, -0.6, 0.1, 0.35], trust: [0.05, 0.2, 0.4, 0.3, 0.2, 0.6, 0.4, 0.3],
};
/** 경기 전: 전력이 앞서는지, 비슷한지, 밀리는지 */
type Pre = 'fav' | 'even' | 'under';
export function preSit(m: Match, team: 0 | 1): Pre { const q = (t: number) => m.sides[t].ps.reduce((a, p) => a + p.d.ca, 0) / 11, d = q(team) - q(1 - team); return d > 3 ? 'fav' : d < -3 ? 'under' : 'even'; }
const PREFIT: Record<Tone, Record<Pre, number>> = { praise: { fav: 0, even: 0.15, under: 0.2 }, calm: { fav: 0.35, even: 0.4, under: 0.3 }, fire: { fav: 0.3, even: 0.5, under: 0.5 }, demand: { fav: 0.5, even: 0.3, under: 0 }, anger: { fav: -0.6, even: -0.6, under: -0.6 }, trust: { fav: 0.25, even: 0.35, under: 0.55 } };
/** {star}는 상대에서 가장 좋은 선수, {hero}는 오늘 우리 팀에서 가장 잘 뛴 선수, {opp}은 상대 팀 */
const PRE: Record<Tone, Record<Pre, string[]>> = {
  praise: { fav: ['이번 주 훈련 최고였어. 그대로만 나가서 보여줘.', '요즘 너희 보는 재미가 있다. 오늘도 부탁한다.'], even: ['이번 주에 흘린 땀, 내가 다 봤다. 이제 써먹을 시간이야.', '준비는 우리가 더 잘했어. 자신 있게 들어가.'], under: ['여기까지 온 것도 너희 힘이야. 오늘도 너희 축구를 해.', '훈련장에서 하던 대로만 해. 그 정도면 누구든 괴롭힐 수 있어.'] },
  calm: { fav: ['첫 골 급하게 찾지 마. 공 돌리다 보면 반드시 틈이 나온다.', '서두를 이유 하나도 없어. 간격 지키고, 말 많이 하고.'], even: ['처음 15분은 자리부터 잡자. 욕심은 그다음이야.', '{star}한테 돌아설 시간만 주지 마. 나머진 준비한 대로.'], under: ['초반만 넘기자. 시간이 갈수록 급해지는 건 저쪽이야.', '간격 좁게, 단순하게. 기회는 꼭 온다.'] },
  fire: { fav: ['첫 휘슬부터 몰아쳐! 숨 돌릴 틈도 주지 마!', '초반에 끝낸다는 생각으로 들어가!'], even: ['먼저 부딪치는 쪽이 가져간다. 그게 우리야. 가자!', '첫 태클, 첫 헤더, 전부 우리 거다! 나가자!'], under: ['다들 우리가 질 거라고 하지? 보여주자, 가자!', '{opp} 애들 표정 바뀌는 거 보고 싶다. 들이받아!'] },
  demand: { fav: ['이기는 건 당연하고, 난 무실점까지 본다.', '상대 이름 보고 느슨해지는 사람, 내가 제일 먼저 알아챈다.'], even: ['오늘은 세컨드볼에서 갈린다. 한 명도 서 있지 마.', '박스 안에서 한 번 더 침착해. 오늘은 마무리까지 보자.'], under: ['상대가 강하다고 핑계 댈 생각 마. 한 발씩 더 뛰어.', '90분 내내 집중해. 한 번 놓치면 그대로 실점이야.'] },
  anger: { fav: ['훈련 때처럼 걸어 다닐 거면 지금 말해. 바꿔 줄 테니까.', '이름값으로 이기는 경기 없어. 정신 똑바로 차려!'], even: ['지난번 같은 시작이면 전반도 안 기다린다. 바로 뺀다!', '표정들이 왜 이래? 놀러 왔어?'], under: ['나가기도 전에 진 얼굴 하지 마!', '겁나면 남아. 뛸 사람만 나가!'] },
  trust: { fav: ['더 할 말 없다. 너희끼리 알아서 풀어 봐.', '내가 제일 편한 날이 너희 뛰는 날이야. 즐기고 와.'], even: ['실수해도 돼. 뒤는 내가 책임진다.', '옆 사람 봐. 난 이 열한 명이면 충분해.'], under: ['지면 내 탓, 이기면 너희 덕이다. 마음껏 해.', '아무도 기대 안 한대. 얼마나 편하냐. 즐겨.'] },
};
type G = 'ahead' | 'good' | 'even' | 'poor' | 'down' | 'bad';
const group = (s: Sit): G => ({ big: 'ahead', lead: 'ahead', levelGood: 'good', level: 'even', levelBad: 'poor', behindGood: 'down', behind: 'down', bad: 'bad' } as const)[s];
const HALF: Record<Tone, Record<G, string[]>> = {
  praise: { ahead: ['좋았어, 아주 좋았어. 후반에도 똑같이만 해.', '{hero}, 바로 그거야. 다들 저 정도로만 뛰어 줘.', '간격, 압박, 다 맞아떨어졌어. 건드릴 게 없다.'], good: ['골만 없지, 우리 경기야. 계속 두드려.', '{hero}, 잘하고 있어. 이제 하나만 들어가면 돼.', '이렇게만 하면 골은 온다. 의심하지 마.'], even: ['나쁘지 않아. 조금만 더 과감하면 우리 쪽으로 넘어온다.', '수비 집중력 좋았어. 이제 앞에서 풀어 보자.'], poor: ['버텨 준 건 고맙다. 덕분에 아직 0에서 시작하는 거나 마찬가지야.', '골키퍼한테 다들 한마디씩 해. 살려 줬잖아.'], down: ['한 골 졌지만 내용은 안 졌어. 그대로 가.', '{hero}, 고개 들어. 네가 제일 잘하고 있어.'], bad: ['점수는 이런데, 끝까지 뛰는 건 봤다. 그거면 돼.', '포기 안 한 거 알아. 후반에 하나씩 갚자.'] },
  calm: { ahead: ['무리하지 마. 공 돌리면서 저쪽을 뛰게 해.', '후반 첫 10분만 조용히 넘기면 이 경기 끝난다.', '이기고 있어. 위험한 데서 멋 부리지만 마.'], good: ['급할 거 없어. 마지막 패스에서 반 박자만 늦춰 봐.', '하던 거 계속해. 상대 다리 풀리는 거 보이지?'], even: ['숨부터 고르자. 좌우로 흔들면 틈 나온다.', '패스 한 번 더. 급하게 띄우지 말고.', '서로 얘기해. 지금은 말이 부족해.'], poor: ['자리부터 다시 잡자. 간격이 너무 벌어졌어.', '일단 공을 지켜. 숨 쉴 시간을 우리가 만들어야 해.'], down: ['한 골이야. 45분이면 차고 넘쳐.', '한 번에 뒤집으려고 하지 마. 장면 하나씩 가자.'], bad: ['점수판 보지 마. 다음 골만 생각해.', '일단 첫 10분, 실점 없이. 거기서부터 다시 쌓자.'] },
  fire: { ahead: ['여기서 끝내 버리자. 한 골 더!', '저쪽 고개 숙인 거 봤지? 지금 몰아쳐!', '첫 공부터 달려들어. 희망을 주지 마!'], good: ['문 앞까지 왔어. 이제 부숴 버려!', '저쪽은 버티기 바빠. 쉴 틈을 주지 마!'], even: ['이 경기, 더 뛰는 쪽이 가져간다. 우리다!', '관중석을 일으켜 세워! 가자!', '다음 골 우리가 넣는다. 전부 나가!'], poor: ['언제까지 맞고만 있을 거야? 이제 우리가 때린다!', '맞붙어! 한 발씩만 먼저 움직이면 돼!'], down: ['한 골이면 원점이야! 뒤집자!', '45분 남았다. 전부 쏟아붓고 나와!', '다음 골은 무조건 우리야. 가자!'], bad: ['자존심은 남겨야지! 나가서 부딪쳐!', '하나만 넣어 봐. 저쪽도 흔들린다!'] },
  demand: { ahead: ['이 점수로 만족하는 사람 없지? 하나 더 가져와.', '60분 넘으면 느슨해지더라. 오늘은 그거 안 봐준다.', '좋은데, 역습 때 숫자가 모자라. 같이 올라가.'], good: ['기회를 이만큼 만들고 0이면 문제야. 침착하게 넣어.', '박스 안에 더 들어가. 구경하지 말고.'], even: ['누가 해결할 거야? 기다리지 말고 나서.', '세컨드볼을 더 가져와. 거기서 갈린다.'], poor: ['지금 수준으론 부족해. 다들 알잖아.', '첫 터치부터 다시. 너무 쉽게 뺏겨.'], down: ['한 골 차이면 핑계 댈 것도 없어. 따라붙어.', '올라갈 땐 같이 올라가. 혼자 남겨 두지 마.'], bad: ['이 유니폼 입고 이렇게 끝낼 거야?', '남은 45분, 한 명도 숨지 마.'] },
  anger: { ahead: ['이기고 있다고 걸어 다녀? 금방 따라잡힌다!', '점수만 좋지, 수비는 엉망이야!'], good: ['그걸 못 넣어? 집중 안 해?', '기회 날리고 웃는 사람 누구야!'], even: ['이게 다야? 저쪽이 더 간절해 보여!', '세컨드볼 다 뺏기고 뭘 하겠다는 거야!'], poor: ['45분 동안 구경만 했어! 창피하지 않아?', '골키퍼 아니었으면 벌써 끝났어. 정신 차려!'], down: ['실점 장면, 세 명이 서 있었어. 세 명이!', '몸싸움에서 지고 뛰는 것도 지고. 이길 생각은 있어?'], bad: ['변명 듣기 싫어. 나가서 보여줘!', '벤치에 뛰고 싶은 애들 줄 섰다. 알아서 해!'] },
  trust: { ahead: ['더 할 말 없어. 너희가 제일 잘 알잖아.', '{hero}, 네가 애들 좀 이끌어 줘. 난 여기서 볼게.', '지금 좋아. 각자 판단대로 해.'], good: ['골은 시간문제야. 난 걱정 안 해.', '실수해도 돼. 계속 시도해.'], even: ['과감하게 해. 책임은 내가 진다.', '이런 경기 한두 번 해 봐? 알아서들 해 봐.'], poor: ['힘든 거 알아. 그래도 난 안 바꿔. 너희로 간다.', '흔들려도 돼. 다시 일어나는 게 우리잖아.'], down: ['나는 아직 이 경기 진다고 생각 안 해.', '이보다 더한 것도 뒤집어 봤잖아. 하던 대로 해.'], bad: ['점수는 내가 책임질게. 너희는 공만 봐.', '끝까지 서로 도와. 그거 하나만 부탁한다.'] },
};
const FULL: Record<Tone, Record<'ahead' | 'even' | 'down', string[]>> = {
  praise: { ahead: ['다들 최고였어. 오늘은 푹 쉬어.', '{hero}, 오늘은 네 날이다. 다 같이 박수!', '이 맛에 축구하는 거야. 고생했다.'], even: ['끝까지 뛴 거 봤어. 고생했다.', '{hero}, 잘했어. 다음엔 이기는 경기로 만들자.'], down: ['졌지만 부끄러운 경기는 아니었어. 고개 들어.', '끝까지 따라붙은 거, 팬들도 봤을 거야.'] },
  calm: { ahead: ['좋아. 오늘까지만 즐기고 내일 회복 훈련에서 보자.', '이겼다. 고칠 건 내일 영상 보면서 얘기하자.'], even: ['승점 1점, 나중에 고마울 날이 온다. 씻고 쉬어.', '오늘은 여기까지. 내일 차분하게 다시 보자.'], down: ['오늘은 길게 말 안 할게. 내일 보자.', '한 경기야. 시즌은 길다.'] },
  fire: { ahead: ['이 기세 그대로 다음 경기까지 간다!', '이제 우리 만나기 싫어할 거야. 계속 가자!'], even: ['이 아쉬움 잊지 마. 다음엔 우리가 가져온다!', '분하지? 그거 다음 경기에 다 쏟아!'], down: ['오늘 진 거, 다음 경기에서 바로 갚는다!', '넘어졌으면 일어나면 돼. 바로 다음이야!'] },
  demand: { ahead: ['잘했어. 근데 우리 더 잘할 수 있잖아.', '이긴 날일수록 냉정하게 보자. 놓친 기회가 몇 개야?'], even: ['비겨 놓고 괜찮다는 얼굴은 하지 말자.', '마무리 훈련 늘린다. 다들 왜인지 알지?'], down: ['각자 오늘 놓친 장면 하나씩 말해 봐. 내일까지.', '이 정도로는 안 돼. 내일부터 다시 시작이야.'] },
  anger: { ahead: ['이겼다고 다 덮이는 줄 알아? 후반 그게 뭐야!', '운 좋았던 거야. 착각하지 마!'], even: ['다 잡은 걸 놓쳤어! 화가 안 나?', '저 기회를 다 날리고 비겨? 말이 돼?'], down: ['오늘 그건 축구도 아니었어!', '원정까지 온 팬들 얼굴 볼 수 있겠어?'] },
  trust: { ahead: ['너희가 해낼 줄 알았어. 난 한 게 없다.', '오늘은 너희가 주인공이야. 나가서 인사하고 와.'], even: ['방향은 맞아. 흔들리지 말고 가자.', '난 이 팀이 어디까지 갈지 알아.'], down: ['책임은 내가 진다. 서로 탓하지 마.', '그래도 난 너희랑 간다. 내일 보자.'] },
};
/** 말풍선에 들어가는 대답. 괄호는 말없이 보이는 행동 */
const SAY: Record<Feel, string[]> = {
  blaze: ['갑시다! 다들 일어나!', '오늘 제가 끝냅니다.', '빨리 나가죠. 못 기다리겠어요.', '한 명도 물러서지 마!', '감독님, 보고만 계세요.', '(가슴을 치며 소리친다)'],
  up: ['네, 할 수 있습니다.', '맡겨 주세요.', '좋아요, 느낌 왔어요.', '하던 대로 하면 되겠네요.', '(옆 동료와 주먹을 맞댄다)', '확실히 보여드릴게요.', '자신 있습니다.'],
  focus: ['알겠습니다.', '제 쪽은 제가 막을게요.', '간격 얘기, 다시 맞춰 볼게요.', '(전술판을 다시 본다)', '집중하겠습니다.', '(말없이 신발 끈을 고쳐 맨다)'],
  flat: ['...네.', '(물만 마신다)', '(수건으로 얼굴을 닦는다)', '네, 뭐.', '(가볍게 고개만 끄덕인다)', '들었습니다.'],
  worry: ['(바닥만 본다)', '잘할 수 있을까요...', '(입술을 깨문다)', '죄송합니다...', '생각보다 어렵네요.'],
  upset: ['그건 아니죠, 감독님.', '저한테 하시는 말씀이에요?', '(고개를 돌려 버린다)', '(물병을 내던진다)', '열심히 안 뛴 사람이 있나요?'],
};
const ONE_SAY: Record<One, string[]> = { lift: ['오늘 네가 제일 좋아. 계속 그렇게 해.', '방금 그 움직임, 내가 원하던 거야.'], push: ['너 이것보다 잘하잖아. 보여줘.', '후반엔 네가 해결해. 알았지?'], ease: ['아까 그거 잊어. 다음 공만 봐.', '혼자 다 하려고 하지 마. 편하게.'] };
const pick = <T>(a: T[], r: number) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
const feel = (v: number): Feel => (v > 0.8 ? 'blaze' : v > 0.45 ? 'up' : v > 0.15 ? 'focus' : v > -0.2 ? 'flat' : v > -0.55 ? 'worry' : 'upset');
const per = (p: P) => { const h = p.d.hidden; return { prof: (h.professionalism - 11) / 7, amb: (h.ambition - 11) / 7, nerve: (h.bigMatches - 11) / 7, even: (h.consistency - 11) / 7, form: Math.max(-1.5, Math.min(1.5, p.rating - 6.7)) }; };
/** 개인 사정이 드러나는 반응을 먼저 고른다 */
function voice(p: P, f: Feel, tone: Tone, r: number, r2: number): string {
  const own: string[] = [];
  const yes = f === 'blaze' || f === 'up';
  if (p.goals && yes) own.push('한 골 더 넣고 오겠습니다.', '오늘 발끝이 좋아요. 공 좀 주세요.'); if (p.hurt && f !== 'upset') own.push('다리요? 괜찮아요. 더 뛸 수 있어요.', '(다리를 주무르며) 할 수 있습니다.');
  if (p.cards && (f === 'focus' || f === 'worry')) own.push('경고 있으니까 태클은 조심할게요.'); if (p.energy < 63 && (f === 'flat' || f === 'worry')) own.push('(숨을 몰아쉰다)', '다리가 좀 무겁네요.');
  if (tone === 'anger' && f === 'focus') own.push('맞는 말씀입니다. 달라지겠습니다.'); if (tone === 'anger' && f === 'upset' && p.rating > 6.9) own.push('전 제 몫 했습니다.'); if (tone === 'praise' && f === 'flat' && p.rating < 6.6) own.push('전 별로였는데요...');
  if (tone === 'demand' && f === 'blaze') own.push('더 보여드리겠습니다.'); if (tone === 'trust' && yes) own.push('믿어 주셔서 감사합니다.', '실망시키지 않겠습니다.'); if (tone === 'praise' && yes) own.push('감사합니다. 더 해볼게요.');
  return own.length && r2 < 0.65 ? pick(own, r) : pick(SAY[f], r);
}
/** 이 번호부터는 그 경기에만 나오는 특별한 말이다 */
export const SPECIAL = 49;
const special = (m: Match, team: 0 | 1, when: When, tone: Tone, v: number) => { const s = v >= SPECIAL ? specials(m, team, when)[v - SPECIAL] : undefined; return s?.tone === tone ? s : undefined; };
/** v번째 말. 화면에 후보로 보여준 말과 실제로 하는 말이 같도록 번호로 정한다 */
export function lineOf(m: Match, team: 0 | 1, when: When, tone: Tone, v: number): string {
  const sp = special(m, team, when, tone, v); if (sp) return sp.lines[(m.salt >>> 0) % sp.lines.length];
  const S = m.sides[team], O = m.sides[1 - team], on = (ps: P[]) => ps.slice(1).filter((p) => !p.off);
  const g = group(situation(m, team)), L = when === 'pre' ? PRE[tone][preSit(m, team)] : when === 'half' ? HALF[tone][g] : FULL[tone][g === 'ahead' ? 'ahead' : g === 'down' || g === 'bad' ? 'down' : 'even'];
  return L[v % L.length].replace('{hero}', () => last([...S.ps].filter((p) => !p.off).sort((a, b) => b.rating - a.rating)[0].d)).replace('{star}', () => last(on(O.ps).sort((a, b) => b.d.ca - a.d.ca)[0].d)).replace('{opp}', O.data.name);
}
/** 이 선수가 그 말투를 얼마나 좋아하는지 (추정 성향, 오늘 경기력, 체력) */
function lean(p: P, tone: Tone): number {
  const q = per(p), tired = p.energy < 63;
  return tone === 'praise' ? q.form * 0.4 : tone === 'anger' ? q.prof * 0.35 + q.nerve * 0.15 - Math.max(0, q.form) * 0.5 : tone === 'demand' ? q.amb * 0.35 - (tired ? 0.2 : 0) : tone === 'fire' ? q.nerve * 0.25 + q.amb * 0.1 - (tired ? 0.25 : 0) : tone === 'calm' ? q.even * 0.2 + (tired ? 0.1 : 0) : -q.nerve * 0.15 - q.form * 0.12;
}
/** 하프타임에 그 말을 권하는 까닭. 앞서는지 뒤지는지에 따라 다르게 말한다 */
const WHY: Record<Tone, [ahead: string, level: string, behind: string]> = {
  praise: ['잘하고 있다고 분명히 말해 주시죠.', '잘하고 있다고 분명히 말해 주시죠.', '지고는 있지만 내용은 좋습니다. 잘하고 있다고 말해 주시죠.'],
  calm: ['앞서고 있어 마음이 풀리기 쉽습니다. 차분하게 하라고 말해 주시죠.', '서두르면 실수가 나옵니다. 차분하게 하라고 말해 주시죠.', '급하게 따라가면 더 내줄 수 있습니다. 차분하게 하라고 말해 주시죠.'],
  fire: ['기세가 좋습니다. 한 골 더 넣자고 말해 주시죠.', '강하게 말해 주시면 후반 초반에 앞서갈 수 있습니다.', '강하게 말해 주시면 후반 초반에 따라붙을 수 있습니다.'],
  demand: ['아직 더 할 수 있습니다. 여기서 만족하지 말라고 말해 주시죠.', '아직 더 할 수 있습니다. 더 뛰어 달라고 말해 주시죠.', '아직 더 할 수 있습니다. 더 뛰어 달라고 말해 주시죠.'],
  anger: ['경기 내용이 아쉽습니다. 따끔하게 말씀하셔야 합니다.', '경기 내용이 아쉽습니다. 따끔하게 말씀하셔야 합니다.', '이대로는 어렵습니다. 따끔하게 말씀하셔야 합니다.'],
  trust: ['선수들이 부담을 느끼고 있습니다. 믿는다고 말해 주시죠.', '선수들이 부담을 느끼고 있습니다. 믿는다고 말해 주시죠.', '선수들이 부담을 느끼고 있습니다. 믿는다고 말해 주시죠.'],
};
/** 수석코치의 추천. 난수를 쓰지 않으므로 화면에서 언제 불러도 경기에 영향이 없다 */
export function advise(m: Match, team: 0 | 1, when: When): { tone: Tone; seen: string[]; why: string } {
  const S = m.sides[team], O = m.sides[1 - team], ps = S.ps.filter((p) => !p.off), i = SITS.indexOf(situation(m, team)), worth = (t: Tone) => (when === 'pre' ? PREFIT[t][preSit(m, team)] : FIT[t][i]) + ps.reduce((a, p) => a + lean(p, t), 0) / ps.length, tone = (Object.keys(FIT) as Tone[]).sort((a, b) => worth(b) - worth(a))[0], a = S.st, b = O.st, seen: string[] = [];
  const by = (f: (p: P) => number) => [...ps].sort((x, y) => f(y) - f(x)), nm = (l: P[]) => l.map((p) => last(p.d)).join(', ');
  const dn = S.data.draft ? '' : derby(S.data.id, O.data.id); if (dn && when === 'pre') seen.push(`오늘은 ${dn}입니다.`);
  if (when === 'pre') {
    const old = former(m, team)[0]; if (old) seen.push(`${last(old.d)}에게는 전 소속팀 경기입니다.`);
    const best = starOf(O.data, O.ps.map((p) => p.d)), fresh = by((p) => p.cond), q = preSit(m, team); seen.push(q === 'fav' ? '전력은 우리가 앞섭니다.' : q === 'under' ? '상대가 강합니다. 애들이 좀 굳어 있네요.' : '전력은 엇비슷합니다.', `저쪽은 ${O.tac.base}로 나옵니다. ${last(best)}만큼은 놓치면 안 됩니다.`); const heavy = fresh.filter((p) => p.cond < 0.32); if (heavy.length) seen.push(`컨디션이 나쁜 선수: ${nm(heavy.slice(0, 3))}.`); const top = fresh.filter((p) => p.cond >= 0.85); if (top.length) seen.push(`컨디션이 최상인 선수: ${nm(top.slice(0, 3))}.`);
    return { tone, seen, why: { praise: '칭찬 한마디면 충분할 것 같습니다.', calm: '들뜨지 말고 차분하게 시작하자고 말해 주시죠.', fire: '초반부터 밀어붙이게 하시죠.', demand: '방심하지 말라고 한마디만 해 주시면 됩니다.', anger: '', trust: '부담 갖지 말라고 말해 주시면 됩니다.' }[tone] };
  }
  seen.push(a.xg > b.xg + 0.3 ? `슛은 ${a.shots} 대 ${b.shots}이고, 기회는 우리가 더 좋았습니다.` : b.xg > a.xg + 0.3 ? `슛은 ${a.shots} 대 ${b.shots}이고, 위험한 장면은 상대가 더 많았습니다.` : `슛은 ${a.shots} 대 ${b.shots}이고, 기회의 질은 비슷했습니다.`);
  const goals = by((p) => p.rating); if (goals[0].rating > 7.1) seen.push(`${when === 'half' ? '지금까지' : '오늘'} 가장 좋았던 선수는 ${nm(goals.slice(0, 1))}입니다.`); const low = goals.at(-1)!; if (low.rating < 6.25) seen.push(`${nm([low])}이 힘들어하고 있습니다.`.replace(/(.)이 힘/, (_x, c: string) => `${c}${(c.charCodeAt(0) - 0xac00) % 28 ? '이' : '가'} 힘`));
  if (when === 'half') { const out = by((p) => -p.energy).filter((p) => p.energy < 72 && p !== S.ps[0]).slice(0, 3), card = ps.filter((p) => p.cards), hurt = ps.filter((p) => p.hurt); if (hurt.length) seen.push(`부상: ${nm(hurt)}.`); if (card.length) seen.push(`경고가 있는 선수: ${nm(card.slice(0, 3))}.`); if (out.length) seen.push(`체력이 떨어진 선수: ${nm(out)}.`); }
  return { tone, seen: seen.slice(0, 4), why: when === 'half' ? WHY[tone][a.goals > b.goals ? 0 : a.goals === b.goals ? 1 : 2] : { praise: '오늘은 칭찬해 주시죠.', calm: '오늘은 긴말 없이 차분하게 마무리하시죠.', fire: '이 분위기를 다음 경기에도 이어 가자고 말해 주시죠.', demand: '여기서 만족하지 말자고 말해 주시죠.', anger: '오늘 잘못된 점은 분명히 말씀하셔야 합니다.', trust: '그래도 믿는다고 말해 주시죠.' }[tone] };
}
export function makeTalk(m: Match, team: 0 | 1, when: When, tone: Tone, v: number): Talk {
  const base = when === 'pre' ? PREFIT[tone][preSit(m, team)] : FIT[tone][SITS.indexOf(situation(m, team))], say = lineOf(m, team, when, tone, v), sp = special(m, team, when, tone, v); // 특별한 말은 반응이 더 크게 갈린다
  const seen = new Set<string>();
  const replies = m.sides[team].ps.filter((p) => !p.off).map((p) => {
    const v = base + (sp ? 0.08 : 0) + (m.rnd() + m.rnd() - 1) * (sp ? 0.7 : 0.45) + lean(p, tone) + (sp?.who === p.d.id ? 0.3 : 0);
    const f = feel(v); let text = voice(p, f, tone, m.rnd(), m.rnd()); if (sp?.who === p.d.id && sp.answer && v > 0) text = sp.answer; if (seen.has(text)) text = SAY[f].find((s) => !seen.has(s)) ?? text; seen.add(text);
    return { id: p.d.id, feel: f, text };
  });
  return { team, when, tone, say, replies, ones: [] };
}
export function makeOne(m: Match, p: P, kind: One): Reply & { kind: One; say: string } {
  const q = per(p), v = 0.3 + (m.rnd() + m.rnd() - 1) * 0.35 + (kind === 'lift' ? q.form * 0.5 : kind === 'push' ? q.amb * 0.4 + q.prof * 0.15 - (p.rating < 6.3 ? 0.2 : 0) : -q.form * 0.4 - q.nerve * 0.2), f = feel(v);
  return { id: p.d.id, kind, say: pick(ONE_SAY[kind], m.rnd()), feel: f, text: voice(p, f, kind === 'push' ? 'demand' : kind === 'lift' ? 'praise' : 'trust', m.rnd(), m.rnd()) };
}
/** 컴퓨터 감독이 고르는 말: 대체로 맞는 말을 하지만 가끔 빗나간다 */
export function aiTone(m: Match, team: 0 | 1, when: When): Tone { if (when === 'pre') { const s = preSit(m, team), r = m.rnd(); return r < 0.2 ? 'calm' : s === 'fav' ? (r < 0.7 ? 'demand' : 'fire') : s === 'even' ? 'fire' : 'trust'; } const i = SITS.indexOf(situation(m, team)), ks = Object.keys(FIT) as Tone[]; return m.rnd() < 0.25 ? pick(ks, m.rnd()) : ks.sort((a, b) => FIT[b][i] - FIT[a][i])[m.rnd() < 0.6 ? 0 : 1]; }
