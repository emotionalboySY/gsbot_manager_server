# CLAUDE.md

이 파일은 Claude Code(claude.ai/code)가 이 저장소에서 작업할 때 참고하는 가이드 문서입니다.

## 프로젝트 개요

메이플스토리 게임 봇(gsbot)의 백엔드 서버. 카카오톡 챗봇과 모바일 앱에서 사용하는 REST API를 제공한다.
Nexon OpenAPI를 통해 캐릭터 정보, 랭킹, 보스 데이터 등을 조회하고, Firebase Cloud Messaging(FCM)으로 푸시 알림을 전송한다.

## 실행 명령어

```bash
# 프로덕션 서버 실행 (PM2)
pm2 start ecosystem.config.js --only gsbot_server

# 테스트 서버 실행 (PM2)
pm2 start ecosystem.config.js --only gsbot_server_test

# 직접 실행
node index.js          # 프로덕션
node index_test.js     # 테스트

# 의존성 설치
npm install

# 강렬한 힘의 결정 가격 갱신 — 패치노트 표를 tools/update_crystal_prices.js 에 붙이고 돌린다
node tools/update_crystal_prices.js            # 미리보기
node tools/update_crystal_prices.js --apply    # 오늘(KST) 기준 적용
```

별도의 빌드, 린트, 테스트 프레임워크는 설정되어 있지 않다.

## 아키텍처

### 진입점

- `index.js` — 프로덕션 서버. Express 앱 초기화, MongoDB 연결, 라우터 마운트, 경험치 테이블 등 인라인 데이터를 포함하는 거대한 단일 파일(~3500줄). 많은 API 엔드포인트가 이 파일에 직접 정의되어 있다.
- `index_test.js` — 테스트용 서버. index.js와 유사한 구조.

### 라우터 (`routes/`)

`routes/index.js`에서 모든 하위 라우터를 `/api` 경로 하에 통합한다.

| 라우터 파일 | 경로 | 기능 |
|---|---|---|
| `history.js` | `/api/history` | 경험치/레벨 히스토리 (이진 탐색으로 레벨업 날짜 탐색) |
| `ranking.js` | `/api/ranking` | 캐릭터/길드 랭킹 조회 |
| `boss.js` | `/api/boss` | 보스 데이터 CRUD |
| `main_character.js` | `/api/main_character` | 본캐 지정/조회 |
| `fcm.js` | `/api/fcm` | FCM 토큰 관리 및 알림 전송 |
| `interval_message.js` | `/api/intervalMessage` | 예약 알림 CRUD (정확한 시간/요일/매일) |
| `enforcements.js` | `/api/enforcements` | 스타포스/슈페리얼 시뮬레이션 |
| `probability.js` | `/api/probability` | 로얄스타일/원더베리 시뮬레이션 |
| `home_page_scrapping.js` | `/api/homepage` | 이벤트/공지/캐시샵/업데이트 조회 |
| `extra.js` | `/api/extra` | 도움말 |

### DB 구조 (2026-12-02)

메이플링 DB(운영 `maple_ing`)가 메인이고, 봇은 그 위에서 봇 전용 데이터만 봇 DB(`MONGO_URI` 의 DB, 운영 `gsbot_db`)에 둔다. 같은 mongod 라 연결은 하나이고 공용 모델만 `models/main_db.js` 의 `useDb` 로 메인 DB 를 본다.

- 메인 DB: `bosses`, `character_level_histories` — 사이트와 같이 쓰는 게임 · 캐릭터 데이터
- 봇 DB: 톡 본캐 · 보스 메시지 템플릿 · 정기 메시지 · 건의 · FCM 토큰 — 카톡 봇 전용

새 모델을 만들 때 사이트도 쓸 데이터면 `main_db` 에, 봇에서만 쓰면 기본 연결(`mongoose.model`)에 둔다.

### 모델 (`models/`) — Mongoose 스키마

- `boss.js` — 보스 정보 (난이도별 페이즈, 보상, 특수 아이템 등 중첩 스키마). 메인 DB
- `main_character.js` — 본캐 지정 (chatRoomName + talkProfileName → characterName)
- `character_history.js` — 레벨 히스토리 캐시. 메인 DB `character_level_histories`
- `daily_message.js`, `weekly_message.js`, `exact_time_message.js` — 예약 알림
- `fcm_token.js` — FCM 디바이스 토큰

### 서비스 (`services/`)

- `identification.js` — Nexon OpenAPI ocid/oguild_id 조회 (`getOcid`, `getOGuildId`)
- `guild_ranking.js` — 길드 멤버 랭킹. 길드원별 조회를 초당 300건 안에서 동시에 돌리고 10분간 저장한다 (`node tools/check_guild_ranking.js` 로 확인)
- `fcm_service.js` — Firebase Admin SDK 기반 푸시 알림 전송 (단일/다중/토픽)

### 유틸리티 (`utils/`)

- `time.js` — 날짜 포맷팅 함수 (API용, 한국어 표시용)
- `json.js` — 표준 응답 JSON 생성. 모든 API 응답은 `{ success, result(URI 인코딩), resultRaw }` 형태
- `main_character.js` — 본캐 조회/지정 DB 로직
- `index.js` — sleep 유틸리티

## 핵심 규칙

### 응답 형식
모든 API 응답은 `utils/json.js`의 헬퍼를 사용한다. `result` 필드는 `encodeURIComponent()`로 인코딩되고, `resultRaw`에 원본 문자열이 들어간다.

### 타임존
서버 타임존은 `Asia/Seoul`로 고정. `process.env.TZ='Asia/Seoul'`과 `moment.tz.setDefault("Asia/Seoul")`이 설정되어 있다.

### 외부 API
- Nexon OpenAPI: `https://open.api.nexon.com/maplestory/v1` — 모든 요청에 `x-nxopen-api-key` 헤더 필요 (환경변수 `API_KEY`)
- Nexon API 데이터는 매일 0시~2시 사이에 갱신되므로, 해당 시간대의 전일 데이터 조회가 불가능할 수 있다
- API 서비스 시작일: 2023-12-21
- 넥슨 OpenAPI 를 부르는 코드를 만들거나 고치기 전에 공식 AI 에이전트 가이드를 읽는다:
  https://openapi.nexon.com/ko/guide/ai-agent.md — 에러 코드별 재시도 여부, `date` 규칙
  (date 가 선택인 API 에 오늘·미래 날짜를 넣으면 400), 식별자(ocid) 비밀 취급, 출처 표기
  (`Data based on NEXON Open API`), 저장 데이터 30일 갱신 의무, 호출 허용량
- 가이드와 다른 실측은 코드 주석에 남긴다. 예: 갓 생성된 캐릭터는 지난 날짜 조회가 200·null 이
  아니라 400 OPENAPI00004 로 온다(2026-12-18, `routes/history.js`)

### 환경변수
`.env`에서 관리. 코드가 실제로 읽는 값은 `MONGO_URI`, `MAIN_DB_NAME`(메인 DB 이름, 기본 `maple_ing`), `API_KEY`, `PORT`, `BOT_API_TOKEN`, `BOT_AUTH_MODE` 다
(`DISCORD_TOKEN`·`DB_HOST` 같은 키는 예전 템플릿의 잔재로 아무 데서도 안 쓴다).

### 인증
`utils/bot_auth.js`. 쓰기 전부와 `/api/fcm`·`/api/administrator`·`/api/intervalMessage` 조회는
`X-Bot-Token` 헤더가 있어야 한다. 나머지 GET 은 연다. 봇의 일반 명령이 쓰는 `Http.request` 는
헤더를 실을 수 없다. 새 라우터의 조회에 토큰이 필요하면 `routes/index.js` 마운트에 `requireToken` 을 건다.

```bash
node tools/check_bot_auth.js   # 실제 라우터로 토큰 검사 확인
```

### 로컬 개발
```bash
brew services start mongodb-community    # 로컬 MongoDB
cp .env.example .env                     # MONGO_URI·API_KEY 채우기
npm install && npm run seed              # 보스 데이터 적재 (운영 공개 API → 로컬 Mongo)
npm start                                # 기본 3000, PORT 로 변경 가능
```

보스 데이터의 원본은 운영 Mongo 이고 메이플링 백오피스가 고친다. 저장소에 보스 표를
두지 않는다. `npm run seed`(`tools/seed_local_bosses.js`)는 운영 공개 API
`https://maple-api.emotionbsy.com/boss` 를 받아 `models/boss.js` 모양으로 바꿔 로컬 메인 DB
(`MAIN_DB_NAME`, 기본 `maple_ing` — 메이플링 로컬 DB 와 같은 곳)의 `bosses` 에 넣는다. `MONGO_URI` 호스트가 localhost·127.0.0.1·::1 이 아니면 거부하고,
`bosses` 가 비어 있지 않으면 `npm run seed -- --replace` 여야 지우고 다시 넣는다.
`npm run seed -- --dry-run` 은 DB 에 붙지 않고 받은 목록만 보여 준다.

`MONGO_URI` 가 없으면 서버는 뜨지만 DB 의존 기능이 전부 실패한다
(`/본캐` · `/건의` · `/레벨히스토리` · `/보스`). 운영과 다른 DB 이름
(`gsbot_dev`)을 써서 실수로 운영 데이터를 건드리지 않게 한다.

`routes/fcm.js` 가 `firebase-service-account.json` 을 요구해서, 그 파일이 없으면
서버가 뜨지 않는다. FCM 을 건드리지 않는 작업이면 `node -r` 로 그 경로만
가짜 파일로 돌려막고 띄우는 것이 간단하다.

### 프로세스 관리
PM2로 운영. `ecosystem.config.js`에서 프로덕션/테스트 두 인스턴스를 정의하며, `models/`, `routes/`, `utils/`, `services/` 폴더를 watch 대상으로 설정.
