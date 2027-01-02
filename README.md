# GAMEPLAN (게임플랜)

2026/27 실제 선수단으로 전술을 짜서 한 경기를 치르는 웹 축구 시뮬레이션. 프리미어리그 20개 팀(548명)이 모두 있다.
각 팀은 베스트 11(부상 선수 포함)과 현재 감독의 전술로 시작하고, 거기서 마음대로 바꾼다. 시즌 진행, 이적시장은 만들지 않는다.

### [▶ 지금 플레이하기](https://gameplan.aot-life-sim.workers.dev)

설치와 가입 없이 PC와 휴대폰 브라우저에서 바로 할 수 있다.

[![GAMEPLAN 플레이하기](public/og.png)](https://gameplan.aot-life-sim.workers.dev)

- **소유 시와 미소유 시 전술이 따로** 있는 전술판. 선수를 끌어 옮기고 역할을 바꾼다
- **친구 대결과 드래프트**: 초대 링크 하나로 들어오고, 두 화면이 같은 경기를 똑같이 계산한다
- **경기 엔진**: 대형, 역할, 지침, 선수 특성이 움직임으로 드러난다. 카드, 부상, 페널티, VAR까지 나온다
- **라커룸 대화**: 상황을 읽은 수석코치의 추천과 선수마다 다른 반응

만든 것: TypeScript, Vite, Canvas, Vitest, Cloudflare Workers

## 하는 법
- `npm install` 처음 한 번 (Node 24 이상)
- `npm run dev` 실행 (개발용, 친구 대결 서버 포함)
- `npm run host` 빌드한 뒤 같은 공유기의 친구가 들어올 주소를 보여 준다
- 친구 대결: "친구와 하기"를 누르면 초대 창(링크, 복사, 공유, 들어왔는지)이 뜨고 뒤에 대기실이 열린다. 대기실에서 팀과 경기 설정을 정하고 "전술 짜기"로 오간다. 둘 다 준비하면 시작한다. 새로고침하거나 끊겨도 같은 자리로 돌아온다
- 드래프트: 첫 화면의 "친구와 드래프트"나 대기실의 경기 방식에서 켠다. FM27의 셔플 드래프트를 본떠, 20명씩 든 묶음을 하나씩 들고 동시에 한 명을 뽑은 뒤 묶음을 맞바꾼다. 14, 16, 18명 중 정한 인원을 다 뽑으면 그 선수들로 전술을 짜서 붙는다. 시간이 지나면 고르던 선수, 찜한 선수, 추천 선수 순으로 자동으로 뽑고, 한쪽이 끊기면 시간을 멈춘다
- 전술판: 혼합은 보기 전용(누르면 역할만 바꾼다). 자리는 공 소유 시, 공 미소유 시, 둘 다에서 끌어 옮긴다. 놓은 칸에 카드가 서도록, 지금 역할이 그 칸에서 크게 벗어나면 역할도 맞춰 바꾸고 알린다
- 인터넷 너머 친구: `worker/`, `wrangler.jsonc` (Cloudflare Workers와 Durable Object). `npm run build` 뒤 `npx wrangler deploy`로 올리고 `npx wrangler delete`로 내린다. 옛 주소(touchline)는 `wrangler.moved.jsonc`가 새 주소(gameplan)로 넘긴다
- `npm run build:public` 선수 사진과 구단 로고를 뺀 공개용 빌드. 실명과 구단명은 남는다

## 검사
- `npm test` 기본 동작, 친구 대결 동기화
- `npm run sim -- 90` 현실성 검사: 골, 슈팅, 패스 등을 목표 범위와 비교 (20개 팀이 고르게 만난다)
- `node scripts/tactics-check.ts 10 [이름,이름]` 지침 하나만 바꿨을 때의 효과와 지나친 유불리
- `node scripts/roles-check.ts in|out 3` 역할별로 실제로 다르게 뛰는지
- `node scripts/traits-check.ts 6` 특성별로 움직임이 달라지는지
- `node scripts/events-check.ts` 카드, 부상, 페널티, VAR 빈도
- `node scripts/situations-check.ts 80` 컷백, 얼리 크로스, 스루패스, 롱스로인, 세컨드볼, 골대, 자책골이 실제 리그만큼 나오는지
- `node scripts/attr-check.ts 40` 선수 능력치를 3씩 내리고 올렸을 때 결과가 달라지는지, `node scripts/box-check.ts` 박스 안에서 공을 얼마나 오래 갖는지, `node scripts/energy-check.ts` 포지션마다 체력이 주는 정도
- `node scripts/shots-check.ts` 슛이 한 선수에게 몰리지 않고 포지션마다 나오는지
- `node scripts/league-check.ts 12` 20개 팀 대진: 강한 팀이 더 자주 이기는지, 한쪽으로 쏠리지 않는지
- `node scripts/styles-check.ts 8` 전술 스타일끼리 맞붙였을 때의 유불리
- `node scripts/duel-check.ts` 숨은 브라우저 두 개로 친구 대결 한 경기 (개발 서버가 켜져 있어야 한다)
- `node scripts/identity-check.ts` 팀마다 점유, 압박이 실제 순위와 맞는지, `node scripts/players-check.ts` 선수 기록 순위가 그럴듯한지
- `node scripts/motion.ts` 떨림, 순간이동, 겹침
- `node scripts/tune.ts` 실측 목표에 맞게 엔진 상수 찾기
- `npm run data` 선수단 다시 만들기. 명단, 공식 사진(`scripts/photos.ts`), 능력치(`scripts/rate.ts`) 순서로 돈다. 능력치만 다시 계산하려면 `node scripts/rate.ts` (`data/raw/transfermarkt-datasets.duckdb` 필요, git 제외)

## 구조
- `src/engine/match.ts` 경기 엔진 (0.2초 단위, 시드가 같으면 결과도 같다). 화면과 무관하다. 조절 상수는 `K`
- `src/engine/tactics.ts` 대형, 역할(골키퍼 포함), 팀 지침, 전술 스타일
- `src/engine/draft.ts` 드래프트 규칙(묶음 나누기, 자동 지명, 뽑은 팀 만들기), `src/ui/draft-view.ts` 드래프트 화면. 서버는 고른 번호만 모으고 묶음은 두 화면이 같은 시드로 똑같이 계산한다. 기본 전술의 세기는 스무 감독의 평균에 맞춘다(중립값이면 골이 구단 경기의 절반)
- `src/engine/clubs.ts` 구단과 유니폼, `managers.ts` 감독 20명의 전술과 근거, `src/ui/kits.ts` 색이 겹치지 않게 유니폼 고르기
- `src/engine/duty.ts` 주장과 세트피스 키커. 고르지 않으면 2026/27 공개 자료의 실제 순서를 따른다
- `src/engine/coach.ts` 경기 중 수석코치 조언. `talk.ts` 라커룸 대화. 둘 다 난수를 쓰지 않거나 경기 난수와 분리되어 있다
- `src/engine/scout.ts` 하이라이트로 보여줄 장면을 미리 찾는다. 골과 슛은 공격이 시작된 곳부터, 공을 빼앗아 만든 장면은 상대가 몰고 올라오던 때부터 잡는다. 길이는 `node scripts/reel-check.ts`로 잰다
- `src/engine/special.ts` 라이벌전, 전 소속팀 등 그 경기에만 나오는 라커룸 대화. `rolefit.ts` 역할 어울림 별점(추정)
- `src/ui/tiles.ts` 그림 지침 타일, `charts.ts` 히트맵, 패스맵, 슛 지도, `style-info.ts` 전술 스타일 설명, `logo.ts` 로고, `desk.css` 첫 화면, 전술 화면, 통계 창
- `src/ui/home.ts` 팀 전력 별점(출처 포함)과 내 기록, `card.ts` 결과 이미지, `orders.ts` 경기 뒤 '내 지시와 결과'
- 체력은 실제로 움직인 만큼만 준다(이동, 시속 20km 넘는 달리기, 25km 넘는 질주, 급가속). 골키퍼가 가장 덜 줄고 측면 선수가 가장 많이 준다
- 골 세레머니: `src/engine/party.ts`가 점수, 시간, 넣은 선수로 종류를 고르고 움직임과 중계 문구를 정한다. 두 화면이 같아야 하므로 난수를 쓰지 않는다
- 곁 장면: `src/ui/extras.ts`가 교체, 퇴장, 의료진, VAR 화면, 감독, 몸짓, 종료 뒤 모습을 그린다. 경기 계산에는 끼지 않는다
- 경기장 소리: `src/ui/sound.ts`가 `public/snd/`의 실제 경기장 녹음을 장면에 맞춰 겹친다. 소리를 켤 때만 파일을 받는다
- 골 다시보기: `main.ts`의 `film`이 칸마다 자리를 적어 두고 `pitch.ts`의 `replay`가 그린다. 경기 계산에는 손대지 않는다
- `public/` 아이콘과 공유 이미지(`og.png`). 주소가 바뀌면 `index.html`의 `og:` 주소도 바꾼다
- `server/` 친구 대결: 서버는 지시의 순서와 시계만 정하고, 경기는 두 화면이 똑같이 계산한다
- `scripts/build-data.ts` 선수단 만들기, `lineups.ts` 베스트 11과 키커, `played.json` 이번 시즌 실제로 선발로 선 자리, `ko-names.ts` 한글 이름(`FAMILIAR`는 국내에서 익숙한 표기로 고친 것)
- `scripts/ratings.ts` 몸값, 나이, 기록으로 능력치를 추정하는 식. `evidence.ts` 실제 기록에서 뽑은 근거(페널티, 프리킥, 헤더, 도움 방식, 주장 출전, 이번 시즌 태클과 선방), `known.ts` 속도나 몸싸움처럼 기록에 없는 특징을 직접 적은 추정값

## 출처와 한계
- 움직임 기준: [프리미어리그 포지션별 이동 거리](https://pmc.ncbi.nlm.nih.gov/articles/PMC11474994/), [대형별 고속 달리기](https://pmc.ncbi.nlm.nih.gov/articles/PMC11167476/), [후반 막판 감소](https://pubmed.ncbi.nlm.nih.gov/12848386/). 큰 점수 차의 비율은 [Opta Analyst](https://theanalyst.com/articles/premier-league-big-wins-2025-26)에 맞췄다. 총 이동 거리와 측면 선수의 질주는 아직 실제보다 조금 많다
- 공격 장면의 빈도: 찬스를 만드는 패스의 종류와 결정률은 [American Soccer Analysis](https://americansocceranalysis.com/home/2021/2/25/where-goals-come-from-the-five-progressive-passes), 컷백은 [Analytics FC](https://analyticsfc.co.uk/blog/2021/04/28/developing-new-metrics-cutbacks/), 역습과 스로인, 골킥에 걸리는 시간은 [Opta Analyst](https://theanalyst.com/articles/premier-league-2026-27-five-trends), 롱스로인과 세트피스 골, 높은 위치 탈취는 [Opta Analyst 2025-26](https://theanalyst.com/articles/premier-league-teams-still-more-direct-2025-26)을 기준으로 맞췄다. 컷백 횟수, 얼리 크로스, 리바운드, 골대, 자책골은 경기당 수치가 공개된 자료를 찾지 못해 추정했다
- 경기장 소리: [freesound](https://freesound.org)의 CC0 녹음을 잘라 썼다. 829455와 829456(itmightgetloud), 492984(ralphloop), 494362(Sandermotions), 612131(felix.blume). 휘슬은 만들어 낸 소리다
- 선수단: 영어 위키백과(CC BY-SA). 기록, 몸값: transfermarkt-datasets (2026년 7월 6일까지). 이번 시즌 기록과 키커 순번: 프리미어리그 공식 판타지 목록(2027-01-01에 받음). 사진: 프리미어리그 공식 프로필(548명 중 536명, 나머지는 transfermarkt나 위키백과). 사진과 구단 로고는 원본 서버에서 바로 불러온다.
- 전체 능력과 잠재력은 FM27 값을 기준으로 한다(`scripts/fm27.json` 514명, 나머지 34명은 추정). 공개 기사에 원래 수치가 나온 21명은 그대로, 나머지는 FM Blog의 100점 표기를 200점 척도로 환산해서 1~3점 다를 수 있다. FC 27 세부 능력은 기사에 실린 선수만 참고한다(`known.ts`의 `FC`, `FC_ONE`). EA 공식 사이트는 자동 수집을 금지해서 쓰지 않는다.
- 능력치, 특성, 성격, 감독 전술 수치는 추정값이다. 부상, 출전 정지, 겨울 이적은 반영하지 않는다.
- 베스트 11과 키커: 프리미어리그 공식 라인업 1~18라운드(180경기)와 판타지 프리미어리그의 부상 기록으로 정했다. 뛸 수 있었던 경기 중 선발로 나온 비율로 고르고(최근 경기에 무게), 부상과 징계로 빠진 경기는 세지 않는다. 그래서 지금 다친 선수도 들어간다. 순서는 감독의 기본 대형 자리 순서다. 감독 전술의 근거는 `managers.ts` 첫머리에 있다. 입스위치는 임시 감독이라 자료가 적다.
- 두 팀의 평균 능력 차이는 경기 안에서 62%만 남기고(`K.gap`), 경기 전체 수준은 기준점 쪽으로 옮긴다(`K.lift`). 그대로 두면 승격팀이 슛을 거의 하지 못한다. 화면에 보이는 능력치는 원래 값이다.
- 골문 잠그기는 앞설 때 쓰는 전술이라 처음부터 쓰면 불리하다.
- 비영리 팬 프로젝트다. 프리미어리그, 각 구단, 선수, Football Manager와 아무 관계가 없다. 구단명, 로고, 선수 이름과 사진의 권리는 각 권리자에게 있다. 저장소에는 사진과 로고 파일이 없고 주소만 적혀 있다.
