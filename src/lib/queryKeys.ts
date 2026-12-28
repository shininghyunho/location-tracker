// 위치·체류 기록에서 읽어 온 데이터의 공통 키. 이 키로 시작하는 조회는
// invalidateQueries({ queryKey: [TIMELINE] }) 한 번으로 모두 다시 읽는다
export const TIMELINE = 'timeline';
