#!/usr/bin/env python3
"""Build the four C4TO Ratings cheat sheets as one-page A4 PDFs.

    python3 tools/build-rating-cheatsheets.py [output_dir]

Writes r1-cheatsheet.pdf .. r4-cheatsheet.pdf into api/_files/ (or output_dir).
They follow the look of the module cheat sheets: navy header, amber rule,
tinted cards, a Cleared To Try box and a navy footer.

Needs reportlab and the DejaVu fonts. The fonts are found in matplotlib's
bundled copy, or in the folder named by the DEJAVU_DIR environment variable:

    pip install reportlab matplotlib
"""
import os
import sys

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph, Table, TableStyle

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def font_dir():
    d = os.environ.get('DEJAVU_DIR')
    if d:
        return d
    import matplotlib
    return os.path.join(os.path.dirname(matplotlib.__file__), 'mpl-data', 'fonts', 'ttf')


FD = font_dir()
for name, file in [('Sans', 'DejaVuSans.ttf'), ('Sans-Bold', 'DejaVuSans-Bold.ttf'),
                   ('Sans-Italic', 'DejaVuSans-Oblique.ttf'), ('Serif-Bold', 'DejaVuSerif-Bold.ttf')]:
    pdfmetrics.registerFont(TTFont(name, os.path.join(FD, file)))
pdfmetrics.registerFontFamily('Sans', normal='Sans', bold='Sans-Bold', italic='Sans-Italic', boldItalic='Sans-Bold')

NAVY, AMBER = colors.HexColor('#12283F'), colors.HexColor('#C8862B')
TINT_A, TINT_B = colors.HexColor('#D5E6EE'), colors.HexColor('#F2F6FB')
INK, MUTED, RULE = colors.HexColor('#2C3A47'), colors.HexColor('#5A6B7B'), colors.HexColor('#9DB7C9')

W, H = A4
MARGIN = 40
HEADER_H, FOOTER_H = 92, 30
PAD = 11
GAP = 10


def styles(scale):
    base = dict(fontName='Sans', fontSize=8.6 * scale, leading=12.4 * scale, textColor=INK, alignment=TA_LEFT)
    return {
        'body': ParagraphStyle('body', **base),
        'item': ParagraphStyle('item', **base, leftIndent=13 * scale, bulletIndent=0,
                               bulletFontName='Sans-Bold', bulletFontSize=8.6 * scale, bulletColor=AMBER,
                               spaceAfter=1.5 * scale),
        'cell': ParagraphStyle('cell', **{**base, 'fontSize': 8 * scale, 'leading': 11 * scale}),
        'head': ParagraphStyle('head', **{**base, 'fontName': 'Sans-Bold', 'fontSize': 8 * scale,
                                          'leading': 11 * scale, 'textColor': NAVY}),
        'title': ParagraphStyle('title', fontName='Sans-Bold', fontSize=7.6 * scale, leading=10 * scale, textColor=NAVY),
    }


def spaced(text):
    """Letter-spaced capitals, as on the module sheets."""
    return text.upper()


# ── content blocks ───────────────────────────────────────────────────────────
def P(text):
    return ('p', text)


def NUM(items):
    return ('num', items)


def DOT(items):
    return ('dot', items)


def TABLE(head, rows, widths):
    return ('table', head, rows, widths)


def flowables(blocks, st, width):
    out = []
    for b in blocks:
        if b[0] == 'p':
            out.append(Paragraph(b[1], st['body']))
        elif b[0] == 'num':
            for i, item in enumerate(b[1], 1):
                out.append(Paragraph(item, st['item'], bulletText=f'{i}.'))
        elif b[0] == 'dot':
            for item in b[1]:
                out.append(Paragraph(item, st['item'], bulletText='▪'))
        elif b[0] == 'table':
            _, head, rows, widths = b
            data = [[Paragraph(h, st['head']) for h in head]] + \
                   [[Paragraph(c, st['cell']) for c in row] for row in rows]
            t = Table(data, colWidths=[w * width for w in widths])
            t.setStyle(TableStyle([
                ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                ('LEFTPADDING', (0, 0), (-1, -1), 0), ('RIGHTPADDING', (0, 0), (-1, -1), 8),
                ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                ('LINEBELOW', (0, 0), (-1, 0), 0.8, NAVY),
                ('LINEBELOW', (0, 1), (-1, -2), 0.4, RULE),
            ]))
            out.append(t)
    return out


class Card:
    def __init__(self, title, blocks, tint='a', kind='card'):
        self.title, self.blocks, self.tint, self.kind = title, blocks, tint, kind

    def layout(self, st, width):
        self.width = width
        inner = width - 2 * PAD
        self.flow = flowables(self.blocks, st, inner)
        self.heights = [f.wrap(inner, 2000)[1] + getattr(f.style, 'spaceAfter', 0) if isinstance(f, Paragraph)
                        else f.wrap(inner, 2000)[1] for f in self.flow]
        self.title_h = st['title'].leading + 4
        self.st = st
        return PAD + self.title_h + sum(self.heights) + 3 * (len(self.flow) - 1) + PAD

    def draw(self, c, x, top, height):
        if self.kind == 'try':
            c.setFillColor(colors.white)
            c.setStrokeColor(AMBER)
            c.setLineWidth(1.3)
            c.roundRect(x, top - height, self.width, height, 6, fill=1, stroke=1)
        else:
            c.setFillColor(TINT_A if self.tint == 'a' else TINT_B)
            c.roundRect(x, top - height, self.width, height, 6, fill=1, stroke=0)
        y = top - PAD - self.st['title'].fontSize
        tx = x + PAD
        c.setFillColor(AMBER)
        if self.kind == 'try':
            c.setFont('Sans-Bold', self.st['title'].fontSize)
            c.drawString(tx, y, '✈')
            tx += 14
        else:
            c.roundRect(tx, y + 1.6, 9, 2.4, 1.2, fill=1, stroke=0)
            tx += 14
        t = c.beginText(tx, y)
        t.setFont('Sans-Bold', self.st['title'].fontSize)
        t.setCharSpace(1.3)
        t.setFillColor(AMBER if self.kind == 'try' else NAVY)
        t.textOut(spaced(self.title))
        t.setCharSpace(0)   # or the spacing leaks into every later line
        c.drawText(t)
        y = top - PAD - self.title_h
        for f, h in zip(self.flow, self.heights):
            fh = f.wrap(self.width - 2 * PAD, 2000)[1]
            f.drawOn(c, x + PAD, y - fh)
            y -= h + 3


class Row:
    """Two cards side by side, equal height."""
    def __init__(self, left, right, split=0.5):
        self.left, self.right, self.split = left, right, split

    def layout(self, st, width):
        self.wl = (width - GAP) * self.split
        self.wr = width - GAP - self.wl
        return max(self.left.layout(st, self.wl), self.right.layout(st, self.wr))

    def draw(self, c, x, top, height):
        self.left.draw(c, x, top, height)
        self.right.draw(c, x + self.wl + GAP, top, height)


# ── the four sheets ──────────────────────────────────────────────────────────
SHEETS = [
    dict(n=1, title='Flight Planning', sub='Turn a job you repeat into a route AI can fly', items=[
        Card('A workflow is', [P('A <b>repeatable job</b> with a start, ordered steps, and a definition of done. '
                                 'Written down once, in plain English, so you and your AI tool do it the same way every time.')]),
        Row(Card('The four tests', [NUM(['It repeats', 'It has a shape', 'A wobbly first run does no harm',
                                         'You know what good looks like'])], tint='b'),
            Card('Clearance is always yours', [P('You approve the step yourself whenever something:'),
                                               DOT(['is sent', 'is published', 'spends money', 'can&rsquo;t be undone'])], tint='b')),
        Row(Card('The eight waypoints', [NUM(['Departure', 'Load', 'Read', 'Choose', 'Build', 'Inspect',
                                              'Clearance', 'Land and log']),
                                         P('<font color="#5A6B7B">Mark each one M (me), A (AI) or B (both).</font>')]),
            Card('The six-part flight plan', [NUM(['The job', 'Who it&rsquo;s for', 'What I&rsquo;ll give you',
                                                   'The steps, with stops', 'The rules', 'What done looks like'])])),
        Card('The debrief', [P('After every run, ask: <b>What did I correct? What did I explain twice? '
                               'What was unnecessary?</b> Then change one thing in the plan. Only one.')], tint='b'),
        Card('Cleared to try', [P('<b>Build one flight plan and fly it three times.</b> List three jobs you repeat, run each '
                                  'through the four tests and choose one. Map it, write the six-part plan, and save it. '
                                  'Debrief after each run and make one change. <b>You&rsquo;re done when</b> you have completed '
                                  'three runs and your logbook shows three changes.')], kind='try'),
    ]),
    dict(n=2, title='Autopilot', sub='Four ways to let AI keep working without you, and how to stay in control of each', items=[
        Card('A loop is', [P('<b>Do, check, adjust, repeat.</b> The four modes differ in one thing only: which part of the job you hand over.')]),
        Card('The four autopilot modes', [TABLE(
            ['Mode', 'You hand over', 'Use it when', 'You still do'],
            [['<b>1. Checked</b>', 'The check', 'You&rsquo;re exploring or deciding', 'Every step, and the stop'],
             ['<b>2. Finish line</b>', 'The stop', 'Done is clear and testable', 'The start, and clearance'],
             ['<b>3. Clock</b>', 'The trigger', 'The work is regular and can wait for you to read it', 'Clearance'],
             ['<b>4. Initiative</b>', 'The prompt', 'The work is recurring, well defined, and proven in mode 3', 'Clearance, and review']],
            [0.19, 0.17, 0.40, 0.24])], tint='b'),
        Row(Card('A good finish line has', [DOT(['A testable goal', 'A limit', 'What to do if it can&rsquo;t get there',
                                                 'What must not change'])]),
            Card('A good scheduled task has', [DOT(['What to do', 'When', 'What to send me',
                                                    'What to do when there&rsquo;s nothing to report'])])),
        Card('The golden rule', [P('<b>Unattended tasks report.</b> They don&rsquo;t send, post, pay or delete.')], tint='b'),
        Card('Five pre-flight questions', [NUM(['What can it touch?', 'Read, or act?', 'Where does it stop?',
                                                'Where is the log?', 'How do I switch it off?'])]),
        Card('Cleared to try', [P('<b>Put one small task on a schedule, safely.</b> Choose one regular report you&rsquo;d actually '
                                  'read. Write its four parts and answer the five pre-flight questions in writing. Let it run for '
                                  'three weeks, and practise the drill: find the log, pause the task, resume it. '
                                  '<b>You&rsquo;re done when</b> it has run three times, you have read all three, and you have '
                                  'paused it once on purpose.')], kind='try'),
    ]),
    dict(n=3, title='Staying Current', sub='Keep up with AI in fifteen minutes a week, by ignoring most of it on purpose', items=[
        Card('The standard', [P('Not &ldquo;do I know everything?&rdquo; but <b>&ldquo;am I current on what I use, for what I use it for?&rdquo;</b>')]),
        Card('The loop', [P('<b>Profile → Scan → Brief → One small try → Feedback</b> → back to Scan.')], tint='b'),
        Row(Card('Your profile, five sections', [NUM(['Tools I use', 'Jobs I use them for', 'What I&rsquo;d like to do',
                                                      'What I ignore', 'How I like to hear it'])]),
            Card('The scan must include', [DOT(['A time window', 'Company sources first', 'A link and a date for every item']),
                                           P('<b>Check before you act.</b> Does the page exist? Does it say that? Is the date '
                                             'right? Is it available to me, now, on my plan, in Australia?')])),
        Row(Card('The brief', [P('<b>Three items at most.</b> &ldquo;Nothing this week&rdquo; is allowed.'),
                               P('Each item: what changed, why it matters to you, try this, the catch.'),
                               P('Always: a safety section.')], tint='b'),
            Card('After the try', [DOT(['<b>Keep:</b> write it down now', '<b>Park:</b> with a date', '<b>Drop:</b> no guilt'])], tint='b')),
        Card('The week, fifteen minutes', [P('<b>2 min</b> feedback · <b>2 min</b> read · <b>10 min</b> try · <b>1 min</b> log')]),
        Card('Cleared to try', [P('<b>Run your first weekly brief, then keep it going for four weeks.</b> Write your five-section '
                                  'profile. Run the scan and check two of the links. Turn it into a brief, do one ten-minute try '
                                  'on a real job, and log it. At week four, ask for suggested profile changes and accept or reject '
                                  'each. <b>You&rsquo;re done when</b> you have four log lines and an updated profile.')], kind='try'),
    ]),
    dict(n=4, title='Pilot in Command', sub='The thinking you keep, however good the tools get', items=[
        Card('Passenger or pilot', [P('<b>Passenger:</b> AI decides → AI does → you press send.'),
                                    P('<b>Pilot:</b> you decide → AI does → you check.')]),
        Row(Card('Before you ask', [P('Write your own <b>one-line answer</b> first. Then compare, challenge, or direct.')], tint='b'),
            Card('Before you build', [DOT(['What&rsquo;s the actual problem?', 'Who is it for, and what will they do with it?',
                                           'How will I know it worked?'])], tint='b')),
        Row(Card('The hard facts, always check', [P('Numbers · Names · Dates · Quotes · Sources · '
                                                    'Claims about what something says'),
                                                  P('<b>&ldquo;Are you sure?&rdquo; isn&rsquo;t a check.</b> Go outside the chat.')]),
            Card('Three levels of checking', [NUM(['<b>A glance:</b> low stakes, easy to fix',
                                                   '<b>Check the hard facts:</b> it&rsquo;s going to someone, or you&rsquo;ll act on it',
                                                   '<b>Ask a qualified person:</b> health, legal, money, safety, anything you can&rsquo;t undo'])])),
        Row(Card('Six tells', [DOT(['Confident with nothing behind it', 'Agrees too easily', 'Too neat',
                                    'General where you needed specific', 'Reverses when pushed',
                                    'Doesn&rsquo;t match what you know'])], tint='b'),
            Card('When a light comes on', [DOT(['Ask for the reasoning', 'Ask what would change the answer',
                                                'Ask for the other side', 'Get a second opinion in a fresh chat',
                                                'Go to the ground: check the original'])], tint='b')),
        Card('Pre-send check', [P('Did I decide? · Could I explain it? · Hard facts checked? · Sounds like me? · '
                                  'Happy with my name on it?')]),
        Card('Cleared to try', [P('<b>Write your command rules and use them for a week.</b> One page: what I don&rsquo;t hand over, '
                                  'what I always check, my pre-send check. This week, write a one-line view of your own before '
                                  'asking anything that matters, check the hard facts on one real job, and ask for the case '
                                  'against one decision. <b>You&rsquo;re done when</b> your rules are written and you have caught '
                                  'at least one thing you&rsquo;d otherwise have sent.')], kind='try'),
    ]),
]


def chrome(c, sheet):
    c.setFillColor(NAVY)
    c.rect(0, H - HEADER_H, W, HEADER_H, fill=1, stroke=0)
    t = c.beginText(MARGIN, H - 26)
    t.setFont('Sans-Bold', 6.8)
    t.setCharSpace(1.6)
    t.setFillColor(colors.HexColor('#CFE0F0'))
    t.textOut('C4TO  ·  CLEARED FOR TAKE-OFF ACADEMY')
    t.setCharSpace(0)   # or the spacing leaks into every later line
    c.drawText(t)
    label = f'RATING {sheet["n"]}'
    c.setFont('Sans-Bold', 8)
    lw = pdfmetrics.stringWidth(label, 'Sans-Bold', 8) + 1.6 * (len(label) - 1)
    t = c.beginText(W - MARGIN - lw, H - 26)
    t.setFont('Sans-Bold', 8)
    t.setCharSpace(1.6)
    t.setFillColor(AMBER)
    t.textOut(label)
    t.setCharSpace(0)   # or the spacing leaks into every later line
    c.drawText(t)
    c.setFillColor(colors.white)
    c.setFont('Serif-Bold', 25)
    c.drawString(MARGIN, H - 58, sheet['title'])
    c.setFillColor(colors.HexColor('#CFE0F0'))
    c.setFont('Sans', 8.6)
    c.drawString(MARGIN, H - 76, sheet['sub'])
    # amber dashed rule
    c.setStrokeColor(AMBER)
    c.setLineWidth(2.4)
    c.setLineCap(1)
    c.setDash(12, 9)
    c.line(MARGIN + 2, H - HEADER_H - 16, W - MARGIN - 2, H - HEADER_H - 16)
    c.setDash()
    c.setLineCap(0)
    # footer
    c.setFillColor(NAVY)
    c.rect(0, 0, W, FOOTER_H, fill=1, stroke=0)
    c.setFillColor(colors.HexColor('#CFE0F0'))
    c.setFont('Sans', 7.6)
    c.drawString(MARGIN, 11, 'You are the Captain. The crew is here to teach you.')
    c.setFillColor(AMBER)
    c.setFont('Sans-Bold', 7.6)
    c.drawRightString(W - MARGIN, 11, f'C4TO  ·  Rating {sheet["n"]}  ·  {sheet["title"]}')


def build(sheet, path):
    top = H - HEADER_H - 32
    bottom = FOOTER_H + 18
    avail = top - bottom
    width = W - 2 * MARGIN
    scale = 1.12
    while True:
        st = styles(scale)
        heights = [item.layout(st, width) for item in sheet['items']]
        need = sum(heights) + GAP * (len(heights) - 1)
        if need <= avail or scale < 0.8:
            break
        scale -= 0.02
    if need > avail:
        raise SystemExit(f'{path}: content does not fit on one page')
    # spread the spare space between cards, but never more than 22pt a gap
    gap = GAP + min(22 - GAP, (avail - need) / (len(heights) - 1))
    c = canvas.Canvas(path, pagesize=A4)
    c.setTitle(f'Rating {sheet["n"]} cheat sheet, {sheet["title"]}')
    c.setAuthor('Cleared For Take-Off Academy')
    c.setSubject('The C4TO Ratings')
    chrome(c, sheet)
    y = top
    for item, h in zip(sheet['items'], heights):
        item.draw(c, MARGIN, y, h)
        y -= h + gap
    c.showPage()
    c.save()
    return scale


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'api', '_files')
    for sheet in SHEETS:
        p = os.path.join(out, f'r{sheet["n"]}-cheatsheet.pdf')
        s = build(sheet, p)
        print(f'{os.path.relpath(p, ROOT)}  (text scale {s:.2f})')
