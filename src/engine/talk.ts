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
export const TONES: Record<Tone, string> = { praise: '칭찬하기', calm: '차분하게 가라앉히기', fire: '의욕 북돋우기', demand: '더 요구하기', anger: '크게 꾸짖기', trust: '믿음 보여주기' };
export const ONES: Record<One, string> = { lift: '칭찬하기', push: '자극하기', ease: '부담 덜어주기' };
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
  praise: { fav: ['이번 주 훈련 아주 좋았어. 오늘도 훈련 때처럼만 하자.', '요즘 너희 경기 보는 게 즐겁다. 오늘도 잘 부탁한다.'], even: ['이번 주에 얼마나 열심히 했는지 다 봤다. 이제 경기에서 보여주자.', '준비는 우리가 더 잘했어. 자신 있게 뛰어.'], under: ['여기까지 온 것도 너희 실력이야. 오늘도 우리 축구를 하자.', '훈련 때처럼만 해. 그러면 어떤 팀도 우리를 쉽게 못 이겨.'] },
  calm: { fav: ['첫 골 급하게 찾지 마. 점유하면서 흔들면 공간은 반드시 나온다.', '서두를 이유가 없어. 라인 간격 지키고, 서로 콜 많이 해 줘.'], even: ['초반 15분은 수비 블록부터 단단히 잡자. 공격은 그다음이야.', '{star}한테 돌아설 틈만 주지 마. 나머지는 준비한 대로 하면 돼.'], under: ['초반만 잘 버티자. 시간이 갈수록 급해지는 건 상대야.', '라인 간격 좁히고 단순하게 가자. 역습 기회는 꼭 온다.'] },
  fire: { fav: ['휘슬 울리자마자 전방에서 압박해! 숨 돌릴 틈도 주지 마!', '전반에 끝낸다는 생각으로 뛰어!'], even: ['먼저 부딪치는 팀이 이긴다. 그게 우리야. 가자!', '첫 태클도, 첫 헤더도 전부 우리가 따낸다! 나가자!'], under: ['다들 우리가 질 거라고 하지? 틀렸다는 걸 보여주자!', '{opp} 선수들 당황하는 얼굴 좀 보자. 거침없이 부딪쳐!'] },
  demand: { fav: ['이기는 건 기본이야. 오늘은 클린시트까지 가자.', '쉬운 상대라고 생각하는 순간 진다. 한 명도 방심하지 마.'], even: ['오늘 승부는 세컨드볼에서 갈린다. 한 명도 서 있지 마.', '박스 안에서 한 번만 더 침착하자. 오늘은 결정력 싸움이야.'], under: ['상대가 강하다는 건 핑계가 안 돼. 한 발씩 더 뛰어.', '90분 내내 집중해. 한 번만 놓쳐도 바로 실점이야.'] },
  anger: { fav: ['훈련 때처럼 설렁설렁 뛸 사람은 지금 말해. 바꿔 줄 테니까.', '이름값만으로 이기는 경기는 없어. 정신 똑바로 차려!'], even: ['시작부터 멍하니 서 있으면 전반이 끝나기 전에 바꾼다!', '표정이 다들 왜 이래? 놀러 왔어?'], under: ['나가기도 전에 진 표정 하지 마!', '겁나는 사람은 여기 남아. 싸울 사람만 나가!'] },
  trust: { fav: ['더 할 말 없다. 너희 판단을 믿고 해 봐.', '너희가 뛰는 날엔 걱정이 없어. 즐기고 와.'], even: ['실수해도 괜찮아. 책임은 내가 진다.', '옆에 있는 동료를 봐. 난 이 열한 명이면 충분해.'], under: ['지면 내 책임이고, 이기면 너희 덕분이야. 마음껏 뛰어.', '우리가 이길 거라고 기대하는 사람이 없대. 그러니 부담 없이 즐겨.'] },
};
type G = 'ahead' | 'good' | 'even' | 'poor' | 'down' | 'bad';
const group = (s: Sit): G => ({ big: 'ahead', lead: 'ahead', levelGood: 'good', level: 'even', levelBad: 'poor', behindGood: 'down', behind: 'down', bad: 'bad' } as const)[s];
const HALF: Record<Tone, Record<G, string[]>> = {
  praise: { ahead: ['아주 좋았어. 후반에도 지금처럼만 하자.', '{hero}, 바로 그거야. 다들 저렇게만 뛰어 줘.', '라인 간격도 압박 타이밍도 완벽했어. 바꿀 게 없다.'], good: ['경기는 우리가 이끌고 있어. 계속 두드리면 골은 나온다.', '{hero}, 잘하고 있어. 이제 다 같이 한 골만 넣자.', '지금처럼만 하면 골은 들어간다. 의심하지 마.'], even: ['나쁘지 않았어. 조금만 더 과감하게 하면 이길 수 있어.', '수비 집중력이 좋았어. 이제 공격에서 풀어 보자.'], poor: ['계속 밀렸는데도 잘 버텼어. 아직 동점이니까 후반에 충분히 이길 수 있어.', '골키퍼 덕분에 아직 동점이야. 다들 고맙다고 한마디씩 해.'], down: ['한 골 뒤져 있지만 내용은 밀리지 않았어. 이대로 가자.', '{hero}, 고개 들어. 네가 제일 잘하고 있어.'], bad: ['점수는 아쉽지만 다들 열심히 뛰었어. 후반에도 그렇게 해 줘.', '아무도 포기하지 않은 거 알아. 후반에 한 골씩 따라가자.'] },
  calm: { ahead: ['무리하지 마. 점유율 가져가면서 상대를 뛰게 만들어.', '후반 첫 10분만 잘 넘기면 이길 수 있어.', '우리가 이기고 있어. 우리 진영에서는 안전하게 처리해.'], good: ['급할 거 없어. 마지막 패스만 더 정확하게 넣어 줘.', '하던 대로 계속해. 상대는 점점 지치고 있어.'], even: ['숨부터 고르자. 좌우로 전환하면서 흔들면 공간이 나온다.', '급하게 크로스 올리지 말고 패스 한 번 더 가져가.', '서로 콜을 더 해 줘. 지금 경기장이 너무 조용해.'], poor: ['수비 블록부터 다시 잡자. 라인 사이가 너무 벌어졌어.', '일단 점유율부터 되찾자. 그래야 숨 돌릴 시간이 생겨.'], down: ['한 골 차이야. 45분이면 충분해.', '한 번에 뒤집으려고 하지 마. 우선 동점부터 만들자.'], bad: ['점수는 잊어. 다음 한 골만 생각하자.', '후반 첫 10분은 실점하지 말자. 거기서부터 다시 시작하면 돼.'] },
  fire: { ahead: ['한 골 더 넣고 여기서 끝내자!', '상대가 기죽은 거 봤지? 지금 몰아쳐!', '시작하자마자 달려들어. 따라올 틈을 주지 마!'], good: ['거의 다 왔어. 이제 골로 끝내 버려!', '상대는 막기에 급급해. 쉴 틈을 주지 마!'], even: ['더 많이 뛰는 팀이 이긴다. 그게 우리야!', '관중들이 일어나게 만들자! 가자!', '다음 골은 우리가 넣는다. 다 같이 밀어붙여!'], poor: ['언제까지 당하고만 있을 거야? 이제 우리가 공격한다!', '피하지 말고 부딪쳐! 한 발만 먼저 움직이면 돼!'], down: ['한 골이면 동점이야! 뒤집자!', '45분 남았다. 남은 힘을 전부 쏟아붓자!', '다음 골은 무조건 우리가 넣는다. 가자!'], bad: ['이대로 끝내면 자존심 상하잖아! 나가서 부딪쳐!', '한 골만 넣으면 상대도 흔들린다. 해 보자!'] },
  demand: { ahead: ['이 점수에 만족하지 말자. 한 골 더 넣어.', '이기고 있다고 느슨해지면 안 돼. 끝까지 집중해.', '좋은데, 역습 때 숫자가 부족해. 2선도 같이 뛰어 들어가.'], good: ['만든 찬스에 비해 골이 너무 적어. 결정력에서 갈리는 경기야.', '박스 안에 숫자를 더 채워. 크로스 올라올 때 다 같이 침투해.'], even: ['누가 해결해 주길 기다리지 마. 직접 나서.', '세컨드볼 더 따내. 거기서 승부가 갈린다.'], poor: ['이 정도로는 못 이겨. 다들 알고 있잖아.', '첫 터치부터 신경 써. 공을 너무 쉽게 뺏겨.'], down: ['겨우 한 골 차이야. 핑계 대지 말고 따라붙어.', '공격할 땐 라인 전체가 올라가. 원톱을 고립시키지 마.'], bad: ['이 유니폼을 입고 이렇게 끝낼 거야?', '남은 45분, 한 명도 숨지 마.'] },
  anger: { ahead: ['이기고 있다고 걸어 다녀? 그러다 금방 따라잡힌다!', '점수만 좋지 수비는 엉망이야!'], good: ['그 결정적인 찬스를 왜 못 넣어? 집중 안 해?', '기회를 날려 놓고 웃는 사람 누구야!'], even: ['이게 다야? 상대가 더 간절해 보여!', '세컨드볼을 다 뺏기는데 어떻게 이기겠다는 거야!'], poor: ['45분 동안 구경만 했어! 창피하지도 않아?', '골키퍼 아니었으면 벌써 지고 있었어. 정신 차려!'], down: ['실점 장면에서 세 명이 공만 보고 있었어. 마크는 누가 해!', '경합도 지고 활동량도 졌어. 이길 생각은 있는 거야?'], bad: ['변명은 듣기 싫어. 나가서 보여줘!', '벤치에 뛰고 싶은 선수가 줄을 섰어. 정신 차려!'] },
  trust: { ahead: ['더 할 말 없어. 너희가 제일 잘 알잖아.', '{hero}, 후반에도 네가 동료들을 이끌어 줘.', '지금 아주 좋아. 각자 판단을 믿고 해.'], good: ['골은 시간문제야. 난 걱정 안 해.', '실수해도 돼. 계속 시도해.'], even: ['과감하게 해. 책임은 내가 진다.', '이런 경기 많이 해 봤잖아. 너희 판단에 맡길게.'], poor: ['힘든 거 알아. 그래도 난 너희를 믿는다. 이대로 가자.', '흔들려도 괜찮아. 우린 늘 다시 일어났잖아.'], down: ['난 우리가 진다고 생각하지 않아.', '더 어려운 경기도 뒤집어 봤잖아. 하던 대로 하자.'], bad: ['점수는 내가 책임질게. 너희는 경기만 생각해.', '끝까지 서로 도와주자. 그거 하나만 부탁한다.'] },
};
const FULL: Record<Tone, Record<'ahead' | 'even' | 'down', string[]>> = {
  praise: { ahead: ['다들 최고였어. 오늘은 푹 쉬어.', '{hero}, 오늘의 주인공은 너야. 다 같이 박수!', '이 맛에 축구하는 거지. 고생했다.'], even: ['끝까지 열심히 뛰었어. 고생했다.', '{hero}, 잘했어. 다음엔 꼭 이기자.'], down: ['졌지만 부끄러운 경기는 아니었어. 고개 들어.', '끝까지 포기하지 않은 모습, 팬들도 봤을 거야.'] },
  calm: { ahead: ['잘했어. 오늘까지만 즐기고 내일 회복 훈련에서 보자.', '이겼다. 고칠 점은 내일 영상 보면서 얘기하자.'], even: ['값진 승점 1점이야. 시즌 끝나면 고마울 거다. 푹 쉬어.', '오늘은 여기까지. 내일 차분하게 돌아보자.'], down: ['오늘은 길게 말하지 않을게. 내일 보자.', '한 경기 졌을 뿐이야. 다음 경기를 준비하자.'] },
  fire: { ahead: ['이 기세를 다음 경기까지 이어 가자!', '이제 다들 우리를 만나기 싫어할 거야. 계속 가자!'], even: ['이 아쉬움 잊지 마. 다음엔 우리가 이긴다!', '분하지? 그 마음을 다음 경기에 쏟아!'], down: ['오늘 진 건 다음 경기에서 바로 갚자!', '넘어졌으면 다시 일어나면 돼. 다음 경기가 있어!'] },
  demand: { ahead: ['잘했어. 그런데 우린 더 잘할 수 있어.', '이긴 날일수록 냉정하게 보자. 놓친 기회가 너무 많았어.'], even: ['비긴 걸로 만족하지 말자.', '오늘 안 된 것부터 내일 훈련에서 바로잡는다. 다들 준비해.'], down: ['오늘 놓친 장면을 내일까지 각자 하나씩 생각해 와.', '이 정도로는 안 돼. 내일부터 다시 시작이야.'] },
  anger: { ahead: ['이겼다고 다 괜찮은 줄 알아? 후반 경기력이 그게 뭐야!', '운이 좋았던 거야. 착각하지 마!'], even: ['이길 수 있는 경기를 놓쳤어! 화도 안 나?', '그 많은 기회를 날리고 비기는 게 말이 돼?'], down: ['오늘 그건 축구도 아니었어!', '응원해 준 팬들 얼굴을 어떻게 볼 거야?'] },
  trust: { ahead: ['너희가 해낼 줄 알았어. 난 한 게 없다.', '오늘은 너희가 주인공이야. 팬들한테 인사하고 와.'], even: ['우리는 맞는 길로 가고 있어. 흔들리지 말자.', '난 이 팀이 더 좋아질 거라고 믿어.'], down: ['책임은 내가 진다. 서로 탓하지 마.', '그래도 난 너희를 믿는다. 내일 보자.'] },
};
/** 말풍선에 들어가는 대답. 괄호는 말없이 보이는 행동이다. 경기 전, 하프타임, 이긴 뒤, 못 이긴 뒤에 할 말이 서로 다르다 */
type Moment = 'pre' | 'half' | 'won' | 'notWon';
type Lines = Record<Feel, string[]>;
/** 어느 자리의 선수가 해도 되는 말 */
const SAY: Record<Moment, Lines> = {
  pre: {
    blaze: ['갑시다! 다들 일어나!', '빨리 나가고 싶어요.', '한 명도 물러서지 마!', '감독님, 지켜봐 주세요.', '(가슴을 치며 소리친다)'],
    up: ['네, 할 수 있습니다.', '맡겨 주세요.', '몸이 가볍습니다.', '훈련한 대로만 하면 되겠네요.', '(옆 동료와 주먹을 맞댄다)', '확실히 보여드릴게요.', '자신 있습니다.'],
    focus: ['알겠습니다.', '(전술판을 다시 본다)', '준비한 대로 하겠습니다.', '(말없이 신발 끈을 고쳐 맨다)', '처음부터 집중하겠습니다.'],
    flat: ['...네.', '(물만 마신다)', '(혼자 몸을 푼다)', '네, 뭐.', '(가볍게 고개만 끄덕인다)'],
    worry: ['(바닥만 본다)', '잘할 수 있을까요...', '(입술을 깨문다)', '조금 긴장되네요.', '(다리를 떤다)'],
    upset: ['그건 아니죠, 감독님.', '저한테 하시는 말씀이에요?', '(고개를 돌려 버린다)', '아직 시작도 안 했는데요.'],
  },
  half: {
    blaze: ['갑시다! 다들 일어나!', '빨리 나가고 싶어요.', '한 명도 물러서지 마!', '감독님, 지켜봐 주세요.', '(가슴을 치며 소리친다)'],
    up: ['네, 할 수 있습니다.', '맡겨 주세요.', '후반엔 더 잘할 수 있습니다.', '하던 대로 하면 되겠네요.', '(옆 동료와 주먹을 맞댄다)', '확실히 보여드릴게요.', '자신 있습니다.'],
    focus: ['알겠습니다.', '(전술판을 다시 본다)', '후반 시작부터 집중하겠습니다.', '(말없이 신발 끈을 고쳐 맨다)', '말씀하신 대로 하겠습니다.'],
    flat: ['...네.', '(물만 마신다)', '(수건으로 얼굴을 닦는다)', '네, 뭐.', '(가볍게 고개만 끄덕인다)'],
    worry: ['(바닥만 본다)', '잘할 수 있을까요...', '(입술을 깨문다)', '죄송합니다...', '생각보다 어렵네요.'],
    upset: ['그건 아니죠, 감독님.', '저한테 하시는 말씀이에요?', '(고개를 돌려 버린다)', '(물병을 내던진다)', '저희도 열심히 뛰었는데요.'],
  },
  won: {
    blaze: ['다음 경기도 이깁시다!', '(동료들과 어깨동무를 하고 소리친다)', '오늘 우리가 더 강했어!', '이 맛에 뛰는 거죠!'],
    up: ['이겨서 기분 좋습니다.', '다 같이 잘했습니다.', '(옆 동료와 주먹을 맞댄다)', '감사합니다, 감독님.', '다음에도 맡겨 주세요.', '팬들 응원이 힘이 됐어요.'],
    focus: ['알겠습니다.', '다음 경기 준비하겠습니다.', '(조용히 고개를 끄덕인다)', '영상 보면서 고칠 점을 찾아보겠습니다.', '회복부터 잘하겠습니다.'],
    flat: ['...네.', '(물만 마신다)', '(신발 끈을 푼다)', '이긴 걸로 됐습니다.', '(수건으로 얼굴을 닦는다)'],
    worry: ['(멋쩍게 웃는다)', '이겼지만 저는 아쉽네요.', '더 잘했어야 했는데요.'],
    upset: ['이겼는데도요?', '(고개를 돌려 버린다)', '저희도 열심히 뛰었는데요.', '(먼저 샤워실로 들어간다)'],
  },
  notWon: {
    blaze: ['다음엔 꼭 이기겠습니다!', '이대로 끝낼 순 없죠.', '(주먹을 꽉 쥔다)', '다음 경기에서 갚겠습니다!'],
    up: ['고개 들자. 다음 경기가 있잖아.', '다음엔 다를 겁니다.', '감사합니다, 감독님.', '(옆 동료의 어깨를 두드린다)', '내일부터 다시 준비하겠습니다.'],
    focus: ['알겠습니다.', '다음 경기 준비하겠습니다.', '(조용히 고개를 끄덕인다)', '영상 보면서 고칠 점을 찾아보겠습니다.', '내일 훈련에서 바로잡겠습니다.'],
    flat: ['...네.', '(물만 마신다)', '(신발 끈을 푼다)', '(수건으로 얼굴을 닦는다)', '(말없이 짐을 챙긴다)'],
    worry: ['(바닥만 본다)', '죄송합니다...', '(수건을 머리에 덮는다)', '팬들께 죄송하네요.', '더 잘했어야 했는데요.'],
    upset: ['그건 아니죠, 감독님.', '저희도 열심히 뛰었는데요.', '(고개를 돌려 버린다)', '(먼저 샤워실로 들어간다)', '저한테 하시는 말씀이에요?'],
  },
};
/** 맡은 자리에서만 나오는 말. 골키퍼가 마크를, 수비수가 결승골을 이야기하지 않게 나눈다 */
type Post = 'gk' | 'back' | 'mid' | 'front';
const postOf = (p: P): Post => (p.role === 'GK' ? 'gk' : /B$/.test(p.role) ? 'back' : /M$/.test(p.role) ? 'mid' : 'front');
const JOB: Record<Post, Partial<Record<Moment, Partial<Lines>>>> = {
  gk: {
    pre: { blaze: ['골문은 제가 지킵니다!', '오늘 한 골도 안 내줍니다!', '(장갑 낀 손을 세게 마주친다)'], up: ['뒤는 맡겨 주세요.', '몸 풀 때부터 공이 잘 보였습니다.', '골문은 걱정 마세요.'], focus: ['크로스가 올라오면 제가 나가서 처리할게요.', '수비 라인에 계속 콜하겠습니다.', '상대 키커들 습관은 다 봐 뒀습니다.', '(장갑을 단단히 조인다)'], flat: ['(장갑만 만지작거린다)'], worry: ['(장갑을 벗었다 꼈다 한다)', '첫 공만 잘 잡으면 괜찮을 텐데요...'], upset: ['(장갑을 바닥에 내려놓는다)'] },
    half: { blaze: ['후반엔 하나도 안 들여보냅니다!', '뒤는 걱정 말고 올라가!', '(장갑 낀 손을 세게 마주친다)'], up: ['뒤는 맡겨 주세요.', '공이 잘 보입니다.', '골문은 걱정 마세요.'], focus: ['크로스가 올라오면 제가 나가서 처리할게요.', '수비 라인에 콜을 더 많이 하겠습니다.', '세트피스 때 수비 위치부터 잡아 줄게요.', '슛 각도부터 좁히겠습니다.', '(장갑을 다시 조인다)'], flat: ['(장갑만 만지작거린다)'], worry: ['(장갑을 벗었다 꼈다 한다)'], upset: ['(장갑을 벗어 던진다)', '저 혼자 다 막을 수는 없습니다.'] },
    won: { up: ['앞에서 잘 막아 준 덕분입니다.'], focus: ['킥은 더 다듬어 오겠습니다.'], flat: ['(장갑을 벗어 가방에 넣는다)'] },
    notWon: { blaze: ['다음 경기는 꼭 무실점으로 막겠습니다!'], focus: ['실점 장면부터 다시 보겠습니다.'], flat: ['(장갑을 벗어 가방에 넣는다)'], worry: ['(장갑을 낀 채 가만히 앉아 있다)'], upset: ['(장갑을 벗어 던진다)'] },
  },
  back: {
    pre: { blaze: ['한 명도 그냥 못 지나갑니다!', '첫 경합부터 이기고 들어가겠습니다!'], up: ['수비는 걱정 마세요.'], focus: ['제 마크는 확실히 잡을게요.', '라인 간격부터 맞추겠습니다.', '뒷공간 조심하겠습니다.'] },
    half: { blaze: ['한 명도 그냥 못 지나갑니다!', '경합은 제가 다 이깁니다!'], up: ['수비는 걱정 마세요.'], focus: ['제 마크는 확실히 잡을게요.', '라인 간격 다시 맞추겠습니다.', '뒷공간 더 조심하겠습니다.'], worry: ['따라가기가 쉽지 않네요...'] },
  },
  mid: {
    pre: { blaze: ['중원 싸움은 우리가 이깁니다!'], up: ['공은 저를 거쳐 가면 됩니다.'], focus: ['세컨드볼 챙기겠습니다.', '수비 앞 공간을 비우지 않겠습니다.', '템포는 제가 조절할게요.'] },
    half: { blaze: ['중원 싸움은 우리가 이깁니다!'], up: ['공은 저한테 주세요. 풀어 보겠습니다.'], focus: ['세컨드볼 더 챙기겠습니다.', '수비 앞 공간을 비우지 않겠습니다.', '템포를 조절해 보겠습니다.'], worry: ['중원에서 자꾸 밀리는 것 같아요...'] },
  },
  front: {
    pre: { blaze: ['오늘 제가 끝내겠습니다.', '첫 골은 제가 넣습니다!'], up: ['한 번만 기회가 와도 넣겠습니다.'], focus: ['수비 뒤로 계속 뛰겠습니다.', '첫 터치부터 신경 쓰겠습니다.', '앞에서부터 압박하겠습니다.'] },
    half: { blaze: ['후반에 제가 끝내겠습니다.', '공만 주세요. 해결하겠습니다!'], up: ['한 번만 더 기회가 오면 넣겠습니다.'], focus: ['수비 뒤로 더 자주 뛰겠습니다.', '첫 터치부터 신경 쓰겠습니다.', '슛은 더 침착하게 하겠습니다.'], worry: ['공이 잘 안 오네요...'] },
    notWon: { focus: ['마무리 훈련을 더 하겠습니다.'] },
  },
};
/** 자리 말을 앞에 둔다. 골키퍼는 자리 말이 잘 나오게 한 번 더 넣는다 */
const pool = (p: P, at: Moment, f: Feel) => { const q = postOf(p), job = JOB[q][at]?.[f] ?? []; return [...job, ...(q === 'gk' ? job : []), ...SAY[at][f]]; };
const ONE_SAY: Record<Post, Record<One, string[]>> = {
  gk: { lift: ['골문은 걱정 안 한다. 콜도 아주 좋아.', '뒤에서 네가 버텨 줘서 든든해.'], push: ['크로스는 더 과감하게 나와서 처리해 줘.', '너 이것보다 잘하잖아. 후반은 무실점으로 가자.'], ease: ['지나간 공은 잊어. 다음 공만 봐.', '혼자 다 막으려고 하지 마. 앞에서 수비가 도와줄 거야.'] },
  back: { lift: ['오늘 네가 제일 잘하고 있어. 계속 그렇게 해.', '위치 선정이 아주 좋아. 그대로 가.'], push: ['너 이것보다 잘하잖아. 후반에 보여줘.', '후반엔 네가 수비 라인을 이끌어 줘. 알았지?'], ease: ['아까 실수는 잊어. 다음 플레이만 생각해.', '혼자 다 막으려고 하지 마. 편하게 해.'] },
  mid: { lift: ['오늘 네가 제일 잘하고 있어. 계속 그렇게 해.', '공 받기 전에 주위를 잘 살피더라. 그대로 가.'], push: ['너 이것보다 잘하잖아. 후반에 보여줘.', '후반엔 네가 경기를 풀어 줘. 알았지?'], ease: ['아까 실수는 잊어. 다음 플레이만 생각해.', '혼자 다 하려고 하지 마. 편하게 해.'] },
  front: { lift: ['오늘 네가 제일 잘하고 있어. 계속 그렇게 해.', '오프 더 볼 움직임 아주 좋아. 그대로 가.'], push: ['너 이것보다 잘하잖아. 후반에 보여줘.', '후반엔 네가 해결해 줘. 알았지?'], ease: ['아까 실수는 잊어. 다음 플레이만 생각해.', '혼자 다 하려고 하지 마. 편하게 해.'] },
};
const pick = <T>(a: T[], r: number) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
const feel = (v: number): Feel => (v > 0.8 ? 'blaze' : v > 0.45 ? 'up' : v > 0.15 ? 'focus' : v > -0.2 ? 'flat' : v > -0.55 ? 'worry' : 'upset');
const per = (p: P) => { const h = p.d.hidden; return { prof: (h.professionalism - 11) / 7, amb: (h.ambition - 11) / 7, nerve: (h.bigMatches - 11) / 7, even: (h.consistency - 11) / 7, form: Math.max(-1.5, Math.min(1.5, p.rating - 6.7)) }; };
/** 개인 사정이 드러나는 반응을 먼저 고른다 */
function voice(m: Match, team: 0 | 1, when: When, p: P, f: Feel, tone: Tone, r: number, r2: number): string {
  const us = m.sides[team].st, them = m.sides[1 - team].st, at: Moment = when === 'full' ? (us.goals > them.goals ? 'won' : 'notWon') : when, gk = postOf(p) === 'gk', own: string[] = [], yes = f === 'blaze' || f === 'up';
  if (when === 'half') {
    if (p.goals && yes) own.push('한 골 더 넣고 오겠습니다.', '오늘 감이 좋아요. 저한테 공을 주세요.'); if (p.hurt && f !== 'upset') own.push('다리는 괜찮아요. 더 뛸 수 있어요.', '(다리를 주무르며) 할 수 있습니다.');
    if (p.cards && (f === 'focus' || f === 'worry')) own.push(gk ? '경고가 있으니까 나올 때 조심할게요.' : '경고가 있으니까 태클은 조심할게요.'); if (p.energy < 63 && (f === 'flat' || f === 'worry')) own.push('(숨을 몰아쉰다)', '다리가 좀 무겁네요.');
    if (gk && !them.goals && (yes || f === 'focus')) own.push('후반도 무실점으로 막겠습니다.'); if (gk && them.goals && f === 'worry') own.push('실점 장면이 자꾸 생각나네요...'); if (gk && them.shots >= 7 && f === 'upset') own.push('앞에서 슈팅을 너무 쉽게 내줍니다.');
  } else if (when === 'full') {
    if (p.goals && yes) own.push(at === 'won' ? '제 골로 도움이 돼서 기쁩니다.' : '골은 넣었는데 못 이겨서 아쉽네요.'); if (p.energy < 55 && f !== 'upset') own.push('(숨을 몰아쉰다)', '다 쏟아부었습니다.');
    if (gk && !them.goals && (yes || f === 'focus')) own.push('무실점으로 끝내서 기분 좋습니다.'); if (gk && them.goals && f === 'worry') own.push('막을 수 있는 공이었는데요...');
  }
  if (tone === 'anger' && f === 'focus') own.push('맞는 말씀입니다. 더 잘하겠습니다.'); if (when !== 'pre') { if (tone === 'anger' && f === 'upset' && p.rating > 6.9) own.push('저는 제 몫을 했습니다.'); if (tone === 'praise' && f === 'flat' && p.rating < 6.6) own.push('저는 오늘 별로였는데요...'); }
  if (tone === 'demand' && f === 'blaze') own.push('더 보여드리겠습니다.'); if (tone === 'trust' && yes) own.push('믿어 주셔서 감사합니다.', '실망시키지 않겠습니다.'); if (tone === 'praise' && yes) own.push('감사합니다. 더 잘해 볼게요.');
  return own.length && r2 < (gk ? 0.45 : 0.65) ? pick(own, r) : pick(pool(p, at, f), r);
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
  calm: ['이기고 있을 때 방심하기 쉽습니다. 차분하게 하라고 말해 주시죠.', '서두르면 실수가 나옵니다. 차분하게 하라고 말해 주시죠.', '급하게 공격하다가는 더 실점할 수 있습니다. 차분하게 하라고 말해 주시죠.'],
  fire: ['분위기가 좋습니다. 한 골 더 넣자고 말해 주시죠.', '후반 초반 15분이 승부처입니다. 강하게 나가자고 말해 주시죠.', '후반 초반에 따라붙어야 합니다. 강하게 나가자고 말해 주시죠.'],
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
    const old = former(m, team)[0]; if (old) seen.push(`${last(old.d)}에게는 전 소속팀과의 경기입니다.`);
    const best = starOf(O.data, O.ps.map((p) => p.d)), fresh = by((p) => p.cond), q = preSit(m, team); seen.push(q === 'fav' ? '전력은 우리가 앞섭니다.' : q === 'under' ? '상대 전력이 더 강합니다. 선수들이 긴장한 것 같습니다.' : '두 팀의 전력은 비슷합니다.', `상대는 ${O.tac.base}로 나옵니다. 경계 대상 1호는 ${last(best)}입니다.`); const heavy = fresh.filter((p) => p.cond < 0.32); if (heavy.length) seen.push(`컨디션이 나쁜 선수: ${nm(heavy.slice(0, 3))}.`); const top = fresh.filter((p) => p.cond >= 0.85); if (top.length) seen.push(`컨디션이 최상인 선수: ${nm(top.slice(0, 3))}.`);
    return { tone, seen, why: { praise: '칭찬 한마디면 충분할 것 같습니다.', calm: '들뜨지 말고 차분하게 시작하자고 말해 주시죠.', fire: '초반부터 밀어붙이게 하시죠.', demand: '방심하지 말라고 한마디만 해 주시면 됩니다.', anger: '', trust: '부담 갖지 말라고 말해 주시면 됩니다.' }[tone] };
  }
  seen.push(a.xg > b.xg + 0.3 ? `슛은 ${a.shots} 대 ${b.shots}이고, 결정적인 찬스는 우리가 더 많았습니다.` : b.xg > a.xg + 0.3 ? `슛은 ${a.shots} 대 ${b.shots}이고, 위험한 장면은 상대가 더 많았습니다.` : `슛은 ${a.shots} 대 ${b.shots}이고, 찬스의 질은 비슷했습니다.`);
  const goals = by((p) => p.rating); if (goals[0].rating > 7.1) seen.push(when === 'half' ? `지금까지는 ${nm(goals.slice(0, 1))}의 활약이 가장 돋보입니다.` : `오늘은 ${nm(goals.slice(0, 1))}의 활약이 가장 돋보였습니다.`); const low = goals.at(-1)!; if (low.rating < 6.25) { const n = nm([low]), g = (n.charCodeAt(n.length - 1) - 0xac00) % 28 ? '이' : '가'; seen.push(when === 'half' ? `${n}${g} 힘들어하고 있습니다.` : `${n}${g} 고전한 경기였습니다.`); }
  if (when === 'half') { const out = by((p) => -p.energy).filter((p) => p.energy < 72 && p !== S.ps[0]).slice(0, 3), card = ps.filter((p) => p.cards), hurt = ps.filter((p) => p.hurt); if (hurt.length) seen.push(`부상: ${nm(hurt)}.`); if (card.length) seen.push(`경고가 있는 선수: ${nm(card.slice(0, 3))}.`); if (out.length) seen.push(`체력이 떨어진 선수: ${nm(out)}.`); }
  return { tone, seen: seen.slice(0, 4), why: when === 'half' ? WHY[tone][a.goals > b.goals ? 0 : a.goals === b.goals ? 1 : 2] : { praise: '오늘은 칭찬해 주시죠.', calm: '오늘은 긴말 없이 차분하게 마무리하시죠.', fire: '이 분위기를 다음 경기에도 이어 가자고 말해 주시죠.', demand: '여기서 만족하지 말자고 말해 주시죠.', anger: '오늘 잘못된 점은 분명히 말씀하셔야 합니다.', trust: '그래도 믿는다고 말해 주시죠.' }[tone] };
}
export function makeTalk(m: Match, team: 0 | 1, when: When, tone: Tone, v: number): Talk {
  const base = when === 'pre' ? PREFIT[tone][preSit(m, team)] : FIT[tone][SITS.indexOf(situation(m, team))], say = lineOf(m, team, when, tone, v), sp = special(m, team, when, tone, v); // 특별한 말은 반응이 더 크게 갈린다
  const seen = new Set<string>(), at: Moment = when === 'full' ? (m.sides[team].st.goals > m.sides[1 - team].st.goals ? 'won' : 'notWon') : when;
  const replies = m.sides[team].ps.filter((p) => !p.off).map((p) => {
    const v = base + (sp ? 0.08 : 0) + (m.rnd() + m.rnd() - 1) * (sp ? 0.7 : 0.45) + lean(p, tone) + (sp?.who === p.d.id ? 0.3 : 0);
    const f = feel(v); let text = voice(m, team, when, p, f, tone, m.rnd(), m.rnd()); if (sp?.who === p.d.id && sp.answer && v > 0) text = sp.answer; if (seen.has(text)) text = pool(p, at, f).find((s) => !seen.has(s)) ?? text; seen.add(text);
    return { id: p.d.id, feel: f, text };
  });
  return { team, when, tone, say, replies, ones: [] };
}
export function makeOne(m: Match, p: P, kind: One): Reply & { kind: One; say: string } {
  const q = per(p), v = 0.3 + (m.rnd() + m.rnd() - 1) * 0.35 + (kind === 'lift' ? q.form * 0.5 : kind === 'push' ? q.amb * 0.4 + q.prof * 0.15 - (p.rating < 6.3 ? 0.2 : 0) : -q.form * 0.4 - q.nerve * 0.2), f = feel(v);
  return { id: p.d.id, kind, say: pick(ONE_SAY[postOf(p)][kind], m.rnd()), feel: f, text: voice(m, m.sides[0].ps.includes(p) ? 0 : 1, 'half', p, f, kind === 'push' ? 'demand' : kind === 'lift' ? 'praise' : 'trust', m.rnd(), m.rnd()) };
}
/** 컴퓨터 감독이 고르는 말: 대체로 맞는 말을 하지만 가끔 빗나간다 */
export function aiTone(m: Match, team: 0 | 1, when: When): Tone { if (when === 'pre') { const s = preSit(m, team), r = m.rnd(); return r < 0.2 ? 'calm' : s === 'fav' ? (r < 0.7 ? 'demand' : 'fire') : s === 'even' ? 'fire' : 'trust'; } const i = SITS.indexOf(situation(m, team)), ks = Object.keys(FIT) as Tone[]; return m.rnd() < 0.25 ? pick(ks, m.rnd()) : ks.sort((a, b) => FIT[b][i] - FIT[a][i])[m.rnd() < 0.6 ? 0 : 1]; }
