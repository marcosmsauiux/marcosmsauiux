"""Desenhos da série Dinheiro & Drama (SVG): personagens e cenários.

personagem(nome, expr, boca, piscando, taca) -> SVG 1000x1500 com fundo transparente
cenario(nome) -> SVG 1200x2134
"""

OUT = "#1b1410"

EXPR_SOBR = {  # (esq_dentro, esq_fora, dir_dentro, dir_fora) deslocamento vertical das sobrancelhas
    "neutro": (0, 0, 0, 0), "deboche": (2, 0, -30, -20), "triste": (-20, 8, -20, 8),
    "choque": (-32, -26, -32, -26), "determinado": (16, -4, 16, -4), "sorriso": (-6, -8, -6, -8),
    "preocupado": (-22, 6, -22, 6),
}
BOCA_FECHADA = {
    "neutro": "M 465 565 Q 500 573 535 565",
    "deboche": "M 458 570 Q 505 578 548 550",
    "triste": "M 462 578 Q 500 556 538 578",
    "determinado": "M 465 567 L 535 567",
    "sorriso": "M 452 553 Q 500 598 548 553",
    "preocupado": "M 460 572 Q 480 560 500 571 Q 520 582 540 568",
}

PERS = {
    "otavio": {"pele": "#efc29c", "pele2": "#d9a47c", "cabelo": "#b8b8b8", "roupa": "#7a1f2b", "roupa2": "#5e1520",
               "cabeca": "M 328 420 C 328 215, 672 215, 672 420 C 672 570, 605 655, 500 655 C 395 655, 328 570, 328 420 Z"},
    "rafael": {"pele": "#8d5a3b", "pele2": "#704429", "cabelo": "#1a1412", "roupa": "#4d5866", "roupa2": "#3a4350",
               "cabeca": "M 332 420 C 332 220, 668 220, 668 420 C 668 565, 600 650, 500 652 C 400 650, 332 565, 332 420 Z"},
    "camila": {"pele": "#c88b64", "pele2": "#a9704d", "cabelo": "#2e1b12", "roupa": "#1f7a5a", "roupa2": "#165c43",
               "cabeca": "M 338 420 C 338 228, 662 228, 662 420 C 662 560, 590 640, 500 646 C 410 640, 338 560, 338 420 Z"},
}


def _sobr(expr, cor, w=17):
    a, b, c, d = EXPR_SOBR[expr]
    l = f"M 392 {358 + b} Q 432 {340 + (a + b) / 2} 476 {352 + a}"
    r = f"M 524 {352 + c} Q 568 {340 + (c + d) / 2} 608 {358 + d}"
    return (f'<path d="{l}" stroke="{cor}" stroke-width="{w}" fill="none" stroke-linecap="round"/>'
            f'<path d="{r}" stroke="{cor}" stroke-width="{w}" fill="none" stroke-linecap="round"/>')


def _olhos(expr, piscando, cilios=False):
    s = ""
    ry = 28 if expr == "choque" else 22
    pr = 10 if expr == "choque" else 14
    dx = 7 if expr == "deboche" else 0
    for cx in (435, 565):
        if piscando:
            s += f'<path d="M {cx - 30} 432 Q {cx} 444 {cx + 30} 432" stroke="{OUT}" stroke-width="8" fill="none" stroke-linecap="round"/>'
            continue
        s += f'<ellipse cx="{cx}" cy="430" rx="30" ry="{ry}" fill="#fffdf8" stroke="{OUT}" stroke-width="7"/>'
        s += f'<circle cx="{cx + dx}" cy="432" r="{pr}" fill="#2b1d14"/><circle cx="{cx + dx + 5}" cy="426" r="4.5" fill="#fff"/>'
        if expr in ("determinado", "deboche"):  # pálpebra meio baixa
            lado = "" if expr == "determinado" or cx == 435 else None
            if lado is not None:
                s += f'<path d="M {cx - 33} 412 Q {cx} 402 {cx + 33} 412 L {cx + 33} 424 Q {cx} 416 {cx - 33} 424 Z" fill="{OUT}"/>'
        if cilios:
            s += f'<path d="M {cx + (28 if cx > 500 else -28)} 418 l {14 if cx > 500 else -14} -10" stroke="{OUT}" stroke-width="7" stroke-linecap="round"/>'
    return s


def _boca(expr, boca, cor_labio=None):
    uid = f"m{expr}{boca}"
    if expr == "choque":
        rx, ry = [(16, 20), (24, 32), (30, 44)][boca]
        return (f'<ellipse cx="500" cy="575" rx="{rx}" ry="{ry}" fill="#4a1416" stroke="{cor_labio or OUT}" stroke-width="7"/>'
                f'<ellipse cx="500" cy="{575 + ry * .55}" rx="{rx * .6}" ry="{ry * .35}" fill="#d0646a"/>')
    if boca == 0:
        return f'<path d="{BOCA_FECHADA[expr]}" stroke="{cor_labio or OUT}" stroke-width="{10 if cor_labio else 8}" fill="none" stroke-linecap="round"/>'
    if expr == "sorriso":
        h = 600 if boca == 1 else 622
        forma = f"M 450 552 Q 500 {h} 550 552 Z"
    else:
        ry = 14 if boca == 1 else 28
        cy = 568 if expr != "triste" else 572
        forma = f"M 462 {cy} C 462 {cy - ry}, 538 {cy - ry}, 538 {cy} C 538 {cy + ry * 1.2}, 462 {cy + ry * 1.2}, 462 {cy} Z"
    return (f'<clipPath id="{uid}"><path d="{forma}"/></clipPath>'
            f'<path d="{forma}" fill="#4a1416"/>'
            f'<g clip-path="url(#{uid})"><rect x="440" y="530" width="120" height="{30 if expr == "sorriso" else 22}" fill="#fff"/>'
            f'<ellipse cx="500" cy="{612 if expr == "sorriso" else 590}" rx="34" ry="16" fill="#d0646a"/></g>'
            f'<path d="{forma}" fill="none" stroke="{cor_labio or OUT}" stroke-width="7" stroke-linejoin="round"/>')


def personagem(nome, expr="neutro", boca=0, piscando=False, taca=False):
    p = PERS[nome]
    sk, sk2, hc, rp, rp2 = p["pele"], p["pele2"], p["cabelo"], p["roupa"], p["roupa2"]
    g = []
    st = f'stroke="{OUT}" stroke-width="9" stroke-linejoin="round"'
    if nome == "camila":  # cabelo de trás
        g.append(f'<path d="M 296 450 C 270 190, 730 190, 704 450 C 720 650, 770 850, 720 1010 L 280 1010 C 230 850, 280 650, 296 450 Z" fill="{hc}" {st}/>')
    # tronco
    g.append(f'<path d="M 110 1500 L 110 990 C 110 820, 300 742, 500 738 C 700 742, 890 820, 890 990 L 890 1500 Z" fill="{rp}" {st}/>')
    # pescoço
    g.append(f'<path d="M 445 590 L 445 760 Q 500 800 555 760 L 555 590 Z" fill="{sk}" {st}/>')
    g.append(f'<path d="M 447 640 Q 500 690 553 640 L 553 600 L 447 600 Z" fill="{sk2}" opacity=".7"/>')
    if nome == "otavio":
        g.append(f'<path d="M 410 745 L 500 920 L 590 745 Z" fill="#f4f1ea" {st}/>')
        g.append(f'<path d="M 438 748 L 470 812 L 500 770 Z M 562 748 L 530 812 L 500 770 Z" fill="#fff" {st}/>')
        g.append(f'<path d="M 410 745 L 500 920 L 590 745" fill="none" stroke="{rp2}" stroke-width="22"/>')
        g.append(f'<path d="M 230 1150 L 230 1500 M 770 1150 L 770 1500" stroke="{rp2}" stroke-width="10"/>')
    elif nome == "rafael":
        g.append(f'<path d="M 300 800 C 360 690, 640 690, 700 800 C 620 770, 380 770, 300 800 Z" fill="{rp2}" {st}/>')
        g.append(f'<path d="M 462 790 L 452 960 M 538 790 L 548 960" stroke="#e9e9e9" stroke-width="9" stroke-linecap="round"/>')
        g.append(f'<circle cx="452" cy="966" r="9" fill="#e9e9e9"/><circle cx="548" cy="966" r="9" fill="#e9e9e9"/>')
        g.append(f'<path d="M 330 1260 L 670 1260 L 640 1440 L 360 1440 Z" fill="none" stroke="{rp2}" stroke-width="10"/>')
    else:
        g.append(f'<path d="M 425 742 L 500 870 L 575 742 Z" fill="{sk}" {st}/>')
        g.append(f'<path d="M 470 800 Q 500 830 530 800" stroke="#e5c15a" stroke-width="5" fill="none"/><circle cx="500" cy="832" r="9" fill="#e5c15a"/>')
    # orelhas e cabeça
    for x in (334, 666):
        g.append(f'<ellipse cx="{x}" cy="455" rx="32" ry="52" fill="{sk}" {st}/>')
    g.append(f'<path d="{p["cabeca"]}" fill="{sk}" {st}/>')
    if nome == "rafael":  # barba rala
        g.append(f'<path d="M 345 470 C 350 600, 420 648, 500 650 C 580 648, 650 600, 655 470 C 640 565, 590 612, 500 614 C 410 612, 360 565, 345 470 Z" fill="#2a1a10" opacity=".38"/>')
        g.append(f'<path d="M 445 540 Q 500 520 555 540 Q 560 552 548 556 Q 500 540 452 556 Q 440 552 445 540 Z" fill="#2a1a10" opacity=".32"/>')
    if nome == "camila":
        for x in (405, 595):
            g.append(f'<ellipse cx="{x}" cy="505" rx="34" ry="18" fill="#e86a7a" opacity=".3"/>')
    # cabelo da frente
    if nome == "otavio":
        g.append(f'<path d="M 333 430 C 318 335, 352 268, 410 270 C 372 315, 362 380, 366 452 Z" fill="{hc}" {st}/>')
        g.append(f'<path d="M 667 430 C 682 335, 648 268, 590 270 C 628 315, 638 380, 634 452 Z" fill="{hc}" {st}/>')
        g.append(f'<path d="M 430 300 Q 500 285 570 300 M 445 322 Q 500 310 555 322" stroke="{sk2}" stroke-width="6" fill="none" stroke-linecap="round"/>')
    elif nome == "rafael":
        g.append(f'<path d="M 328 410 C 312 250, 420 200, 512 204 C 615 208, 688 262, 672 410 C 655 330, 600 296, 500 296 C 410 296, 348 330, 328 410 Z" fill="{hc}" {st}/>')
    else:
        g.append(f'<path d="M 330 430 C 318 255, 450 196, 545 212 C 650 230, 694 320, 672 430 C 645 330, 565 286, 470 300 C 415 318, 362 362, 330 430 Z" fill="{hc}" {st}/>')
        g.append(f'<path d="M 318 460 C 300 600, 300 760, 250 900 C 300 880, 330 800, 345 700 Z M 682 460 C 700 600, 700 760, 750 900 C 700 880, 670 800, 655 700 Z" fill="{hc}" {st}/>')
        for x in (322, 678):
            g.append(f'<circle cx="{x}" cy="512" r="13" fill="none" stroke="#e5c15a" stroke-width="6"/>')
    # rosto
    g.append(_sobr(expr, "#8a8a8a" if nome == "otavio" else hc))
    g.append(_olhos(expr, piscando, cilios=(nome == "camila")))
    g.append(f'<path d="M 500 455 Q 486 505 498 516 Q 512 521 524 510" stroke="{OUT}" stroke-width="6" fill="none" stroke-linecap="round"/>')
    g.append(_boca(expr, boca, "#a8384c" if nome == "camila" else None))
    if nome == "otavio":
        g.append(f'<path d="M 443 543 C 468 518, 490 524, 500 532 C 510 524, 532 518, 557 543 C 540 558, 515 550, 500 547 C 485 550, 460 558, 443 543 Z" fill="#a5a5a5" {st}/>')
        for x in (390, 520):
            g.append(f'<rect x="{x}" y="398" width="90" height="64" rx="20" fill="#fff" fill-opacity=".12" stroke="#222" stroke-width="7"/>')
        g.append('<path d="M 480 424 Q 500 414 520 424" stroke="#222" stroke-width="7" fill="none"/>')
    if expr == "preocupado":
        g.append('<path d="M 655 330 C 640 360, 650 378, 662 378 C 674 378, 680 360, 655 330 Z" fill="#9fd3ff" stroke="#1b1410" stroke-width="5"/>')
    if taca:
        g.append(f'<path d="M 750 900 C 830 830, 850 720, 840 620 L 925 610 C 945 720, 925 860, 860 950 Z" fill="{rp}" {st}/>')
        g.append('<path d="M 885 530 L 885 590" stroke="#cfd8dc" stroke-width="8"/>')
        g.append(f'<ellipse cx="885" cy="590" rx="48" ry="42" fill="{sk}" {st}/>')
        g.append('<path d="M 840 455 C 840 540, 930 540, 930 455 Z" fill="#ffffff" fill-opacity=".35" stroke="#1b1410" stroke-width="7"/>')
        g.append('<path d="M 846 485 C 852 532, 918 532, 924 485 Z" fill="#7a0f1e"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1500" viewBox="0 0 1000 1500">{"".join(g)}</svg>'


# ---------------- cenários ----------------
def _svg(corpo, defs=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="2134" viewBox="0 0 1200 2134">'
            f'<defs>{defs}</defs>{corpo}</svg>')


def cenario(nome):
    if nome == "ceia":
        defs = ('<linearGradient id="pa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d3026"/><stop offset="1" stop-color="#3a120e"/></linearGradient>'
                '<radialGradient id="gl"><stop offset="0" stop-color="#ffd27a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>')
        c = ['<rect width="1200" height="2134" fill="url(#pa)"/>']
        c += [f'<rect x="{x}" y="0" width="18" height="2134" fill="#000" opacity=".06"/>' for x in range(30, 1200, 90)]
        c.append('<rect x="0" y="1560" width="1200" height="574" fill="#3b1d12"/><rect x="0" y="1560" width="1200" height="20" fill="#5a2f1d"/>')
        # janela
        c.append('<rect x="700" y="420" width="380" height="560" fill="#0d1a3a" stroke="#e8d9b8" stroke-width="22"/>')
        c.append('<circle cx="980" cy="530" r="45" fill="#f3efd2"/>')
        c += [f'<circle cx="{x}" cy="{y}" r="4" fill="#fff"/>' for x, y in ((760, 480), (850, 600), (1040, 700), (790, 760), (930, 820), (1020, 900))]
        c.append('<path d="M 890 420 L 890 980 M 700 700 L 1080 700" stroke="#e8d9b8" stroke-width="14"/>')
        c.append('<path d="M 660 380 C 700 600, 660 800, 700 1020 L 640 1020 L 640 380 Z M 1120 380 C 1080 600, 1120 800, 1080 1020 L 1140 1020 L 1140 380 Z" fill="#a01f2a"/>')
        # árvore de natal
        for i, (y, w) in enumerate(((560, 160), (760, 240), (980, 320), (1220, 400))):
            c.append(f'<path d="M 330 {y - 260} L {330 + w} {y} L {330 - w} {y} Z" fill="{["#2a7343", "#23663a", "#1d5a33", "#184f2c"][i]}" stroke="{OUT}" stroke-width="8"/>')
        c.append(f'<rect x="300" y="1220" width="60" height="110" fill="#5b3a22" stroke="{OUT}" stroke-width="8"/>')
        c.append('<path d="M 330 230 l 18 40 44 4 -34 28 12 42 -40 -24 -40 24 12 -42 -34 -28 44 -4 Z" fill="#ffd34d" stroke="#1b1410" stroke-width="6"/>')
        import random
        rnd = random.Random(7)
        for _ in range(26):
            y = rnd.randint(380, 1180); w = (y - 300) * 0.36
            x = 330 + rnd.uniform(-w, w) * 0.85
            c.append(f'<circle cx="{x:.0f}" cy="{y}" r="{rnd.choice((14, 18, 22))}" fill="{rnd.choice(("#e8333a", "#ffd34d", "#4fa3ff", "#ff8fc7"))}" stroke="{OUT}" stroke-width="5"/>')
        # varal de luzes
        c.append('<path d="M -20 160 Q 300 280 600 170 Q 900 280 1220 160" stroke="#222" stroke-width="5" fill="none"/>')
        for k in range(15):
            x = -20 + k * 88; y = 160 + 95 * abs(__import__("math").sin(k * 0.52))
            col = ("#ffd34d", "#ff5a4f", "#6fe08a", "#6fb3ff")[k % 4]
            c.append(f'<circle cx="{x}" cy="{y + 18:.0f}" r="70" fill="url(#gl)"/><ellipse cx="{x}" cy="{y + 18:.0f}" rx="12" ry="18" fill="{col}"/>')
        c.append('<rect x="520" y="560" width="120" height="150" fill="#d9b26a" stroke="#1b1410" stroke-width="8"/><rect x="540" y="580" width="80" height="110" fill="#365a7a"/>')
        return _svg("".join(c), defs)
    if nome == "ceia_frente":
        c = ['<path d="M -40 1350 L 1240 1350 L 1240 2134 L -40 2134 Z" fill="#f3efe6" stroke="#1b1410" stroke-width="10"/>',
             '<rect x="-40" y="1350" width="1280" height="40" fill="#d9d2c2"/>',
             '<path d="M 470 1350 L 730 1350 L 760 2134 L 440 2134 Z" fill="#b3202b" opacity=".9"/>']
        for x, y in ((180, 1520), (1020, 1520), (250, 1820), (950, 1820)):
            c.append(f'<ellipse cx="{x}" cy="{y}" rx="140" ry="55" fill="#fff" stroke="#1b1410" stroke-width="7"/><ellipse cx="{x}" cy="{y}" rx="90" ry="32" fill="#efe9dd"/>')
        c.append('<ellipse cx="600" cy="1560" rx="200" ry="70" fill="#e9e2d2" stroke="#1b1410" stroke-width="8"/>')
        c.append('<path d="M 470 1540 C 470 1400, 730 1400, 730 1540 C 690 1580, 510 1580, 470 1540 Z" fill="#b8692c" stroke="#1b1410" stroke-width="8"/>')
        c.append('<path d="M 520 1470 Q 600 1430 680 1470" stroke="#e0954f" stroke-width="12" fill="none" stroke-linecap="round"/>')
        c.append('<rect x="830" y="1150" width="70" height="230" rx="18" fill="#1f4a2a" stroke="#1b1410" stroke-width="7"/><rect x="848" y="1090" width="34" height="80" fill="#1f4a2a" stroke="#1b1410" stroke-width="7"/><rect x="835" y="1230" width="60" height="70" fill="#e9dcb5"/>')
        for x in (330, 870):
            c.append(f'<rect x="{x - 14}" y="1230" width="28" height="140" fill="#f6efe0" stroke="#1b1410" stroke-width="6"/>'
                     f'<path d="M {x} 1180 C {x - 18} 1205, {x - 10} 1228, {x} 1228 C {x + 10} 1228, {x + 18} 1205, {x} 1180 Z" fill="#ffb830"/>'
                     f'<circle cx="{x}" cy="1210" r="60" fill="#ffd27a" opacity=".25"/>')
        return _svg("".join(c))
    if nome == "carro":
        defs = ('<linearGradient id="ce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050a1a"/><stop offset="1" stop-color="#16294f"/></linearGradient>')
        c = ['<rect width="1200" height="2134" fill="url(#ce)"/>',
             '<path d="M 520 1000 L 680 1000 L 1300 1700 L -100 1700 Z" fill="#23262d"/>']
        c += [f'<rect x="{596 - k * 2}" y="{1010 + k * 70}" width="{8 + k * 4}" height="{30 + k * 10}" fill="#e8d27a"/>' for k in range(9)]
        import random
        rnd = random.Random(3)
        for _ in range(40):
            x, y, r = rnd.randint(0, 1200), rnd.randint(600, 1100), rnd.randint(8, 40)
            c.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{rnd.choice(("#ffb347", "#ff3b3b", "#fff3c4", "#6fa8ff"))}" opacity=".5"/>')
        c.append('<path d="M 0 0 L 1200 0 L 1200 300 L 0 300 Z" fill="#0b0c10"/>')
        c.append('<path d="M 0 300 L 170 300 L -60 1700 Z M 1200 300 L 1030 300 L 1260 1700 Z" fill="#0b0c10"/>')
        c.append('<rect x="490" y="300" width="220" height="70" rx="20" fill="#1c1e24" stroke="#000" stroke-width="6"/>')
        return _svg("".join(c), defs)
    if nome == "carro_frente":
        c = ['<path d="M -50 1480 Q 600 1380 1250 1480 L 1250 2134 L -50 2134 Z" fill="#16181d" stroke="#000" stroke-width="10"/>',
             '<circle cx="300" cy="1760" r="290" fill="none" stroke="#0a0a0c" stroke-width="56"/>',
             '<circle cx="300" cy="1760" r="290" fill="none" stroke="#2a2d35" stroke-width="10"/>',
             '<rect x="820" y="1560" width="200" height="90" rx="14" fill="#0d2a44"/><rect x="840" y="1580" width="160" height="12" fill="#4fb3ff" opacity=".7"/>']
        return _svg("".join(c))
    if nome == "celular":
        linhas = [("Ano 1", "R$ 2.900"), ("Ano 2", "R$ 6.200"), ("Ano 3", "R$ 9.800"), ("Ano 4", "R$ 13.900"), ("Ano 5", "R$ 18.400")]
        c = ['<rect width="1200" height="2134" fill="#0a1222"/>',
             '<circle cx="200" cy="400" r="160" fill="#ffb347" opacity=".18"/><circle cx="1000" cy="1700" r="220" fill="#6fa8ff" opacity=".15"/>',
             '<rect x="250" y="380" width="700" height="1360" rx="80" fill="#0b0b0d" stroke="#2c2c30" stroke-width="10"/>',
             '<rect x="285" y="420" width="630" height="1280" rx="54" fill="#f6f7f4"/>',
             '<rect x="285" y="420" width="630" height="200" rx="54" fill="#1f9d5c"/><rect x="285" y="560" width="630" height="60" fill="#1f9d5c"/>',
             '<text x="600" y="545" font-family="Inter" font-weight="900" font-size="54" fill="#fff" text-anchor="middle">Minha Reserva</text>',
             '<text x="600" y="690" font-family="Inter" font-weight="700" font-size="34" fill="#55605a" text-anchor="middle">Guardo 10% antes das contas</text>',
             '<text x="600" y="740" font-family="Inter" font-weight="800" font-size="38" fill="#1b1410" text-anchor="middle">R$ 230 por mês</text>']
        y = 830
        for k, (a, v) in enumerate(linhas):
            ult = k == len(linhas) - 1
            if ult:
                c.append(f'<rect x="315" y="{y - 62}" width="570" height="100" rx="20" fill="#dff5e8" stroke="#1f9d5c" stroke-width="6"/>')
            c.append(f'<text x="345" y="{y}" font-family="Inter" font-weight="700" font-size="44" fill="#3b4440">{a}</text>')
            c.append(f'<text x="855" y="{y}" font-family="Inter" font-weight="900" font-size="{52 if ult else 44}" fill="{"#137a43" if ult else "#1b1410"}" text-anchor="end">{v}</text>')
            c.append(f'<line x1="315" y1="{y + 50}" x2="885" y2="{y + 50}" stroke="#e2e5e1" stroke-width="3"/>')
            y += 140
        c.append('<path d="M 180 1500 C 180 1350, 280 1300, 300 1400 L 300 2134 L 120 2134 Z" fill="#8d5a3b" stroke="#1b1410" stroke-width="9"/>')
        c.append('<path d="M 1020 1500 C 1020 1350, 920 1300, 900 1400 L 900 2134 L 1080 2134 Z" fill="#8d5a3b" stroke="#1b1410" stroke-width="9"/>')
        c.append('<path d="M 300 1420 C 330 1380, 370 1400, 360 1450 L 300 1520 Z" fill="#8d5a3b" stroke="#1b1410" stroke-width="8"/>')
        return _svg("".join(c))
    if nome == "porta":
        defs = ('<radialGradient id="lp"><stop offset="0" stop-color="#ffcf70" stop-opacity=".7"/><stop offset="1" stop-color="#ffcf70" stop-opacity="0"/></radialGradient>')
        c = ['<rect width="1200" height="2134" fill="#3a3428"/>',
             '<rect x="0" y="0" width="1200" height="260" fill="#0b1328"/>',
             '<rect x="0" y="240" width="1200" height="40" fill="#2a2519"/>']
        c += [f'<rect x="0" y="{y}" width="1200" height="6" fill="#000" opacity=".12"/>' for y in range(330, 2134, 80)]
        c.append('<rect x="330" y="560" width="540" height="1300" fill="#5b3420" stroke="#1b1410" stroke-width="14"/>')
        for x, y in ((380, 620), (620, 620), (380, 1240), (620, 1240)):
            c.append(f'<rect x="{x}" y="{y}" width="200" height="540" rx="10" fill="none" stroke="#3e2314" stroke-width="12"/>')
        c.append('<circle cx="810" cy="1240" r="24" fill="#e5c15a" stroke="#1b1410" stroke-width="6"/>')
        c.append('<circle cx="1010" cy="620" r="320" fill="url(#lp)"/><rect x="980" y="560" width="60" height="110" rx="12" fill="#ffd98a" stroke="#1b1410" stroke-width="8"/>')
        c.append('<rect x="250" y="1860" width="700" height="60" fill="#6b6255" stroke="#1b1410" stroke-width="8"/>')
        c += [f'<line x1="{x}" y1="{y}" x2="{x - 40}" y2="{y + 120}" stroke="#a9c4ff" stroke-width="3" opacity=".25"/>'
              for x, y in ((120, 300), (240, 700), (90, 1100), (1100, 900), (1150, 1400), (180, 1600), (1050, 1800), (980, 300))]
        return _svg("".join(c), defs)
    raise KeyError(nome)
