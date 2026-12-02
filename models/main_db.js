/**
 * 메이플링 메인 DB.
 *
 * 2026-12-02 구조 정리: 메이플링 DB(운영 maple_ing)가 메인이고, 이 봇은 그 위에서
 * 봇에서만 쓰는 데이터를 봇 DB(MONGO_URI 의 DB, 운영 gsbot_db)에 따로 둔다.
 *
 *   메인 DB  사이트와 같이 쓰는 게임 · 캐릭터 데이터 — 보스(bosses), 레벨 기록
 *            (character_level_histories). 메이플링이 날짜별 레벨 · 경험치 스냅샷 등을 쌓는 곳
 *   봇 DB    카톡 봇에서만 — 톡 본캐, 보스 메시지 템플릿, 정기 메시지, 건의, 알림 기기
 *
 * 같은 mongod 라 연결(풀)은 MONGO_URI 하나를 쓰고 DB 만 바꾼다(useDb). 이름은
 * MAIN_DB_NAME 으로 바꿀 수 있고 기본은 maple_ing — 로컬도 메이플링 로컬 DB 와 같은 이름이다.
 */
const mongoose = require('mongoose');

const MAIN_DB_NAME = process.env.MAIN_DB_NAME || 'maple_ing';

module.exports = mongoose.connection.useDb(MAIN_DB_NAME, { useCache: true });
