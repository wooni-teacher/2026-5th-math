# 반월 5학년 수학 허브 (2026-5th-math)

GitHub Pages로 배포하는 5학년 수학 수업 웹앱 허브입니다. Firebase는 국어 허브와 같은 `banwel-51` 프로젝트를 씁니다.

## 구성
```
index.html                 수학 허브 (1학기 / 2학기 탭)
assets/fb.js               Firebase 설정 (banwel-51)
assets/style.css           공통 디자인
s2/u6/index.html           2학기 6단원 평균과 가능성
s2/u6/question-check.html  활동 1 · 질문 감별사 (혼자, Firebase 안 씀)
s2/u6/survey.html          활동 2 · 실시간 조사 & 평균 맞히기 (Firebase)
```

## Firebase Realtime Database 규칙
수학 앱 데이터는 모두 `math5/` 아래에 저장됩니다. Firebase 콘솔 → Realtime Database → 규칙에서
기존 규칙은 그대로 두고 `"rules": { ... }` 안에 아래 한 덩어리를 추가하세요.

```json
"math5": {
  ".read": true,
  ".write": true
}
```

## 선생님 비밀번호
`126758` (survey.html의 `TEACHER_PW`에서 바꿀 수 있어요)
