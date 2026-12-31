// 신고 서버를 로컬에서 실행하되, 밖으로 나가는 요청은 모두 가짜 응답으로 바꾼다
import worker from '../../../server/src/index';

globalThis.fetch = async () => new Response('{}', { status: 201 });

export default worker;
