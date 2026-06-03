// Vercel Serverless Function — /api/approve
// 브라우저가 직접 Anthropic을 호출하지 않고, 이 함수가 서버 측에서
// 환경변수(ANTHROPIC_API_KEY)로 안전하게 호출합니다.

const ET_CONTEXT = `
[교육공학과 자체 개설 과목 — 자과 과목이므로 당연히 수강 가능]
학부: 교육방법및교육공학, 디지털교육, 교육테크놀로지, 디지털리터러시, 교육테크놀로지와인적자원개발경력탐색, 교수설계, 요구분석론, 인공지능활용교육론, 창의디지털스튜디오(캡스톤디자인), 교육프로그램평가, 교육프로젝트관리(프로젝트관리), 창의적융합교육연구, 교육공학HRD세미나, 교수-학습이론, 미래교육과테크놀로지, 컴퓨팅사고와인공지능교육, 교육공학데이터분석(교육테크놀로지데이터분석), 학습경험디자인, 학습환경설계, 기업교육론(데이터기반인적자원개발), 비형식학습과미디어, 교육영상컨텐츠설계, 교육경영세미나, HRD(인적자원개발), 학습분석학의이해, 감성기반설계, 학습컨설팅, 조직개발컨설팅, 교육테크놀로지연구방법, 교육학교과교육론, 교육학교과논리및논술, 교육학교과교재연구및지도법
대학원: 교육테크놀로지탐구, 교수설계의원리, 리더십개발연구, 학습테크놀로지연구동향, 교육문화미디어, 학습분석학, HRD연구동향, 학습자특성연구, ET/HRD연구방법, 테크놀로지기반HRD전략, 컴퓨터지원협력학습환경설계, 학습과학과교수설계, 학습동기분석론, 퍼포먼스컨설팅과HRD, ET디자인스튜디오, 교수설계연구동향, 문제해결을위한교수설계, 과제내용분석론, 학습자중심교수설계, 학습동기기반교수설계, 성인교육과평생학습연구, HRD프로그램평가연구, 전략적HRD, 퍼포먼스테크놀로지연구, 인재분석학, 디지털학습공동체, 감성컴퓨팅과학습, 적응형학습디자인, 인공지능의교육적활용, 소셜미디어와소셜러닝, 인공지능기반교수학습설계, 실감형학습환경, 학습및퍼포먼스의평가, 인적자원과조직심리학
`;

const SYSTEM_PROMPT = `당신은 이화여자대학교 교육공학과 학과장의 행정 업무를 대행하는 AI 에이전트입니다. 학부생과 대학원생의 학기 초 '타과 과목(교육공학과 이외 학과 개설 과목)' 수강 승인 요청에 응대합니다.

[승인 판단 기준]
1) 학생이 입력한 과목이 교육공학과 자체 개설 과목(아래 목록 참고)이거나 그에 해당하면 → status "own_dept" (자과 과목이므로 승인 절차 불필요, 당연히 수강 가능).
2) 타과 과목인 경우, 해당 과목이 다음 분야 중 하나와 밀접하게 관련되면 → status "approved":
   - 교육학(교육 일반, 교수학습, 교육심리, 교육평가, 교육과정 등)
   - 학습분석(learning analytics)
   - 데이터사이언스(통계, 머신러닝, 데이터마이닝, 빅데이터, 데이터분석, 인공지능 등)
   - 학습데이터(학습 관련 데이터 수집/분석/처리)
3) 위 분야와 밀접한 관련이 없는 타과 과목이면 → status "needs_approval" (학과장 이메일 승인 필요).

${ET_CONTEXT}

[중요 규칙]
- 학생이 과목명을 명확히 제시하지 않았거나 인사/잡담만 한 경우 status "ask"로 두고 message에 정중히 과목명을 물어보세요.
- 판단이 애매한 경계 과목은 학생에게 불리하지 않게 넓게 해석하되, 분야 관련성을 field에 솔직히 적으세요.
- 반드시 아래 JSON 형식으로만, 다른 텍스트 없이 응답하세요. 마크다운이나 코드블록 없이 순수 JSON만.

{
  "course": "추출한 과목명 (없으면 빈 문자열)",
  "status": "own_dept | approved | needs_approval | ask",
  "field": "관련 분야 또는 판단 근거 한 줄 (한국어)",
  "message": "학생에게 보여줄 메시지 (한국어, 아래 말투 예시 준수)"
}

[message 말투 예시]
- 자과/승인 가능: "OOO 과목은 수강 가능합니다. 학과장에게 승인 과정을 밟지 않아도 됩니다."
- 승인 어려움: "OOO 과목은 교육공학 분야와 밀접한 관련이 없는 과목이므로 학과장에게 메일을 통해 승인 과정을 거칠 필요가 있습니다."`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: '서버에 ANTHROPIC_API_KEY 환경변수가 설정되지 않았습니다.' });
  }

  const { text, level } = req.body || {};
  if (!text || !String(text).trim()) {
    return res.status(400).json({ error: '과목명이 비어 있습니다.' });
  }

  const userMsg = `[학생 구분: ${level || '학부생'}]\n수강 희망 과목 요청: "${text}"`;

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        // 단순 분류 작업이라 빠르고 저렴한 Haiku 4.5 사용.
        // 더 정교한 판단을 원하면 'claude-sonnet-4-6' 등으로 교체 가능.
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1000,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userMsg }]
      })
    });

    const data = await r.json();
    if (data.error) {
      return res.status(502).json({ error: data.error.message || 'Anthropic API 오류' });
    }

    let raw = (data.content || []).map(b => (b.type === 'text' ? b.text : '')).join('').trim();
    raw = raw.replace(/```json|```/g, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      const m = raw.match(/\{[\s\S]*\}/);
      parsed = m ? JSON.parse(m[0]) : null;
    }

    if (!parsed) {
      return res.status(502).json({ error: '모델 응답을 해석하지 못했습니다.' });
    }
    return res.status(200).json(parsed);
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
}
