"""Rebuild the offline guides from the same localized chapters as the app.

Run on Windows with Node, Python, reportlab, Pillow and pypdf. All images are
the bundled public illustrations. This script makes no network requests.
"""
import json
import subprocess
from pathlib import Path
import argparse
from xml.sax.saxutils import escape
from pypdf import PdfReader
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph

ROOT = Path(__file__).resolve().parent.parent
SCREENS = ROOT / 'manuals' / 'screenshots'
ART = ROOT / 'assets' / 'manuals'
VERSION = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version']
SOURCE = """
import {manualChapters} from './src/ui/manual-content.js';
process.stdout.write(JSON.stringify(manualChapters));
"""
CHAPTERS = {x['id']: x for x in json.loads(subprocess.check_output(
    ['node', '--input-type=module', '-e', SOURCE], cwd=ROOT))}
LANGS = ('ko', 'en', 'ja')
APP = ('start startup account editing models settings first-png presets characters '
       'position wildcards png-import i2i images v5-reference reference-library '
       'camera-absolute history image-tools local-composite ai-local ai-approval language').split()
TITLES = {
    'app': ('앱 사용 설명서', 'App guide', 'アプリガイド'),
    'wildcard': ('와일드카드 설명서', 'Wildcard guide', 'ワイルドカードガイド'),
}
EXAMPLES = ('이전 버전의 예시 화면도 포함합니다. 그림을 크게 보려면 앱 도움말에서 해당 장을 여세요.',
            'Some screenshots show earlier versions. Open the chapter in Help Center to enlarge an image.',
            '以前の版の画面も含まれます。拡大するにはアプリのヘルプセンターで該当する章を開きます。')
W, H = 595.28, 841.89
LEFT = 40
WIDTH = W - LEFT * 2
INK, ACCENT, MUTED = '#112C43', '#006D6D', '#425D71'

for name, file in [('Body', 'malgun.ttf'), ('Bold', 'malgunbd.ttf'),
                   ('BodyJA', 'YuGothM.ttc'), ('BoldJA', 'YuGothB.ttc')]:
    pdfmetrics.registerFont(TTFont(name, 'C:/Windows/Fonts/' + file, subfontIndex=0))


def localized(values, lang):
    return values[LANGS.index(lang)]


def illustration(chapter, lang):
    if chapter.get('imageFile'):
        return ART / 'examples' / chapter['imageFile']
    return ART / lang / (chapter['image'] + '.png')


def app_pages(lang):
    for key in APP:
        chapter = CHAPTERS[key]
        title, intro, steps, note = chapter[lang]
        steps = list(steps)
        if key == 'ai-local':
            steps.insert(2, chapter['request'][lang])
        if key == 'language':
            steps.append(localized((
                '앱 정보에서 설명서 목록을 펼쳐 앱 또는 와일드카드 PDF를 엽니다. 인터넷에 연결하지 않고도 확대하거나 저장할 수 있습니다.',
                'Expand the guides in App info and open an app or Wildcard PDF. Zoom or save a copy offline.',
                '「アプリ情報」で説明書を展開し、アプリまたはワイルドカードの PDF を開きます。オフラインでも拡大や保存ができます。'), lang))
        yield title, intro, steps, note, illustration(chapter, lang)


def wildcard_pages(lang):
    title, intro, steps, note = CHAPTERS['wildcards'][lang]
    def loc(*values):
        return localized(values, lang)
    def screen(key):
        return illustration(CHAPTERS[key], lang)
    first = loc('키를 먼저 만들고 프롬프트에 넣어 보세요.', 'Create a key before inserting it in a prompt.',
                'キーを作成してからプロンプトに挿入します。')
    yield title, intro, [steps[0], steps[1]], first, screen('wildcards')
    yield (loc('후보 목록 만들기', 'Build a candidate list', '候補リストを作る'),
           loc('tops라는 키로 상의를 바꿔 보세요.', 'Use the key tops to vary the clothing.', 'tops というキーで服を切り替えます。'),
           [loc('그림처럼 한 줄에 하나씩 입력합니다.', 'Use a separate line for each phrase as shown.', '図のように候補を1行ずつ入力します。'),
            'white shirt', 'black shirt', 'blue shirt', 'red shirt',
            loc('저장한 뒤 검색창에서 이름이나 키로 찾습니다.', 'Save and search by name or key.', '保存し、名前またはキーで検索します。')],
           loc('쉼표로 이어진 한 줄 전체가 후보 하나입니다.', 'A full line, including commas, is one choice.', 'コンマを含め、1行全体で1候補です。'),
           SCREENS / 'wildcard-candidates.png')
    yield (loc('파일로 관리하기', 'Work with text files', 'テキストファイルで管理する'),
           loc('많은 후보를 옮기거나 목록을 백업합니다.', 'Move a large list or keep a backup.', '候補の移動やバックアップに使います。'),
           [loc('TXT 가져오기로 UTF-8 파일을 불러옵니다. 내용을 확인하고 저장하세요.',
                'Import a UTF-8 TXT file. Review the entries and save the list.',
                'UTF-8 の TXT ファイルを読み込み、内容を確認して保存します。'),
            loc('TXT 내보내기로 현재 후보를 보관합니다. 키를 지우기 전에는 그 키를 쓰는 프리셋을 확인하세요.',
                'Export the current choices as TXT. Before deleting the key, check which presets use it.',
                '現在の候補を TXT で書き出します。キーを消す前に使用中のプリセットを確認します。')], note,
           SCREENS / 'wildcard-tools.png')
    yield (loc('문구에 삽입하기', 'Insert a key', 'キーを挿入する'), '1girl, __tops__, standing',
           [steps[3], loc('앞뒤에 밑줄을 두 개씩 씁니다. 커서를 놓고 와일드카드 메뉴로 넣거나 직접 입력하세요.',
                          'Use two underscores on each side. Put the caret where you want the key and insert it from Wildcards or type it.',
                          '前後にアンダースコアを2つずつ付けます。カーソル位置にメニューから挿入するか直接入力します。')],
           steps[7], SCREENS / 'wildcard-insert.png')
    yield (loc('순차와 무작위', 'Sequential and random', '順番とランダム'), intro, [steps[1], steps[2], steps[5]],
           loc('여러 키를 쓰면 각 키가 순번을 따로 기억합니다.', 'Each key remembers its own position.', '順番はキーごとに記録します。'),
           screen('wildcards'))
    yield (loc('생성 전 확인', 'Check before generating', '生成前の確認'), '1girl, __tops__, __poses__, ||indoors|outdoors||',
           [loc('예시에는 tops와 poses 두 키가 필요합니다. 원하는 문구를 저장하고 최종 선택과 예상 비용을 확인하세요.',
                'This example needs both tops and poses. Save your prompt and check the final choices and estimated cost.',
                'この例には tops と poses の両方が必要です。保存後、実際の選択と見積もりを確認します。'), steps[4]],
           steps[7], screen('first-png'))
    yield (loc('결과 다시 쓰기', 'Reuse a result', '結果を再利用する'),
           loc('저장한 키와 생성한 문구를 비교합니다.', 'Compare the saved key with the generated text.', '保存したキーと生成時の文章を比べます。'),
           [steps[6], steps[5]], steps[4], screen('history'))


def page(c, lang, heading, data, number, total):
    title, intro, steps, note, pic = data
    suffix = 'JA' if lang == 'ja' else ''
    def paragraph(value, size, bold=False, color=INK, width=WIDTH):
        style = ParagraphStyle('guide', fontName=('Bold' if bold else 'Body') + suffix,
                               fontSize=size, leading=size * 1.44, textColor=HexColor(color),
                               wordWrap='CJK' if lang != 'en' else None)
        p = Paragraph(escape(value), style)
        p.wrap(width, H)
        return p
    def draw(block, top, left=LEFT):
        block.drawOn(c, left, top - block.height)
        return top - block.height
    def label(value, left, y, size, color=MUTED, bold=False):
        c.setFillColor(HexColor(color))
        c.setFont(('Bold' if bold else 'Body') + suffix, size)
        c.drawString(left, y, value)
    c.bookmarkPage('p' + str(number))
    c.addOutlineEntry(title, 'p' + str(number), 0)
    c.setFillColor(HexColor('#E8F5F2'))
    c.rect(0, H-92, W, 92, fill=1, stroke=0)
    label('CHAESSI PRESET   /   ' + VERSION + '     •     ' + heading, LEFT, H-31, 9, ACCENT, True)
    title_block = paragraph(title, 19, True)
    if title_block.height > 36:
        title_block = paragraph(title, 15, True)
    assert draw(title_block, H-42) >= H-91, title
    top = draw(paragraph(intro, 11, True), H-109) - 14
    reader = ImageReader(str(pic))
    iw, ih = reader.getSize()
    for size in (11, 10.5, 10, 9.5, 9):
        body = [paragraph(step, size, width=WIDTH-27) for step in steps]
        tip = paragraph(note, size-.5, color=INK, width=WIDTH-26)
        cap = paragraph(localized(EXAMPLES, lang), 8, color=MUTED)
        available = top - sum(p.height + 9 for p in body) - tip.height - cap.height - 102
        if available >= 138:
            break
    if available < 110:
        raise ValueError(f'Insufficient illustration space {lang} {title} {available}')
    scale = min(WIDTH/iw, min(310, available)/ih)
    dw, dh = iw*scale, ih*scale
    c.drawImage(reader, (W-dw)/2, top-dh, dw, dh, mask='auto')
    top = draw(cap, top-dh-6) - 15
    for i, block in enumerate(body, 1):
        label(f'{i:02d}', LEFT, top-size-1, size-1, ACCENT, True)
        top = draw(block, top, LEFT+27)-9
    c.setFillColor(HexColor('#F0F5F8'))
    c.roundRect(LEFT, top-tip.height-20, WIDTH, tip.height+20, 6, fill=1, stroke=0)
    end = draw(tip, top-10, LEFT+13) - 10
    assert end >= 46, (title, end)
    c.setStrokeColor(HexColor('#CAD9DC'))
    c.line(LEFT, 36, W-LEFT, 36)
    label('Chaessi Preset  /  ' + VERSION, LEFT, 20, 8)
    c.drawRightString(W-LEFT, 20, f'{number} / {total}')
    c.showPage()


def build(kind, lang, out):
    pages = list((app_pages if kind == 'app' else wildcard_pages)(lang))
    heading = localized(TITLES[kind], lang)
    path = out / f'{kind}-{lang}.pdf'
    c = canvas.Canvas(str(path), pagesize=(W, H), pageCompression=1, invariant=1)
    c.setTitle('Chaessi Preset ' + VERSION + ' · ' + heading)
    c.setAuthor('Chaessi Preset')
    c.setSubject(heading)
    for i, data in enumerate(pages, 1):
        page(c, lang, heading, data, i, len(pages))
    c.save()
    doc = PdfReader(path)
    assert len(doc.pages) == len(pages)
    assert all(VERSION in p.extract_text() for p in doc.pages)
    print(path.name, len(pages), path.stat().st_size)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, default=ROOT / 'manuals')
    out = parser.parse_args().output
    out.mkdir(parents=True, exist_ok=True)
    for locale in LANGS:
        for book in TITLES:
            build(book, locale, out)
