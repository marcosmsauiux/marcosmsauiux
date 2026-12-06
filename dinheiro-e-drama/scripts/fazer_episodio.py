"""Monta um episódio de "Dinheiro & Drama" a partir de episodios/epNN/roteiro.json.

Uso: python3 scripts/fazer_episodio.py episodios/ep01
Saída na pasta do episódio: final.mp4 (1080x1920, 30 qps), capa.jpg
Precisa de: ffmpeg, edge-tts, pillow, numpy. Vozes já geradas são reaproveitadas.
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


# ---------- 4. fundos por cena ----------
def hexrgb(h):
    h = h.lstrip("#"); return tuple(int(h[k:k + 2], 16) for k in (0, 2, 4))


def fundo(nome, c):
    BW, BH = 1400, 2490
    rnd = random.Random(nome)
    img = Image.new("RGB", (BW, BH))
    a, b = np.array(hexrgb(c["cor1"])), np.array(hexrgb(c["cor2"]))
    y = np.linspace(0, 1, BH)[:, None, None]
    grad = (a * (1 - y) + b * y) * np.ones((1, BW, 1))
    img = Image.fromarray(grad.astype(np.uint8))
    luz = Image.new("RGB", (BW, BH)); d = ImageDraw.Draw(luz)
    if nome == "carro":  # luzes da estrada em faixas
        for _ in range(70):
            x, yy = rnd.randint(-100, BW), rnd.randint(int(BH * .45), int(BH * .8))
            L = rnd.randint(120, 420); r = rnd.randint(6, 16)
            d.rounded_rectangle([x, yy, x + L, yy + r], r, fill=hexrgb(rnd.choice(c["luzes"])))
    if nome == "planilha":  # grade de planilha e números subindo
        for x in range(0, BW, 175):
            d.line([x, 0, x, BH], fill=(25, 90, 55), width=3)
        for yy in range(0, BH, 70):
            d.line([0, yy, BW, yy], fill=(25, 90, 55), width=2)
        f = ImageFont.truetype(FONT_XBOLD, 40); v = 230
        for k, yy in enumerate(range(90, BH, 140)):
            d.text((60, yy), f"mês {k * 3 + 1:02}", font=f, fill=(60, 160, 100))
            d.text((420, yy), f"R$ {v:,.0f}".replace(",", "."), font=f, fill=(90, 230, 140)); v = v * 1.05 + 690
    for _ in range(55 if nome != "planilha" else 25):  # bokeh
        x, yy, r = rnd.randint(0, BW), rnd.randint(0, BH), rnd.randint(20, 120)
        col = hexrgb(rnd.choice(c["luzes"]))
        d.ellipse([x - r, yy - r, x + r, yy + r], fill=tuple(int(v * rnd.uniform(.35, .9)) for v in col))
    luz = luz.filter(ImageFilter.GaussianBlur(16 if nome != "planilha" else 4))
    img = Image.fromarray(np.clip(np.array(img, np.int32) + np.array(luz, np.int32) * 0.8, 0, 255).astype(np.uint8))
    escuro = Image.new("L", (BW, BH), 0)  # faixa escura atrás da legenda
    ImageDraw.Draw(escuro).rectangle([0, int(BH * .52), BW, int(BH * .82)], fill=120)
    escuro = escuro.filter(ImageFilter.GaussianBlur(120))
    img = Image.composite(Image.new("RGB", (BW, BH)), img, escuro)
    p = f"{tmp}/bg_{nome}.png"; img.save(p); return p


blocos = []  # (cena, ini, fim)
for L in linhas:
    if blocos and blocos[-1][0] == L["cena"]:
        blocos[-1][2] = L["ini"] + L["dur"]
    else:
        blocos.append([L["cena"], L["ini"] if blocos else 0.0, L["ini"] + L["dur"]])
for k in range(len(blocos) - 1):
    blocos[k][2] = blocos[k + 1][1]
blocos[-1][2] = total

XF = 0.5
clipes = []
for k, (cena, a, b) in enumerate(blocos):
    bg = fundo(cena, R["cenas"][cena])
    dur = (b - a) + XF + 0.1
    out = f"{tmp}/clip{k}.mp4"
    direcao = 1 if k % 2 == 0 else -1
    vf = (f"scale=w='1400*(1+0.07*t/{dur:.2f})':h=-2:eval=frame:flags=bicubic,"
          f"crop={W}:{H}:x='(in_w-{W})/2+{direcao}*40*t/{dur:.2f}':y='(in_h-{H})/2',setsar=1,fps={FPS},format=yuv420p")
    sh("ffmpeg", "-v", "error", "-y", "-loop", "1", "-i", bg, "-t", f"{dur:.2f}", "-vf", vf,
       "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", out)
    clipes.append((out, a))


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
Style: Rot,Inter Black,54,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,2,0,1,4,0,2,70,70,820,1
Style: Card,Inter Black,128,{AMAR},&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,9,6,5,60,60,0,1
Style: Marca,Inter ExtraBold,36,&H40FFFFFF,&H00FFFFFF,&H80000000,&H00000000,0,0,0,0,100,100,4,0,1,2,0,8,60,60,130,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(ev) + "\n"
ass_path = f"{tmp}/legenda.ass"
open(ass_path, "w", encoding="utf-8").write(ass)

# ---------- 6. montagem ----------
args = ["ffmpeg", "-v", "error", "-y"]
for c, _ in clipes:
    args += ["-i", c]
args += ["-i", wav_final]
fil, prev = [], "[0:v]"
for k in range(1, len(clipes)):
    off = clipes[k][1] - XF / 2
    fil.append(f"{prev}[{k}:v]xfade=transition=fade:duration={XF}:offset={off:.2f}[x{k}]")
    prev = f"[x{k}]"
fil.append(f"{prev}noise=alls=7:allf=t+u,vignette=PI/4.5,ass={ass_path},format=yuv420p[v]")
args += ["-filter_complex", ";".join(fil), "-map", "[v]", "-map", f"{len(clipes)}:a",
         "-t", f"{total:.2f}", "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "19",
         "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-movflags", "+faststart", os.path.join(pasta, "final.mp4")]
sh(*args)

# ---------- 7. capa ----------
cena0 = linhas[0]["cena"]
capa = Image.open(f"{tmp}/bg_{cena0}.png").crop((160, 285, 160 + W, 285 + H)).convert("RGB")
d = ImageDraw.Draw(capa)
f_tag, f_big, f_q = ImageFont.truetype(FONT_BLACK, 52), ImageFont.truetype(FONT_BLACK, 170), ImageFont.truetype(FONT_XBOLD, 54)
tag = f"EPISÓDIO {R['episodio']}"
tw = d.textlength(tag, font=f_tag)
d.rounded_rectangle([(W - tw) / 2 - 30, 560, (W + tw) / 2 + 30, 650], 18, fill=hexrgb("#FFD400"))
d.text((W / 2, 605), tag, font=f_tag, fill=(0, 0, 0), anchor="mm")
y = 800
for linha in R["titulo"].upper().split(" ", 1):
    tam = 170
    while ImageFont.truetype(FONT_BLACK, tam).getlength(linha) > W - 90: tam -= 6
    d.text((W / 2, y), linha, font=ImageFont.truetype(FONT_BLACK, tam), fill=(255, 255, 255), anchor="mm", stroke_width=10, stroke_fill=(0, 0, 0)); y += 190
q = R.get("capa_frase", "")
d.text((W / 2, y + 40), q, font=f_q, fill=hexrgb("#FFD400"), anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))
d.text((W / 2, H - 260), R["marca"].upper(), font=ImageFont.truetype(FONT_XBOLD, 40), fill=(230, 230, 230), anchor="mm")
capa.save(os.path.join(pasta, "capa.jpg"), quality=92)
print("pronto:", os.path.join(pasta, "final.mp4"))
