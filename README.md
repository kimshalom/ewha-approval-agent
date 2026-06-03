# 이화여대 교육공학과 수강 승인 에이전트 — Vercel 배포 가이드

학과장 수강 승인 업무를 대행하는 웹 에이전트입니다.
API 키는 서버리스 함수(`/api/approve`)에서만 사용되며, 브라우저에 노출되지 않습니다.

## 폴더 구조
```
ewha-approval-agent/
├── index.html          # 프론트엔드 (UI)
├── api/
│   └── approve.js      # 서버리스 함수 (Anthropic API 호출, 키 보관)
├── package.json
└── README.md
```

## 사전 준비: Anthropic API 키 발급
1. https://console.anthropic.com 접속 → 로그인
2. 좌측 메뉴 **API Keys** → **Create Key**
3. 생성된 키(`sk-ant-...`)를 복사해 둡니다. (이 키는 절대 코드/깃허브에 올리지 마세요)

---

## 방법 A — Vercel CLI (가장 빠름)

```bash
# 1. Vercel CLI 설치
npm i -g vercel

# 2. 프로젝트 폴더로 이동
cd ewha-approval-agent

# 3. 배포 시작 (브라우저로 로그인 → 프롬프트는 기본값 Enter)
vercel

# 4. API 키를 환경변수로 등록
vercel env add ANTHROPIC_API_KEY
#   → 값에 sk-ant-... 붙여넣기
#   → 적용 환경은 Production, Preview, Development 모두 선택(스페이스로 토글)

# 5. 운영 배포
vercel --prod
```

배포가 끝나면 `https://<프로젝트이름>.vercel.app` 주소가 출력됩니다.

---

## 방법 B — GitHub + Vercel 대시보드 (코드 관리 편함)

1. 이 폴더를 GitHub 저장소에 푸시합니다.
   ```bash
   cd ewha-approval-agent
   git init && git add . && git commit -m "init"
   git branch -M main
   git remote add origin https://github.com/<본인계정>/ewha-approval-agent.git
   git push -u origin main
   ```
2. https://vercel.com 접속 → **Add New → Project** → 해당 저장소 **Import**
3. 설정 화면에서 **Environment Variables** 섹션에 추가:
   - Name: `ANTHROPIC_API_KEY`
   - Value: `sk-ant-...`
4. **Deploy** 클릭
5. (키를 나중에 추가했다면) **Deployments → 최신 배포 → Redeploy** 로 재배포

---

## 동작 확인
배포된 주소에 접속 → 학부생/대학원생 선택 → 과목명 입력
- "통계학과 데이터마이닝" → **수강 가능** (데이터사이언스 관련)
- "심리학과 교육심리학" → **수강 가능** (교육학 관련)
- "성악과 합창" → **메일 승인 필요**

## 모델 변경
`api/approve.js`의 `model` 값을 바꾸면 됩니다.
- 기본: `claude-haiku-4-5-20251001` (빠르고 저렴, 분류에 적합)
- 더 정교하게: `claude-sonnet-4-6`

## 비용 주의
요청마다 Anthropic API가 호출되어 토큰 사용량만큼 과금됩니다.
공개 배포 시 외부인이 무제한 호출할 수 있으므로, 학내 인증(예: Vercel 비밀번호 보호,
간단한 접근 코드, 또는 교내 SSO 연동)을 추가하는 것을 권장합니다.
