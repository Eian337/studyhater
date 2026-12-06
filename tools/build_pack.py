#!/usr/bin/env python3
"""studyhater 자료(pack) 만들기: 단원 노트(markdown) + 문제(JSON) + 설정 → 자료 파일(.json) 하나.

사용법: python3 build_pack.py <설정.py> <출력.json>
설정 파일에는 META(dict), UNITS(list), 선택으로 PROBLEMS_FILES, FIGDIRS, BASE_DIR를 둡니다.
example_config.py를 참고하세요. 필요: pandoc(수식은 MathML로 변환), Pillow(그림을 WebP로 압축).
만든 .json은 앱의 '자료 추가'로 올립니다. 교재 스캔 등이 들어 있으면 저장소에 커밋하지 마세요.
"""
import base64, html, importlib.util, io, json, os, re, subprocess, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))


def load_cfg(path):
    spec = importlib.util.spec_from_file_location('cfg', path)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def to_webp(path, maxw=1000, q=80):
    im = Image.open(path)
    if im.mode not in ('RGB', 'RGBA'):
        im = im.convert('RGBA' if 'A' in im.mode else 'RGB')
    if im.width > maxw:
        im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=q, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode(), im.width, im.height


def strip_tags(s):
    s = re.sub(r'<annotation[^>]*>.*?</annotation>', '', s, flags=re.S)
    s = re.sub(r'<[^>]+>', ' ', s)
    s = html.unescape(s)
    return re.sub(r'\s+', ' ', s).strip()


def md_to_fragment(md_path, base_dir):
    out = subprocess.run(['pandoc', md_path, '-f', 'markdown-implicit_figures', '-t', 'html5',
                          '--mathml', '--wrap=none'], capture_output=True, text=True, check=True,
                         cwd=base_dir).stdout
    return out


def build_unit(u, figs, base_dir):
    frag = md_to_fragment(u['md'], base_dir)
    # drop title + byline (everything before first h2)
    i = frag.find('<h2')
    frag = frag[i:]
    # images -> figure keys
    def img(m):
        src, style = m.group(1), m.group(2) or ''
        key = u['id'] + '/' + os.path.splitext(os.path.basename(src))[0]
        if key not in figs:
            uri, w, h = to_webp(os.path.join(base_dir, src))
            figs[key] = {'src': uri, 'w': w, 'h': h}
        pct = re.search(r'width:([\d.]+)%', style)
        pct = float(pct.group(1)) if pct else 60
        return f'<img data-fig="{key}" alt="" style="--w:{pct:.0f}%">'
    frag = re.sub(r'<img src="([^"]+)"(?: style="([^"]*)")?\s*/?>', img, frag)
    parts = re.split(r'(?=<h2 )', frag)
    secs = []
    for n, p in enumerate(parts):
        if not p.strip():
            continue
        m = re.match(r'<h2[^>]*>(.*?)</h2>', p, re.S)
        title = strip_tags(m.group(1))
        body = p[m.end():]
        num = re.match(r'(\d+)\.\s*', title)
        sn = int(num.group(1)) if num else 0
        sid = f"{u['id']}s{sn}" if num else f"{u['id']}s0"
        if not num and n:
            sid = f"{u['id']}x{n}"
        # sub-headings
        subs = []
        def h3(mm):
            k = len(subs) + 1
            t = strip_tags(mm.group(2))
            hid = f'{sid}-{k}'
            subs.append({'id': hid, 'title': t})
            return f'<h3 id="{hid}">{mm.group(2)}</h3>'
        body = re.sub(r'<h3( id="[^"]*")?>(.*?)</h3>', h3, body, flags=re.S)
        body = re.sub(r'<h([456]) id="[^"]*"', r'<h\1', body)
        # search chunks: split on h3
        chunks = []
        pieces = re.split(r'(?=<h3 id=")', body)
        for pc in pieces:
            mm = re.match(r'<h3 id="([^"]+)">(.*?)</h3>', pc, re.S)
            chunks.append({'h': mm.group(1) if mm else '', 't': strip_tags(pc)[:4000]})
        tags = u.get('tags', {}).get(sn, []) if num else []
        clean = re.sub(r'\s*★\s*', ' ', title).strip()
        page = re.search(r'\(([^()]*쪽)\)\s*$', clean)
        secs.append({'id': sid, 'n': sn if num else None, 'title': clean,
                     'star': bool(num) and ('★' in title or bool(tags)), 'tags': tags,
                     'subs': subs, 'html': body.strip(), 'idx': chunks})
    return {'id': u['id'], 'title': u['title'], 'short': u['short'], 'sections': secs}


def main():
    cfg = load_cfg(sys.argv[1])
    out = sys.argv[2]
    base = getattr(cfg, 'BASE_DIR', os.path.dirname(os.path.abspath(sys.argv[1])))
    figs = {}
    units = [build_unit(u, figs, base) for u in cfg.UNITS]
    probs = []
    for pf in getattr(cfg, 'PROBLEMS_FILES', []):
        p = os.path.join(base, pf)
        if os.path.exists(p):
            data = json.load(open(p, encoding='utf-8'))
            for q in data:
                for f in q.get('figs', []):
                    if f in figs:
                        continue
                    pre, name = f.split('/', 1)
                    path = os.path.join(base, getattr(cfg, 'FIGDIRS', {}).get(pre, pre), name + '.png')
                    if not os.path.exists(path):
                        raise SystemExit('missing figure ' + f)
                    uri, w, h = to_webp(path)
                    figs[f] = {'src': uri, 'w': w, 'h': h}
            probs += data
    data = {'format': 'studyhater-pack', 'v': 1, 'meta': cfg.META, 'units': units, 'problems': probs, 'figs': figs}
    ids = [p['id'] for p in probs]
    assert len(ids) == len(set(ids)), '문제 id가 겹칩니다'
    js = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    open(out, 'w', encoding='utf-8').write(js)
    print('units', len(units), 'sections', sum(len(u['sections']) for u in units),
          'figs', len(figs), 'problems', len(probs), 'bytes', len(js.encode()))


if __name__ == '__main__':
    main()
