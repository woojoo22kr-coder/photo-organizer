# 사진정리함

PC의 사진 폴더를 날짜별 타임라인, 앨범, 태그·메모, 즐겨찾기, 검색으로 정리하는 Windows 프로그램 (Electron).
인터넷 없이 동작하고, 원본 사진은 수정·이동하지 않습니다.

## 주요 기능
- 날짜별 타임라인, 앨범, 태그, 메모, 즐겨찾기, 검색
- 폴더로 정리: 월별·날짜별·앨범별 폴더로 **복사**
- 큰 보기: 확대/이동, 촬영 정보(카메라·렌즈·노출·GPS), 초점 표시(포커스 피킹, P 키)
- 흐린 사진 찾기: 비슷한 사진끼리 묶어 덜 선명한 사진 표시
- 중복 사진 찾기: 파일 내용이 똑같은 사진 묶기
- 나란히 비교: 두 장을 함께 확대해 비교
- 휴지통으로 보내기 (Windows 휴지통, 3초 되돌리기)

## 실행 / 빌드
```bash
npm install      # 처음 한 번
npm start        # 개발용 실행
npm run dist     # dist/ 에 설치 없는 zip(exe 포함) 생성
```

릴리스의 zip을 풀고 `사진정리함.exe`를 실행하면 됩니다. 코드 서명이 없어 처음 실행 때 SmartScreen 경고가 나오면 "추가 정보 → 실행"을 누르세요.

글꼴: [Pretendard](https://github.com/orioncactus/pretendard) (SIL Open Font License, `fonts/Pretendard-LICENSE.txt`)

자세한 구조와 개발 규칙은 CLAUDE.md 참고.
