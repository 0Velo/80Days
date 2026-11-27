# 80일 챌린지

입대(2027-02-15 육군 51사단) 전 80일 — 자산·장부·할 일을 한 곳에서 보는 개인 웹앱(PWA).

https://0velo.github.io/80Days/

## 화면

- **홈** — 총 보유 자산(통장+적금), 누적 순수익과 목표 달성률, 오늘 할 일, 최근 기록
- **장부** — 80일 기록 리스트(기록된 날 / 전체), 각 날짜를 눌러 기록 시트에서 입력·수정
- **할 일** — 오늘의 투두 추가·완료·수정·삭제, 완료 개수 표시
- **설정** — 통장/적금 잔고, 목표 금액·목표 일수·시작일·입대일, 기록 자동 반영, JSON 백업·복원

## 계산

- 순수익 = 번 돈(배민·쿠팡이츠·히팅·기타) − 쓴 돈
- 통장 = 통장 기준 잔고 + (순수익 − 적금 이체), 적금 = 적금 기준 잔고 + 적금 이체
  (설정에서 "기록을 잔고에 반영"을 끄면 잔고는 직접 입력한 값만 씁니다)
- 목표 달성률 = 누적 순수익 ÷ 목표 금액

## 구성 (Vite + React + TypeScript)

```
src/               앱 소스 (Vite 루트)
  index.html       Vite 엔트리 템플릿
  main.tsx         마운트 + 서비스워커 등록
  App.tsx          상태·탭·기록 시트·토스트
  types.ts         데이터 스키마 타입
  storage.ts       localStorage 로드/저장·계산 (키 d80.ledger.v2 유지)
  format.ts        날짜·금액 포맷
  components/      HomeTab · LedgerTab · TodoTab · SettingsTab · EntrySheet · TabBar · TodoItem · MoneyInput
  index.css        기존 디자인 그대로
public/            manifest.json · sw.js · 아이콘 (빌드 시 dist 루트로 복사)
scripts/deploy.mjs 빌드 산출물(dist) → 저장소 루트 복사
test/logic.tsx     jsdom 렌더링으로 동작·데이터 보존 검증
index.html         ⚠️ 빌드 산출물 (직접 수정하지 않음)
assets/            ⚠️ 빌드 산출물
```

GitHub Pages 소스가 `main / (root)`(legacy)로 고정되어 있어서, **루트에 있는
`index.html`·`assets/`·`sw.js`·`manifest.json` 이 곧 배포본**입니다.
소스는 `src/`(index.html 템플릿 포함)에 있고 빌드가 루트로 복사합니다.

## 명령

```bash
npm install
npm run dev      # 개발 서버 (기본 base /80Days/)
npm run build    # 타입 체크 + dist 빌드
npm run deploy   # build 후 dist → 저장소 루트 복사 (커밋·푸시는 수동)
npm test         # jsdom 동작·데이터 보존 테스트
```

## 데이터

데이터는 브라우저 `localStorage`(`d80.ledger.v2`, 이전 `d80.ledger.v1` 자동 이전)에만 저장됩니다.
저장 키와 스키마는 정적 HTML 버전과 동일해서, 업데이트해도 기존 기록이 그대로 남습니다.
