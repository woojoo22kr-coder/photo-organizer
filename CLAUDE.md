# 사진정리함 — 프로젝트 안내 (Claude Code용)

PC 사진 폴더를 불러와 날짜별 타임라인·앨범·태그·메모·즐겨찾기·검색으로 정리하고,
원본은 그대로 둔 채 월별/날짜별/앨범별 폴더로 **복사**해 주는 Windows용 Electron 앱.
사용자: 한국어 사용자, Windows 11 x64. UI 문구는 모두 한국어.

## 실행 / 빌드
- `npm install` → `npm start` (개발 실행)
- `npm run dist` → `dist/PhotoOrganizer-<버전>-win-x64.zip` (설치 없는 exe, 압축 풀고 `사진정리함.exe` 실행)
- 코드 서명 없음 → 첫 실행 시 SmartScreen 경고(추가 정보 → 실행)는 정상.

## 파일 구조
| 파일 | 역할 |
|---|---|
| `main.js` | 메인 프로세스. 창 생성, 메뉴 제거, 단일 인스턴스, 파일 시스템 IPC 핸들러 |
| `preload.js` | `contextBridge`로 `window.po` API 노출 (contextIsolation on, nodeIntegration off) |
| `index.html` | 화면 전체 (HTML + CSS + 인라인 스크립트 한 파일). 프레임워크·빌드 도구 없음 |
| `icon.png` | 창 아이콘 + 화면 왼쪽 위 로고·favicon / `build/icon.ico` exe 아이콘 |
| `fonts/` | Pretendard woff2 (Regular·SemiBold·Bold) + 라이선스. package.json `files`에 포함 |

## 렌더러 ↔ 메인 API (`window.po`, preload.js)
- `pick(title, defaultPath)` → 폴더 선택 창, 경로 또는 null
- `thumb(path, size)` → Windows 셸 썸네일 JPEG(Uint8Array) 또는 null (실패 시 렌더러가 원본으로 대체)
- `fs.readdir / stat / readFile / readHead(path, n) / writeFile(path, utf8) / exists / mkdir(재귀) / copyFile(덮어쓰기 금지 COPYFILE_EXCL)`
- `shell.showItemInFolder / openPath / trash(휴지통으로)`
- 경로의 `~`는 main.js의 `exp()`에서 홈 폴더로 바뀜. 렌더러는 경로를 `/`로 이어 붙임(Windows에서도 동작).
- 새 기능에 Node 기능이 필요하면: main.js에 `h('이름', fn)` 추가 → preload.js에 노출 → index.html에서 `desk.xxx`로 호출.

## index.html 내부 구조 (스크립트는 `{ }` 블록 하나)
- 상태: `photos`(배열), `byId`(Map), `meta`, `st`({view, q, sel:Set, order, lb, list}), `mode`('sample'|'desk'|'web'), `root`({name, path})
- 사진 객체: `{id(상대경로), name, rel, size, date(ms), dsrc('촬영일'|'파일 이름 날짜'|'수정한 날짜'), src:{k:'path'|'file'|'blob', ...}, tp(썸네일 promise), tu(썸네일 URL)}`
- 중복 사진: 상단 '중복 사진 찾기'(`openTool('dup',scanDup)`). 크기가 같은 파일만 읽어 SHA-256(`hashOf`, `p.hash` 메모리 캐시) → 바이트까지 같은 사진끼리 묶음(`dupGroups()`). 묶음 첫 장이 '남길 사진'(`keepOrder`: 태그·즐겨찾기·메모·앨범 있는 것 → 얕은 폴더 → 경로순). 도구 화면 공통: `TOOLS`, `toolBack`, `closeTool()`, `toolUI()`
- 나란히 비교: 2장 선택 시 선택 막대 '나란히 비교' → `openCmp(ids)`. 두 칸이 같은 확대·이동(`CM`, `cmpApply()`), Esc 닫기, 0 원래 크기. 선명도 점수가 둘 다 있으면 높은 쪽에 '더 선명'
- 촬영 정보: 큰 보기 열 때 `exifInfo()`가 JPEG 앞 256KB에서 카메라·렌즈·노출·초점 거리·GPS를 읽어 `p.exif`에 캐시, `exifHtml()`로 '촬영 정보' 칸에 표시(해상도는 이미지 로드 후 `p.wh`)
- 날짜 우선순위: JPEG EXIF DateTimeOriginal(`exifDate`, 앞 256KB만 읽음) → 파일 이름 패턴(`nameDate`) → 수정 시각
- `meta` = `{v:1, fav:{id:1}, tags:{id:[...]}, memo:{id:'...'}, albums:{이름:[id...]}, sim:{id:[선명도, 8x8 장면 지문 base64]} (선명도 -1 = 못 읽음)}`
  - `mode==='desk'`: 사진 폴더 안 `.photo-organizer.json`에 저장(400ms 디바운스, `touch()` → `saveMeta()`)
  - 키(`id`)는 불러온 폴더 기준 상대 경로 → 파일을 옮기거나 이름을 바꾸면 태그가 끊김
  - **저장 형식을 바꿀 땐 기존 파일이 그대로 읽히도록 `fixMeta()`에서 변환**할 것
- 주요 함수: `loadDesk(경로)` 폴더 재귀 스캔(숨김 폴더·`정리됨` 폴더 제외, 깊이 8), `filtered()` 보기/검색 필터, `render()` 월→일 그룹 격자, `openLb(i)` 큰 보기, `runOrg()` 폴더로 복사
- 흐린 사진: '흐린 사진' 보기에 들어가면 `scanBlur()`가 `meta.sim` 없는 사진만 `analyze()`(1000px Sobel 상위 0.5% 평균 + 8x8 지문). `blurGroups()`: 30초 안 연속 촬영 + 지문 차이 ≤14면 한 묶음, 묶음 최고 선명도보다 `BL.gap`%(기본 20, localStorage `po-blurGap`) 이상 낮으면 덜 선명. 화면은 `renderBlur()`. 큰 보기 초점 표시(P)와 `gradMap()` 공유
- 썸네일: IntersectionObserver로 보이는 것만 동시 4개씩(`pump()`)
- 처음 실행 시 캔버스로 그린 예시 사진 16장(`samples()`)을 보여 주고, 폴더를 열면 교체
- `mode==='web'` 분기(브라우저 `<input webkitdirectory>`, localStorage)는 웹 버전 호환용으로 남아 있음

## 규칙
- 원본 사진은 절대 수정·이동하지 않는다. 정리는 복사만, 이미 같은 이름+크기면 건너뜀.
- 삭제는 **Windows 휴지통으로 보내기만**(main.js `trash` → `shell.trashItem`, 사진 확장자 파일만). 영구 삭제 기능은 만들지 않는다. 버튼을 4초 안에 한 번 더 눌러야 실행(`trashArm()`), 흐린 사진 찾기에서 묶음의 가장 선명한 사진이 선택에 들어 있으면 막지 않고 확인 문구에 '가장 선명한 사진 N장 포함'으로 알림(사용자가 묶음째 지우는 걸 원함). 삭제는 `stageTrash()`로 화면에서 먼저 숨기고 3초 뒤 `commitTrash()`가 실제로 휴지통에 보냄. 그 사이 알림의 '되돌리기'나 Ctrl+Z면 `undoTrash()`로 복귀(3초 안에 앱을 닫으면 파일은 그대로). 실제로 보낸 뒤 fav·tags·memo·albums·sim 기록을 `forgetMeta()`로 정리
- 파일 이름·태그·메모 등 사용자 문자열은 HTML에 넣을 때 반드시 `esc()` 사용.
- 삭제가 필요한 기능은 페이지 안에서 한 번 더 확인(예: 앨범 삭제 2단 클릭). `confirm()` 대신 화면 안 UI.
- 오프라인 동작 유지: 외부 CDN·폰트 금지(CSP가 'self'만 허용). 글꼴은 `fonts/`에 넣은 Pretendard(400·600·700, OFL), 없으면 맑은 고딕으로 대체.
- 라이트/다크 모두 `light-dark()` CSS 변수로 대응.

## 알려진 한계 / 아이디어
- HEIC(아이폰) 미지원, 동영상 미지원, 되돌리기(undo)는 휴지통 보내기 직후 3초만 있음(태그·앨범 변경은 되돌리기 없음)
- 정리 기능은 복사만 지원(이동 없음), 중복 찾기는 바이트까지 같은 파일만(크기 줄인 사본은 못 찾음)
- 자동 테스트 없음: 기능을 바꾸면 `npm start`로 직접 확인
