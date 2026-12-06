"""Monta um episódio de "Dinheiro & Drama" a partir de episodios/epNN/roteiro.json.

Uso: python3 scripts/fazer_episodio.py episodios/ep01
Saída na pasta do episódio: final.mp4 (1080x1920, 30 qps), capa.jpg
Precisa de: ffmpeg, edge-tts, pillow, numpy e node com playwright (desenhos). Vozes já geradas são reaproveitadas.
"""
import asyncio, json, math, os, random, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import edge_tts

W, H, FPS, SR = 1080, 1920, 30, 48000
FONT_BLACK = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
FONT_XBOLD = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"
COR_ROTULO = {"otavio": "#FF5A4F", "rafael": "#FFD400", "camila": "#FF8FC7"}

pasta = sys.argv[1]
R = json.load(open(os.path.join(pasta, "roteiro.json"), encoding="utf-8"))
tmp = os.path.join(pasta, "_tmp"); os.makedirs(tmp, exist_ok=True)


def sh(*c):
    subprocess.run(list(c), check=True)


# ---------- 1. vozes ----------
async def falar(i, f):
    mp3, js = f"{tmp}/f{i:02}.mp3", f"{tmp}/f{i:02}.json"
    if os.path.exists(mp3) and os.path.getsize(mp3) > 0 and os.path.exists(js):
        return
    v = R["vozes"][f["voz"]]
    com = edge_tts.Communicate(f["texto"], v["voice"], rate=v["rate"], pitch=v["pitch"],
                               boundary="WordBoundary", proxy=os.environ.get("HTTPS_PROXY"))
    audio, palavras = bytearray(), []
    async for ch in com.stream():
        if ch["type"] == "audio":
            audio += ch["data"]
        elif ch["type"] == "WordBoundary":
            palavras.append({"t": ch["offset"] / 1e7, "d": ch["duration"] / 1e7, "w": ch["text"]})
    open(mp3, "wb").write(audio)
    json.dump(palavras, open(js, "w", encoding="utf-8"), ensure_ascii=False)


async def todas():
    for i, f in enumerate(R["falas"]):
        await falar(i, f)

asyncio.run(todas())


def ler_wav(mp3):
    wav = mp3[:-4] + ".wav"
    sh("ffmpeg", "-v", "error", "-y", "-i", mp3, "-ac", "1", "-ar", str(SR), wav)
    with wave.open(wav) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


# ---------- 2. linha do tempo ----------
t = 0.25
linhas = []
for i, f in enumerate(R["falas"]):
    a = ler_wav(f"{tmp}/f{i:02}.mp3")
    pal = json.load(open(f"{tmp}/f{i:02}.json", encoding="utf-8"))
    dur = len(a) / SR
    linhas.append({**f, "i": i, "ini": t, "dur": dur, "audio": a, "pal": pal})
    prox = R["falas"][i + 1]["cena"] if i + 1 < len(R["falas"]) else None
    t += dur + (0.55 if prox and prox != f["cena"] else 0.3)
fim_falas = t
total = fim_falas + R["final"]["segundos"]
print(f"duração: {total:.1f}s")

# ---------- 3. áudio: vozes + trilha sintetizada ----------
n = int(total * SR) + SR
voz = np.zeros(n, np.float32)
for L in linhas:
    s = int(L["ini"] * SR)
    voz[s:s + len(L["audio"])] += L["audio"]
tt = np.arange(n) / SR
# pad grave em lá menor, com respiração lenta
notas = [55.0, 82.41, 110.0, 130.81, 164.81]
pad = sum(np.sin(2 * np.pi * f * tt + k) * (0.5 if f < 100 else 0.25) for k, f in enumerate(notas))
pad *= 0.55 + 0.45 * np.sin(2 * np.pi * tt / 7.0)
# batida de coração no suspense
batida = np.zeros(n, np.float32)
ini_susp = min(L["ini"] for L in linhas if L["cena"] == "suspense")
for b in np.arange(ini_susp, total, 0.9):
    for off, amp in ((0, 1.0), (0.22, 0.6)):
        s = int((b + off) * SR); m = int(0.18 * SR)
        if s + m < n:
            env = np.exp(-np.linspace(0, 9, m))
            batida[s:s + m] += amp * env * np.sin(2 * np.pi * 52 * np.arange(m) / SR)
musica = pad / np.max(np.abs(pad)) * 0.09 + batida * 0.35
fade = np.clip(tt / 1.5, 0, 1) * np.clip((total - tt) / 1.2, 0, 1)
mix = voz * 0.95 + musica * fade
mix = mix[:int(total * SR)]
mix = mix / max(1e-6, np.max(np.abs(mix))) * 0.92
wav_final = f"{tmp}/mix.wav"
with wave.open(wav_final, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())


def hexrgb(h):
    h = h.lstrip("#"); return tuple(int(h[k:k + 2], 16) for k in (0, 2, 4))


# ---------- 4. desenhos (personagens e cenários) ----------
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from arte import personagem, cenario
arte_dir = f"{tmp}/arte"; os.makedirs(arte_dir, exist_ok=True)


def plano_info(pl):
    p = pl.split()
    if p[0] == "close":
        return {"bg": p[3], "blur": 7, "frente": None,
                "atores": [dict(n=p[1], e=p[2], t="taca" in p, x=-10, y=430, s=1.1)]}
    if p[0] == "ceia_mesa":
        return {"bg": "ceia", "blur": 0, "frente": "ceia_frente", "atores": [
            dict(n="otavio", e="deboche", t=True, x=-40, y=560, s=.62),
            dict(n="camila", e="neutro", t=False, x=400, y=690, s=.5),
            dict(n="rafael", e="triste", t=False, x=650, y=680, s=.5)]}
    if p[0] == "carro":
        return {"bg": "carro", "blur": 0, "frente": "carro_frente", "atores": [
            dict(n="rafael", e="neutro", t=False, x=-60, y=760, s=.62),
            dict(n="camila", e="neutro", t=False, x=460, y=790, s=.6)]}
    if p[0] == "celular":
        return {"bg": "celular", "blur": 0, "frente": None, "atores": []}
    if p[0] == "duo_porta":
        return {"bg": "porta", "blur": 6, "frente": None, "atores": [
            dict(n="otavio", e="preocupado", t=False, x=-130, y=760, s=.72),
            dict(n="rafael", e="determinado", t=False, x=430, y=760, s=.72)]}
    raise ValueError(pl)


for L in linhas:
    L["info"] = plano_info(L["plano"])
capa_info = plano_info(R["capa"]["plano"])

pedidos = []
def pedir(nome_png, svg, w, h):
    out = f"{arte_dir}/{nome_png}.png"
    if not os.path.exists(out):
        open(out[:-4] + ".svg", "w", encoding="utf-8").write(svg)
        pedidos.append({"svg": out[:-4] + ".svg", "out": out, "w": w, "h": h})
    return out

def spr_nome(a, boca, pisc):
    return f"{a['n']}_{a['e']}_{int(a['t'])}_{boca}_{int(pisc)}"

for info in [L["info"] for L in linhas] + [capa_info]:
    pedir(info["bg"], cenario(info["bg"]), 1200, 2134)
    if info["frente"]:
        pedir(info["frente"], cenario(info["frente"]), 1200, 2134)
    for a in info["atores"]:
        for boca in (0, 1, 2):
            for pisc in (False, True):
                pedir(spr_nome(a, boca, pisc), personagem(a["n"], a["e"], boca, pisc, a["t"]), 1000, 1500)
if pedidos:
    json.dump(pedidos, open(f"{tmp}/pedidos.json", "w"))
    sh("node", os.path.join(AQUI, "render_svg.js"), f"{tmp}/pedidos.json")

_cache = {}
def fundo_arr(nome, blur):
    k = ("bg", nome, blur)
    if k not in _cache:
        im = Image.open(f"{arte_dir}/{nome}.png").convert("RGB")
        if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
        _cache[k] = np.array(im.resize((1134, 2016), Image.LANCZOS))
    return _cache[k]

def frente_img(nome):
    k = ("fr", nome)
    if k not in _cache:
        _cache[k] = Image.open(f"{arte_dir}/{nome}.png").convert("RGBA").resize((W, H), Image.LANCZOS)
    return _cache[k]

def sprite(a, boca, pisc):
    k = ("sp", spr_nome(a, boca, pisc), a["s"])
    if k not in _cache:
        im = Image.open(f"{arte_dir}/{spr_nome(a, boca, pisc)}.png").convert("RGBA")
        _cache[k] = im.resize((int(1000 * a["s"]), int(1500 * a["s"])), Image.LANCZOS)
    return _cache[k]

# boca: envelope de volume de cada fala, 30 por segundo
for L in linhas:
    a = L["audio"]; step = SR // FPS
    rms = np.array([np.sqrt(np.mean(a[k:k + step] ** 2)) if k < len(a) else 0 for k in range(0, len(a), step)])
    mx = max(1e-6, np.percentile(rms, 95))
    L["boca"] = [2 if r / mx > .5 else 1 if r / mx > .2 else 0 for r in rms]

PISCA = {"otavio": (113, 7), "rafael": (97, 41), "camila": (127, 70)}
FASE = {"otavio": 0.0, "rafael": 1.7, "camila": 3.1}

def quadro(f, t, idx):
    L = linhas[idx]; info = L["info"]
    ini = 0.0 if idx == 0 else L["ini"]
    fim = linhas[idx + 1]["ini"] if idx + 1 < len(linhas) else total
    u = min(1, max(0, (t - ini) / max(0.1, fim - ini)))
    bg = fundo_arr(info["bg"], info["blur"])
    ox = int(54 * (u if idx % 2 else 1 - u)); oy = int(96 * (0.3 + 0.4 * u))
    img = Image.fromarray(bg[oy:oy + H, ox:ox + W])
    falando = L["voz"] if L["ini"] <= t <= L["ini"] + L["dur"] else None
    for a in info["atores"]:
        boca = 0
        if a["n"] == falando:
            k = int((t - L["ini"]) * FPS)
            boca = L["boca"][min(k, len(L["boca"]) - 1)]
        per, off = PISCA[a["n"]]
        pisc = (f + off) % per < 3
        dy = int(6 * math.sin(2 * math.pi * t / 3.4 + FASE[a["n"]]))
        sp = sprite(a, boca, pisc)
        img.paste(sp, (a["x"], a["y"] + dy), sp)
    if info["frente"]:
        fr = frente_img(info["frente"]); img.paste(fr, (0, 0), fr)
    return img


# ---------- 5. legendas (ASS) ----------
def ass_cor(h, alpha="00"):
    r, g, b = hexrgb(h); return f"&H{alpha}{b:02X}{g:02X}{r:02X}"


def ts(x):
    x = max(0, x); h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60
    return f"{h}:{m:02}:{s:05.2f}"


ev = []
AMAR = ass_cor("#FFD400")
for L in linhas:
    pal = L["pal"]
    if not pal:
        continue
    chunks, cur = [], []
    for p in pal:
        cur.append(p)
        if len(cur) == 3 or p["w"][-1:] in ",.?!:" :
            chunks.append(cur); cur = []
    if cur: chunks.append(cur)
    for ci, ch in enumerate(chunks):
        fim_ch = chunks[ci + 1][0]["t"] if ci + 1 < len(chunks) else ch[-1]["t"] + ch[-1]["d"] + 0.25
        for wi, p in enumerate(ch):
            ini = L["ini"] + p["t"]
            fim = L["ini"] + (ch[wi + 1]["t"] if wi + 1 < len(ch) else fim_ch)
            txt = " ".join((f"{{\\c{AMAR}}}{q['w'].upper()}{{\\c&H00FFFFFF&}}" if q is p else q["w"].upper()) for q in ch)
            pop = "{\\fscx82\\fscy82\\t(0,90,\\fscx100\\fscy100)}" if wi == 0 else ""
            ev.append(f"Dialogue: 1,{ts(ini)},{ts(fim)},Cap,,0,0,0,,{pop}{txt}")
    rot = R["vozes"][L["voz"]]["rotulo"]
    if rot:
        ev.append(f"Dialogue: 2,{ts(L['ini'])},{ts(L['ini'] + L['dur'] + 0.15)},Rot,,0,0,0,,"
                  f"{{\\c{ass_cor(COR_ROTULO.get(L['voz'], '#FFFFFF'))}\\fad(120,120)}}{rot.upper()}")
    if L.get("cartao"):
        fim = L["ini"] + min(2.4, L["dur"] + 0.2)
        ev.append(f"Dialogue: 3,{ts(L['ini'])},{ts(fim)},Card,,0,0,0,,"
                  "{\\fad(80,200)\\fscx70\\fscy70\\t(0,140,\\fscx100\\fscy100)}" + L["cartao"].replace("|", "\\N"))
fc = R["final"]["cartao"].replace("|", "\\N")
ev.append(f"Dialogue: 3,{ts(fim_falas - 0.1)},{ts(total)},Card,,0,0,0,,{{\\fad(150,0)\\fscx70\\fscy70\\t(0,160,\\fscx100\\fscy100)}}{fc}")
ev.append(f"Dialogue: 0,0:00:00.00,{ts(total)},Marca,,0,0,0,,{R['marca'].upper()}  ·  EP. {R['episodio']}")

ass = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter Black,96,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,7,3,2,70,70,560,1
Style: Rot,Inter Black,54,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,2,0,1,5,0,8,70,70,215,1
Style: Card,Inter Black,128,{AMAR},&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,9,6,8,60,60,330,1
Style: Marca,Inter ExtraBold,36,&H40FFFFFF,&H00FFFFFF,&H80000000,&H00000000,0,0,0,0,100,100,4,0,1,2,0,8,60,60,130,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(ev) + "\n"
ass_path = f"{tmp}/legenda.ass"
open(ass_path, "w", encoding="utf-8").write(ass)

# ---------- 6. montagem ----------
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                        "-i", "-", "-i", wav_final,
                        "-vf", f"noise=alls=4:allf=t,vignette=PI/5,ass={ass_path},format=yuv420p",
                        "-t", f"{total:.2f}", "-c:v", "libx264", "-preset", "medium", "-crf", "19",
                        "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-movflags", "+faststart",
                        os.path.join(pasta, "final.mp4")], stdin=subprocess.PIPE)
idx = 0
for f in range(int(total * FPS) + 1):
    t = f / FPS
    while idx + 1 < len(linhas) and t >= linhas[idx + 1]["ini"]:
        idx += 1
    enc.stdin.write(quadro(f, t, idx).tobytes())
enc.stdin.close(); enc.wait()
if enc.returncode: sys.exit("ffmpeg falhou")

# ---------- 7. capa ----------
linhas.append({"info": capa_info, "ini": 0, "dur": 0, "voz": None, "boca": [0]})
capa = quadro(0, 0.0, len(linhas) - 1).convert("RGB")
linhas.pop()
escuro = Image.new("L", (W, H), 0)
ImageDraw.Draw(escuro).rectangle([0, 1230, W, H], fill=170)
capa = Image.composite(Image.new("RGB", (W, H)), capa, escuro.filter(ImageFilter.GaussianBlur(80)))
d = ImageDraw.Draw(capa)
f_tag, f_q = ImageFont.truetype(FONT_BLACK, 52), ImageFont.truetype(FONT_XBOLD, 54)
tag = f"EPISÓDIO {R['episodio']}"
tw = d.textlength(tag, font=f_tag)
d.rounded_rectangle([(W - tw) / 2 - 30, 190, (W + tw) / 2 + 30, 280], 18, fill=hexrgb("#FFD400"))
d.text((W / 2, 235), tag, font=f_tag, fill=(0, 0, 0), anchor="mm")
y = 1360
for linha in R["titulo"].upper().split(" ", 1):
    tam = 170
    while ImageFont.truetype(FONT_BLACK, tam).getlength(linha) > W - 90: tam -= 6
    d.text((W / 2, y), linha, font=ImageFont.truetype(FONT_BLACK, tam), fill=(255, 255, 255), anchor="mm",
           stroke_width=10, stroke_fill=(0, 0, 0)); y += 175
d.text((W / 2, y + 20), R["capa"]["frase"], font=f_q, fill=hexrgb("#FFD400"), anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))
d.text((W / 2, H - 60), R["marca"].upper(), font=ImageFont.truetype(FONT_XBOLD, 40), fill=(230, 230, 230), anchor="mm")
capa.save(os.path.join(pasta, "capa.jpg"), quality=92)
print("pronto:", os.path.join(pasta, "final.mp4"))
