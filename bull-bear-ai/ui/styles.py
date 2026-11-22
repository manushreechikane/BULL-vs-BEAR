"""Global CSS + decorative animated background (no fake data: only generic % glyphs)."""
import streamlit as st

CSS = """
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&family=JetBrains+Mono:wght@400;600&display=swap');
:root{--bg:#080B12;--bg2:#101622;--bull:#00E676;--bear:#FF4757;--judge:#A78BFA;--accent:#38BDF8;--text:#F8FAFC;--muted:#94A3B8;--bd:rgba(148,163,184,.16)}
html,body,.stApp,[class*="css"]{font-family:'Inter',sans-serif;color:var(--text)}
.stApp{background:radial-gradient(ellipse at 15% 0%,rgba(56,189,248,.08),transparent 50%),radial-gradient(ellipse at 90% 8%,rgba(167,139,250,.07),transparent 50%),var(--bg)}
#MainMenu,footer{visibility:hidden}
header[data-testid="stHeader"]{background:transparent}
.block-container{max-width:1280px;padding-top:1.2rem;position:relative;z-index:1}
h1,h2,h3,h4,.sg{font-family:'Space Grotesk',sans-serif!important;color:var(--text)}
.mono{font-family:'JetBrains Mono',monospace}
section[data-testid="stSidebar"]{background:var(--bg2);border-right:1px solid var(--bd)}
/* inputs & buttons */
.stTextInput input{background:var(--bg2)!important;border:1px solid var(--bd)!important;color:var(--text)!important;font-family:'JetBrains Mono',monospace;letter-spacing:.12em;text-transform:uppercase;border-radius:12px;text-align:center;font-size:1.1rem;padding:.8rem}
.stTextInput input:focus{border-color:var(--accent)!important;box-shadow:0 0 0 2px rgba(56,189,248,.25)!important}
.stButton>button,.stDownloadButton>button,.stFormSubmitButton>button{border-radius:12px;border:1px solid var(--bd);background:rgba(16,22,34,.8);color:var(--text);font-family:'Space Grotesk',sans-serif;font-weight:600;letter-spacing:.06em;transition:all .2s ease}
.stButton>button:hover,.stDownloadButton>button:hover,.stFormSubmitButton>button:hover{border-color:var(--accent);color:var(--accent);transform:translateY(-1px)}
button[data-testid^="stBaseButton-primary"]{background:linear-gradient(90deg,#00E676,#38BDF8)!important;color:#04110a!important;border:none!important;box-shadow:0 0 22px rgba(0,230,118,.28)}
button[data-testid^="stBaseButton-primary"]:hover{box-shadow:0 0 30px rgba(56,189,248,.45);color:#04110a!important}
/* background layer */
.bg{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:0}
.bg:before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(148,163,184,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(148,163,184,.045) 1px,transparent 1px);background-size:56px 56px;mask-image:radial-gradient(ellipse at 50% 30%,#000 25%,transparent 75%)}
.fnum{position:absolute;bottom:-40px;font-family:'JetBrains Mono',monospace;font-size:13px;color:rgba(148,163,184,.22);animation:rise linear infinite}
.fnum.g{color:rgba(0,230,118,.22)}.fnum.r{color:rgba(255,71,87,.22)}
.candle{position:absolute;bottom:-90px;width:7px;border-radius:2px;opacity:.16;animation:rise linear infinite}
.candle:before{content:"";position:absolute;left:3px;top:-14px;bottom:-14px;width:1px;background:currentColor}
.candle.up{background:var(--bull);color:var(--bull)}.candle.dn{background:var(--bear);color:var(--bear)}
.pt{position:absolute;width:3px;height:3px;border-radius:50%;background:var(--accent);box-shadow:0 0 8px var(--accent);opacity:.35;animation:twinkle 7s ease-in-out infinite}
@keyframes rise{from{transform:translateY(0)}to{transform:translateY(-115vh)}}
@keyframes twinkle{0%,100%{opacity:.08;transform:scale(.8)}50%{opacity:.5;transform:scale(1.4)}}
/* hero */
.hero{text-align:center;padding:2.2rem 0 .8rem}
.kicker{font-family:'JetBrains Mono',monospace;color:var(--accent);letter-spacing:.35em;font-size:.78rem}
.hero-h{font-size:clamp(2.4rem,6vw,4.6rem);line-height:1.02;font-weight:700;margin:.5rem 0;letter-spacing:-.02em}
.hero-s{color:var(--muted);font-size:1.15rem}
.duel{display:flex;justify-content:center;align-items:center;gap:clamp(1rem,5vw,4rem);margin:1.6rem 0 .6rem}
.fighter{text-align:center}
.av{width:128px;height:128px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:64px;background:var(--bg2);animation:floaty 4s ease-in-out infinite}
.fighter.bull .av{border:2px solid var(--bull);box-shadow:0 0 36px rgba(0,230,118,.35)}
.fighter.bear .av{border:2px solid var(--bear);box-shadow:0 0 36px rgba(255,71,87,.35);animation-delay:-2s}
.fl{margin-top:.6rem;font-family:'JetBrains Mono',monospace;font-size:.75rem;letter-spacing:.2em}
.fighter.bull .fl{color:var(--bull)}.fighter.bear .fl{color:var(--bear)}
.vs{font-family:'Space Grotesk';font-weight:700;font-size:2.6rem;color:var(--text);text-shadow:0 0 20px rgba(167,139,250,.7);animation:pulse 2.4s ease-in-out infinite}
@keyframes floaty{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes pulse{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(1.12);opacity:1}}
/* glass + cards */
.glass{background:rgba(16,22,34,.72);backdrop-filter:blur(10px);border:1px solid var(--bd);border-radius:16px;padding:1.1rem 1.2rem}
.step{background:rgba(16,22,34,.72);border:1px solid var(--bd);border-radius:16px;padding:1.1rem;height:100%}
.step b{font-family:'Space Grotesk'}.step p{color:var(--muted);font-size:.9rem;margin:.3rem 0 0}
.mc{background:rgba(16,22,34,.8);border:1px solid var(--bd);border-radius:14px;padding:.9rem 1rem;min-height:112px}
.mc .l{color:var(--muted);font-size:.72rem;letter-spacing:.14em;text-transform:uppercase}
.mc .v{font-family:'JetBrains Mono',monospace;font-size:1.45rem;font-weight:600;margin:.2rem 0}
.mc .s{color:var(--muted);font-size:.72rem}
.mc a,.src.ok,.fc a{color:var(--accent);text-decoration:none}.mc a:hover,.fc a:hover{text-decoration:underline}
.up{color:var(--bull)}.dn{color:var(--bear)}
.fc{background:rgba(16,22,34,.8);border:1px solid var(--bd);border-radius:14px;padding:.8rem 1rem;margin-bottom:.6rem}
.chip{display:inline-block;font-family:'JetBrains Mono',monospace;font-size:.72rem;padding:.12rem .55rem;border-radius:999px;border:1px solid var(--accent);color:var(--accent);margin-right:.5rem}
.rng{position:relative;height:10px;border-radius:99px;background:linear-gradient(90deg,var(--bear),#f5c542,var(--bull));margin:1.4rem 0 .4rem}
.rng i{position:absolute;top:-6px;width:4px;height:22px;background:#fff;border-radius:2px;box-shadow:0 0 10px #fff}
.rng-l{display:flex;justify-content:space-between;font-family:'JetBrains Mono',monospace;font-size:.78rem;color:var(--muted)}
.note{color:var(--muted);font-size:.78rem}
/* debate room */
.panel{background:rgba(16,22,34,.75);border:1px solid var(--bd);border-radius:18px;padding:1rem 1.1rem;transition:all .4s ease;min-height:300px}
.panel.bull{--c:var(--bull)}.panel.bear{--c:var(--bear)}
.panel.active{border-color:var(--c);box-shadow:0 0 28px color-mix(in srgb,var(--c) 45%,transparent),inset 0 0 22px color-mix(in srgb,var(--c) 10%,transparent)}
.panel.dim{opacity:.55;filter:saturate(.6)}
.ph{display:flex;align-items:center;gap:.8rem;margin-bottom:.7rem}
.pav{width:54px;height:54px;border-radius:50%;border:2px solid var(--c);display:flex;align-items:center;justify-content:center;font-size:28px;background:var(--bg)}
.pav.on{animation:pulse 1.3s ease-in-out infinite;box-shadow:0 0 20px var(--c)}
.pn{font-family:'Space Grotesk';font-weight:700;font-size:1.2rem;color:var(--c)}
.pl{font-family:'JetBrains Mono';font-size:.68rem;letter-spacing:.18em;color:var(--muted)}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--muted);margin-right:.35rem}
.dot.on{background:var(--c);box-shadow:0 0 8px var(--c);animation:pulse 1s infinite}
.meter{height:7px;background:rgba(148,163,184,.15);border-radius:99px;overflow:hidden;margin:.2rem 0 .8rem}
.meter i{display:block;height:100%;background:var(--c);border-radius:99px;animation:grow 1.2s ease-out;box-shadow:0 0 10px var(--c)}
@keyframes grow{from{width:0}}
.rhead{font-family:'JetBrains Mono';font-size:.7rem;letter-spacing:.14em;color:var(--accent);margin:.9rem 0 .4rem;border-top:1px solid var(--bd);padding-top:.6rem}
.speech{font-size:.93rem;line-height:1.55;animation:slide .6s ease both}
.thesis{margin-top:.5rem;padding:.5rem .7rem;border-left:3px solid var(--c);color:var(--muted);font-size:.85rem}
.arg{background:rgba(8,11,18,.7);border:1px solid var(--bd);border-left:3px solid var(--c);border-radius:12px;padding:.7rem .8rem;margin:.55rem 0;animation:slide .6s ease both}
.arg.x{border-left-style:dashed}
.arg-t{font-family:'Space Grotesk';font-weight:600;font-size:.95rem}.arg-b{font-size:.86rem;color:#dbe4f0;margin:.25rem 0}
.evid{font-size:.76rem;color:var(--accent);background:rgba(56,189,248,.07);border-radius:8px;padding:.35rem .5rem;margin:.3rem 0}
.arg-f{display:flex;justify-content:space-between;align-items:center;gap:.5rem;font-size:.72rem}
.src{font-family:'JetBrains Mono';font-size:.7rem}.src.bad{color:#f5c542}.conf{color:var(--muted)}
.pts{margin:.5rem 0 0 1rem;font-size:.84rem;color:var(--muted)}
@keyframes slide{from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:none}}
.panel.bear .arg,.panel.bear .speech{animation-name:slideR}
@keyframes slideR{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
.typing{display:flex;align-items:center;gap:.5rem;margin-top:1rem;color:var(--muted);font-size:.8rem;font-family:'JetBrains Mono'}
.typing b{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--c,var(--judge));animation:blink 1.2s infinite}
.typing b:nth-child(2){animation-delay:.2s}.typing b:nth-child(3){animation-delay:.4s}
@keyframes blink{0%,80%,100%{opacity:.2;transform:scale(.7)}40%{opacity:1;transform:scale(1.2)}}
.center{text-align:center;padding:.6rem .2rem}
.cvs{font-family:'Space Grotesk';font-weight:700;font-size:3rem;text-shadow:0 0 24px rgba(167,139,250,.8)}
.cvs.on{animation:pulse 1.4s infinite}
.rl{font-family:'JetBrains Mono';font-size:.7rem;letter-spacing:.1em;color:var(--accent);margin:.4rem 0}
.prog{height:8px;background:rgba(148,163,184,.15);border-radius:99px;overflow:hidden;margin:.7rem 0}
.prog i{display:block;height:100%;background:linear-gradient(90deg,var(--bull),var(--judge),var(--bear));transition:width .6s ease}
.sb{margin-top:1rem}.sbr{display:flex;align-items:center;gap:.8rem;margin:.5rem 0}
.sbl{width:70px;font-family:'JetBrains Mono';font-size:.8rem}.sbt{flex:1;height:16px;background:rgba(148,163,184,.12);border-radius:99px;overflow:hidden}
.sbt i{display:block;height:100%;border-radius:99px;animation:grow 1.4s ease-out}.sbv{width:80px;text-align:right;font-family:'JetBrains Mono';font-weight:600}
/* verdict */
.reveal{position:relative;text-align:center;padding:2.4rem 1rem;border-radius:22px;overflow:hidden;margin:.5rem 0 1rem;border:1px solid var(--bd);background:var(--bg2);animation:fadein 1s ease both}
.reveal .spot{position:absolute;inset:-40%;background:radial-gradient(circle,var(--k) 0%,transparent 55%);opacity:.35;animation:sweep 5s ease-in-out infinite alternate}
.reveal.bull{--k:rgba(0,230,118,.8);border-color:var(--bull);box-shadow:0 0 60px rgba(0,230,118,.3)}
.reveal.bear{--k:rgba(255,71,87,.8);border-color:var(--bear);box-shadow:0 0 60px rgba(255,71,87,.3)}
.reveal.draw{--k:rgba(167,139,250,.8);border-color:var(--judge);box-shadow:0 0 60px rgba(167,139,250,.3)}
.reveal>*:not(.spot){position:relative}
.rv-kicker{font-family:'JetBrains Mono';letter-spacing:.4em;color:var(--muted);font-size:.85rem;animation:fadein 1.2s .2s both}
.rv-icon{font-size:96px;animation:pop 1s .6s cubic-bezier(.2,1.6,.4,1) both}
.rv-title{font-family:'Space Grotesk';font-weight:700;font-size:clamp(2.4rem,7vw,4.4rem);letter-spacing:.04em;animation:pop 1s 1s both}
.reveal.bull .rv-title{color:var(--bull);text-shadow:0 0 30px var(--bull)}.reveal.bear .rv-title{color:var(--bear);text-shadow:0 0 30px var(--bear)}.reveal.draw .rv-title{color:var(--judge);text-shadow:0 0 30px var(--judge)}
.rv-sub{color:var(--muted);font-size:.85rem;margin-top:.5rem;animation:fadein 1s 1.6s both}
@keyframes fadein{from{opacity:0}to{opacity:1}}@keyframes pop{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:scale(1)}}
@keyframes sweep{from{transform:translateX(-12%)}to{transform:translateX(12%)}}
.jbox{border:1px solid var(--judge);border-radius:16px;padding:1.1rem 1.3rem;background:rgba(167,139,250,.06)}
.jbox h4{color:var(--judge);margin:.2rem 0 .4rem}.jbox p,.jbox li{font-size:.92rem;line-height:1.6;color:#dbe4f0}
.disc{border:1px solid rgba(245,197,66,.4);background:rgba(245,197,66,.06);color:#f5d98a;border-radius:12px;padding:.8rem 1rem;font-size:.82rem;margin-top:1rem}
</style>
"""


def background_layer() -> str:
    glyphs = ["+2.41%", "−0.87%", "▲ 1.2%", "▼ 0.6%", "+0.64%", "−3.05%", "▲ 0.3%", "+1.12%", "▼ 2.1%", "+0.09%"]
    nums = "".join(
        f'<span class="fnum {"g" if "+" in g or "▲" in g else "r"}" style="left:{(i * 83 + 7) % 96}%;'
        f'animation-duration:{40 + (i * 7) % 25}s;animation-delay:-{(i * 5) % 35}s">{g}</span>'
        for i, g in enumerate(glyphs))
    candles = "".join(
        f'<i class="candle {"up" if i % 3 else "dn"}" style="left:{(i * 61 + 11) % 97}%;height:{26 + (i * 13) % 40}px;'
        f'animation-duration:{55 + (i * 9) % 30}s;animation-delay:-{(i * 11) % 50}s"></i>' for i in range(10))
    pts = "".join(f'<b class="pt" style="left:{(i * 47 + 5) % 100}%;top:{(i * 29 + 9) % 100}%;'
                  f'animation-delay:-{i % 7}s"></b>' for i in range(22))
    return f'<div class="bg">{nums}{candles}{pts}</div>'


def inject():
    st.markdown(CSS + background_layer(), unsafe_allow_html=True)
