# 포춘시바 — Vercel 배포

빌드가 필요 없는 정적 사이트예요. 이 폴더 그대로 올리면 됩니다.

## 방법 1. 터미널 한 줄 (가장 빠름)
```bash
cd fortune-shiba
npx vercel --prod
```
처음이면 브라우저가 열리며 Vercel 로그인 → 질문에는 모두 Enter(기본값)로 진행 → 마지막에 `https://….vercel.app` 주소가 나와요.

## 방법 2. GitHub 연결 (자동 재배포)
1. 이 폴더를 GitHub 저장소로 올리기
2. vercel.com → Add New → Project → 저장소 선택 → Framework Preset: **Other**, Build Command 비움 → Deploy
3. 이후 push할 때마다 자동 배포

## 메모
- 사용자 데이터(쿠키, 프로필, 도감)는 브라우저 localStorage에 저장돼요. 계정·결제를 붙이려면 서버가 필요해요.
- 목소리는 브라우저 내장 음성이에요(Edge에서 가장 자연스러움). Google Cloud TTS를 붙이려면 `/api/tts` 서버리스 함수를 추가하세요.
