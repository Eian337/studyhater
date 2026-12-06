# studyhater

시험 대비용 학습 앱입니다. **앱(이 저장소)** 과 **자료(pack)** 를 나눠, 자료 파일만 추가하면 어떤 과목에도 같은 양식으로 씁니다(Anki의 앱/덱 구조).

- **개념 아카이브**: 단원 → 절 목록에서 필요한 것만 펼쳐 보기. 검색, ★필수·객관형·서답형 필터, 북마크, 읽음 표시, 빈칸(굵은 글씨) 가리기
- **문제풀이**: 객관형(수능형 5지선다, ㄱㄴㄷ 보기별 ○/× 해설), 서답형 세트(단답 → 서술, 모범답안 공개 후 자가채점), 풀이형(교재 예제), 틀린 문제만 다시 풀기, 문제별 필기 캔버스
- **오프라인**: 앱은 서비스 워커로, 자료는 IndexedDB로 기기에 저장되어 한 번 받은 뒤에는 인터넷 없이 열립니다.
- **동기화**: 로그인하면 자료와 풀이 기록(읽음·북마크·채점)이 계정에 저장되어 크롬북·아이패드·휴대폰에서 이어집니다. 필기는 기기별로 저장됩니다.

주소: `https://eian337.github.io/studyhater/` (Settings → Pages에서 `main` 브랜치, `/ (root)`를 켜야 열립니다)

## 쓰는 법

1. 앱을 열고 Planerr와 같은 이메일 계정으로 로그인합니다(로그인 없이도 이 기기에서만 쓸 수 있음).
2. **자료 추가**에서 자료 파일(`.json`)을 고르면 이 기기에 저장되고, 로그인 상태면 계정에도 올라갑니다.
3. 다른 기기에서는 로그인하면 자료함에 "클라우드"로 보이고, **받아서 열기**를 누르면 그 기기에도 저장됩니다.
4. 아이패드에서는 Safari 공유 → **홈 화면에 추가**로 설치해 쓰세요(Safari는 홈 화면에 없는 사이트의 저장 데이터를 오래 안 쓰면 지울 수 있음).

## Planerr와의 관계

같은 Firebase 프로젝트(`planerr-69a5a`)를 쓰지만 서로 영향을 주지 않도록 분리했습니다.

| 항목 | Planerr | studyhater |
| --- | --- | --- |
| Firestore 컬렉션 | `users/{uid}/days, projects, weeks, meta, curricula` | `users/{uid}/studyPacks, studyProgress` |
| Firebase 앱 이름(로그인 상태·캐시) | 기본(`[DEFAULT]`) | `studyhater` |
| 서비스 워커 캐시 | `study-planner-*` | `studyhater-*` (이것만 정리) |
| 기기 저장소 | `planner.*` 등 | IndexedDB `studyhater`, localStorage `sh:*` |

보안 규칙(`users/{uid}/...`는 본인만)이 이미 새 컬렉션을 포함하므로 Firebase 콘솔에서 바꿀 것은 없습니다.

## 자료(pack) 형식

```json
{
  "format": "studyhater-pack", "v": 1,
  "meta": { "id": "chem-dp1-s2-final", "title": "…", "subtitle": "…", "examDate": "2026-12-08",
            "tagNames": { "obj": "객관형", "sa1": "서답 1" },
            "scope": { "note": "…", "objective": [{ "t": "…", "refs": ["u1s1"] }],
                       "written": [{ "n": 1, "short": "…", "long": "…", "refs": ["u1s4"] }] } },
  "units": [{ "id": "u1", "short": "1단원", "title": "…",
              "sections": [{ "id": "u1s1", "n": 1, "title": "…", "star": true, "tags": ["obj"],
                             "subs": [{ "id": "u1s1-1", "title": "…" }], "html": "<p>…</p>",
                             "idx": [{ "h": "u1s1-1", "t": "검색용 텍스트" }] }] }],
  "problems": [
    { "id": "u1-o01", "unit": "u1", "sec": "u1s1", "secs": [], "type": "mc", "tags": ["obj"], "src": "변형",
      "title": "…", "stem": "<p>…</p>", "box": [{ "l": "ㄱ", "t": "…", "ok": true, "why": "…" }],
      "choices": ["ㄱ", "ㄷ", "ㄱ, ㄴ", "ㄴ, ㄷ", "ㄱ, ㄴ, ㄷ"], "ans": 2, "sol": "<p>…</p>", "figs": [] },
    { "id": "sa1-1", "type": "set", "parts": [{ "label": "단답", "pts": 3, "q": "…", "a": "모범답안", "sol": "해설" }] },
    { "id": "u1-x01", "type": "ex", "stem": "…", "a": "풀이" }
  ],
  "figs": { "u4/k01_rad_stab": { "src": "data:image/webp;base64,…", "w": 640, "h": 300 } }
}
```

- 본문·문제의 그림은 `<img data-fig="키">`로 쓰고 실제 그림은 `figs`에 넣습니다.
- `id`는 영문·숫자·`-`·`_`만 씁니다. 같은 `meta.id`로 다시 추가하면 새 판으로 바뀌고 풀이 기록은 유지됩니다.
- `tools/build_pack.py`가 단원 노트(markdown, pandoc으로 수식을 MathML로 변환)와 문제 JSON에서 자료 파일을 만듭니다. 설정 예시는 `tools/example_config.py`.
- **교재 스캔이 들어간 자료 파일은 이 저장소(공개)에 올리지 마세요.** 앱의 자료 추가로 본인 계정에만 올립니다.
