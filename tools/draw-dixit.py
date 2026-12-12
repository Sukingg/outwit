# The original "Dreams" cards for Dixit, drawn as SVG and rendered by Chrome to public/dixit/85.jpg onwards
# (85-126 first, then 127-150, which were added later; the pack list is in games/dixit.js).
# Run with: python3 tools/draw-dixit.py   (needs Google Chrome and macOS `sips`)
import sys, os, math, random, subprocess, pathlib, tempfile
CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
FIRST = 85  # cards 1-84 are the paintings
W, H = 600, 860

def grad(i, stops, x2=0, y2=1):
    return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}">' + ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + '</linearGradient>'
def glow(i, c, o=1):
    return f'<radialGradient id="{i}"><stop offset="0" stop-color="{c}" stop-opacity="{o}"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></radialGradient>'
def circle(x, y, r, f, o=1): return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{f}" opacity="{o}"/>'
def path(d, f='none', extra=''): return f'<path d="{d}" fill="{f}" {extra}/>'
def stars(n, y_max, c='#fff', seed=1):
    r = random.Random(seed); out = []
    for _ in range(n):
        x, y, s = r.uniform(0, W), r.uniform(0, y_max), r.uniform(.6, 2.4)
        out.append(circle(x, y, s, c, r.uniform(.4, 1)))
        if s > 2.1: out.append(path(f'M{x-9} {y}H{x+9}M{x} {y-9}V{y+9}', extra=f'stroke="{c}" stroke-width="1" opacity=".7"'))
    return ''.join(out)
def cloud(x, y, s, f, o=1):
    return f'<g transform="translate({x} {y}) scale({s})" fill="{f}" opacity="{o}"><ellipse cx="0" cy="0" rx="70" ry="30"/><circle cx="-30" cy="-14" r="32"/><circle cx="18" cy="-24" r="42"/><circle cx="52" cy="-6" r="26"/></g>'
def house(x, y, s, wall, roof, light='#ffd75e'):
    return (f'<g transform="translate({x} {y}) scale({s})"><rect x="-22" y="-30" width="44" height="34" fill="{wall}"/><path d="M-28 -30L0 -56L28 -30Z" fill="{roof}"/>'
            f'<rect x="-13" y="-22" width="11" height="12" fill="{light}"/><rect x="4" y="-22" width="11" height="12" fill="{light}"/><rect x="-5" y="-8" width="10" height="12" fill="{roof}"/></g>')

def whale():
    d = grad('sky', [(0, '#2b1a6e'), (.45, '#a8358f'), (.75, '#ff7a6b'), (1, '#ffd27a')]) + grad('w', [(0, '#1fb6c9'), (1, '#1b3f8f')]) + glow('sun', '#fff2b0')
    b = f'<rect width="{W}" height="{H}" fill="url(#sky)"/>' + stars(60, 300) + circle(430, 640, 230, 'url(#sun)') + circle(430, 640, 74, '#fff0b8')
    b += cloud(90, 600, 1.5, '#ffb3a1', .85) + cloud(500, 520, 1.1, '#e86aa0', .8) + cloud(150, 190, .8, '#7a3aa8', .8)
    body = 'M70 400C80 300 220 250 340 275C440 295 470 360 520 370C545 340 560 300 592 292C590 340 575 370 552 385C575 400 590 430 590 470C560 455 535 425 515 410C470 470 370 520 250 512C130 505 62 468 70 400Z'
    b += path(body, 'url(#w)') + path('M76 420C140 500 300 525 430 462C330 560 130 540 76 420Z', '#f6e9d0')
    for k in range(7): b += path(f'M{110+k*34} {462+k*4}Q{150+k*34} {500-k} {205+k*34} {500-k*5}', extra='stroke="#d9b99a" stroke-width="3" opacity=".8"')
    b += circle(150, 400, 13, '#fff') + circle(153, 401, 7, '#14133a') + circle(156, 398, 2.5, '#fff') + path('M92 432Q130 452 176 440', extra='stroke="#12346f" stroke-width="4" stroke-linecap="round"')
    b += path('M260 455C250 530 300 570 350 580C320 535 330 495 335 468Z', '#16508f')
    b += house(300, 285, 1.7, '#fff1d6', '#e8453c') + house(380, 296, 1.0, '#ffc94d', '#6b2fa0') + path('M225 285q4-46 22-46q18 0 22 46Z', '#1f8a62') + path('M247 285v22', extra='stroke="#5b3a29" stroke-width="5"')
    b += path('M196 268C170 215 190 170 150 140M205 266C225 215 205 190 240 150', extra='stroke="#dff6ff" stroke-width="6" stroke-linecap="round" opacity=".9"')
    b += cloud(120, 760, 2.2, '#ffe1c4') + cloud(430, 790, 2.6, '#ffc3a8') + cloud(300, 840, 2.4, '#fff1dc')
    return d, b

def ladder():
    d = grad('sky', [(0, '#070b34'), (.6, '#1f2f8c'), (1, '#6a3fbf')]) + glow('m', '#fff4a8', .75) + grad('moon', [(0, '#fff8c9'), (1, '#ffb938')], 1, 1)
    b = f'<rect width="{W}" height="{H}" fill="url(#sky)"/>' + stars(190, 700, seed=4) + circle(340, 230, 300, 'url(#m)')
    b += path('M395 62C230 70 140 190 170 300C200 405 330 440 445 385C330 385 280 325 282 245C284 160 330 95 395 62Z', 'url(#moon)')
    b += circle(215, 245, 13, '#f0a830', .6) + circle(255, 340, 20, '#f0a830', .5) + circle(250, 160, 9, '#f0a830', .6)
    b += path('M196 332Q214 346 232 334', extra='stroke="#8a4b12" stroke-width="5" stroke-linecap="round"')
    lad = ''.join(path(f'M{262+k*4.6:.0f} {400+k*29}h{58+k*.9:.0f}', extra='stroke="#ffcf8a" stroke-width="7" stroke-linecap="round"') for k in range(13))
    b += path('M262 385L318 790M320 385L388 790', extra='stroke="#e08a3c" stroke-width="10" stroke-linecap="round"') + lad
    b += circle(322, 512, 20, '#ffd2a8') + path('M303 508q4-30 36-18q8 8 2 20q-18-12-38-2z', '#c9352f') + path('M308 530q18-6 32 4l8 56h-40z', '#ff5d73')
    b += path('M314 586l-12 40M338 588l8 38', extra='stroke="#243066" stroke-width="12" stroke-linecap="round"') + path('M336 540q26-14 20-52', extra='stroke="#ffd2a8" stroke-width="9" stroke-linecap="round"')
    b += path('M356 486q40-26 52-60', extra='stroke="#fff" stroke-width="2"') + path('M408 405l9 17 19 2-14 13 4 19-18-10-17 9 4-19-14-13 19-2z', '#ff6fb1')
    for x, y, s, c in [(80, 780, 2.6, '#5b3bb0'), (520, 770, 2.4, '#7c4cc4'), (200, 845, 2.8, '#9b6ad6'), (440, 860, 2.6, '#c490e8'), (60, 880, 2.2, '#e6b8f2')]: b += cloud(x, y, s, c)
    return d, b

def teacup():
    d = grad('wall', [(0, '#ffb347'), (1, '#ff5f6d')]) + grad('sea', [(0, '#12c6c9'), (1, '#0a3d8f')]) + grad('cup', [(0, '#ffffff'), (1, '#b9d4ff')], 1, 0) + glow('beam', '#fff7a8', .9)
    b = f'<rect width="{W}" height="{H}" fill="url(#wall)"/>'
    for i in range(9):
        for j in range(8): b += circle(i * 76 + (38 if j % 2 else 0), j * 82 + 20, 7, '#ffd9a0', .55)
    b += f'<rect y="690" width="{W}" height="170" fill="#6b2a7a"/>' + ''.join(path(f'M{x} 690L{x-90} 860h60L{x+40} 690z', '#7f3a90') for x in range(60, 800, 110))
    b += '<ellipse cx="300" cy="742" rx="255" ry="52" fill="#e7efff"/><ellipse cx="300" cy="734" rx="190" ry="32" fill="#b9d0f5"/>'
    b += path('M486 470c110-20 110 150-20 165', extra='stroke="#dbe8ff" stroke-width="34" stroke-linecap="round"')
    b += path('M88 430C92 640 170 735 300 735C430 735 508 640 512 430Z', 'url(#cup)') + path('M110 560q190 70 380 0', extra='stroke="#2f62d8" stroke-width="14"') + path('M130 600q170 62 340 0', extra='stroke="#2f62d8" stroke-width="5"')
    b += '<ellipse cx="300" cy="430" rx="212" ry="62" fill="url(#sea)"/>'
    b += path('M92 424C120 340 170 380 190 330C215 270 280 300 262 350C300 330 330 370 316 398C370 370 420 400 440 370C480 350 505 395 510 428C440 480 170 484 92 424Z', 'url(#sea)')
    for x, y in [(196, 322), (232, 296), (258, 318), (318, 392), (436, 366), (124, 372), (480, 372)]: b += circle(x, y, 9, '#fff') + circle(x + 13, y + 6, 6, '#fff') + circle(x - 11, y + 8, 5, '#fff')
    b += path('M300 372h110l-26 40h-60z', '#fff') + path('M355 372V268l58 90z', '#ffe066') + path('M348 372V290l-42 70z', '#ff6f91')
    b += circle(150, 235, 85, 'url(#beam)') + path('M130 382l10-122h24l10 122z', '#fff') + path('M137 300h28l2 22h-32zM134 340h36l2 22h-40z', '#e8453c') + '<rect x="136" y="238" width="32" height="24" fill="#ffe97a"/>' + path('M132 238l20-24 20 24z', '#c9352f')
    b += path('M300 200c-40-40 40-70 0-120M370 210c-30-35 35-60 5-105M240 190c-25-30 25-45 0-80', extra='stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".75"')
    return d, b

def door():
    d = grad('sky', [(0, '#39c5ff'), (1, '#d8f7ff')]) + grad('hill', [(0, '#7bdc5a'), (1, '#12805a')]) + grad('space', [(0, '#14063a'), (.6, '#5b1a8c'), (1, '#ff4fa3')]) + glow('n', '#59e0ff', .9) + glow('p', '#ffb03a', .9)
    b = f'<rect width="{W}" height="{H}" fill="url(#sky)"/>' + cloud(110, 130, 1.3, '#fff') + cloud(480, 220, 1.0, '#fff') + cloud(420, 80, .7, '#fff', .9) + circle(505, 95, 55, '#ffd93d')
    b += path('M0 560C150 480 330 600 600 500V860H0Z', '#9fe870') + path('M0 640C180 560 400 700 600 610V860H0Z', 'url(#hill)')
    r = random.Random(7)
    for _ in range(190):
        x, y = r.uniform(0, W), r.uniform(650, 855); c = r.choice(['#ff4f81', '#ffd93d', '#fff', '#ff8c42', '#b65cff'])
        b += path(f'M{x:.0f} {y:.0f}v16', extra='stroke="#0f6b45" stroke-width="2"') + circle(x, y, r.uniform(4, 8), c) + circle(x, y, 2, '#5a2a00')
    arch = 'M185 700V330C185 255 235 205 300 205S415 255 415 330V700Z'
    b += path(arch, 'url(#space)') + f'<clipPath id="in"><path d="{arch}"/></clipPath><g clip-path="url(#in)">' + circle(250, 330, 130, 'url(#n)') + circle(370, 540, 150, 'url(#p)') + stars(150, 700, seed=9)
    b += circle(342, 330, 40, '#ffb547') + '<ellipse cx="342" cy="330" rx="68" ry="15" fill="none" stroke="#ffe3a8" stroke-width="7" transform="rotate(-18 342 330)"/>' + circle(240, 450, 20, '#4fe0b0') + circle(262, 590, 11, '#ff6f91') + '</g>'
    b += path(arch, extra='stroke="#7a3b1d" stroke-width="16"') + path('M415 335L505 300V735L415 700Z', '#e8453c') + path('M432 362l55-20v130l-55 12zM432 520l55-8v160l-55-20z', '#b52f2a') + circle(434, 500, 8, '#ffd93d')
    b += path('M185 700h230l60 90H125z', '#ffe9a8', 'opacity=".7"')
    b += path('M250 770q10-48 46-46q30 2 30 40l-8 10h-60z', '#ff9a3c') + circle(318, 716, 24, '#ff9a3c') + path('M298 705l2-30 20 18zM326 692l22-14-4 32z', '#ff9a3c') + circle(312, 715, 3.5, '#222') + circle(330, 715, 3.5, '#222') + path('M254 765q-50 10-40-44', extra='stroke="#ff9a3c" stroke-width="14" stroke-linecap="round"')
    return d, b

def jellies():
    d = grad('sky', [(0, '#0d1b52'), (.55, '#3b5bd6'), (1, '#ff9ecb')]) + glow('g', '#bffcff', .55)
    b = f'<rect width="{W}" height="{H}" fill="url(#sky)"/>' + stars(80, 420, seed=12)
    def jelly(x, y, r, c, c2):
        out = circle(x, y, r * 1.8, 'url(#g)')
        for k in range(6):
            sx = x - r * .75 + k * r * .3
            out += path(f'M{sx} {y+8}c{-r*.35} {r*.6} {r*.35} {r*1.0} 0 {r*1.7}s{r*.2} {r*.7} {-r*.05} {r*.95}', extra=f'stroke="{c2}" stroke-width="{max(3, r*.055):.1f}" stroke-linecap="round" opacity=".9"')
        out += path(f'M{x-r} {y}C{x-r} {y-r*1.35} {x+r} {y-r*1.35} {x+r} {y}q{-r*.17} {r*.2} {-r*.33} 0q{-r*.17} {r*.2} {-r*.33} 0q{-r*.17} {r*.2} {-r*.34} 0q{-r*.17} {r*.2} {-r*.33} 0q{-r*.17} {r*.2} {-r*.33} 0q{-r*.17} {r*.2} {-r*.34} 0Z', c)
        out += path(f'M{x-r*.68} {y-r*.35}q{r*.1} {-r*.5} {r*.55} {-r*.58}', extra=f'stroke="#fff" stroke-width="{r*.09:.1f}" stroke-linecap="round" opacity=".8"')
        return out
    b += jelly(205, 230, 128, '#ff5ca8', '#ffc1de') + jelly(455, 340, 82, '#ffc93c', '#ffe9a8') + jelly(95, 470, 55, '#3be0c0', '#bff7ea') + jelly(505, 135, 40, '#b57bff', '#e3ccff')
    b += path('M195 505v54M215 505v54', extra='stroke="#3a1a5c" stroke-width="2"') + '<rect x="182" y="558" width="46" height="34" rx="5" fill="#8a4b2d"/>' + circle(205, 548, 11, '#ffd2a8') + path('M194 543q11-18 23 0z', '#e8453c')
    r = random.Random(3); x = -10
    while x < W:
        w, h = r.uniform(40, 78), r.uniform(90, 215); c = r.choice(['#2a1d63', '#3a2575', '#4b2a80'])
        b += f'<rect x="{x:.0f}" y="{H-h:.0f}" width="{w:.0f}" height="{h:.0f}" fill="{c}"/>'
        if r.random() < .6: b += path(f'M{x:.0f} {H-h:.0f}l{w/2:.0f} -30l{w/2:.0f} 30z', '#e8607f')
        for wy in range(int(H - h) + 14, H - 8, 24):
            for wx in range(int(x) + 8, int(x + w) - 10, 18):
                if r.random() < .5: b += f'<rect x="{wx}" y="{wy}" width="9" height="12" fill="#ffd75e"/>'
        x += w + 3
    return d, b

def fox():
    d = grad('sky', [(0, '#10224f'), (.6, '#2f6f9f'), (1, '#8fe3d0')]) + grad('fur', [(0, '#ff9a3c'), (1, '#d93d27')]) + glow('au', '#7dffb0', .6) + glow('lamp', '#ffd75e', .8)
    b = f'<rect width="{W}" height="{H}" fill="url(#sky)"/>' + stars(100, 360, seed=21)
    b += path('M-20 220C140 80 260 260 400 130S600 90 640 60', extra='stroke="#5cffb4" stroke-width="40" opacity=".35" stroke-linecap="round"') + path('M-20 300C150 170 300 330 440 210S600 200 640 160', extra='stroke="#c07bff" stroke-width="30" opacity=".35" stroke-linecap="round"')
    b += circle(470, 150, 48, '#fff6d6') + circle(490, 138, 42, '#1c3a68')
    b += path('M0 540L130 330L230 520L330 380L470 560L600 420V860H0Z', '#4a78b8') + path('M130 330l34 66-34-14-30 18zM330 380l34 44-32-8-26 20z', '#eef8ff')
    b += path('M0 600C200 540 420 640 600 570V860H0Z', '#eaf6ff')
    # the sleeping fox, curled around the village
    b += path('M60 610C40 760 190 850 340 835C500 820 580 720 560 620C520 700 450 745 335 748C210 752 110 700 60 610Z', 'url(#fur)')
    b += path('M560 620C600 520 550 430 470 440C520 480 515 560 470 620C500 650 540 650 560 620Z', 'url(#fur)') + path('M470 440C520 430 560 460 568 505C535 470 505 475 497 482C495 465 485 450 470 440Z', '#fff4e6')
    b += path('M60 610C40 540 55 480 80 455L125 530C150 515 190 515 215 530L262 458C285 500 290 560 270 610C240 680 120 690 60 610Z', 'url(#fur)') + path('M84 478l26 48-30 12zM258 480l-28 46 30 14z', '#7a1f1a')
    b += path('M68 598C110 590 140 620 165 668C195 620 225 592 268 596C250 668 200 700 165 700C125 700 80 665 68 598Z', '#fff4e6')
    b += path('M100 590q22 18 44 0M188 590q22 18 44 0', extra='stroke="#3a1510" stroke-width="6" stroke-linecap="round"') + '<ellipse cx="166" cy="680" rx="15" ry="11" fill="#2a0f0c"/>'
    b += circle(390, 690, 130, 'url(#lamp)') + house(335, 700, 1.15, '#ffe2b8', '#3f66c4') + house(408, 690, 1.5, '#ff7f8f', '#5b2a86') + house(476, 700, .95, '#fff1a8', '#1f8a62')
    for x, y, s in [(300, 722, 1), (372, 730, 1.25), (452, 728, .9), (516, 716, 1)]: b += f'<g transform="translate({x} {y}) scale({s})"><path d="M0 -44L16 -8H8L20 12H-20L-8 -8H-16Z" fill="#14705a"/></g>'
    r = random.Random(5)
    for _ in range(130): b += circle(r.uniform(0, W), r.uniform(0, H), r.uniform(1.5, 3.6), '#fff', r.uniform(.5, .95))
    return d, b

# ---- pieces shared by the scenes below
_defs, _n = [], [0]
def _id():
    _n[0] += 1
    return f'g{_n[0]}'
def lg(*colours, x2=0, y2=1):
    i = _id(); _defs.append(grad(i, [(k / (len(colours) - 1), c) for k, c in enumerate(colours)], x2, y2)); return f'url(#{i})'
def halo(x, y, r, c, o=.8):
    i = _id(); _defs.append(glow(i, c, o)); return circle(x, y, r, f'url(#{i})')
def sky(*colours): return f'<rect width="{W}" height="{H}" fill="{lg(*colours)}"/>'
def rect(x, y, w, h, f, r=0, extra=''): return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r}" fill="{f}" {extra}/>'
def oval(x, y, rx, ry, f, o=1, extra=''): return f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{f}" opacity="{o}" {extra}/>'
def line(d, c, w=4, o=1): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" opacity="{o}"/>'
def g(x, y, body, s=1, rot=0): return f'<g transform="translate({x:.1f} {y:.1f}) rotate({rot}) scale({s})">{body}</g>'
def star5(x, y, r, c):
    pts = ' '.join(f'{x + (r if k % 2 == 0 else r * .45) * math.sin(k * math.pi / 5):.1f},{y - (r if k % 2 == 0 else r * .45) * math.cos(k * math.pi / 5):.1f}' for k in range(10))
    return f'<polygon points="{pts}" fill="{c}"/>'
def hills(y, c, amp=60, seed=1):
    r = random.Random(seed)
    return path(f'M0 {y}C150 {y - amp * r.uniform(.6, 1.6):.0f} 250 {y + amp * r.uniform(.2, 1):.0f} 380 {y - amp * r.uniform(0, .8):.0f}S540 {y - amp:.0f} 600 {y - 10}V{H}H0Z', c)
def waves(y, c, c2='#fff', rows=4, gap=42):
    out = rect(0, y, W, H - y, c)
    for k in range(rows):
        d = ''.join(f'M{x + (k % 2) * 40} {y + 18 + k * gap}q20 -16 40 0' for x in range(-40, W, 80))
        out += line(d, c2, 4, .55)
    return out
def sprinkle(n, x0, x1, y0, y1, colours, r0=3, r1=7, seed=1):
    r = random.Random(seed)
    return ''.join(circle(r.uniform(x0, x1), r.uniform(y0, y1), r.uniform(r0, r1), r.choice(colours), r.uniform(.7, 1)) for _ in range(n))
def person(x, y, s=1, shirt='#ff5d73', hair='#5a2d0c', skin='#ffd2a8'):
    return g(x, y, line('M-8 38L-10 66M8 38L10 66', '#243066', 9) + path('M-16 0Q0 -10 16 0L20 42H-20Z', shirt) + line('M-15 6L-28 30M15 6L28 30', skin, 7)
             + circle(0, -22, 18, skin) + path('M-19 -24Q-14 -48 8 -40Q22 -36 19 -20Q4 -34 -19 -24Z', hair) + circle(-6, -20, 2.2, '#222') + circle(7, -20, 2.2, '#222') + line('M-5 -11Q1 -7 7 -11', '#7a2f2f', 2), s)
def cat(x, y, s=1, c='#2b2140', eye='#ffe14d'):
    return g(x, y, line('M26 30q40 4 30 -40', c, 11) + path('M-28 44C-34 4 -18 -10 0 -10S34 4 28 44Z', c) + circle(0, -24, 22, c) + path('M-21 -32L-18 -58L-2 -44ZM21 -32L18 -58L2 -44Z', c)
             + oval(-8, -26, 5, 6, eye) + oval(8, -26, 5, 6, eye) + oval(-8, -26, 1.6, 5, '#111') + oval(8, -26, 1.6, 5, '#111') + path('M-3 -17h6l-3 4z', '#ff8fab'), s)
def bird(x, y, s=1, c='#ff5d73', rot=0):
    return g(x, y, path('M-24 0C-18 -18 14 -18 20 -4L36 -2L20 6C12 20 -14 20 -24 6L-42 12L-36 -2L-42 -12Z', c) + path('M-10 0Q4 -30 16 -4Z', '#ffd93d') + circle(10, -6, 3, '#111'), s, rot)
def fish(x, y, s=1, c='#ff8c42', rot=0):
    return g(x, y, path('M-26 0C-10 -22 20 -18 30 0C20 18 -10 22 -26 0L-44 -16V16Z', c) + circle(17, -4, 4, '#fff') + circle(18, -4, 2, '#111') + line('M0 -10Q8 0 0 10', '#fff', 2, .8), s, rot)
def balloon(x, y, r, c, string=90, dx=0):
    return line(f'M{x} {y + r * 1.15}q{14 + dx} {string / 2} {dx} {string}', '#fff', 2, .85) + oval(x, y, r, r * 1.18, c) + path(f'M{x - 7} {y + r * 1.15}h14l-7 9z', c) + oval(x - r * .35, y - r * .45, r * .17, r * .28, '#fff', .6)
def tree(x, y, s, leaf, trunk='#6b3a1f'):
    return g(x, y, path('M-9 0L-5 -62H5L9 0Z', trunk) + circle(0, -86, 38, leaf) + circle(-28, -68, 26, leaf) + circle(28, -70, 28, leaf), s)
def flowers(y0, y1, n=120, seed=2):
    r = random.Random(seed); out = ''
    for _ in range(n):
        x, y = r.uniform(0, W), r.uniform(y0, y1)
        out += line(f'M{x:.0f} {y:.0f}v14', '#0f6b45', 2) + circle(x, y, r.uniform(4, 8), r.choice(['#ff4f81', '#ffd93d', '#fff', '#ff8c42', '#b65cff'])) + circle(x, y, 2, '#5a2a00')
    return out
RAINBOW = ['#ff4d6d', '#ff9e3d', '#ffe14d', '#4fd67a', '#3bb7ff', '#8f6bff']

# ---- the scenes
def hourglass():
    b = sky('#ff7e5f', '#feb47b', '#ffe29a') + circle(470, 150, 60, '#fff3b0') + hills(640, '#f2a03d', 70, 3) + hills(720, '#e07a2f', 50, 8)
    b += rect(150, 150, 300, 34, '#7a3b1d', 10) + rect(150, 640, 300, 34, '#7a3b1d', 10) + line('M170 184V640M430 184V640', '#a85a28', 12)
    glass = 'M192 184H408C408 300 320 370 312 412C320 455 408 525 408 640H192C192 525 280 455 288 412C280 370 192 300 192 184Z'
    b += path(glass, '#bfefff', 'opacity=".55"') + path('M214 262H386C372 320 322 365 305 400H295C278 365 228 320 214 262Z', '#ffcf4d') + line('M300 405V575', '#ffcf4d', 5)
    b += path('M200 638C230 560 270 548 300 575C330 545 375 565 400 638Z', '#ffcf4d') + line(glass, '#fff', 4, .8)
    b += rect(232, 566, 26, 34, '#fff1d6') + path('M228 566l17-18 17 18z', '#e8453c') + line('M352 590v-44', '#14705a', 8) + line('M352 566h-14v-14M352 574h13v-14', '#14705a', 6)
    camel = path('M-50 0C-48 -34 -24 -22 -16 -44Q-4 -62 10 -40Q26 -60 38 -32L52 -30L60 -62L80 -58L74 -46L66 -48L60 -10L40 6Z', '#6b2f1a') + line('M-40 0v34M-20 0v34M24 4v30M42 2v32', '#6b2f1a', 7)
    b += g(120, 755, camel) + g(235, 778, camel, .65) + person(470, 745, .8, '#3a5bd9') + bird(110, 230, .8, '#7a2f6b') + bird(155, 275, .55, '#7a2f6b') + sprinkle(14, 292, 310, 430, 540, ['#ffcf4d'], 2, 3)
    return b

def fishrain():
    b = sky('#2d2a6e', '#6a5acd', '#a7c6ff') + cloud(120, 110, 1.6, '#e6e0ff') + cloud(420, 80, 2.0, '#cfc6ff') + cloud(300, 150, 1.2, '#fff')
    r = random.Random(4)
    for k in range(26): b += fish(r.uniform(30, 570), r.uniform(200, 620), r.uniform(.5, 1.05), r.choice(RAINBOW), 90 + r.uniform(-20, 20))
    b += waves(740, '#2b5fb8', '#cfe8ff', 3)
    b += path('M140 470C160 330 440 330 460 470Q420 440 380 470Q340 440 300 470Q260 440 220 470Q180 440 140 470Z', '#ff3b6b') + line('M300 372V352', '#7a1f3a', 8)
    b += line('M300 468V690q0 30 -34 22', '#5a3a29', 11) + person(335, 665, 1.5, '#ffd93d', '#222') + cat(190, 750, .9, '#1d1636') + rect(150, 790, 220, 24, '#8a4b2d', 12)
    return b

def booktree():
    b = sky('#ffd6e7', '#ffe9c2', '#c9f2e0') + circle(110, 140, 56, '#ff9e7a') + hills(700, '#6fcf97', 40, 5) + hills(760, '#2fa36b', 30, 9)
    b += path('M262 720C285 600 270 520 190 430L215 420C260 470 285 470 290 480C285 400 250 370 235 300L262 295C280 350 305 380 312 430C325 370 360 340 395 300L418 312C375 370 340 430 335 505C355 480 385 455 425 440L432 460C370 505 330 590 350 720Z', '#7a4a2b')
    r = random.Random(11)
    for k in range(46):
        x, y = 300 + r.gauss(0, 125), 300 + r.gauss(0, 82); c = r.choice(RAINBOW + ['#e8453c', '#1f8a8a'])
        b += g(x, y, path('M0 6Q-22 -14 -40 2V30Q-20 18 0 34Q20 18 40 30V2Q22 -14 0 6Z', c) + path('M0 10Q-18 -6 -34 6V25Q-18 17 0 28Q18 17 34 25V6Q18 -6 0 10Z', '#fff8ea') + line('M0 10V28M-26 12h18M-26 18h18M8 12h18M8 18h18', c, 1.6), r.uniform(.6, 1), r.uniform(-30, 30))
    b += person(420, 680, 1.25, '#3a7bd5', '#c9352f') + path('M400 700l22-8 22 8v16l-22-6-22 6z', '#fff') + cat(180, 705, .9, '#e8833a', '#2bd1a0')
    b += line('M470 470V560M505 470V560', '#a85a28', 3) + rect(462, 560, 52, 10, '#a85a28', 4) + bird(130, 380, .8, '#3a7bd5') + flowers(770, 850, 60)
    return b

def snail():
    b = sky('#0b1e4d', '#1f6f8b', '#7fd1ae') + stars(90, 420, seed=31) + circle(100, 130, 42, '#fff6d6') + waves(690, '#123b6b', '#8fe0ff', 4)
    b += path('M70 690C80 610 130 590 170 620C150 560 160 520 190 520C225 520 225 580 215 640C300 690 480 650 560 690Z', '#ffb4a2')
    b += line('M175 535L150 445M200 530L225 440', '#ffb4a2', 12) + circle(150, 440, 20, '#fff') + circle(225, 435, 20, '#fff') + circle(154, 443, 9, '#14133a') + circle(220, 438, 9, '#14133a') + line('M168 585q18 16 36 0', '#9c3d54', 5)
    b += circle(370, 545, 145, '#c2417a') + circle(385, 555, 105, '#ff8fab') + circle(397, 562, 68, '#ffc857') + circle(405, 567, 34, '#c2417a')
    beam = lg('#fff6b0', '#fff6b000', x2=1, y2=0)
    b += path('M392 215L600 130V320Z', beam, 'opacity=".75"') + path('M338 410L352 230H408L424 410Z', '#fff') + path('M345 320h70l3 36h-76zM350 262h60l2 26h-64z', '#e8453c') + rect(352, 195, 56, 38, '#ffe97a') + path('M345 195l35-42 35 42z', '#c9352f') + line('M340 232h80', '#c9352f', 7)
    b += g(500, 760, path('M-60 0h120l-24 30h-72z', '#e8453c') + path('M-4 -2V-70L44 -10Z', '#fff'), 1) + fish(120, 790, 1.1, '#ffd93d') + fish(230, 825, .7, '#ff8c42', 10) + person(330, 400, .55, '#4fd67a')
    return b

def keyforest():
    b = sky('#134e4a', '#2dd4bf', '#fef9c3') + halo(300, 360, 260, '#fff7a8') + hills(690, '#166534', 40, 4)
    def key(x, y, h, c, s=1):
        return g(x, y, line(f'M0 0V{-h}M0 -26h34M0 -58h24', c, 17) + f'<circle cx="0" cy="{-h - 46}" r="44" fill="none" stroke="{c}" stroke-width="20"/>' + circle(0, -h - 46, 12, c), s)
    b += key(75, 720, 330, '#0f766e', .8) + key(520, 710, 380, '#0f766e', .8) + key(180, 740, 400, '#f59e0b') + key(425, 735, 300, '#ec4899') + key(300, 700, 190, '#8b5cf6', .7)
    b += hills(760, '#14532d', 30, 12) + path('M262 860C300 780 270 740 310 690L330 692C305 740 360 790 345 860Z', '#fde68a')
    b += person(315, 760, .9, '#ef4444') + circle(352, 745, 14, '#fff7a8') + halo(352, 745, 60, '#fff7a8') + sprinkle(60, 20, 580, 420, 760, ['#fef08a'], 1.5, 3.5, 8)
    b += g(500, 790, rect(-34, -24, 68, 48, '#78350f', 6) + rect(-8, -8, 16, 20, '#fbbf24', 3) + line('M-20 -24a20 22 0 0 1 40 0', '#fbbf24', 7)) + bird(110, 190, .9, '#f43f5e') + cat(95, 795, .7, '#1e1b4b')
    return b

def pianoriver():
    b = sky('#6a11cb', '#f857a6', '#ffd194') + circle(300, 330, 120, '#fff1a8') + hills(470, '#7b2d8e', 90, 6) + hills(540, '#4a1d6b', 50, 2)
    b += path('M270 500C340 570 120 640 150 720C170 780 60 820 0 860H600C520 800 330 770 380 700C440 620 330 560 330 500Z', '#3bc9ff')
    for k in range(9):
        t = k / 8; y = 545 + t * 270; w = 60 + t * 330; x = 300 - 28 * math.sin(t * 5)
        b += path(f'M{x - w / 2:.0f} {y:.0f}h{w:.0f}l8 20h{-w - 16:.0f}z', '#fff') + ''.join(rect(x - w / 2 + w * j / 7 - w / 40, y, w / 20, 12, '#1b1038') for j in range(1, 7) if j != 3)
    b += person(285, 655, .95, '#ffe14d') + line('M470 330q-10 -60 30 -70v52', '#fff', 6) + circle(462, 332, 12, '#fff') + circle(492, 314, 12, '#fff')
    b += line('M105 280v-70l40 -12v66', '#ffe14d', 6) + circle(93, 282, 13, '#ffe14d') + circle(133, 266, 13, '#ffe14d') + tree(70, 600, 1.1, '#ff6fa5') + tree(540, 590, .9, '#ffb03a')
    b += stars(40, 220, seed=17) + fish(430, 800, .8, '#ff8c42', -15) + bird(210, 150, .6, '#fff')
    return b

def bulbballoon():
    b = sky('#38bdf8', '#bae6fd', '#fef3c7') + cloud(90, 190, 1.1, '#fff') + cloud(520, 330, 1.3, '#fff') + cloud(140, 560, .8, '#fff', .9) + hills(760, '#65a30d', 60, 14) + hills(815, '#3f6212', 30, 3)
    b += halo(300, 270, 270, '#fde047') + path('M300 70C185 70 105 155 105 260C105 350 195 400 225 495H375C405 400 495 350 495 260C495 155 415 70 300 70Z', '#fff3a3', 'opacity=".92"')
    b += line('M250 495V370l25-70 25 70 25-70 25 70v125', '#f97316', 7) + path('M225 495h150v22H225zM232 525h136v20H232zM240 553h120v18H240z', '#94a3b8') + line('M170 170q30 -60 90 -68', '#fff', 12, .9)
    b += line('M245 575L262 635M355 575L338 635', '#78350f', 4) + rect(250, 635, 100, 62, '#b45309', 12) + line('M250 655h100M250 675h100', '#78350f', 3) + person(282, 625, .55, '#ef4444') + cat(322, 628, .55, '#312e81')
    b += bird(480, 120, .9, '#ec4899') + bird(520, 165, .6, '#8b5cf6') + balloon(80, 400, 26, '#f43f5e', 70) + g(120, 735, rect(-24, -30, 48, 34, '#fff') + path('M-30 -30l30-26 30 26z', '#dc2626')) + tree(480, 760, .8, '#166534')
    return b

def watchrabbit():
    b = sky('#1e1b4b', '#5b21b6', '#f0abfc') + stars(110, 500, seed=44) + hills(720, '#4c1d95', 40, 7)
    b += halo(330, 300, 280, '#fef9c3', .6) + circle(330, 300, 175, '#fbbf24') + circle(330, 300, 150, '#fffbeb') + rect(310, 98, 40, 34, '#fbbf24', 8) + f'<circle cx="330" cy="80" r="24" fill="none" stroke="#fbbf24" stroke-width="10"/>'
    for k in range(12):
        a = k * math.pi / 6; b += line(f'M{330 + 122 * math.sin(a):.0f} {300 - 122 * math.cos(a):.0f}L{330 + 138 * math.sin(a):.0f} {300 - 138 * math.cos(a):.0f}', '#7c2d12', 8 if k % 3 == 0 else 4)
    b += line('M330 300V190M330 300L405 340', '#7c2d12', 10) + circle(330, 300, 14, '#dc2626')
    b += oval(170, 660, 74, 92, '#fff') + circle(170, 545, 55, '#fff') + oval(140, 458, 18, 66, '#fff', 1, 'transform="rotate(-12 140 458)"') + oval(197, 458, 18, 66, '#fff', 1, 'transform="rotate(12 197 458)"')
    b += oval(140, 460, 8, 46, '#fda4af', 1, 'transform="rotate(-12 140 460)"') + oval(197, 460, 8, 46, '#fda4af', 1, 'transform="rotate(12 197 460)"') + circle(152, 535, 7, '#111') + circle(190, 535, 7, '#111') + path('M164 556h14l-7 9z', '#f472b6')
    b += path('M120 610q50 24 100 0l16 110H104z', '#dc2626') + circle(170, 640, 6, '#fde047') + circle(170, 670, 6, '#fde047') + oval(130, 752, 40, 18, '#fff') + oval(215, 752, 40, 18, '#fff')
    b += line('M228 640Q300 640 300 470', '#fbbf24', 4) + g(430, 745, rect(-50, -8, 100, 16, '#92400e', 6) + rect(-30, -60, 60, 52, '#111827', 4) + rect(-30, -26, 60, 10, '#f43f5e'), 1.1) + flowers(790, 852, 70, 9)
    return b

def turtle():
    b = sky('#fda4af', '#fcd34d', '#a5f3fc') + circle(470, 150, 55, '#fff7cc') + cloud(130, 140, 1.2, '#fff') + waves(520, '#0ea5e9', '#e0f2fe', 7)
    b += path('M95 600C110 420 460 400 495 600Z', '#15803d') + ''.join(path(f'M{x} {y}l26 -20 30 6 8 30 -32 20 -28 -8z', '#4ade80', 'opacity=".85"') for x, y in [(150, 535), (235, 490), (330, 495), (405, 540), (265, 545), (190, 570)])
    b += oval(295, 600, 205, 30, '#a16207') + path('M470 590C500 520 570 520 570 570C570 610 520 630 485 615Z', '#86efac') + circle(535, 558, 9, '#111') + line('M520 592q22 8 38 -6', '#14532d', 5)
    b += path('M130 610q-80 20 -70 70q60 -5 105 -55zM385 615q20 75 90 75q-5 -55 -40 -80z', '#86efac')
    b += house(215, 455, 1.15, '#fff1d6', '#e11d48') + house(300, 428, 1.5, '#fde68a', '#7c3aed') + house(385, 458, 1.0, '#fecdd3', '#0f766e') + tree(160, 505, .7, '#f97316') + tree(445, 500, .65, '#ec4899')
    b += line('M300 345V300', '#78350f', 4) + path('M300 300l46 12-46 14z', '#ef4444') + balloon(110, 290, 28, '#8b5cf6', 80) + fish(150, 760, 1.2, '#fb923c') + fish(420, 800, .8, '#f43f5e', 8) + bird(430, 260, .7, '#1e3a8a') + g(80, 520, path('M-34 0h68l-14 20h-40z', '#fff') + path('M0 0V-42l28 36z', '#f43f5e'))
    return b

def puppet():
    b = sky('#7f1d1d', '#be123c', '#fb923c') + halo(300, 420, 280, '#fef08a', .6)
    b += path('M0 0H150C130 200 150 480 60 700H0ZM600 0H450C470 200 450 480 540 700H600Z', '#450a0a') + path('M0 0H600V90Q550 140 500 90Q450 140 400 90Q350 140 300 90Q250 140 200 90Q150 140 100 90Q50 140 0 90Z', '#7f1d1d')
    b += rect(0, 700, 600, 160, '#78350f') + ''.join(line(f'M{x} 700L{x - 60} 860', '#451a03', 4) for x in range(40, 700, 80))
    b += path('M210 0Q230 60 215 100L300 150L390 100Q372 55 392 0Z', '#fcd9b8') + line('M195 130L405 130', '#92400e', 14) + line('M215 135L225 480M300 150V305M385 135L378 478', '#fff', 2.5)
    b += oval(300, 360, 55, 62, '#fde7c7') + circle(280, 350, 9, '#111') + circle(322, 350, 9, '#111') + circle(264, 382, 13, '#fb7185') + circle(338, 382, 13, '#fb7185') + line('M275 396q26 22 50 0', '#991b1b', 5) + path('M240 335Q250 265 300 282Q350 262 362 335Q325 305 300 318Q275 305 240 335Z', '#ea580c')
    b += path('M250 425H350L372 570H228Z', '#2563eb') + circle(300, 460, 8, '#fde047') + circle(300, 495, 8, '#fde047') + circle(300, 530, 8, '#fde047') + line('M252 440L225 478M348 440L378 478', '#fde7c7', 16) + line('M268 570L255 668M332 570L360 660', '#fde7c7', 18) + oval(250, 678, 30, 14, '#111') + oval(366, 670, 30, 14, '#111')
    b += g(120, 760, path('M-30 -6q30 -22 60 0l-6 34h-48z', '#e11d48') + circle(0, -30, 20, '#fde7c7') + path('M-24 -40L0 -78L24 -40Z', '#7c3aed'), 1, -20) + star5(470, 770, 26, '#fde047') + cat(515, 640, .8, '#1c1917') + line('M150 640l40-40', '#cbd5e1', 6) + line('M140 600q20 0 40 22', '#cbd5e1', 5)
    return b

def cloudcage():
    b = sky('#fecaca', '#fbcfe8', '#c7d2fe') + sprinkle(60, 0, 600, 0, 600, ['#fff'], 2, 5, 3) + rect(0, 700, 600, 160, '#7c3aed') + ''.join(rect(x, 700, 40, 160, '#8b5cf6') for x in range(0, 600, 80))
    b += line('M300 0V140', '#a16207', 7) + circle(300, 140, 18, '#fbbf24')
    b += path('M150 620V350C150 235 215 160 300 160S450 235 450 350V620Z', '#fff7ed', 'opacity=".45"') + cloud(300, 440, 2.0, '#fff') + circle(262, 425, 8, '#1e293b') + circle(330, 425, 8, '#1e293b') + line('M270 458q26 -16 52 0', '#1e293b', 5) + line('M230 505l-8 22M280 512l-8 26M345 512l-8 24M385 500l-8 22', '#38bdf8', 7)
    b += ''.join(line(f'M{x} 620V{y}Q{x} 200 300 162', '#d97706', 7) for x, y in [(150, 350), (200, 330), (250, 320), (350, 320), (400, 330), (450, 350)]) + line('M300 162V310M150 350h300', '#d97706', 6) + rect(135, 612, 330, 34, '#b45309', 12) + oval(300, 660, 185, 20, '#92400e')
    b += oval(215, 560, 30, 12, '#0ea5e9', .8) + bird(505, 560, 1.2, '#f59e0b') + g(120, 735, f'<circle r="26" fill="none" stroke="#fbbf24" stroke-width="12"/>' + line('M26 0H90M68 0v20M86 0v16', '#fbbf24', 12), 1, 8) + cat(480, 755, 1.0, '#fff7ed', '#2563eb') + balloon(80, 220, 30, '#f43f5e', 110)
    return b

def stairs():
    b = sky('#0f172a', '#4338ca', '#f9a8d4') + stars(120, 520, seed=50) + circle(470, 110, 48, '#fef9c3') + cloud(110, 780, 2.2, '#ddd6fe') + cloud(470, 820, 2.4, '#fbcfe8')
    for k in range(17):
        a = k * .62; x = 300 + math.sin(a) * (150 - k * 5); y = 760 - k * 37; w = 150 - k * 5.5
        b += path(f'M{x - w / 2:.0f} {y}h{w:.0f}l14 16h{-w:.0f}z', RAINBOW[k % 6]) + path(f'M{x - w / 2 + 14:.0f} {y + 16}h{w:.0f}v10h{-w:.0f}z', '#1e1b4b', 'opacity=".5"')
    b += halo(300 + math.sin(10.6) * 60, 105, 110, '#fff7a8') + rect(265 + math.sin(10.6) * 60, 70, 54, 88, '#fef08a', 24) + person(340, 640, .8, '#f43f5e') + cat(228, 486, .6, '#fff', '#0ea5e9')
    b += balloon(110, 330, 34, '#fbbf24', 100) + g(500, 470, rect(-30, -22, 60, 44, '#f472b6', 6) + line('M0 -22V22M-30 0h60', '#fef08a', 7)) + g(90, 600, line('M0 0v-60', '#cbd5e1', 6) + path('M-26 -60h52l-8-34h-36z', '#fbbf24') + halo(0, -55, 55, '#fde047'))
    return b

def deepsea():
    b = sky('#67e8f9', '#0369a1', '#0c1445') + ''.join(path(f'M{x} 0L{x + 60} 0L{x - 40} 700L{x - 130} 700Z', '#fff', 'opacity=".07"') for x in [120, 300, 480])
    b += circle(430, 560, 190, '#7c3aed') + circle(380, 500, 70, '#fff') + circle(372, 505, 40, '#facc15') + circle(368, 508, 20, '#111') + circle(360, 496, 8, '#fff') + line('M300 640Q220 700 150 650M330 690Q260 780 160 760M420 740Q400 840 330 860M520 700Q560 790 600 790', '#7c3aed', 34)
    b += g(205, 300, oval(0, 0, 120, 58, '#fbbf24') + rect(-20, -92, 55, 45, '#f59e0b', 10) + line('M8 -92v-30h26', '#f59e0b', 11) + circle(-55, 0, 22, '#bae6fd') + circle(8, 0, 22, '#bae6fd') + circle(66, 0, 18, '#bae6fd') + person(8, 8, .38, '#e11d48') + path('M118 0l34 -34v68z', '#f59e0b'))
    b += sprinkle(30, 330, 420, 40, 260, ['#e0f2fe'], 4, 10, 12) + fish(500, 150, 1.1, '#f43f5e', 180) + fish(100, 480, .8, '#4ade80') + ''.join(fish(60 + k * 38, 120 + (k % 3) * 24, .45, '#fde047') for k in range(7))
    b += hills(800, '#fcd34d', 30, 2) + ''.join(line(f'M{x} 830q-24 -50 0 -90q24 -45 0 -88', '#22c55e', 13) for x in [40, 90, 560]) + g(150, 815, path('M-40 0V-26q40 -26 80 0V0Z', '#b45309') + rect(-8, -22, 16, 16, '#fde047') + circle(-20, -36, 8, '#fde047') + circle(16, -38, 8, '#fde047'))
    return b

def handplanet():
    b = sky('#020617', '#312e81', '#be185d') + stars(220, 700, seed=63) + halo(120, 190, 150, '#22d3ee', .5)
    b += circle(300, 330, 160, lg('#22d3ee', '#2563eb')) + path('M205 250q60 -40 110 -5q-10 40 -55 45q-20 40 -55 10zM330 330q60 -20 100 20q-20 60 -70 60q-45 -30 -30 -80zM230 400q35 5 40 40q-25 25 -50 -5z', '#4ade80')
    b += oval(300, 330, 245, 52, 'none', 1, 'stroke="#fbbf24" stroke-width="13" transform="rotate(-16 300 330)"') + house(285, 185, .8, '#fff', '#e11d48') + tree(345, 185, .45, '#16a34a') + person(235, 195, .45, '#facc15')
    b += path('M120 860V690C60 640 45 580 80 560C105 548 135 580 165 610C150 540 150 480 185 478C215 478 222 540 232 585C230 500 245 455 278 458C312 462 308 530 306 590C322 520 345 480 374 490C402 502 385 560 372 615C400 575 440 545 458 570C475 600 420 680 400 730V860Z', lg('#fdba74', '#c2410c'))
    b += line('M175 690q70 30 150 5', '#9a3412', 5) + circle(505, 130, 38, '#fde68a') + circle(95, 460, 20, '#f472b6') + g(500, 520, path('M0 -50q26 30 18 70h-36q-8 -40 18 -70z', '#e2e8f0') + circle(0, -12, 9, '#38bdf8') + path('M-18 20l-14 22 18 -6zM18 20l14 22 -18 -6zM-8 22l8 36 8 -36z', '#f97316'), 1, 30)
    return b

def rainbowtrain():
    b = sky('#a5f3fc', '#e0f2fe', '#fbcfe8') + cloud(100, 150, 1.4, '#fff') + cloud(470, 100, 1.0, '#fff')
    for k, c in enumerate(RAINBOW): b += line(f'M-40 {650 + k * 17}C140 {330 + k * 17} 420 {300 + k * 17} 660 {520 + k * 17}', c, 18)
    car = lambda x, y, c, a: g(x, y, rect(-42, -62, 84, 54, c, 10) + rect(-30, -52, 24, 22, '#fef9c3', 4) + rect(6, -52, 24, 22, '#fef9c3', 4) + circle(-22, -4, 14, '#1e293b') + circle(22, -4, 14, '#1e293b') + circle(-22, -4, 5, '#fff') + circle(22, -4, 5, '#fff'), 1, a)
    b += car(95, 535, '#8b5cf6', -34) + car(195, 482, '#f59e0b', -20) + car(298, 455, '#10b981', -6)
    b += g(405, 458, rect(-52, -58, 96, 50, '#e11d48', 12) + rect(-52, -96, 42, 46, '#be123c', 8) + rect(14, -96, 18, 40, '#1e293b', 3) + rect(8, -104, 30, 12, '#1e293b', 3) + circle(46, -34, 18, '#fde047') + circle(-30, -4, 18, '#1e293b') + circle(18, -4, 14, '#1e293b') + rect(-44, -86, 26, 24, '#fef9c3', 4) + person(-31, -72, .35, '#2563eb'), 1, 8)
    b += circle(435, 320, 22, '#fff') + circle(462, 285, 30, '#fff') + circle(505, 250, 40, '#fff') + hills(770, '#4ade80', 50, 10) + flowers(780, 850, 70, 4) + tree(70, 800, 1.0, '#f472b6') + tree(525, 805, .8, '#fb923c') + bird(250, 180, .8, '#f43f5e') + star5(150, 300, 22, '#fde047') + cat(300, 790, .8, '#475569')
    return b

def starfisher():
    b = sky('#030712', '#1e3a8a', '#7e22ce') + stars(200, 760, seed=71) + halo(430, 640, 240, '#38bdf8', .5)
    b += circle(150, 790, 190, '#94a3b8') + circle(90, 700, 28, '#64748b') + circle(200, 760, 40, '#64748b') + circle(120, 830, 20, '#64748b')
    b += g(210, 555, rect(-48, -10, 96, 98, '#f8fafc', 34) + rect(-66, 0, 26, 60, '#cbd5e1', 10) + circle(0, -56, 58, '#f8fafc') + circle(6, -56, 42, lg('#38bdf8', '#1e1b4b')) + path('M-18 -76q14 -18 34 -12', '#fff') + line('M30 20L90 -10', '#f8fafc', 22) + line('M-24 86v44M24 86v44', '#f8fafc', 28) + rect(-14, 14, 30, 22, '#ef4444', 4), 1.05)
    b += line('M295 570L440 250', '#d97706', 8) + line('M440 250Q480 330 470 620', '#e2e8f0', 2.5) + halo(470, 650, 80, '#fde047') + star5(470, 650, 42, '#fde047') + circle(458, 645, 4, '#111') + circle(482, 645, 4, '#111') + line('M460 662q10 8 20 0', '#111', 3)
    b += g(395, 800, path('M-46 -40h92l-10 66h-72z', '#a16207') + line('M-46 -40q46 -34 92 0', '#a16207', 6) + star5(-18, -46, 20, '#fde047') + star5(16, -44, 24, '#fb923c') + star5(0, -62, 17, '#f472b6'))
    b += circle(110, 160, 58, '#fb7185') + oval(110, 160, 96, 20, 'none', 1, 'stroke="#fde68a" stroke-width="9" transform="rotate(-20 110 160)"') + fish(330, 130, 1.0, '#34d399', -12) + cat(80, 575, .65, '#f59e0b', '#0f172a')
    return b

def cactusparty():
    b = sky('#fb7185', '#fdba74', '#fef08a') + circle(120, 150, 62, '#fff7cc') + hills(660, '#f59e0b', 60, 15) + hills(740, '#d97706', 40, 4)
    b += rect(250, 330, 110, 400, '#16a34a', 55) + path('M255 520H205q-45 0 -45 -45V390q0 -28 30 -28t30 28v60q0 12 12 12h23zM355 580h45q45 0 45 -45V450q0 -28 -30 -28t-30 28v55q0 12 -12 12h-18z', '#22c55e')
    for x, y in [(272, 380), (330, 420), (285, 470), (340, 530), (275, 570), (320, 640), (190, 420), (415, 480), (285, 700)]: b += line(f'M{x} {y}l-9 -7M{x} {y}l10 -6', '#fef9c3', 3)
    b += circle(283, 420, 11, '#111') + circle(327, 420, 11, '#111') + circle(286, 416, 4, '#fff') + circle(330, 416, 4, '#fff') + line('M285 455q20 20 40 0', '#14532d', 6)
    b += path('M258 345L305 240L352 345Z', '#7c3aed') + line('M270 322h70M284 292h42', '#fde047', 7) + circle(305, 236, 13, '#f43f5e')
    b += balloon(110, 330, 52, '#3b82f6', 160, 40) + balloon(485, 270, 58, '#ec4899', 190, -40) + balloon(440, 150, 40, '#8b5cf6', 130) + balloon(175, 205, 36, '#10b981', 110)
    b += g(465, 740, rect(-55, -34, 110, 50, '#fbcfe8', 8) + path('M-55 -34h110v14q-14 18 -28 0q-14 18 -28 0q-14 18 -28 0q-14 18 -26 0z', '#fff') + line('M-20 -36v-24M20 -36v-24', '#38bdf8', 6) + circle(-20, -66, 6, '#f97316') + circle(20, -66, 6, '#f97316'))
    b += sprinkle(90, 20, 580, 60, 640, RAINBOW, 3, 6, 13) + g(130, 760, rect(-34, -34, 68, 68, '#ef4444', 6) + rect(-7, -34, 14, 68, '#fde047') + line('M0 -34q-24 -26 -30 -4M0 -34q24 -26 30 -4', '#fde047', 8))
    return b

def octojuggler():
    b = sky('#4a044e', '#a21caf', '#fb923c') + stars(70, 420, seed=82) + halo(300, 480, 260, '#fde68a', .55)
    b += path('M0 0H110Q80 220 0 330ZM600 0H490Q520 220 600 330Z', '#831843') + rect(0, 720, 600, 140, '#7f1d1d') + ''.join(path(f'M{x} 720h40l-30 140h-40z', '#fde68a') for x in range(0, 700, 80))
    for d in ['M230 560C130 580 90 500 120 420', 'M250 600C160 680 70 640 60 560', 'M270 620C230 730 150 740 120 690', 'M330 620C370 730 450 740 480 690', 'M350 600C440 680 530 640 540 560', 'M370 560C470 580 510 500 480 420', 'M285 625C290 700 260 745 215 745', 'M315 625C310 700 340 745 385 745']: b += line(d, '#f43f5e', 34)
    b += oval(300, 500, 110, 130, '#fb7185') + circle(262, 500, 24, '#fff') + circle(338, 500, 24, '#fff') + circle(266, 504, 12, '#111') + circle(334, 504, 12, '#111') + line('M268 560q32 30 64 0', '#9f1239', 7) + circle(235, 545, 16, '#f43f5e') + circle(365, 545, 16, '#f43f5e')
    b += rect(250, 330, 100, 70, '#1e1b4b', 8) + rect(225, 392, 150, 18, '#1e1b4b', 8) + rect(250, 372, 100, 18, '#fde047')
    for x, y, r, c in [(115, 375, 36, '#38bdf8'), (160, 225, 30, '#4ade80'), (300, 160, 44, '#fbbf24'), (440, 225, 26, '#c084fc'), (487, 375, 32, '#f97316')]: b += halo(x, y, r * 2, c, .5) + circle(x, y, r, c) + circle(x - r * .3, y - r * .3, r * .22, '#fff', .7)
    b += oval(300, 160, 70, 14, 'none', 1, 'stroke="#fff7ed" stroke-width="7" transform="rotate(-15 300 160)"') + line('M130 330Q150 200 260 160M340 160Q460 200 480 330', '#fff', 3, .5) + person(85, 775, .8, '#2563eb') + cat(520, 780, .8, '#111827')
    return b

def chesscrown():
    b = sky('#111827', '#4c1d95', '#db2777') + halo(420, 220, 220, '#fde047', .55)
    for row in range(6):
        y0 = 560 + (row / 6) ** 1.35 * 300; y1 = 560 + ((row + 1) / 6) ** 1.35 * 300
        for col in range(-5, 5):
            x = lambda c, y: 300 + c * (50 + (y - 560) * .42)
            b += path(f'M{x(col, y0):.0f} {y0:.0f}L{x(col + 1, y0):.0f} {y0:.0f}L{x(col + 1, y1):.0f} {y1:.0f}L{x(col, y1):.0f} {y1:.0f}Z', '#fef3c7' if (row + col) % 2 else '#7c2d12')
    b += path('M250 600L210 330Q170 280 205 255L600 40V420L330 600Z', '#000', 'opacity=".35"')
    b += g(230, 610, oval(0, 60, 85, 20, '#000', .35) + path('M-62 60Q-60 20 -28 12L-20 -90Q-48 -100 -40 -120H40Q48 -100 20 -90L28 12Q60 20 62 60Z', '#f8fafc') + circle(0, -150, 34, '#f8fafc') + circle(-12, -154, 5, '#111') + circle(12, -154, 5, '#111') + line('M-10 -136q10 6 20 0', '#111', 3), 1.1)
    b += g(235, 350, path('M-70 30L-84 -60L-38 -18L0 -80L38 -18L84 -60L70 30Z', '#fbbf24') + rect(-72, 24, 144, 24, '#f59e0b', 6) + circle(-84, -64, 11, '#ef4444') + circle(0, -86, 13, '#3b82f6') + circle(84, -64, 11, '#10b981') + circle(0, 36, 9, '#ef4444') + circle(-40, 36, 6, '#fff') + circle(40, 36, 6, '#fff'), 1, -8)
    horse = path('M-34 60H34L26 20C48 -20 36 -70 -2 -78L-8 -98L-20 -76C-48 -60 -54 -30 -50 -12L-24 -22L-6 -32C-10 -6 -34 4 -26 22Z', '#111827') + circle(-12, -54, 5, '#fde047')
    b += g(470, 680, horse, 1.25) + g(100, 560, path('M-24 40H24L12 -20L22 -34H-22L-12 -20Z', '#111827') + circle(0, -48, 18, '#111827'), 1) + g(420, 800, path('M-60 8Q-20 -24 40 -8L56 -30L66 -6L50 20Q-10 36 -60 8Z', '#f8fafc'), .9, 14) + stars(40, 300, seed=90)
    return b

def paperboat():
    b = sky('#fde68a', '#f9a8d4', '#818cf8') + circle(140, 180, 70, '#fff7ed') + halo(140, 180, 170, '#fff7ed')
    for x, y, s, c in [(90, 560, 2.0, '#fbcfe8'), (480, 540, 2.3, '#e9d5ff'), (300, 640, 2.8, '#fff'), (80, 720, 2.6, '#c7d2fe'), (500, 730, 2.8, '#fbcfe8'), (290, 820, 3.2, '#e0e7ff')]: b += cloud(x, y, s, c)
    b += path('M120 520H480L420 630H190Z', '#fff') + path('M120 520L300 560L190 630Z', '#e2e8f0') + path('M300 270L395 520H205Z', '#f8fafc') + path('M300 270L300 520H205Z', '#e2e8f0') + line('M300 270V222', '#78350f', 5) + path('M300 222l56 14-56 18z', '#e11d48')
    b += person(380, 490, .75, '#2563eb', '#f59e0b') + line('M396 480L470 380', '#78350f', 4) + line('M470 380Q505 480 500 600', '#475569', 2) + fish(502, 615, .9, '#f97316', -90) + cat(215, 488, .7, '#334155')
    plane = lambda x, y, s, a: g(x, y, path('M-40 0L44 -22L6 28L-2 8Z', '#fff') + path('M-2 8L44 -22L6 28Z', '#cbd5e1'), s, a)
    b += plane(480, 150, 1.2, -8) + plane(400, 240, .8, 4) + plane(100, 360, .7, -18) + line('M60 380Q20 400 40 430M360 262Q320 285 330 320', '#fff', 3, .8) + bird(230, 130, .7, '#7c3aed')
    return b

def lockedheart():
    b = sky('#164e63', '#0f766e', '#86efac') + halo(300, 400, 280, '#fecdd3', .7) + sprinkle(80, 0, 600, 0, 860, ['#fef9c3', '#fda4af'], 2, 4, 21)
    heart = 'M300 640C150 540 90 450 100 340C110 235 250 210 300 320C350 210 490 235 500 340C510 450 450 540 300 640Z'
    b += path(heart, lg('#fb7185', '#be123c')) + path('M150 320q10 -55 75 -55', '#fff', 'opacity=".45"')
    chain = lambda x0, y0, x1, y1: ''.join(oval(x0 + (x1 - x0) * k / 13, y0 + (y1 - y0) * k / 13, 24, 13, 'none', 1, f'stroke="{"#cbd5e1" if k % 2 else "#94a3b8"}" stroke-width="9" transform="rotate({math.degrees(math.atan2(y1 - y0, x1 - x0)):.0f} {x0 + (x1 - x0) * k / 13:.0f} {y0 + (y1 - y0) * k / 13:.0f})"') for k in range(14))
    b += chain(60, 270, 540, 520) + chain(540, 270, 60, 520)
    b += line('M262 395V365a38 40 0 0 1 76 0v30', '#fbbf24', 17) + rect(238, 390, 124, 105, '#f59e0b', 18) + circle(300, 432, 14, '#451a03') + path('M292 436h16l8 36h-32z', '#451a03')
    b += bird(455, 700, 1.4, '#38bdf8', -18) + g(502, 668, f'<circle r="15" fill="none" stroke="#fde047" stroke-width="8"/>' + line('M15 0H56M40 0v13M54 0v11', '#fde047', 8), 1, 25)
    b += line('M300 640Q285 740 200 770Q120 800 110 860', '#14532d', 12) + ''.join(oval(x, y, 24, 11, '#22c55e', 1, f'transform="rotate({a} {x} {y})"') for x, y, a in [(268, 700, -30), (300, 718, 35), (205, 755, -45), (150, 800, 30)])
    b += g(120, 150, circle(0, 0, 30, '#f472b6') + circle(0, 0, 16, '#fbbf24')) + g(480, 130, circle(0, 0, 24, '#a78bfa') + circle(0, 0, 12, '#fef08a')) + flowers(800, 852, 40, 31)
    return b

def flowervolcano():
    b = sky('#7dd3fc', '#e0f2fe', '#fef9c3') + cloud(100, 120, 1.0, '#fff') + cloud(500, 170, 1.3, '#fff')
    b += path('M40 700L230 360H370L560 700Z', lg('#a78bfa', '#4c1d95')) + path('M230 360h140l22 40-30-8-18 34-28-34-24 52-20-48-34 20z', '#f472b6')
    r = random.Random(33)
    for k in range(80):
        a = r.uniform(-1.25, 1.25); d = r.uniform(40, 290); x, y = 300 + d * math.sin(a), 350 - d * math.cos(a) * .9 + (d / 90) ** 2 * 7; c = r.choice(['#f43f5e', '#fb923c', '#facc15', '#ec4899', '#8b5cf6', '#fff']); s = r.uniform(.6, 1.5)
        b += g(x, y, ''.join(circle(11 * math.cos(j * 1.257), 11 * math.sin(j * 1.257), 8, c) for j in range(5)) + circle(0, 0, 6, '#fde047' if c != '#facc15' else '#b45309'), s)
    b += hills(700, '#4ade80', 40, 18) + hills(770, '#16a34a', 30, 6) + house(120, 735, 1.3, '#fff', '#e11d48') + house(190, 750, .9, '#fde68a', '#2563eb') + person(430, 755, .9, '#f97316')
    b += line('M455 740L470 700', '#78350f', 4) + path('M440 702q30 -40 62 0z', '#38bdf8') + cat(350, 790, .8, '#fff7ed', '#16a34a') + flowers(795, 855, 80, 41) + bird(80, 300, .8, '#2563eb') + bird(525, 330, .6, '#e11d48', -10)
    return b

def mushrooms():
    b = sky('#052e16', '#065f46', '#a3e635') + halo(430, 160, 190, '#fef9c3', .7) + circle(430, 160, 46, '#fef9c3') + hills(700, '#14532d', 40, 22)
    def shroom(x, y, s, cap, door=True):
        out = path('M-34 0Q-24 -50 -30 -100H30Q24 -50 34 0Z', '#fef3c7') + path('M-95 -96C-90 -200 90 -200 95 -96Q0 -70 -95 -96Z', cap) + ''.join(circle(a, c, d, '#fff', .92) for a, c, d in [(-52, -130, 13), (-8, -162, 17), (40, -135, 11), (68, -108, 8), (4, -112, 9)])
        if door: out += path('M-14 0V-26a14 14 0 0 1 28 0V0Z', '#78350f') + circle(0, -60, 13, '#fde047') + line('M-13 -60h26M0 -73v26', '#78350f', 3)
        return g(x, y, out, s)
    b += shroom(110, 640, 1.2, '#7c3aed') + shroom(500, 650, 1.0, '#f97316') + shroom(300, 700, 2.1, '#dc2626') + shroom(140, 790, .65, '#0ea5e9') + shroom(480, 800, .8, '#ec4899') + hills(815, '#052e16', 20, 3)
    b += person(222, 755, .75, '#2563eb') + path('M205 722L222 680L240 722Z', '#dc2626') + path('M208 738q14 24 28 0l-14 34z', '#f8fafc') + sprinkle(90, 20, 580, 240, 780, ['#fef08a', '#a7f3d0'], 1.5, 4, 55)
    b += g(400, 825, path('M-30 0q-4 -34 30 -34t30 34z', '#a16207') + circle(34, -8, 14, '#fdba74') + circle(38, -10, 3, '#111') + line('M-20 -20l-6 -14M-4 -30l-2 -16M14 -28l4 -14', '#78350f', 4)) + line('M60 250q90 40 190 0', '#a3e635', 3, .6) + bird(150, 262, .7, '#fbbf24')
    return b

def mirrorcat():
    b = sky('#312e81', '#c026d3', '#fb923c') + circle(300, 300, 105, '#fde68a') + stars(50, 220, seed=95) + hills(450, '#581c87', 110, 25)
    b += hills(500, '#3b0764', 40, 4) + waves(520, '#4338ca', '#c4b5fd', 6, 52)
    b += rect(0, 500, 600, 34, '#166534') + ''.join(line(f'M{x} 505q-6 -22 -14 -30M{x} 505q4 -24 12 -34', '#4ade80', 4) for x in range(20, 600, 46))
    b += cat(300, 458, 1.7, '#fb923c', '#16a34a')
    tiger = g(0, 0, line('M60 -40q80 -10 55 70', '#f97316', 24) + path('M-62 -80C-74 10 -40 40 0 40S74 10 62 -80Z', '#f97316') + circle(0, 78, 58, '#f97316') + path('M-55 98L-48 158L-10 128ZM55 98L48 158L10 128Z', '#f97316') + oval(-22, 80, 13, 15, '#fde047') + oval(22, 80, 13, 15, '#fde047') + oval(-22, 80, 4, 12, '#111') + oval(22, 80, 4, 12, '#111') + oval(0, 52, 32, 20, '#fff7ed') + path('M-8 56h16l-8 -9z', '#111')
                  + line('M-30 130l8 -22M0 138v-24M30 130l-8 -22M-58 -20h28M58 -20h-28M-55 -50h26M55 -50h-26M-56 80h20M56 80h-20', '#1c1917', 9))
    b += g(300, 610, tiger, 1.15) + line('M150 600h80M390 645h90M120 700h100M380 760h110M230 820h130', '#c4b5fd', 5, .6) + tree(70, 500, 1.2, '#be185d') + tree(535, 500, 1.0, '#7c3aed') + fish(110, 780, .9, '#fde047') + g(480, 700, oval(0, 0, 42, 14, '#22c55e') + circle(0, -10, 14, '#f9a8d4')) + bird(140, 160, .7, '#fff')
    return b

def kitehouse():
    b = sky('#2563eb', '#7dd3fc', '#fef9c3') + cloud(80, 260, 1.2, '#fff') + cloud(500, 470, 1.5, '#fff') + cloud(140, 620, .9, '#fff') + hills(760, '#65a30d', 60, 28) + hills(815, '#3f6212', 25, 7)
    b += path('M390 60L500 160L420 300L310 190Z', '#f43f5e') + path('M390 60L420 300L500 160Z', '#fb923c') + path('M310 190L500 160L420 300Z', '#facc15') + line('M390 60L420 300M310 190L500 160', '#7c2d12', 4)
    b += line('M420 300q60 40 20 80q-40 36 30 80', '#fff', 3) + ''.join(path(f'M{x - 18} {y - 9}L{x} {y}L{x - 18} {y + 9}ZM{x + 18} {y - 9}L{x} {y}L{x + 18} {y + 9}Z', c) for x, y, c in [(446, 340, '#8b5cf6'), (428, 396, '#10b981'), (468, 458, '#ec4899')])
    b += line('M350 215Q250 300 255 420', '#78350f', 3.5)
    b += g(255, 500, path('M-95 62Q0 110 95 62L70 82L48 138L20 100L0 150L-18 98L-46 130L-66 80Z', '#92400e') + oval(0, 62, 98, 18, '#4ade80') + rect(-62, -40, 124, 100, '#fef3c7') + path('M-80 -38L0 -100L80 -38Z', '#dc2626') + rect(30, -96, 20, 40, '#78350f') + rect(-44, -20, 30, 30, '#7dd3fc') + rect(14, -20, 30, 30, '#7dd3fc') + rect(-14, 14, 28, 46, '#7c3aed') + line('M-29 -20v30M-44 -5h30M29 -20v30M14 -5h30', '#fff', 3) + person(-29, -2, .3, '#f43f5e') + tree(72, 62, .55, '#16a34a'), 1.15)
    b += circle(320, 392, 14, '#e2e8f0', .9) + circle(345, 368, 20, '#e2e8f0', .8) + person(110, 770, .9, '#7c3aed') + line('M130 755q20 -10 24 -34', '#ffd2a8', 7) + cat(190, 800, .75, '#f97316') + bird(110, 130, 1.0, '#111827') + bird(165, 105, .65, '#111827') + flowers(820, 855, 40, 61)
    return b

def meltclock():
    b = sky('#f97316', '#fbbf24', '#fef3c7') + circle(120, 190, 66, '#fff7cc') + hills(600, '#fb923c', 20, 2) + rect(0, 600, 600, 260, '#d97706') + ''.join(line(f'M{x} 640h{70}', '#b45309', 4, .7) for x in range(20, 600, 150))
    b += path('M455 800C480 640 470 480 500 330L545 320C535 480 540 660 575 800Z', '#57341a') + line('M500 370C410 330 300 360 90 340', '#57341a', 26) + line('M505 340q30 -90 90 -110M250 348q-20 -50 -70 -66', '#57341a', 14)
    face = 'M180 300C190 255 330 250 345 300C362 350 330 365 340 440C348 520 300 545 288 500C278 462 268 470 258 540C245 630 200 610 208 520C214 440 165 380 180 300Z'
    b += path(face, '#e0f2fe') + line(face, '#0ea5e9', 12)
    b += ''.join(circle(x, y, 6, '#1e3a8a') for x, y in [(264, 290), (318, 318), (318, 395), (282, 460), (228, 500), (212, 410), (207, 320)]) + line('M262 375L255 305M262 375Q300 400 292 440', '#1e3a8a', 8) + circle(262, 375, 10, '#dc2626') + circle(232, 640, 11, '#0ea5e9') + circle(234, 700, 7, '#0ea5e9')
    b += g(120, 745, oval(0, 8, 90, 18, '#000', .2) + path('M-70 0C-60 -40 40 -40 70 0Z', '#e0f2fe') + line('M-70 0h140', '#0ea5e9', 9) + line('M0 -4L-24 -20M0 -4L30 -12', '#1e3a8a', 5)) + bird(150, 262, 1.0, '#dc2626') + cat(405, 322, .75, '#312e81')
    b += g(360, 730, ''.join(circle(x, 0, 11, '#14532d') for x in [0, 18, 36, 54]) + circle(70, -6, 13, '#166534') + circle(74, -10, 3, '#fff') + line('M0 10l-6 10M18 10v12M36 10v12M54 10l6 10M70 -18l-4 -14M76 -18l8 -12', '#14532d', 4)) + stars(20, 120, '#fff', 3)
    return b

def dragon():
    b = sky('#1c1917', '#44403c', '#b45309') + halo(300, 700, 330, '#fde047', .65) + path('M0 0H600V150Q560 90 520 190Q490 60 450 130Q420 40 360 120Q330 30 280 100Q240 50 210 160Q180 70 140 130Q100 60 70 190Q40 90 0 160Z', '#0c0a09')
    b += path('M0 860V700C90 620 160 700 230 660C330 600 440 640 480 660C540 640 580 680 600 690V860Z', lg('#fde047', '#d97706'))
    b += sprinkle(220, 10, 590, 680, 850, ['#fbbf24', '#fde047', '#f59e0b'], 5, 11, 66) + sprinkle(18, 40, 560, 700, 840, ['#ef4444', '#38bdf8', '#34d399'], 8, 13, 5)
    b += line('M470 600C580 590 590 460 500 470C430 480 460 560 520 540', '#15803d', 40) + path('M150 640C120 470 300 380 420 450C500 500 520 600 460 650C380 700 200 700 150 640Z', '#16a34a')
    b += path('M300 430L330 360L352 428L392 380L402 448L450 420L440 480Z', '#f97316') + path('M280 480C330 330 470 300 520 340C470 350 480 380 440 390C455 420 420 430 405 455C390 500 330 520 280 480Z', '#22c55e')
    b += path('M190 560C80 540 45 600 70 640C95 690 200 700 260 655C280 610 250 570 190 560Z', '#22c55e') + path('M180 565l8-55 28 46zM230 575l34-44 4 56z', '#fde68a') + line('M105 605q22 -16 44 0M185 600q20 -14 40 0', '#052e16', 7) + circle(88, 645, 6, '#052e16') + circle(112, 658, 6, '#052e16')
    b += circle(60, 600, 13, '#e7e5e4', .75) + circle(45, 565, 20, '#e7e5e4', .6) + circle(55, 520, 28, '#e7e5e4', .45) + oval(340, 590, 75, 52, '#bbf7d0')
    b += g(500, 745, rect(-18, -8, 36, 52, '#cbd5e1', 10) + circle(0, -28, 22, '#cbd5e1') + rect(-14, -34, 28, 8, '#111') + path('M0 -50q20 -26 36 -6q-18 -4 -22 12z', '#ef4444') + line('M-8 44v28M8 44v28', '#94a3b8', 11) + line('M-20 4L-44 -14', '#cbd5e1', 9) + line('M-44 -14L-74 -48', '#e2e8f0', 6) + circle(24, 12, 20, '#2563eb') + star5(24, 12, 11, '#fde047'), .95)
    b += circle(300, 250, 5, '#fde047') + g(120, 330, path('M0 0q-26 -26 -52 -6q22 2 26 14q10 -8 26 -8q16 0 26 8q4 -12 26 -14q-26 -20 -52 6z', '#7c3aed') + circle(-3, 4, 3, '#fde047') + circle(7, 4, 3, '#fde047'))
    return b

def tightrope():
    b = sky('#be185d', '#fb923c', '#fde68a') + circle(300, 560, 150, '#fff3b0') + stars(30, 180, seed=7)
    r = random.Random(77); x = 0
    while x < W:
        w, h = r.uniform(34, 70), r.uniform(60, 170); b += rect(x, H - h, w, h, '#701a75') + ''.join(rect(x + 8 + 18 * j, H - h + 14 + 28 * k, 8, 12, '#fde047') for j in range(int((w - 8) // 18)) for k in range(int(h // 34)) if r.random() < .45); x += w + 4
    tower = lambda x: rect(x, 470, 74, 390, '#3b0764') + path(f'M{x - 12} 470L{x + 37} 380L{x + 86} 470Z', '#e11d48') + rect(x + 24, 510, 26, 38, '#fde047', 12)
    b += tower(10) + tower(516) + line('M80 470Q300 520 520 470', '#1e1b4b', 6)
    wheel = lambda x: f'<circle cx="{x}" cy="0" r="44" fill="none" stroke="#111827" stroke-width="9"/>' + line(f'M{x - 40} 0h80M{x} -40v80M{x - 28} -28l56 56M{x + 28} -28l-56 56', '#111827', 2.5)
    b += g(300, 450, wheel(-60) + wheel(60) + line('M-60 0L-20 -56H44L60 0M-20 -56L6 0L44 -56M-60 0H6M-24 -70h18M44 -56l4 -26h22', '#14b8a6', 8) + person(-6, -118, 1.0, '#2563eb', '#111') + line('M-6 -70L8 -34L8 -6', '#243066', 10), 1, -3)
    b += line('M150 292L460 322', '#78350f', 7) + g(150, 292, line('M0 0v22', '#fff', 2) + rect(-17, 22, 34, 30, '#fde047', 6)) + g(460, 322, line('M0 0v22', '#fff', 2) + fish(0, 36, .7, '#38bdf8', 90))
    b += balloon(110, 150, 40, '#8b5cf6', 90) + bird(430, 130, .9, '#111827') + bird(485, 175, .6, '#111827') + cat(553, 355, .65, '#111827')
    return b

def galaxyegg():
    b = sky('#fef9c3', '#fbcfe8', '#a5b4fc') + sprinkle(50, 0, 600, 0, 520, ['#fff'], 3, 7, 88)
    b += oval(300, 740, 270, 80, '#92400e') + ''.join(line(f'M{x} {y}q{dx} {dy} {dx * 2} {dy * .4}', c, 8) for x, y, dx, dy, c in [(60, 740, 70, 30, '#b45309'), (140, 700, 90, 50, '#d97706'), (260, 780, 90, -40, '#a16207'), (330, 700, 80, 50, '#f59e0b'), (180, 760, 100, 30, '#78350f'), (380, 750, 70, -50, '#b45309'), (90, 770, 90, -20, '#f59e0b'), (230, 690, 60, 30, '#92400e')])
    inner = 'M148 420L200 450L245 405L292 456L345 400L392 452L450 418C470 600 400 720 300 720C200 720 130 600 148 420Z'
    b += path(inner, '#fff7ed') + path('M150 410L200 450L245 405L292 456L345 400L392 452L448 410C430 330 390 300 370 290Q300 320 230 290C195 310 165 350 150 410Z', '#1e1b4b') + halo(300, 340, 190, '#a78bfa', .8) + stars(0, 1)
    b += sprinkle(70, 165, 440, 250, 410, ['#fff', '#fde047', '#67e8f9'], 1.5, 3.5, 3) + circle(255, 330, 30, '#fb923c') + oval(255, 330, 52, 11, 'none', 1, 'stroke="#fde68a" stroke-width="6" transform="rotate(-18 255 330)"') + circle(355, 350, 19, '#34d399') + circle(320, 270, 11, '#f472b6')
    b += g(300, 150, path('M-122 40C-110 -40 -55 -90 0 -92C55 -90 110 -40 122 40L84 14L48 55L8 16L-40 58L-82 18Z', '#fff7ed'), 1, 14) + sprinkle(45, 220, 380, 170, 290, ['#c4b5fd', '#fde047', '#f9a8d4'], 3, 7, 14)
    b += circle(240, 570, 15, '#111') + circle(360, 570, 15, '#111') + circle(245, 565, 5, '#fff') + circle(365, 565, 5, '#fff') + line('M275 615q25 24 50 0', '#7c2d12', 7) + circle(210, 610, 20, '#fda4af') + circle(390, 610, 20, '#fda4af')
    b += bird(95, 560, 1.4, '#38bdf8') + bird(510, 575, 1.4, '#f43f5e') + oval(520, 780, 34, 44, '#bae6fd') + oval(82, 790, 30, 38, '#fbcfe8')
    return b

def scarecrow():
    b = sky('#450a0a', '#dc2626', '#fbbf24') + circle(300, 330, 190, '#fde047') + circle(300, 330, 150, '#fb923c') + hills(640, '#a16207', 40, 35)
    b += hills(700, '#ca8a04', 25, 4) + ''.join(line(f'M{x} {y}q-6 -50 6 -80M{x + 12} {y}q10 -40 26 -62', '#facc15', 5) for x, y in [(k * 26, 780 + (k % 4) * 22) for k in range(24)])
    b += line('M300 800V330M150 420H450', '#57341a', 18) + path('M220 400H380L400 590L355 570L330 610L300 575L268 610L240 572L200 592Z', '#2563eb') + path('M222 402L145 405V455L222 465ZM378 402L455 405V455L378 465Z', '#2563eb') + rect(250, 470, 44, 40, '#dc2626', 4) + circle(325, 440, 8, '#fde047') + circle(325, 475, 8, '#fde047')
    b += ''.join(line(f'M{x} 440l{-14 if x < 300 else 14} {d}', '#fde047', 5) for x in (150, 450) for d in (-16, 0, 18)) + circle(300, 340, 68, '#fed7aa') + f'<circle cx="276" cy="332" r="13" fill="#111"/><circle cx="276" cy="332" r="5" fill="#fff"/>' + line('M312 320l26 26M338 320l-26 26', '#111', 7) + line('M262 372q38 26 78 0M280 372v14M300 378v14M320 374v14', '#7c2d12', 5)
    b += path('M205 292Q300 262 395 292L390 306Q300 282 210 306Z', '#78350f') + path('M245 286L262 200Q300 180 340 200L355 286Q300 270 245 286Z', '#92400e') + rect(255, 250, 92, 18, '#dc2626')
    crow = lambda x, y, s, a=0: g(x, y, path('M-26 0C-18 -22 14 -22 22 -8L40 -4L22 4C14 20 -14 20 -26 8L-48 14L-40 0L-48 -10Z', '#111827') + circle(10, -8, 4, '#fde047') + line('M-4 16v10M8 14v10', '#f97316', 3), s, a)
    b += crow(170, 392, 1.0) + crow(425, 390, .9) + crow(120, 170, 1.1, -14) + crow(480, 130, .8, 10) + crow(520, 235, .6, 4) + g(110, 760, circle(0, 0, 46, '#ea580c') + oval(0, 0, 22, 46, 'none', 1, 'stroke="#9a3412" stroke-width="4"') + rect(-6, -62, 12, 20, '#14532d') + path('M-22 -10l10 -14 10 14zM2 -10l10 -14 10 14zM-24 14q24 20 48 0z', '#fde047')) + cat(490, 755, .9, '#111827')
    return b

def violinboat():
    b = sky('#0c0a3e', '#7b1fa2', '#ff8a65') + stars(80, 380, seed=40) + circle(480, 140, 52, '#fff3c4') + waves(620, '#1565c0', '#b3e5fc', 5, 48)
    body = 'M70 600C65 500 175 470 235 535C270 565 300 565 330 540C400 460 545 495 535 600C525 700 390 720 320 665C290 645 270 645 245 668C180 725 75 700 70 600Z'
    b += g(0, 40, path(body, lg('#ef8e3a', '#8d3b12')) + line(body, '#4e1f08', 9) + line('M205 575q-26 26 0 52M420 575q26 26 0 52', '#3a1505', 9) + rect(268, 582, 70, 16, '#2b1006', 4))
    b += rect(522, 628, 66, 22, '#4e1f08', 8) + circle(590, 639, 20, '#4e1f08') + line('M120 636H585M120 648H585', '#fff8e1', 2, .8)
    b += line('M300 630V190', '#5d3a1a', 10) + path('M306 205C440 270 470 400 440 520H306Z', '#fff8e1') + ''.join(line(f'M306 {y}q70 14 {w} 0', '#90a4ae', 3) for y, w in [(290, 88), (330, 108), (370, 126), (410, 135), (450, 135)])
    b += line('M345 330v50q-12 8 -22 0', '#111', 5) + circle(334, 382, 10, '#111') + circle(380, 430, 10, '#111') + line('M390 430v-55l22 10', '#111', 5) + path('M300 190l-70 22 70 20z', '#ff4081')
    b += person(170, 590, .95, '#26c6da', '#111') + line('M190 590L270 520', '#d7ccc8', 6) + cat(480, 560, .7, '#212121')
    notes = lambda x, y, c: g(x, y, line('M0 0v-42l30 -9v42', c, 5) + circle(-9, 2, 10, c) + circle(21, -7, 10, c))
    b += notes(90, 300, '#ffe14d') + notes(150, 190, '#80deea') + notes(500, 330, '#ff80ab') + fish(110, 780, 1.1, '#ffb300') + fish(440, 800, .8, '#ff7043', -10) + bird(210, 110, .7, '#fff')
    return b

def lanterns():
    b = sky('#0a0f2c', '#283593', '#ad1457') + stars(120, 500, seed=58) + hills(600, '#1a1445', 80, 41)
    def lantern(x, y, s, c):
        return halo(x, y, 62 * s, '#ffd54f', .75) + g(x, y, path('M-20 -28Q0 -40 20 -28L26 22H-26Z', c) + oval(0, 20, 18, 7, '#fff59d') + line('M-10 -30l-4 52M10 -30l4 52', '#fff3e0', 2, .6), s)
    r = random.Random(59)
    for k in range(34): b += lantern(r.uniform(30, 570), r.uniform(60, 560), r.uniform(.35, 1.0), r.choice(['#ff7043', '#ffa726', '#ef5350', '#ffca28', '#ec407a']))
    b += lantern(250, 330, 1.9, '#ff7043') + waves(660, '#161e63', '#7986cb', 5, 40) + ''.join(line(f'M{x} {y}v{h}', '#ffca28', 7, .55) for x, y, h in [(90, 690, 46), (250, 700, 80), (330, 760, 40), (480, 680, 60), (540, 760, 50)])
    b += path('M0 690Q300 560 600 690V716Q300 590 0 716Z', '#6d4c41') + ''.join(line(f'M{x} {690 - 60 * math.sin(math.pi * x / 600):.0f}v-34', '#8d6e63', 7) for x in range(30, 600, 60)) + line('M30 642Q300 524 570 642', '#8d6e63', 8)
    b += person(250, 580, .85, '#26a69a') + person(305, 586, .62, '#ffca28') + line('M262 560Q256 470 250 395', '#fff', 1.5, .8) + cat(375, 598, .55, '#111') + g(465, 775, path('M-50 0h100l-18 26h-64z', '#4e342e') + person(0, -34, .6, '#ef5350') + lantern(34, -16, .45, '#ffa726'))
    return b

def snowglobe():
    b = sky('#1e3a5f', '#4f6d8f', '#b0c4d8') + sprinkle(170, 0, 600, 0, 860, ['#fff'], 2, 5, 12) + hills(700, '#e8f1fb', 30, 44)
    b += tree(65, 745, 1.0, '#dbeafe', '#475569') + tree(540, 750, .8, '#dbeafe', '#475569')
    i = _id(); b += f'<clipPath id="{i}"><circle cx="300" cy="380" r="215"/></clipPath><g clip-path="url(#{i})">' + rect(85, 165, 430, 430, lg('#38bdf8', '#fef08a')) + circle(390, 260, 42, '#fff176') + waves(450, '#06b6d4', '#cffafe', 3, 30)
    b += path('M85 520Q300 460 515 520V600H85Z', '#fde68a') + path('M345 500C350 430 335 390 350 330', 'none', 'stroke="#92400e" stroke-width="14" stroke-linecap="round"') + ''.join(line(f'M350 330q{dx} {dy} {dx * 1.7:.0f} {dy + 44}', '#16a34a', 15) for dx, dy in [(-40, -26), (40, -30), (-48, 6), (50, 2), (0, -44)]) + circle(340, 342, 10, '#78350f') + circle(362, 346, 10, '#78350f')
    b += path('M165 515L205 415L245 515Z', '#ef4444') + path('M205 415L190 515H222Z', '#fff') + oval(272, 540, 46, 13, '#f472b6') + person(272, 505, .55, '#f97316') + g(430, 540, circle(0, 0, 26, '#ef4444') + path('M-26 0a26 26 0 0 1 26 -26v52a26 26 0 0 1 -26 -26z', '#fff')) + '</g>'
    b += circle(300, 380, 215, 'none', 1) + f'<circle cx="300" cy="380" r="215" fill="none" stroke="#fff" stroke-width="9" opacity=".85"/>' + line('M135 300q30 -95 125 -120', '#fff', 14, .7)
    b += path('M165 560H435L465 690H135Z', lg('#b45309', '#78350f')) + rect(115, 685, 370, 30, '#57341a', 10) + rect(235, 612, 130, 38, '#fde047', 8) + star5(300, 631, 15, '#b45309')
    b += person(95, 770, .85, '#dc2626') + rect(72, 728, 46, 16, '#16a34a', 7) + g(480, 790, circle(0, 0, 38, '#fff') + circle(0, -52, 24, '#fff') + circle(-8, -56, 3.5, '#111') + circle(8, -56, 3.5, '#111') + path('M0 -50l22 5 -22 5z', '#f97316') + rect(-18, -92, 36, 24, '#111', 3) + rect(-26, -72, 52, 7, '#111', 3))
    return b

def wolfshadow():
    b = sky('#3730a3', '#7e22ce', '#f472b6') + stars(60, 300, seed=65) + circle(130, 140, 55, '#fef9c3') + rect(0, 640, 600, 220, '#166534')
    wall = rect(210, 220, 390, 440, '#fde68a') + ''.join(line(f'M210 {y}H600', '#fbbf24', 3) for y in range(260, 660, 44))
    b += wall + path('M300 640C300 520 330 460 380 430L350 330L420 385Q450 372 482 383L555 320L525 425C560 450 590 500 590 545L540 535L565 590L505 565C505 600 490 625 475 640Z', '#1e1b4b', 'opacity=".9"')
    b += path('M415 462l34 16-34 10zM505 462l-34 16 34 10z', '#fde047') + path('M410 525Q460 560 510 525L492 555L475 538L460 562L444 538L427 555Z', '#fde68a')
    b += flowers(660, 850, 90, 66) + ''.join(circle(x, y, r, '#fff') for x, y, r in [(150, 665, 55), (105, 650, 36), (195, 650, 38), (130, 625, 38), (175, 628, 34), (150, 700, 40), (110, 690, 30), (192, 690, 30)])
    b += oval(210, 590, 40, 46, '#44403c') + oval(178, 568, 20, 9, '#44403c', 1, 'transform="rotate(-25 178 568)"') + oval(245, 565, 20, 9, '#44403c', 1, 'transform="rotate(25 245 565)"') + circle(198, 580, 8, '#fff') + circle(224, 580, 8, '#fff') + circle(200, 582, 4, '#111') + circle(222, 582, 4, '#111') + line('M198 615q12 10 26 0', '#fda4af', 4) + circle(190, 542, 14, '#fff') + circle(212, 536, 16, '#fff') + circle(232, 544, 13, '#fff')
    b += line('M118 725v45M150 735v42M182 725v45', '#44403c', 11) + g(75, 790, rect(-30, -40, 60, 40, '#ef4444', 6) + line('M-30 -40q30 -30 60 0', '#78350f', 6)) + bird(340, 195, .8, '#38bdf8') + tree(560, 700, 1.0, '#15803d')
    return b

def teatower():
    b = sky('#fed7aa', '#fbcfe8', '#bfdbfe') + sprinkle(40, 0, 600, 0, 700, ['#fff'], 4, 8, 99) + rect(0, 760, 600, 100, '#7c3aed') + oval(300, 780, 240, 34, '#fff') + oval(300, 772, 190, 22, '#e0e7ff')
    def pot(x, y, s, c, rot):
        return g(x, y, path('M-70 0C-105 -30 -95 -100 -40 -112H40C95 -100 105 -30 70 0Z', c) + path('M68 -66C115 -70 112 -120 140 -128L148 -112C128 -104 138 -40 72 -30Z', c) + line('M-76 -86c-50 -12 -52 62 6 56', c, 15) + oval(0, -112, 42, 10, '#fff') + circle(0, -126, 12, c) + ''.join(circle(a, d, 9, '#fff', .9) for a, d in [(-42, -62), (0, -42), (40, -70), (-10, -84), (46, -30)]), s, rot)
    def cup(x, y, c, rot):
        return g(x, y, path('M-46 -50H46C44 -6 24 8 0 8S-44 -6 -46 -50Z', c) + line('M44 -40c30 -4 26 34 -6 30', c, 10) + oval(0, -50, 46, 10, '#78350f') + line('M-46 -32q46 16 92 0', '#fff', 5), 1, rot)
    b += pot(300, 760, 1.35, '#38bdf8', -2) + cup(272, 578, '#f43f5e', 5) + pot(320, 515, 1.0, '#a3e635', -9) + cup(288, 375, '#fbbf24', 12) + pot(300, 318, .75, '#f472b6', 8) + cup(332, 205, '#8b5cf6', -15)
    b += line('M335 130q-26 -30 4 -54q28 -22 0 -46', '#fff', 10, .85) + g(95, 780, line('M-26 0L-8 -560M26 0L44 -560', '#a16207', 9) + ''.join(line(f'M{-24 + 2.2 * k:.0f} {-34 - k * 42}h52', '#a16207', 7) for k in range(13)))
    b += person(120, 420, .8, '#2563eb') + line('M138 398q30 -14 46 -40', '#ffd2a8', 7) + g(196, 348, oval(0, 0, 16, 12, '#e2e8f0') + line('M-14 0L-44 -8', '#cbd5e1', 7)) + cat(520, 740, 1.0, '#334155') + bird(500, 270, .8, '#f97316') + oval(500, 470, 34, 20, '#fde68a') + circle(500, 458, 7, '#dc2626')
    return b

def seesaw():
    b = sky('#7dd3fc', '#e0f2fe', '#fef3c7') + circle(500, 130, 56, '#fde047') + cloud(120, 130, 1.1, '#fff') + cloud(330, 90, .8, '#fff') + hills(680, '#86efac', 50, 51) + hills(750, '#22c55e', 30, 8) + flowers(770, 855, 90, 77)
    b += path('M300 610L245 740H355Z', '#7c3aed') + circle(300, 610, 16, '#fde047') + g(300, 600, rect(-265, -12, 530, 24, '#f97316', 12), 1, -22)
    b += g(497, 450, path('M-30 24C-20 -30 30 -80 62 -92C58 -50 34 -4 -4 20Z', '#f43f5e') + path('M-28 22C-6 -20 28 -64 60 -90', 'none', 'stroke="#fff" stroke-width="4"') + line('M-24 4l24 -6M-10 -20l28 -6M8 -46l28 -6M-40 36l12 -14', '#fff', 3) + circle(8, -8, 6, '#111') + circle(28, -20, 6, '#111') + line('M10 4q14 6 24 -6', '#111', 3), 1.15)
    ele = g(0, 0, oval(0, 0, 112, 86, '#94a3b8') + rect(-78, 55, 40, 48, '#94a3b8', 14) + rect(34, 55, 40, 48, '#94a3b8', 14) + circle(70, -46, 62, '#94a3b8') + oval(26, -52, 40, 56, '#64748b') + line('M118 -36q54 16 30 76q-10 20 -30 8', '#94a3b8', 26) + circle(88, -62, 9, '#111') + circle(91, -65, 3, '#fff') + path('M100 -18q14 32 38 30l-10 -22z', '#fff') + line('M-110 -8q-28 6 -26 36', '#94a3b8', 8) + oval(66, -22, 15, 9, '#fda4af', .8))
    b += g(122, 596, ele, .95) + g(165, 465, path('M-26 0L0 -54L26 0Z', '#ec4899') + circle(0, -56, 9, '#fde047')) + person(305, 538, .65, '#2563eb') + bird(250, 250, .9, '#f97316') + balloon(380, 230, 30, '#8b5cf6', 80) + g(500, 700, circle(0, 0, 30, '#fbbf24') + line('M-30 0h60M0 -30v60', '#ef4444', 5)) + cat(420, 745, .7, '#fff7ed', '#0ea5e9')
    return b

def wedge(cx, cy, r, a0, a1, c):
    x0, y0, x1, y1 = cx + r * math.cos(a0), cy + r * math.sin(a0), cx + r * math.cos(a1), cy + r * math.sin(a1)
    return path(f'M{cx} {cy}L{x0:.1f} {y0:.1f}A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}Z', c)
def rr(seed): return random.Random(seed)

# ---- 13 four seasons
def seasons_tree():
    b = sky('#d6ecff', '#f4f0ff', '#ffe8d0') + cloud(110, 90, 1, '#fff', .8) + cloud(500, 60, .8, '#fff', .7)
    cx, cy, R = 300, 330, 215
    b += halo(cx, cy, R + 60, '#fff', .5)
    b += path('M280 520C284 600 270 680 230 760H370C330 680 316 600 320 520Z', '#6b4326') + line('M300 520C300 470 250 440 220 410M300 520C300 480 350 450 385 420', '#6b4326', 14)
    for k, (c, a0) in enumerate([('#ff9ec7', math.pi), ('#58c46a', 1.5 * math.pi), ('#ee8a2c', 0), ('#dcebf7', .5 * math.pi)]):
        b += wedge(cx, cy, R, a0, a0 + math.pi / 2, c)
    r = rr(3)
    for _ in range(26): b += circle(cx - r.uniform(20, 190), cy - r.uniform(20, 190), r.uniform(5, 11), '#fff', .8)           # blossoms
    b += circle(cx + 130, cy - 130, 36, '#ffe14d') + ''.join(line(f'M{cx + 130 + math.cos(a) * 48:.0f} {cy - 130 + math.sin(a) * 48:.0f}L{cx + 130 + math.cos(a) * 64:.0f} {cy - 130 + math.sin(a) * 64:.0f}', '#ffe14d', 5) for a in [k * .785 for k in range(8)])
    for _ in range(18): b += oval(cx + r.uniform(20, 190), cy + r.uniform(20, 190), 9, 5, r.choice(['#c9511d', '#f6b73c', '#a8401a']), 1, f'transform="rotate({r.uniform(0, 180):.0f} {cx + 100} {cy + 100})"')
    for _ in range(22):
        x, y = cx - r.uniform(20, 190), cy + r.uniform(20, 190); b += line(f'M{x - 7:.0f} {y:.0f}h14M{x:.0f} {y - 7:.0f}v14M{x - 5:.0f} {y - 5:.0f}l10 10M{x + 5:.0f} {y - 5:.0f}l-10 10', '#8fb8e0', 2)
    b += hills(800, '#8fd17e', 40, 4) + path('M300 800C380 770 470 790 600 760V860H300Z', '#f4fbff') + path('M0 800C120 780 210 800 300 790V860H0Z', '#8fd17e')
    b += ''.join(circle(rr(k).uniform(40, 270), rr(k + 7).uniform(700, 840), 5, '#ff9ec7', .9) for k in range(8)) + ''.join(circle(rr(k).uniform(330, 570), rr(k + 7).uniform(790, 850), 3.5, '#fff') for k in range(12))
    return b

def snow_village():
    b = sky('#16204f', '#3a3f86', '#b9789c') + stars(60, 300, seed=21) + circle(460, 120, 46, '#fff3c4') + halo(460, 120, 130, '#fff3c4', .3)
    b += hills(560, '#d7e6f7', 50, 5) + rect(0, 620, 600, 240, '#eef5ff')
    for x, y, s in [(130, 640, 1.2), (430, 600, 1.0)]:
        b += g(x, y, rect(-60, -70, 120, 70, '#8a5a3a', 3) + path('M-72 -70L0 -140L72 -70Z', '#f4f9ff') + rect(-14, -46, 28, 46, '#5a3520', 12) + rect(-50, -58, 24, 24, '#ffd75e', 3) + rect(26, -58, 24, 24, '#ffd75e', 3) + rect(30, -150, 18, 40, '#6a4a3a', 2), s)
    b += ''.join(g(x, y, path('M-4 0L0 -50L4 0Z', '#4a3a2a') + path('M-30 -22L0 -90L30 -22Z', '#2f6b52') + path('M-26 -60L0 -120L26 -60Z', '#2f6b52') + path('M-12 -118L0 -126L12 -118Z', '#fff'), 1.2) for x, y in [(40, 780), (270, 770), (560, 790), (330, 700)])
    b += circle(250, 700, 26, '#fff') + circle(250, 662, 18, '#fff') + circle(245, 658, 2.5, '#222') + circle(255, 658, 2.5, '#222') + path('M250 664l16 4-16 2z', '#ff8c42') + line('M226 690l-26-16M274 690l26-16', '#6b4326', 3)
    b += ''.join(circle(rr(k).uniform(0, 600), rr(k + 5).uniform(0, 860), rr(k).uniform(1.5, 4), '#fff', .9) for k in range(80))
    return b

# ---- 14 dreams of animals
def fox_library():
    b = rect(0, 0, 600, 860, lg('#3a1f2e', '#6a3a3a', '#2a1a24')) + halo(300, 420, 330, '#ffb86b', .35)
    for k, x in enumerate((0, 300)):
        b += rect(x + 10, 40, 280, 520, '#4a2a1c', 4)
        for row in range(5):
            y = 56 + row * 100; b += rect(x + 10, y + 82, 280, 8, '#2a160e')
            xx = x + 22
            while xx < x + 270:
                w = rr(row * 31 + int(xx)).uniform(14, 30); h = rr(int(xx) + row).uniform(46, 76); b += rect(xx, y + 82 - h, w, h, rr(int(xx) * 7).choice(['#c8553d', '#e8a33d', '#3d7a9a', '#6a8f5a', '#8a5a9a', '#e8d9a8']), 2); xx += w + 2
    b += rect(60, 600, 480, 14, '#6a3a1f', 6) + rect(90, 610, 18, 120, '#4a2a1c') + rect(492, 610, 18, 120, '#4a2a1c') + rect(0, 740, 600, 120, '#2a1218')
    b += g(300, 600, line('M60 -4C110 -40 120 -110 80 -150', '#e8742d', 26) + path('M-60 0C-70 -60 -40 -100 0 -100S70 -60 60 0Z', '#e8742d') + path('M-30 -4C-30 -40 30 -40 30 -4Z', '#fff4dc') + circle(0, -126, 34, '#e8742d') + path('M-30 -146L-24 -186L-4 -160ZM30 -146L24 -186L4 -160Z', '#e8742d') + path('M-22 -116Q0 -90 22 -116Q10 -100 0 -92Q-10 -100 -22 -116Z', '#fff4dc') + circle(0, -112, 5, '#222') + circle(-13, -128, 3, '#222') + circle(13, -128, 3, '#222') + rect(-46, -86, 92, 56, '#f6ecd0', 4) + rect(-2, -86, 4, 56, '#c9b98a') + path('M-30 -112Q-22 -150 -10 -140M30 -112Q22 -150 10 -140', 'none', 'stroke="#222" stroke-width="2" fill="none"') + path('M-44 -140Q0 -170 44 -140V-124Q0 -150 -44 -124Z', 'none', 'stroke="#ffd75e" stroke-width="3"'), 1.05)
    b += ''.join(circle(rr(k).uniform(60, 540), rr(k + 3).uniform(120, 540), rr(k).uniform(1.5, 3), '#ffe9a0', .9) for k in range(24)) + ''.join(path('M0 0h14v10h-14z', '#f6ecd0', f'transform="translate({rr(k).uniform(60, 500):.0f} {rr(k + 9).uniform(200, 520):.0f}) rotate({rr(k).uniform(-30, 30):.0f})" opacity=".8"') for k in range(7))
    return b

def clock_bird():
    b = sky('#0f1f4d', '#2c3b8a', '#d98b9a') + stars(80, 420, seed=33) + circle(150, 160, 70, '#fff3c4') + halo(150, 160, 160, '#fff3c4', .3)
    b += line('M-20 640C150 600 300 700 620 620', '#3a2a22', 18) + ''.join(path(f'M{x} {y}q-30 -22 -56 -8q22 -14 56 8z', '#3f9a6a') for x, y in [(120, 640), (200, 650), (480, 640), (540, 620)])
    b += g(330, 470, path('M-120 0C-170 -80 -230 -60 -250 -10C-210 -10 -190 20 -170 40C-150 70 -130 60 -100 70Z', '#ff9e3d') + path('M120 0C170 -80 230 -60 250 -10C210 -10 190 20 170 40C150 70 130 60 100 70Z', '#ff9e3d') + path('M-30 120L-60 220H-30ZM30 120L60 220H30Z', '#c9511d')
             + path('M60 -110C100 -170 150 -130 120 -100Z', '#ff9e3d') + circle(70, -100, 44, '#ffb86b') + path('M104 -100l44 8-44 18z', '#ffd93d') + circle(80, -108, 6, '#222') + circle(0, 0, 118, '#fff4dc') + circle(0, 0, 118, 'none', 'stroke="#3a2a22" stroke-width="10"')
             + ''.join(line(f'M{math.cos(a) * 96:.0f} {math.sin(a) * 96:.0f}L{math.cos(a) * 108:.0f} {math.sin(a) * 108:.0f}', '#3a2a22', 5) for a in [k * math.pi / 6 for k in range(12)]) + line('M0 0L0 -76', '#3a2a22', 8) + line('M0 0L56 30', '#3a2a22', 6) + circle(0, 0, 9, '#c9511d'), 1)
    b += ''.join(oval(rr(k).uniform(40, 560), rr(k + 2).uniform(60, 400), 3, 3, '#fff', .8) for k in range(10)) + hills(860, '#10173a', 20, 6)
    return b

# ---- 15 weather and moods
def crying_cloud():
    b = sky('#3b4a6b', '#6e7fa3', '#9aa9c4') + g(300, 230, path('M-190 40C-240 40 -250 -40 -180 -50C-190 -130 -90 -160 -40 -110C0 -190 130 -170 150 -90C240 -100 260 30 190 40Z', '#8493b3') + path('M-170 40H170', 'none', 'stroke="#6e7fa3" stroke-width="2"') + circle(-60, -20, 11, '#1f2a45') + circle(60, -20, 11, '#1f2a45') + circle(-56, -24, 3, '#fff') + circle(64, -24, 3, '#fff') + path('M-40 50Q0 20 40 50', 'none', 'stroke="#1f2a45" stroke-width="8" stroke-linecap="round"') + path('M-24 8l-14 70M24 8l14 70', 'none', 'stroke="#bfd7ff" stroke-width="10" stroke-linecap="round" opacity=".8"'), 1.05)
    r = rr(5)
    for _ in range(70): x = r.uniform(30, 570); y = r.uniform(320, 760); b += line(f'M{x:.0f} {y:.0f}l-6 22', '#d3e6ff', 3, .85)
    b += rect(0, 770, 600, 90, '#2a3550') + ''.join(oval(rr(k).uniform(60, 540), rr(k + 1).uniform(790, 840), rr(k).uniform(40, 80), 8, '#7e93b8', .6) for k in range(6))
    b += g(300, 720, path('M-90 0C-80 -80 80 -80 90 0Z', '#ffd93d') + line('M0 0V70', '#3a2a22', 4) + path('M-90 0q22 22 45 0q23 22 45 0q23 22 45 0q22 22 45 0', '#e8a21c'), 1.0) + person(300, 740, .55, '#e8453c', '#3a2a22') if False else ''
    b += g(300, 620, path('M-120 0C-110 -110 110 -110 120 0Z', '#ffd93d') + line('M0 0V110', '#3a2a22', 5) + line('M0 110q-14 20 -26 4', '#3a2a22', 5)) + person(300, 745, .85, '#e8453c', '#3a2a22')
    return b

def follower_cloud():
    b = sky('#7ed3ff', '#c9f0ff', '#fff4d6') + circle(110, 120, 60, '#ffe14d') + halo(110, 120, 170, '#fff3b0', .5)
    b += ''.join(line(f'M{110 + math.cos(a) * 78:.0f} {120 + math.sin(a) * 78:.0f}L{110 + math.cos(a) * 104:.0f} {120 + math.sin(a) * 104:.0f}', '#ffe14d', 6) for a in [k * math.pi / 8 for k in range(16)])
    b += hills(640, '#8ee07a', 50, 8) + hills(760, '#4fb35a', 30, 3) + flowers(690, 840, 70, 5)
    b += path('M300 190A260 260 0 0 1 560 450', 'none', 'stroke="#ff4d6d" stroke-width="10" opacity=".55"') + path('M300 205A245 245 0 0 1 545 450', 'none', 'stroke="#ffe14d" stroke-width="10" opacity=".55"') + path('M300 220A230 230 0 0 1 530 450', 'none', 'stroke="#3bb7ff" stroke-width="10" opacity=".55"')
    b += person(300, 700, 1.3, '#ff5d73', '#3a2a22')
    b += g(300, 470, path('M-90 20C-130 20 -130 -40 -80 -42C-76 -90 -10 -100 10 -66C40 -110 110 -80 100 -30C140 -20 130 30 90 20Z', '#6e7fa3') + circle(-26, -20, 7, '#1f2a45') + circle(30, -20, 7, '#1f2a45') + path('M-18 6Q2 18 22 6', 'none', 'stroke="#1f2a45" stroke-width="5" stroke-linecap="round"'), 1)
    b += ''.join(line(f'M{300 + rr(k).uniform(-70, 70):.0f} {500 + rr(k + 3).uniform(0, 60):.0f}l-5 18', '#4ea8ff', 3, .9) for k in range(14))
    return b

# ---- 16 journeys and doors
def sky_door():
    b = sky('#1d2a6b', '#7a4fb5', '#ffb88a') + stars(60, 300, seed=44) + cloud(110, 640, 1.6, '#ffe9f2', .85) + cloud(480, 520, 1.3, '#ffd9ec', .85) + cloud(130, 380, .9, '#ffe9f2', .6)
    for k in range(11): b += rect(140 + k * 22, 740 - k * 52, 200 - k * 6, 30, ['#f0e3ff', '#d9c4ff'][k % 2], 6) + rect(140 + k * 22, 764 - k * 52, 200 - k * 6, 8, '#7a5fc0', 3)
    b += halo(380, 150, 230, '#fff3b0', .65) + g(380, 190, path('M-62 0V-100C-62 -150 62 -150 62 -100V0Z', '#5a2d82') + path('M-46 0V-98C-46 -134 46 -134 46 -98V0Z', '#fff3b0') + circle(30, -52, 5, '#5a2d82'), 1.2)
    b += person(250, 560, .7, '#ffd93d', '#3a2a22') + sprinkle(26, 60, 540, 60, 820, ['#fff', '#ffe9a8'], 1.5, 4, 8) + cloud(300, 830, 2.4, '#ffe9f2')
    return b

def train_to_stars():
    b = sky('#070b2a', '#1d2a6b', '#a04a8f') + stars(150, 700, seed=12) + circle(450, 190, 52, '#fff3c4') + halo(450, 190, 140, '#fff3c4', .3)
    b += path('M240 860C250 700 330 640 340 520C350 420 300 340 380 250', 'none', 'stroke="#2a2250" stroke-width="150" stroke-linecap="round"') + path('M240 860C250 700 330 640 340 520C350 420 300 340 380 250', 'none', 'stroke="#e8c98a" stroke-width="5" stroke-dasharray="3 22" stroke-linecap="round"')
    b += line('M200 860C212 704 292 642 304 520C314 418 264 336 346 246', '#c9b5f5', 5) + line('M280 860C288 700 370 638 380 520C390 424 340 344 414 254', '#c9b5f5', 5)
    b += g(325, 640, rect(-50, -60, 100, 60, '#e8453c', 8) + rect(-38, -48, 30, 24, '#ffe9a8', 4) + rect(8, -48, 30, 24, '#ffe9a8', 4) + rect(30, -90, 26, 36, '#3a2a62', 4) + circle(-30, 6, 11, '#2a2250') + circle(30, 6, 11, '#2a2250') + ''.join(circle(40 + k * 14, -100 - k * 24, 8 + k * 3, '#fff', .55 - k * .1) for k in range(4)), 1.1, -12)
    b += ''.join(star5(rr(k).uniform(40, 560), rr(k + 8).uniform(40, 300), rr(k).uniform(5, 10), '#ffe9a8') for k in range(8)) + rect(0, 830, 600, 30, '#0a0e2a')
    return b

# ---- 17 night markets and festivals
def night_market():
    b = sky('#12082e', '#3a1456', '#8a2d6a') + stars(40, 200, seed=18)
    for k in range(5): b += line(f'M-20 {70 + k * 22}Q300 {150 + k * 22} 620 {70 + k * 22}', '#2a1a22', 2)
    r = rr(9)
    for k in range(5):
        for j in range(14):
            t = j / 13; x = -20 + 640 * t; y = 70 + k * 22 + 2 * 4 * t * (1 - t) * 40 + 0; b += circle(x, y + 6, 6, r.choice(['#ffd93d', '#ff7a5c', '#ff9ec7', '#ffe9a0']), .95) + halo(x, y + 6, 20, '#ffd93d', .35)
    for x, c in [(60, '#e8453c'), (250, '#3b82d9'), (440, '#2fa36b')]:
        b += rect(x - 6, 470, 8, 300, '#2a1a22') + rect(x + 126, 470, 8, 300, '#2a1a22') + path(f'M{x - 20} 470H{x + 150}L{x + 130} 420H{x}Z', c) + ''.join(path(f'M{x + k * 34 - 20} 470q17 24 34 0', '#fff', 'opacity=".8"') for k in range(5))
        b += rect(x - 6, 640, 146, 14, '#6a3a1f') + halo(x + 64, 590, 80, '#ffd93d', .55)
        b += ''.join(oval(x + 14 + k * 26, 625, 10, 14, rr(k + int(x)).choice(['#ffd93d', '#ff9ec7', '#7ee8c4', '#c9a8ff']), 1) for k in range(5))
    for x, y, c in [(120, 330, '#ff5d73'), (300, 300, '#ffb347'), (480, 340, '#ff9ec7'), (210, 380, '#ffd93d'), (400, 400, '#ff7a5c')]:
        b += line(f'M{x} {y - 40}V{y - 20}', '#fff', 2) + oval(x, y, 24, 30, c) + halo(x, y, 60, c, .4) + path(f'M{x - 10} {y + 28}h20l-4 10h-12z', '#8a5a32')
    b += rect(0, 770, 600, 90, '#1a0a26') + ''.join(person(40 + k * 80, 800, .55 + (k % 3) * .06, rr(k).choice(['#e8453c', '#3b82d9', '#ffd93d', '#2fa36b', '#ff9ec7']), '#1a1a1a') for k in range(8))
    return b

def lantern_river():
    b = sky('#0a1038', '#2a2a7a', '#e0709a') + stars(90, 300, seed=61) + circle(440, 170, 60, '#fff3c4') + halo(440, 170, 170, '#fff3c4', .35)
    b += hills(540, '#150c33', 40, 2) + rect(0, 540, 600, 320, lg('#2a2a7a', '#0a1038')) + path('M0 560H600', 'none', 'stroke="#ffb86b" stroke-width="2" opacity=".6"')
    r = rr(2)
    for _ in range(34):
        x, y = r.uniform(20, 580), r.uniform(60, 520); s = r.uniform(.5, 1.1); c = r.choice(['#ff9e3d', '#ffd93d', '#ff7a5c'])
        b += halo(x, y, 40 * s, c, .5) + rect(x - 14 * s, y - 18 * s, 28 * s, 36 * s, c, 4)
    for k in range(16):
        x = 30 + (k * 53) % 560; y = 600 + (k * 37) % 200; c = ['#ff9e3d', '#ffd93d', '#ff9ec7'][k % 3]
        b += oval(x, y, 20, 6, c, .85) + halo(x, y, 30, c, .45) + path(f'M{x - 10} {y}Q{x} {y - 18} {x + 10} {y}Z', c)
    b += g(300, 760, path('M-110 0H110C90 30 -90 30 -110 0Z', '#3a2218') + line('M-6 0V-80', '#3a2218', 4) + path('M-4 -78C40 -60 50 -20 -4 -8Z', '#ffe9a8') + person(-46, -12, .5, '#3b82d9', '#111') + person(46, -12, .5, '#e8453c', '#111'), 1.2)
    return b

# ---- 18 dream kitchens and feasts
def teapot_house():
    b = sky('#ffe8c8', '#ffd1b8', '#f7a8a8') + rect(0, 640, 600, 220, '#b8744a') + rect(0, 630, 600, 14, '#d9955f')
    b += g(300, 600, path('M-170 0C-190 -150 -90 -250 0 -250S190 -150 170 0Z', '#8fb8e0') + path('M-150 -60C-100 -40 100 -40 150 -60', 'none', 'stroke="#fff" stroke-width="6" opacity=".7"') + path('M170 -120C250 -140 250 -40 170 -50', 'none', 'stroke="#8fb8e0" stroke-width="22" stroke-linecap="round"') + path('M-160 -130C-230 -200 -250 -120 -210 -90L-168 -112Z', '#8fb8e0') + rect(-30, -280, 60, 36, '#6a98c8', 14) + circle(0, -290, 14, '#e8453c')
             + rect(-34, -150, 68, 90, '#fff4dc', 28) + rect(-20, -134, 40, 20, '#ffd75e', 4) + path('M-40 -150Q0 -190 40 -150', 'none', 'stroke="#e8453c" stroke-width="10"') + ''.join(circle(-120 + k * 60, -90 - (k % 2) * 40, 9, '#ffd75e') for k in range(5)), 1.35)
    b += ''.join(path(f'M{300 + 160 + k * 8} {200 - k * 30}q-20 -20 0 -40q20 -20 0 -40', 'none', 'stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="' + str(.7 - k * .1) + '"') for k in range(3))
    for x, y, k in [(80, 220, 0), (500, 300, 1), (120, 440, 2), (520, 470, 3)]:
        b += g(x, y, line('M0 0v80', '#9aa5b1', 6) + (oval(0, 96, 28, 20, '#cfd8e0') + path('M-28 96h56', 'none', 'stroke="#9aa5b1" stroke-width="4"') if k % 2 == 0 else circle(0, 100, 24, 'none', 'stroke="#9aa5b1" stroke-width="7"')), 1, rr(k).uniform(-25, 25))
    b += ''.join(g(x, 700, circle(0, 0, 26, '#fff') + circle(0, 0, 16, ['#ff7a5c', '#ffd93d', '#7ee8c4'][k % 3])) for k, x in enumerate((70, 190, 410, 530)))
    b += ''.join(circle(rr(k).uniform(30, 570), rr(k + 1).uniform(30, 600), 3, '#fff', .8) for k in range(20))
    return b

def endless_table():
    b = sky('#1a1240', '#4a2a7a', '#e08a7a') + stars(70, 260, seed=71) + circle(300, 250, 74, '#ffe9a0') + halo(300, 250, 200, '#ffe9a0', .4)
    b += path('M170 860L270 360H330L430 860Z', '#7a4a2f') + path('M270 360H330L322 340H278Z', '#9a6a3f') + path('M0 860L250 380H350L600 860Z', '#8a5a37', 'opacity=".0"')
    b += path('M-60 860L250 400H350L660 860Z', '#6a3a24') + path('M250 400H350L360 410H240Z', '#8a5a3a')
    for k, (y, w, c) in enumerate([(430, 26, '#ff7a5c'), (500, 40, '#ffd93d'), (590, 60, '#7ee8c4'), (700, 84, '#ff9ec7'), (820, 110, '#c9a8ff')]):
        for sgn in (-1, 1): b += oval(300 + sgn * (50 + k * 52), y, w, w * .3, '#fff4dc') + oval(300 + sgn * (50 + k * 52), y - w * .14, w * .6, w * .16, c)
        b += oval(300, y + 6, w * .6, w * .18, '#ffe9a8') + rect(300 - 4, y - w * .55, 8, w * .5, '#fff4dc', 2) + circle(300, y - w * .6, 4 + k, '#ffb347')
    b += g(300, 350, rect(-34, -64, 68, 64, '#ffd0e0', 6) + rect(-24, -108, 48, 46, '#fff4dc', 6) + rect(-14, -140, 28, 34, '#ffd0e0', 6) + ''.join(rect(-3 + d, -160, 6, 20, '#ffe14d', 2) + circle(d, -168, 5, '#ff7a1c') for d in (-8, 0, 8)), .9)
    b += ''.join(star5(rr(k).uniform(40, 560), rr(k + 8).uniform(30, 300), rr(k).uniform(4, 9), '#fff3c4') for k in range(10))
    return b

# ---- 19 time and memory
def photo_room():
    b = rect(0, 0, 600, 860, lg('#e8d4b8', '#c9a77f')) + rect(0, 640, 600, 220, '#6a4326') + ''.join(line(f'M{x} 640L{x * 1.6 - 180} 860', '#4a2d18', 3) for x in range(-100, 700, 100)) + rect(0, 626, 600, 18, '#4a2d18')
    b += rect(60, 80, 160, 260, '#fff', 4) + rect(74, 94, 132, 232, lg('#bfe3ff', '#ffe9b8'), 2) + line('M140 94V326M74 210H206', '#fff', 6) + halo(140, 200, 140, '#fff3b0', .45)
    for k, (x, y, w, h, c) in enumerate([(280, 90, 120, 150, '#7aa8d9'), (430, 130, 110, 130, '#d99a7a'), (320, 290, 140, 110, '#8fc99a'), (490, 310, 90, 120, '#c9a8e8')]):
        b += rect(x - 8, y - 8, w + 16, h + 16, '#4a2d18', 3) + rect(x, y, w, h, c, 2) + circle(x + w * .35, y + h * .4, w * .16, '#f6ecd0', .8) + path(f'M{x} {y + h}L{x + w * .4} {y + h * .6}L{x + w} {y + h}Z', '#f6ecd0', 'opacity=".6"')
    b += g(480, 160, path('M-40 0C-20 -34 30 -34 44 -6L74 -2L44 10C30 36 -20 36 -40 10L-76 22L-66 -2L-76 -22Z', '#ff9e3d') + circle(24, -6, 4, '#222'), 1.1, -15) + ''.join(g(380 + k * 40, 70 - k * 20, path('M0 0Q10 -14 20 0Q10 -6 0 0', '#ff9e3d'), 1.3 - k * .2) for k in range(3))
    b += g(300, 700, rect(-110, -150, 220, 150, '#8a2d3a', 30) + rect(-130, -100, 40, 100, '#6a1f2d', 18) + rect(90, -100, 40, 100, '#6a1f2d', 18) + rect(-100, -60, 200, 60, '#a83d4a', 20) + rect(-96, 0, 12, 40, '#4a2d18') + rect(84, 0, 12, 40, '#4a2d18'), 1.1)
    b += g(110, 600, rect(-18, -230, 36, 230, '#4a2d18', 4) + circle(0, -250, 36, '#fff4dc') + circle(0, -250, 36, 'none', 'stroke="#4a2d18" stroke-width="6"') + line('M0 -250V-276M0 -250l20 12', '#4a2d18', 4), 1)
    b += ''.join(circle(rr(k).uniform(30, 570), rr(k + 3).uniform(30, 600), 2.5, '#fff', .8) for k in range(16))
    return b

def tree_of_clocks():
    b = sky('#2a1a4a', '#5a3a7a', '#f0a870') + circle(300, 600, 190, '#ffd9a0', .35) + hills(700, '#2a1f3a', 40, 3)
    b += path('M270 760C280 660 270 600 250 520C240 470 200 430 150 400M300 760C300 640 300 560 310 470M330 760C320 660 340 600 370 540C400 480 440 440 480 410', 'none', 'stroke="#3a2418" stroke-width="30" stroke-linecap="round"')
    b += path('M270 760C280 660 270 600 250 520M330 760C320 660 340 600 370 540', 'none', 'stroke="#4a3020" stroke-width="12" stroke-linecap="round"')
    for k, (x, y, s) in enumerate([(150, 380, 56), (300, 430, 70), (470, 390, 52), (230, 270, 48), (380, 280, 60), (310, 150, 44), (110, 200, 36), (500, 220, 40)]):
        h = rr(k).uniform(0, 12); m = rr(k + 4).uniform(0, 60)
        b += halo(x, y, s * 1.8, '#ffd9a0', .3) + circle(x, y, s, '#fff4dc') + circle(x, y, s, 'none', 'stroke="#c9a14a" stroke-width="5"') + ''.join(line(f'M{x + math.cos(a) * s * .82:.0f} {y + math.sin(a) * s * .82:.0f}L{x + math.cos(a) * s * .94:.0f} {y + math.sin(a) * s * .94:.0f}', '#3a2418', 2.5) for a in [j * math.pi / 6 for j in range(12)])
        b += line(f'M{x} {y}L{x + math.cos(h / 12 * 6.28) * s * .5:.0f} {y + math.sin(h / 12 * 6.28) * s * .5:.0f}', '#3a2418', 4) + line(f'M{x} {y}L{x + math.cos(m / 60 * 6.28) * s * .72:.0f} {y + math.sin(m / 60 * 6.28) * s * .72:.0f}', '#3a2418', 3) + circle(x, y, 3.5, '#c9511d')
    b += ''.join(g(rr(k).uniform(40, 560), 700 + rr(k + 1).uniform(0, 140), circle(0, 0, 14, '#fff4dc') + circle(0, 0, 14, 'none', 'stroke="#c9a14a" stroke-width="3"') + line('M0 0V-9M0 0l6 4', '#3a2418', 2), 1, rr(k).uniform(-30, 30)) for k in range(9))
    b += ''.join(path('M0 0c6 -10 14 -10 20 0c-6 10 -14 10 -20 0z', '#ffd9a0', f'transform="translate({rr(k).uniform(30, 570):.0f} {rr(k + 9).uniform(500, 780):.0f})" opacity=".8"') for k in range(18))
    return b

# ---- 20 silhouettes
def kite_whale():
    b = sky('#ff9a5c', '#ffc27a', '#ffe9b8') + circle(300, 470, 190, '#fff3c4', .85) + halo(300, 470, 330, '#fff3c4', .5)
    k = '#1a1226'
    b += path('M0 860V700C110 650 190 690 300 720C420 690 500 650 600 700V860Z', k) + ''.join(g(x, 700, path('M-4 0L0 -70L4 0Z', k) + path('M-34 -26L0 -100L34 -26Z', k) + path('M-26 -74L0 -140L26 -74Z', k), s) for x, s in [(60, 1.2), (130, .8), (520, 1.1), (470, .7)])
    b += g(290, 300, path('M-200 0C-200 -70 -110 -104 -20 -94C70 -84 140 -54 190 -14L244 -60C256 -24 258 14 244 50C226 28 210 20 188 20C130 60 40 92 -50 80C-130 70 -200 52 -200 0Z', k) + path('M-60 80C-40 110 0 120 30 100C10 96 -20 92 -60 80Z', k) + circle(-140, -22, 7, '#fff3c4') + path('M-120 -92Q-110 -130 -96 -122Q-86 -150 -70 -118', 'none', 'stroke="#1a1226" stroke-width="6" stroke-linecap="round"'), 1.15, -6)
    b += path('M240 760C260 640 190 520 250 400', 'none', 'stroke="#1a1226" stroke-width="3"') + g(240, 765, path('M-16 0C-16 -50 16 -50 16 0Z', k) + circle(0, -60, 13, k) + path('M-20 -58Q0 -92 20 -58', k) + path('M16 -34l20 -16', 'none', 'stroke="#1a1226" stroke-width="5" stroke-linecap="round"'), 1.5)
    b += ''.join(path('M0 0q8 -10 16 0q8 -10 16 0', 'none', f'stroke="#1a1226" stroke-width="3" transform="translate({x} {y})"') for x, y in [(90, 160), (140, 210), (460, 140), (520, 200), (420, 230)])
    return b

def ship_in_clouds():
    b = sky('#ff6f91', '#ffb085', '#ffe3a8') + circle(300, 560, 220, '#fff0b8') + halo(300, 560, 340, '#fff0b8', .5)
    k = '#241338'
    b += path('M0 700C60 660 120 700 190 670C260 640 330 700 410 670C480 640 540 680 600 660V860H0Z', k) + path('M0 770C80 740 150 780 230 760C310 740 380 790 470 770C530 756 570 770 600 780V860H0Z', '#3a1f50')
    b += g(300, 600, path('M-140 0H140C124 50 70 76 0 76S-124 50 -140 0Z', k) + rect(-3, -250, 6, 250, k) + path('M14 -236C96 -196 112 -84 14 -30Z', k) + path('M-14 -186C-80 -154 -88 -84 -14 -34Z', k) + path('M-3 -250L52 -268L-3 -286Z', k) + path('M140 0C170 -22 200 -30 226 -18L158 30Z', k) + ''.join(circle(-90 + j * 45, 30, 7, '#ffd9a0') for j in range(5)), 1.15)
    for x, y, s in [(80, 220, 1), (160, 150, .8), (470, 190, 1.1), (520, 110, .7), (390, 120, .8), (240, 270, .7)]:
        b += path('M0 0q10 -14 20 0q10 -14 20 0', 'none', f'stroke="#241338" stroke-width="3" stroke-linecap="round" transform="translate({x} {y}) scale({s})"')
    b += ''.join(path(f'M{x} 860v-{h}', 'none', 'stroke="#241338" stroke-width="4"') for x, h in [(40, 90), (80, 50), (520, 70), (560, 40)])
    return b

# ---- cards 127-150: more Dreams, grouped by theme (seasons, animals, weather, journeys, markets, kitchens, memory, silhouettes)
def season_windows():
    b = sky('#f6d9b8', '#eec4a0', '#d99a78') + rect(0, 0, 600, 860, '#e9c9a6') 
    b += ''.join(line(f'M0 {y}H600', '#d8b48f', 2, .6) for y in range(40, 860, 56))
    cells = [(70, 70, 'spring'), (320, 70, 'summer'), (70, 400, 'autumn'), (320, 400, 'winter')]
    for x, y, s in cells:
        i = _id(); w, h = 210, 290
        b += f'<clipPath id="{i}"><path d="M{x} {y + h}V{y + 100}A{w / 2} 100 0 0 1 {x + w} {y + 100}V{y + h}Z"/></clipPath><g clip-path="url(#{i})">'
        if s == 'spring':
            b += rect(x, y, w, h, lg('#bfe8ff', '#fff2f7')) + hills(y + 240, '#9fdc7a', 14, 3) + tree(x + 105, y + 270, 1.1, '#ffb7d1', '#7b4a2c') + sprinkle(18, x, x + w, y + 120, y + 280, ['#fff', '#ff9ec7'], 2, 4, 11)
        elif s == 'summer':
            b += rect(x, y, w, h, lg('#4fc3f7', '#d7f3ff')) + circle(x + 150, y + 90, 30, '#ffe14d') + hills(y + 230, '#5ec45a', 12, 4) + ''.join(line(f'M{x + 26 + k * 28} {y + 290}v-{34 + (k % 3) * 14}', '#2e8f3e', 3) + circle(x + 26 + k * 28, y + 252 - (k % 3) * 14, 9, '#ffcf3a') for k in range(7))
        elif s == 'autumn':
            b += rect(x, y, w, h, lg('#ffd29a', '#fff1d6')) + hills(y + 245, '#d98a3a', 12, 5) + tree(x + 105, y + 275, 1.1, '#e8742d', '#6b3a1f') + ''.join(oval(x + 20 + (k * 53) % 180, y + 120 + (k * 41) % 150, 7, 4, ['#c9511d', '#f6b73c', '#a8401a'][k % 3], 1, f'transform="rotate({k * 37} {x + 100} {y + 200})"') for k in range(14))
        else:
            b += rect(x, y, w, h, lg('#5b79b8', '#d7e6f7')) + hills(y + 245, '#f4f9ff', 12, 6) + g(x + 105, y + 270, circle(0, 0, 24, '#fff') + circle(0, -34, 17, '#fff') + circle(-5, -38, 2.2, '#222') + circle(5, -38, 2.2, '#222') + path('M0 -33l10 3-10 2z', '#ff8c42')) + ''.join(circle(x + (k * 37) % w, y + (k * 53) % h, 2.4, '#fff', .9) for k in range(26))
        b += '</g>' + f'<path d="M{x} {y + h}V{y + 100}A{w / 2} 100 0 0 1 {x + w} {y + 100}V{y + h}Z" fill="none" stroke="#6a3f24" stroke-width="12"/>' + line(f'M{x + w / 2} {y}V{y + h}', '#6a3f24', 6) + line(f'M{x} {y + 170}H{x + w}', '#6a3f24', 6)
        b += rect(x - 14, y + h, w + 28, 14, '#8a5a3a', 5)
    b += cat(300, 806, 1.1, '#3a2a40', '#ffd54f') + line('M270 770q30 -20 60 0', '#3a2a40', 1, 0)
    return b

def owl_lantern():
    b = sky('#0c1536', '#1d2b66', '#3d4a8a') + stars(90, 360, seed=71) + circle(470, 140, 52, '#fff3c4') + halo(470, 140, 150, '#fff3c4', .3)
    b += hills(620, '#101c3f', 70, 7) + hills(720, '#0a1230', 50, 8) + ''.join(tree(x, 760, 1.8 + k * .2, '#0c1a3d', '#08122a') for k, x in enumerate((40, 140, 470, 560)))
    b += rect(60, 560, 480, 24, '#4a2f1c', 10) + line('M60 575C40 560 30 540 36 520', '#4a2f1c', 14)
    owl = oval(0, 0, 92, 120, '#a66a3d') + oval(0, 28, 60, 80, '#f2d9a8') + ''.join(path(f'M{x - 14} {y}q14 -10 28 0q-14 12 -28 0z', '#d2a870', '') for x, y in [(-24, 6), (14, 6), (-10, 34), (28, 34), (-30, 62), (6, 62)])
    owl += path('M-84 -70L-62 -118L-26 -92ZM84 -70L62 -118L26 -92Z', '#a66a3d') + circle(-34, -48, 34, '#fff4dc') + circle(34, -48, 34, '#fff4dc') + circle(-34, -48, 16, '#2a1a10') + circle(34, -48, 16, '#2a1a10') + circle(-30, -53, 5, '#fff') + circle(38, -53, 5, '#fff') + path('M-10 -30L0 -6L10 -30Z', '#f6a82c')
    owl += path('M-92 -10C-128 40 -110 100 -70 110C-70 60 -80 30 -92 -10Z', '#8a5530') + path('M92 -10C128 40 110 100 70 110C70 60 80 30 92 -10Z', '#8a5530') + path('M-30 118l-8 22h16zM30 118l8 22h-16z', '#f6a82c')
    b += g(300, 450, owl, .95)
    lamp = line('M440 440q50 -10 56 40', '#3a2a22', 4) + rect(480, 480, 44, 58, '#ffd54f', 10, 'opacity=".95"') + rect(474, 474, 56, 10, '#3a2a22', 4) + rect(474, 536, 56, 10, '#3a2a22', 4)
    b += halo(502, 508, 130, '#ffd54f', .55) + lamp + sprinkle(18, 380, 600, 380, 640, ['#fff6b0'], 1.5, 3.5, 72)
    b += ''.join(path('M0 0q8 -9 16 0q8 -9 16 0', 'none', f'stroke="#c9d3ff" stroke-width="2.5" stroke-linecap="round" transform="translate({x} {y}) scale({s})"') for x, y, s in [(90, 200, 1), (150, 150, .8), (240, 230, .7)])
    return b

def jar_storm():
    b = sky('#a8e0ff', '#e5f6ff', '#fff4d8') + circle(110, 120, 52, '#ffe14d') + ''.join(line(f'M{110 + math.cos(a) * 66:.0f} {120 + math.sin(a) * 66:.0f}L{110 + math.cos(a) * 88:.0f} {120 + math.sin(a) * 88:.0f}', '#ffe14d', 5) for a in [k * math.pi / 6 for k in range(12)])
    b += cloud(470, 170, 1.0, '#fff') + cloud(330, 90, .7, '#fff') + hills(640, '#8fd17e', 40, 12) + rect(0, 640, 600, 220, '#8a5a3a') + rect(0, 640, 600, 16, '#a26f48') + ''.join(line(f'M{x} 656V860', '#74492c', 3, .7) for x in range(40, 600, 90))
    jar = path('M170 330C150 380 140 470 150 600C152 640 180 660 220 660H380C420 660 448 640 450 600C460 470 450 380 430 330Z', '#bfe6ff', 'opacity=".28"') + rect(180, 300, 240, 36, '#8a6a4a', 8) + rect(190, 280, 220, 24, '#a8805a', 8)
    b += jar + path('M170 330C150 380 140 470 150 600C152 640 180 660 220 660H380C420 660 448 640 450 600C460 470 450 380 430 330', 'none', 'stroke="#fff" stroke-width="7" opacity=".85" stroke-linecap="round"') + line('M178 380q-14 90 -4 190', '#fff', 8, .6)
    b += rect(172, 340, 256, 300, '#26305e', 26, 'opacity=".9"') + ''.join(circle(rr(k).uniform(190, 410), rr(k + 3).uniform(430, 620), 2, '#bfe6ff', .8) for k in range(22))
    b += cloud(300, 440, 1.7, '#6b7396') + path('M312 480l-34 56h26l-22 62l56 -78h-28l26 -40z', '#ffe14d') + circle(272, 440, 5, '#14183a') + circle(320, 440, 5, '#14183a') + line('M280 462q18 -10 36 0', '#14183a', 3) 
    b += ''.join(line(f'M{x} {y}l-5 18', '#8fd0ff', 3, .9) for x, y in [(230, 500), (260, 520), (350, 505), (380, 525), (300, 560), (225, 560), (370, 570), (330, 590)])
    b += person(525, 640, 1.05, '#ff7a59') + oval(300, 668, 160, 12, '#5a361e', .5)
    return b

def rope_bridge():
    b = sky('#5b3fb8', '#e87aa6', '#ffd39a') + circle(300, 640, 200, '#fff0b8', .55) + halo(300, 640, 330, '#fff0b8', .5)
    b += ''.join(cloud(x, y, s, c, .95) for x, y, s, c in [(90, 760, 2.4, '#ffd6c8'), (520, 770, 2.6, '#ffc1c9'), (300, 830, 3, '#fff0e6'), (60, 420, 1.0, '#f6b3d4'), (540, 300, .9, '#f6b3d4')])
    def island(x, y, s):
        return g(x, y, path('M-110 0C-100 -20 100 -20 110 0C100 40 60 90 10 150C-40 90 -100 40 -110 0Z', '#7a4a3a') + path('M-110 0C-90 -30 90 -30 110 0C60 10 -60 10 -110 0Z', '#7fdc6a') + path('M10 150C0 120 -4 90 6 60', 'none', 'stroke="#5a3226" stroke-width="6"'), s)
    b += island(110, 470, 1.0) + island(500, 330, .85) + tree(80, 456, .8, '#3fa75a') + g(520, 320, rect(-4, -70, 8, 70, '#6a3f24') + path('M-26 -70L0 -112L26 -70Z', '#e8453c') + rect(-8, -34, 16, 26, '#ffd75e'), .9)
    b += path('M140 462C230 520 360 420 478 322', 'none', 'stroke="#5a3a24" stroke-width="7" stroke-linecap="round"') + path('M140 440C230 500 360 400 478 300', 'none', 'stroke="#5a3a24" stroke-width="3" stroke-linecap="round"')
    for k in range(13):
        t = k / 12; x = 140 + 338 * t; y = 462 + (-140 * t) + 80 * math.sin(math.pi * t) * .95
        b += line(f'M{x:.0f} {y:.0f}l-4 -24', '#5a3a24', 3) + g(x, y, rect(-12, -3, 24, 7, '#c9925a', 2), 1, -22)
    b += person(310, 464, .7, '#2563eb') + g(335, 450, rect(-14, -14, 28, 22, '#a8532f', 4) + line('M-10 -14q10 -14 20 0', '#5a2a1a', 3)) + bird(240, 300, .9, '#ff6f91') + bird(420, 220, .6, '#ffd93d')
    return b

def star_jars():
    b = sky('#0a0a2e', '#241a66', '#6a2a8c') + stars(110, 330, seed=81) + ''.join(line(f'M{x} 0V{y}', '#ffd54f', 2, .8) + halo(x, y, 28, '#ffd54f', .8) + circle(x, y, 7, '#fff6c8') for x, y in [(70, 90), (170, 130), (260, 70), (360, 120), (450, 80), (540, 130), (120, 190), (400, 200), (500, 210)])
    b += path('M30 440L300 330L570 440Z', '#d8344f') + ''.join(path(f'M{30 + 90 * k} 440L{300 + (k - 3) * 30:.0f} 330L{300 + (k - 2) * 30:.0f} 330L{30 + 90 * (k + 1)} 440Z', '#fff2e0') for k in range(0, 6, 2))
    b += rect(70, 440, 14, 330, '#5a3a24') + rect(516, 440, 14, 330, '#5a3a24') + rect(40, 600, 520, 26, '#7a4a2c', 6) + rect(0, 770, 600, 90, '#1a1038') + rect(54, 626, 492, 144, '#3a2150')
    cols = ['#ffe14d', '#7df0ff', '#ff8ac1', '#b9ff7a', '#ffb36b', '#c4a1ff']
    for k in range(6):
        x = 120 + k * 72; c = cols[k]; h = 56 + (k % 3) * 18
        b += halo(x, 562 - h / 2, 64, c, .45) + rect(x - 24, 600 - h - 14, 48, h + 14, '#bfe6ff', 12, 'opacity=".32" stroke="#fff" stroke-width="3"') + rect(x - 18, 584 - h - 14, 36, 12, '#8a6a4a', 4)
        b += ''.join(star5(x + (j % 2) * 12 - 6, 590 - 12 - j * 16 - (6 if j > 2 else 0), 7 + (j % 2) * 2, c) for j in range(h // 20 + 1))
    b += person(300, 568, .95, '#ff9e3d', '#2a1a10') + g(300, 532, path('M-26 0H26L18 -22H-18Z', '#6a4fb8') + path('M-18 -22Q0 -44 18 -22Z', '#6a4fb8'), 1) + rect(40, 600, 520, 26, '#7a4a2c', 6)
    b += ''.join(oval(80 + k * 110, 700 + (k % 2) * 30, 38, 10, '#2a1a4a', .6) for k in range(5)) + ''.join(circle(rr(k).uniform(20, 580), rr(k + 3).uniform(700, 850), 3, '#ffe14d', .7) for k in range(14))
    return b

def soup_sea():
    b = sky('#ffd9a8', '#ffb98a', '#ff8c6b') + ''.join(cloud(x, y, s, '#fff', .75) for x, y, s in [(110, 140, 1.5), (430, 100, 1.2), (330, 230, .9)]) + circle(300, 360, 120, '#fff1b0', .8)
    b += ''.join(line(f'M{x} 520q-30 -40 0 -80t0 -80', '#fff', 14, .6) for x in (150, 280, 410, 500))
    b += path('M30 480C30 700 150 800 300 800S570 700 570 480Z', '#f4efe6') + rect(20, 468, 560, 26, '#fffaf0', 13) + path('M30 520C90 520 130 600 140 700', 'none', 'stroke="#e5d9c4" stroke-width="5"')
    b += rect(40, 478, 520, 20, '#e8892d', 10) + rect(40, 478, 520, 20, 'none', 0, 'stroke="#d36c14" stroke-width="3"') + ''.join(rect(x, 480, 22, 6, '#ffcf8a', 3) for x in range(70, 540, 68))
    b += waves(500, 'none', '#fff', 0) 
    b += oval(300, 500, 250, 26, '#f0a24a') + oval(300, 504, 236, 20, '#e8892d')
    b += ''.join(line(f'M{x} {y}q14 -16 28 0q14 16 28 0', '#fff2c0', 5, .9) for x, y in [(90, 504), (260, 510), (380, 498), (450, 512), (170, 498)])
    b += g(340, 470, path('M-86 0H86C76 36 40 54 0 54S-76 36 -86 0Z', '#5a3a24') + rect(-3, -140, 6, 140, '#3a2418') + path('M8 -128C70 -100 82 -30 8 -10Z', '#fff4dc') + path('M-8 -100C-52 -78 -58 -30 -8 -12Z', '#ffd9b0') + path('M-3 -140L40 -156L-3 -168Z', '#e8453c'))
    b += ''.join(g(x, 500, circle(0, 0, 14, '#ff8c42') + circle(-4, -4, 4, '#ffb36b') + line('M0 -14q6 -10 14 -8', '#2f8f3e', 4), 1) for x in (120, 520)) + g(200, 495, path('M-36 0Q0 -40 36 0Z', '#ffd75e') + circle(-12, -12, 2.5, '#a8701a') + circle(10, -16, 2.5, '#a8701a'))
    b += ''.join(circle(rr(k).uniform(60, 540), rr(k + 3).uniform(520, 560), rr(k).uniform(3, 6), '#fff', .7) for k in range(16))
    b += rect(0, 790, 600, 70, '#8a5a3a') + path('M0 790H600', 'none', 'stroke="#a26f48" stroke-width="6"')
    return b

def letter_birds():
    b = sky('#2a2250', '#5b4a8f', '#e8a8a0') + halo(380, 280, 280, '#ffd9a0', .55)
    b += rect(60, 80, 300, 380, '#1a1530', 6) + rect(76, 96, 268, 348, lg('#ff9e7a', '#ffd9a0', '#7a5ac0'), 2) + line('M210 96V444M76 270H344', '#1a1530', 8)
    b += rect(0, 560, 600, 300, '#6b4326') + rect(0, 550, 600, 28, '#8a5a3a') + ''.join(line(f'M0 {y}H600', '#5a361e', 3, .7) for y in range(620, 860, 52))
    b += rect(90, 600, 420, 190, '#8a5a3a', 8) + rect(110, 618, 380, 160, '#4a2c18', 4) + rect(260, 680, 80, 14, '#e8c27a', 7) + circle(300, 700, 9, '#e8c27a')
    b += rect(110, 604, 380, 24, '#a26f48', 6)
    for k, (x, y, s, rot) in enumerate([(160, 560, 1.0, -20), (230, 480, .9, -10), (310, 420, 1.0, 5), (400, 350, .8, 15), (470, 270, .7, 20), (140, 450, .7, -25), (250, 330, .6, -5), (340, 240, .55, 10)]):
        wing = path('M0 0C-30 -34 -70 -30 -86 -6C-58 -6 -40 6 -26 22Z', '#fff4dc') + path('M0 0C30 -34 70 -30 86 -6C58 -6 40 6 26 22Z', '#fff4dc')
        env = rect(-30, -4, 60, 40, '#fffaf0', 3) + path('M-30 -4L0 22L30 -4', 'none', 'stroke="#c9a77a" stroke-width="3"') + circle(0, 20, 5, '#e8453c')
        b += g(x, y, g(0, -10, wing) + env, s, rot)
    b += ''.join(g(x, y, rect(-16, -12, 32, 24, '#fffaf0', 2, 'opacity=".85"') + line('M-10 -2h20M-10 4h14', '#b8997a', 2), 1, r) for x, y, r in [(100, 700, -8), (500, 740, 12), (420, 660, 5)])
    b += sprinkle(20, 60, 560, 100, 560, ['#fff6c8'], 1.5, 3.5, 91)
    return b

def giraffe_dusk():
    b = sky('#ff7a59', '#ffb36b', '#ffe3a8') + circle(300, 470, 150, '#fff3c4') + halo(300, 470, 290, '#fff3c4', .55)
    k = '#2a1233'
    def giraffe(x, y, s, face=1):
        legs = line('M-48 -92L-52 0M-24 -92L-22 0M30 -92L28 0M54 -92L58 0', k, 11)
        torso = path('M-72 -96C-74 -146 60 -146 76 -106C72 -82 -62 -78 -72 -96Z', k) + line('M-72 -110C-92 -100 -92 -70 -86 -56', k, 5)
        neck = path('M26 -126L2 -336L34 -340L66 -120Z', k)
        head = path('M34 -338C32 -362 -8 -366 -38 -350C-46 -342 -40 -332 -24 -332C0 -330 26 -326 34 -338Z', k) + path('M20 -356L28 -346L34 -362Z', k)
        horns = line('M8 -360L4 -384M24 -362L28 -386', k, 5) + circle(4, -387, 5, k) + circle(28, -389, 5, k)
        return f'<g transform="translate({x} {y}) scale({face * s} {s})">{legs}{torso}{neck}{head}{horns}</g>'
    b += path('M0 722C100 712 200 730 300 720S500 712 600 722V860H0Z', k)
    b += giraffe(190, 728, 1.15, 1) + giraffe(440, 732, .85, -1) + giraffe(548, 734, .5, -1)
    def acacia(x, y, s): return g(x, y, path('M-4 0C-2 -60 -10 -100 -30 -140M2 -60C20 -100 40 -120 70 -130', 'none', f'stroke="{k}" stroke-width="12" stroke-linecap="round"') + oval(-20, -150, 90, 22, k) + oval(70, -138, 56, 16, k), s)
    b += acacia(48, 740, 1.0) + acacia(330, 736, .6)
    b += ''.join(path('M0 0q8 -9 16 0q8 -9 16 0', 'none', f'stroke="{k}" stroke-width="3" stroke-linecap="round" transform="translate({x} {y}) scale({s})"') for x, y, s in [(90, 220, 1.2), (150, 170, 1), (470, 190, 1.1), (520, 250, .8), (380, 130, .8)])
    return b

SCENES = [whale, ladder, teacup, door, jellies, fox, hourglass, fishrain, booktree, snail, keyforest, pianoriver, bulbballoon, watchrabbit, turtle, puppet, cloudcage, stairs, deepsea, handplanet, rainbowtrain, starfisher,
          cactusparty, octojuggler, chesscrown, paperboat, lockedheart, flowervolcano, mushrooms, mirrorcat, kitehouse, meltclock, dragon, tightrope, galaxyegg, scarecrow, violinboat, lanterns, snowglobe, wolfshadow, teatower, seesaw,
          seasons_tree, snow_village, season_windows, fox_library, clock_bird, owl_lantern, crying_cloud, follower_cloud, jar_storm, sky_door, train_to_stars, rope_bridge, night_market, lantern_river, star_jars, teapot_house, endless_table, soup_sea, photo_room, tree_of_clocks, letter_birds, kite_whale, ship_in_clouds, giraffe_dusk]

def render(seed, scene, out):
    _defs.clear()
    made = scene()
    d, b = made if isinstance(made, tuple) else (''.join(_defs), made)  # the first six bring their own gradients
    # paper grain and a slightly uneven edge, so flat shapes feel painted
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>{d}<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="{seed}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  .9 0 0 0 0"/></filter>'
           f'<filter id="wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="{seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7"/></filter>'
           f'<radialGradient id="vig" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs>'
           f'<g transform="translate({-W * .02} {-H * .02}) scale(1.04)"><g filter="url(#wob)">{b}</g></g><rect width="{W}" height="{H}" filter="url(#grain)" opacity=".28" style="mix-blend-mode:overlay"/><rect width="{W}" height="{H}" fill="url(#vig)"/></svg>')
    with tempfile.TemporaryDirectory() as tmp:
        page, png = pathlib.Path(tmp) / 'c.html', pathlib.Path(tmp) / 'c.png'
        page.write_text(f'<body style="margin:0">{svg}')
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', f'--window-size={W},{H}', '--hide-scrollbars', f'--screenshot={png}', page.as_uri()], capture_output=True, timeout=90, check=True)
        subprocess.run(['sips', '-Z', '600', '-s', 'format', 'jpeg', '-s', 'formatOptions', '78', str(png), '--out', str(out)], check=True, capture_output=True)

if __name__ == '__main__':
    target = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'dixit'
    only = [int(a) for a in sys.argv[1:]]  # optionally redraw just some card numbers
    for k, scene in enumerate(SCENES):
        if not only or FIRST + k in only:
            render(k + 1, scene, target / f'{FIRST + k}.jpg')
    print('drew', len(only) or len(SCENES), 'of', len(SCENES), 'cards')
