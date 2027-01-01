export const TECH = ['corners', 'crossing', 'dribbling', 'finishing', 'firstTouch', 'freeKicks', 'heading', 'longShots', 'longThrows', 'marking', 'passing', 'penalties', 'tackling', 'technique'] as const;
export const MENTAL = ['aggression', 'anticipation', 'bravery', 'composure', 'concentration', 'decisions', 'determination', 'flair', 'leadership', 'offTheBall', 'positioning', 'teamwork', 'vision', 'workRate'] as const;
export const PHYS = ['acceleration', 'agility', 'balance', 'jumping', 'naturalFitness', 'pace', 'stamina', 'strength'] as const;
export const GKS = ['aerial', 'command', 'handling', 'kicking', 'oneOnOnes', 'reflexes', 'rushing', 'throwing'] as const;
export type Attr = (typeof TECH)[number] | (typeof MENTAL)[number] | (typeof PHYS)[number] | (typeof GKS)[number];
export type Attrs = Record<Attr, number>;
export const KO: Record<Attr, string> = {
  corners: '코너킥', crossing: '크로스', dribbling: '드리블', finishing: '결정력', firstTouch: '퍼스트 터치', freeKicks: '프리킥', heading: '헤더', longShots: '중거리 슛', longThrows: '롱스로인', marking: '일대일 마크', passing: '패스', penalties: '페널티킥', tackling: '태클', technique: '개인기',
  aggression: '적극성', anticipation: '예측력', bravery: '용감성', composure: '침착성', concentration: '집중력', decisions: '판단력', determination: '승부욕', flair: '천재성', leadership: '리더십', offTheBall: '오프 더 볼', positioning: '수비 위치', teamwork: '팀워크', vision: '시야', workRate: '활동량',
  acceleration: '순간 속도', agility: '민첩성', balance: '균형 감각', jumping: '점프', naturalFitness: '타고난 체력', pace: '주력', stamina: '지구력', strength: '몸싸움',
  aerial: '공중 장악', command: '수비 지휘', handling: '핸들링', kicking: '킥', oneOnOnes: '일대일 방어', reflexes: '반사 신경', rushing: '돌진 성향', throwing: '던지기',
};
