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
            {'t': '평형상수: 역반응의 K (계수를 바꿀 때 포함)', 'refs': ['u1s3']},
            {'t': '평형 이동 (르샤틀리에)', 'refs': ['u1s6']},
            {'t': '농도 변화에 따른 이온화도 변화', 'refs': ['u2s2', 'u2s3']},
            {'t': '산의 세기 비교', 'refs': ['u2s2']},
            {'t': '당량점의 특징과 지시약 (약산·약염기 적정)', 'refs': ['u2s5', 'u2s6', 'u2s7']},
            {'t': '완충용액의 pH 계산 (헨더슨-하셀바흐 식)', 'refs': ['u2s8']},
            {'t': '표준 전지 전위 계산', 'refs': ['u3s4']},
            {'t': '전기분해: 각 전극의 생성 물질', 'refs': ['u3s6', 'u3s7']},
            {'t': '전기분해 양적 관계 (1 F = 96500 C/mol)', 'refs': ['u3s8']},
            {'t': 'IHD (불포화도)', 'refs': ['u4s3']},
            {'t': '마르코프니코프 규칙의 이유 (탄소양이온 안정성)', 'refs': ['u4s5']},
            {'t': 'SN2 반응 조건: 기질·친핵체·용매 (이탈기 출제 제외)', 'refs': ['u4s6', 'u4s7']},
            {'t': '카복실산의 환원: 알맞은 조건과 시약', 'refs': ['u4s10', 'u4s13']},
        ],
        'written': [
            {'n': 1, 'short': '평형 상태의 몰농도 계산', 'long': '그 조건을 택한 이유', 'refs': ['u1s4', 'u1s7', 'u1s13']},
            {'n': 2, 'short': 'Ka (산 해리 상수)', 'long': '공통 이온 효과에 따른 이온화도 변화 (Ka는 불변)', 'refs': ['u2s3', 'u2s11']},
            {'n': 3, 'short': 'Ksp (용해도곱 상수)', 'long': 'Qsp로 침전 생성 판정', 'refs': ['u2s9', 'u2s11']},
            {'n': 4, 'short': '표준 전지 전위 계산', 'long': '네른스트 식으로 계산', 'refs': ['u3s4', 'u3s9']},
            {'n': 5, 'short': '벤젠의 특성: 구조, 결합 길이, π전자 비편재화', 'long': '벤젠의 안정성 (첨가 대신 치환이 일어나는 이유)', 'refs': ['u4s9']},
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
