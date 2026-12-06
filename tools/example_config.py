# 예시 설정: DP1 화학 2학기 기말 자료를 만들 때 쓴 설정입니다(BASE_DIR의 노트·그림은 저장소에 없음).
BASE_DIR = '/home/claude/chem'

META = {
    'id': 'chem-dp1-s2-final',
    'title': 'DP1 화학 · 2학기 기말',
    'subtitle': '교재 98~164쪽 · 평형 / 산·염기 / 전기화학 / 유기 반응',
    'examDate': '2026-12-08',
    'tagNames': {
        'obj': '객관형',
        'sa1': '서답 1', 'sa2': '서답 2', 'sa3': '서답 3', 'sa4': '서답 4', 'sa5': '서답 5',
    },
    'scope': {
        'note': '선생님 목록 기준. 객관형은 수능형 5지선다, 서답형은 단답 5 + 서술 5 (Paper 2 형식과 수능형 자료 혼합).',
        'objective': [
            {'t': '동적 평형', 'refs': ['u1s1']},
            {'t': '평형상수: 정·역반응, 계수를 바꿀 때 K의 변화', 'refs': ['u1s3']},
            {'t': '평형 이동 (르샤틀리에)', 'refs': ['u1s6']},
            {'t': '이온화도 변화 (농도 변화)', 'refs': ['u2s2', 'u2s3']},
            {'t': '산의 세기 비교', 'refs': ['u2s2']},
            {'t': '중화점의 특징 + 지시약 (약산·약염기 적정 포함)', 'refs': ['u2s5', 'u2s6', 'u2s7']},
            {'t': '헨더슨-하셀바흐 식 → 완충용액', 'refs': ['u2s8']},
            {'t': '표준 전지 전위 = 표준 환원 전위 + 산화 전위', 'refs': ['u3s4']},
            {'t': '수용액의 전기분해: 생성 물질 + 반응식, 물의 전기분해', 'refs': ['u3s6', 'u3s7']},
            {'t': '1 F = 96500 C로 몰 계산', 'refs': ['u3s8']},
            {'t': 'IHD (구조식에서 계산)', 'refs': ['u4s3']},
            {'t': '마르코프니코프 규칙 (위치)', 'refs': ['u4s5']},
            {'t': 'SN2 조건: 이탈기와 친핵체', 'refs': ['u4s6', 'u4s7']},
            {'t': '카복실산·알데하이드·케톤·알코올의 환원 시약', 'refs': ['u4s10', 'u4s11', 'u4s13']},
        ],
        'written': [
            {'n': 1, 'short': '평형 상태의 몰농도 계산', 'long': '그 반응 조건을 택한 이유 설명', 'refs': ['u1s4', 'u1s7', 'u1s13']},
            {'n': 2, 'short': 'Ka (산 해리 상수)', 'long': '공통 이온 효과로 이온화 상수는 어떻게 변하는가', 'refs': ['u2s3', 'u2s11']},
            {'n': 3, 'short': 'Ksp (용해도곱 상수)', 'long': 'Qsp로 침전 생성 판정', 'refs': ['u2s9', 'u2s11']},
            {'n': 4, 'short': '표준 전지 전위 계산', 'long': '네른스트 식으로 계산', 'refs': ['u3s4', 'u3s9']},
            {'n': 5, 'short': '벤젠의 특성: 결합 길이, π결합 비편재화', 'long': '안정성과 반응(첨가 대신 치환)의 이유 서술', 'refs': ['u4s9']},
        ],
    },
}

UNITS = [
    {'id': 'u1', 'short': '1단원', 'title': '화학 평형 · 상평형 · 용해 평형', 'md': 'u1_pdf.md',
     'tags': {1: ['obj'], 3: ['obj'], 4: ['sa1'], 5: ['sa1'], 6: ['obj'], 7: ['sa1'], 13: ['sa1']}},
    {'id': 'u2', 'short': '2단원', 'title': '산과 염기의 평형', 'md': 'u2_pdf.md',
     'tags': {2: ['obj'], 3: ['obj', 'sa2'], 5: ['obj'], 6: ['obj'], 7: ['obj'], 8: ['obj'], 9: ['sa3'], 11: ['sa2', 'sa3']}},
    {'id': 'u3', 'short': '3단원', 'title': '전기화학', 'md': 'u3_pdf.md',
     'tags': {4: ['obj', 'sa4'], 6: ['obj'], 7: ['obj'], 8: ['obj'], 9: ['sa4'], 11: ['sa4']}},
    {'id': 'u4', 'short': '4단원', 'title': '유기 반응 메커니즘', 'md': 'u4_pdf.md',
     'tags': {3: ['obj'], 5: ['obj'], 6: ['obj'], 7: ['obj'], 9: ['sa5'], 10: ['obj'], 11: ['obj'], 13: ['obj']}},
]

FIGDIRS = {'u1': 'fig', 'u2': 'fig2', 'u3': 'fig3', 'u4': 'fig4', 'new': 'newfig'}

PROBLEMS_FILES = ['problems/obj_u1.json', 'problems/obj_u2.json', 'problems/obj_u3.json', 'problems/obj_u4.json',
                  'problems/sa.json', 'problems/ex_u1.json', 'problems/ex_u2.json', 'problems/ex_u3.json', 'problems/ex_u4.json']
