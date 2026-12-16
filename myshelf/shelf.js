// 2.4.30 the whole cover always shows: a cover that's the case's shape fills it; any other is fitted in, over a blurred copy of itself.
window.svFit = function (img) {
  const box = img.parentNode;
  if (!box || !img.naturalWidth || !box.clientHeight) return;
  const r = (img.naturalWidth / img.naturalHeight) / (box.clientWidth / box.clientHeight);
  box.classList.toggle('bleed', Math.abs(r - 1) < 0.1);
  box.style.setProperty('--img', `url("${img.currentSrc || img.src}")`);
};
/* myShelf 2.4.25 (lamp light by the clock, Wish List outlines on the shelf, series numbers with gaps, the book you are reading with a ribbon, Be Kind Rewind stickers; 2.4.24 a calmer swipe in the coverflow, and a scrub bar under the title for long jumps; 2.4.22 set colours for the book genres, and a "No genre" chip at the end of the genre row; 2.4.19 the crate sorts by genre, with a record-store divider and tab in front of each genre, and the stack fanned so you see what's coming; 2.4.18 each spine's text part in its genre's colour, the genre chips with a matching dot; 2.4.17 the coverflow follows your finger, as in myStereo, and the arrows are gone; 2.4.16 coverflow once a case is out; add a genre or Edit right there; 2.4.15 bigger spines, the pull-off animation, your shelf order; 2.4.13 smaller spine titles, the crate's own Back/Flip; 2.4.12 the title under the art window; 2.4.11 art-window spines; 2.4.10 the Shelf view) — the Shelf view: your media standing in its cases.
   Used by the app (Shelf, next to List) and by a shared shelf (look only, #look=… in the address).
   ShelfView.show(el, items, { owner, onCase(item, style), onGenre(item, genre), onEdit(item) }) draws into el; ShelfView.refresh(items) redraws in place.
   Covers come from each item's cover_url; a tape's case is case_style ('sleeve' or 'clam'). */
(function () {
  const FORMATS = ['Vinyl', 'CD', 'Blu-ray', 'DVD', 'VHS', 'Books'];
  const ORDER = ['Blu-ray', 'DVD', 'VHS', 'CD', 'Vinyl', 'Books'];   // planks, top to bottom
  const VIDEO = new Set(['Blu-ray', 'DVD', 'VHS']);
  const SPINE = {   // width and height of a spine on the shelf, in px
    'Blu-ray': [22, 176], DVD: [24, 194], VHS: [40, 200], clam: [48, 210], CD: [17, 130], Vinyl: [7, 240], Books: [30, 200]
  };
  const PLANK = { 'Blu-ray': 184, DVD: 202, VHS: 218, CD: 134, Vinyl: 244, Books: 208 };
  const GAP = 1, DIV = 27;
  const PALETTE = ['#2f4a6d', '#7a2e2a', '#2d5a4a', '#5b3f6b', '#8a6a2c', '#3c3c44', '#6b4a32', '#2a5d73', '#7d3d55', '#4d5b2c', '#1f2d44', '#a0522d'];

  const css = `
  .sv{--wall:#2b2119;--wood1:#b07a43;--wood2:#7d5029;font-family:"DM Sans",-apple-system,system-ui,sans-serif;color:#efe8db;min-height:calc(100vh - 120px);padding:30px 0 40px;
    background:linear-gradient(90deg,#2e1b10 0,#5a3820 2px,#4a2d19 8px,rgba(0,0,0,.5) 9px,transparent 19px,transparent calc(100% - 19px),rgba(0,0,0,.5) calc(100% - 9px),#4a2d19 calc(100% - 8px),#5a3820 calc(100% - 2px),#2e1b10 100%),repeating-linear-gradient(90deg,rgba(0,0,0,.30) 0 1px,rgba(255,255,255,.05) 1px 2px,transparent 2px 32px),linear-gradient(#57381f,#432a17);position:relative;-webkit-user-select:none;user-select:none}
  .sv-shelf{position:relative;padding:0 10px}
  /* 2.4.25 lamp light: the light on the shelves follows the phone's clock (morning 6–11, day, evening 5–8, night 8–6) */
  .sv .sv-head{z-index:8}.sv-more,.sv-label{position:relative;z-index:6}
  .sv-shelf::after{content:'';position:absolute;left:0;right:0;top:-18px;bottom:0;pointer-events:none;z-index:4}
  .sv.lt-morning{--wall:#3a2e24}
  .sv.lt-morning .sv-shelf::after{background:repeating-linear-gradient(104deg,transparent 0 150px,rgba(0,0,0,.10) 150px 158px),linear-gradient(104deg,rgba(255,250,236,.24),rgba(255,248,230,.08) 45%,transparent 75%)}
  .sv.lt-evening{--wall:#2e2016}
  .sv.lt-evening .sv-shelf::after{background:radial-gradient(ellipse 90% 140% at 100% 0,rgba(255,150,60,.26),rgba(255,140,60,.06) 55%,rgba(20,8,0,.18))}
  .sv.lt-night{--wall:#17110c}
  .sv.lt-night .sv-shelf::after{background:radial-gradient(ellipse 55% 95% at 50% 0,rgba(255,200,125,.34),rgba(255,180,100,.10) 50%,rgba(6,3,1,.58) 100%)}
  .sv.lt-night .sv-shelf::before{content:'';position:absolute;top:-17px;left:50%;width:78px;height:7px;margin-left:-39px;background:linear-gradient(#e6c47c,#8a6a2c);border-radius:4px 4px 2px 2px;box-shadow:0 3px 16px 5px rgba(255,205,130,.55);z-index:5}
  /* 2.4.25 a Wish List item keeps its place on the shelf: a dashed outline with a WANTED tag */
  .sv-ghost{flex:none;position:relative;border:1.5px dashed rgba(239,232,219,.5);border-radius:2px;background:rgba(255,255,255,.05);display:flex;justify-content:center;color:rgba(239,232,219,.78);cursor:pointer;padding:0;box-sizing:border-box;font-family:inherit}
  .sv-ghost b{writing-mode:vertical-rl;font:italic 500 11.5px/1 "DM Sans",sans-serif;padding:8px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-height:calc(100% - 40px)}
  .sv-ghost em{position:absolute;bottom:5px;left:50%;transform:translateX(-50%);writing-mode:vertical-rl;font:800 7px/1 "DM Sans",sans-serif;letter-spacing:.08em;background:#e0b25a;color:#1a1408;padding:4px 2px;border-radius:2px;font-style:normal}
  .sv-wsheet{position:fixed;left:12px;right:12px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:3000;max-width:420px;margin:0 auto;background:#241c15;border:1px solid #4a3f33;border-radius:16px;padding:16px;color:#efe8db;box-shadow:0 10px 40px rgba(0,0,0,.6);font-family:"DM Sans",sans-serif}
  .sv-wsheet h3{margin:0 28px 2px 0;font:700 17px "DM Sans",sans-serif}.sv-wsheet p{margin:0 0 12px;color:#a49e92;font-size:13px}
  .sv-wsheet .row{display:flex;gap:8px}.sv-wsheet .row button{flex:1;padding:10px;border-radius:10px;border:1px solid #4a3f33;background:#2d2620;color:#efe8db;font:600 14px "DM Sans",sans-serif;cursor:pointer}.sv-wsheet .row button.go{background:#e0b25a;color:#1a1408;border-color:#e0b25a}
  .sv-wsheet .x{position:absolute;top:10px;right:10px;width:30px;height:30px;border:0;border-radius:50%;background:#2d2620;color:#c9c1b5;font-size:17px;cursor:pointer}
  /* 2.4.25 series: the number at the foot of the spine; a missing number between two you own is a narrow dashed space */
  .sv-sn{position:absolute;bottom:6px;left:50%;transform:translateX(-50%);z-index:3;min-width:15px;height:15px;padding:0 3px;box-sizing:border-box;border-radius:8px;background:var(--fg);color:var(--bg);font:800 9.5px/15px "DM Sans",sans-serif;text-align:center;font-style:normal;pointer-events:none}
  .sv-sp.has-sn b{max-height:calc(var(--bh, 100%) - 22px)}
  .sv-miss{flex:none;width:13px;margin:0 2px;align-self:flex-end;height:150px;border:1px dashed rgba(239,232,219,.35);border-bottom:0;border-radius:2px 2px 0 0;display:flex;justify-content:center;color:rgba(239,232,219,.6)}
  .sv-miss b{writing-mode:vertical-rl;font:700 8px/1 "DM Sans",sans-serif;padding:6px 0;white-space:nowrap}
  /* 2.4.25 now reading: a ribbon down the spine, the book a little forward */
  .sv-sp.reading{filter:brightness(1.12);transform:scale(1.07) translateY(-2px);transform-origin:50% 100%;z-index:3;box-shadow:inset 2px 0 2px rgba(255,255,255,.18),inset -3px 0 3px rgba(0,0,0,.35),0 0 0 1px rgba(0,0,0,.35),5px 4px 12px rgba(0,0,0,.7)}
  .sv-rib{position:absolute;top:0;right:3px;width:9px;height:118px;background:linear-gradient(90deg,#f4e3b0 0 1.5px,#a3161f 1.5px,#d63a43 55%,#8a141a calc(100% - 1.5px),#f4e3b0 0);z-index:4;clip-path:polygon(0 0,100% 0,100% 100%,50% 86%,0 100%);pointer-events:none}
  .sv-read{display:inline-block;margin:6px 0 0;padding:6px 12px;border-radius:999px;border:1px solid #9e1b22;background:rgba(208,51,59,.15);color:#f3c6c9;font:600 13px "DM Sans",sans-serif;cursor:pointer}.sv-read.on{background:#c62a33;color:#fff;border-color:#c62a33}
  /* 2.4.25 be kind, rewind: a sticker on about one tape in three (always the same tapes) */
  .sv-bkr{position:absolute;bottom:8px;left:50%;width:31px;height:31px;margin-left:-15.5px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe873,#f2cf2c 60%,#d9b21a);color:#c41022;font:900 6.2px/1.05 "DM Sans",sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;letter-spacing:.02em;transform:rotate(-14deg);box-shadow:0 1px 2px rgba(0,0,0,.55);z-index:3;font-style:normal;pointer-events:none}
  .sv-row{display:flex;align-items:flex-end;gap:${GAP}px;height:var(--h);overflow:hidden;padding:0 6px}
  /* 2.4.26 the walnut bookcase: a crown on top, walnut sides, a grooved back panel, thick shelves with a lit front edge, a shadow under each shelf */
  .sv::before{content:'';position:absolute;top:0;left:0;right:0;height:18px;background:linear-gradient(rgba(255,255,255,.14),transparent 4px,transparent 12px,rgba(0,0,0,.4)),repeating-linear-gradient(179deg,rgba(0,0,0,.12) 0 2px,transparent 2px 5px),linear-gradient(90deg,#6b4226,#80502e 30%,#5e3a22 60%,#7a4b2b);box-shadow:0 6px 10px rgba(0,0,0,.6);z-index:5}
  .sv-row{background:linear-gradient(rgba(0,0,0,.42),transparent 28px)}
  .sv-plank{height:20px;margin:0 -2px;position:relative;background:linear-gradient(rgba(255,230,200,.22),transparent 3px,transparent 15px,rgba(0,0,0,.35)),repeating-linear-gradient(179deg,rgba(0,0,0,.10) 0 2px,transparent 2px 5px,rgba(255,255,255,.05) 5px 6px,transparent 6px 11px),linear-gradient(90deg,#6b4226,#86532f 30%,#5e3a22 60%,#7a4b2b);box-shadow:0 9px 10px -3px rgba(0,0,0,.6)}
  .sv-label{position:absolute;left:18px;top:1px;background:#e9dcc0;color:#3a2c1a;font:700 12px/14px "DM Sans",sans-serif;padding:0 6px;border-radius:1px;box-shadow:0 1px 0 rgba(0,0,0,.35);border:0;cursor:pointer}
  .sv-more{position:absolute;right:18px;top:1px;font:700 12px/14px "DM Sans",sans-serif;color:#3a2c1a;background:#e9dcc0;padding:0 6px;border-radius:1px;box-shadow:0 1px 0 rgba(0,0,0,.35);border:0;cursor:pointer}
  .sv-gap{height:16px}
  .sv-empty{padding:40px 24px;text-align:center;color:#b9ad99;font-size:14px}
  .sv-sp{position:relative;flex:none;color:var(--fg);background:linear-gradient(90deg,rgba(255,255,255,.16),rgba(255,255,255,.03) 30%,transparent 55%,rgba(0,0,0,.26)),var(--bg);display:flex;justify-content:center;overflow:hidden;border-radius:1px;cursor:pointer;border:0;padding:0;
    box-shadow:inset 2px 0 2px rgba(255,255,255,.18),inset -3px 0 3px rgba(0,0,0,.35)}
  .sv-sp b{writing-mode:vertical-rl;font:600 13px/1 "DM Sans",sans-serif;padding:7px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-height:100%;letter-spacing:.02em}
  /* the art window and the title under it, placed in px (Safari ignored the auto margin): --pt the window's bottom, --bh the room left for the title */
  .sv-pic{position:absolute;left:0;right:0;top:var(--pt0,0px);height:var(--ph);background:var(--img) center 30%/cover no-repeat;border-bottom:2px solid var(--ac,rgba(255,255,255,.3));box-sizing:border-box;z-index:1;pointer-events:none}
  .sv-sp.has-pic b{align-self:flex-start;margin-top:var(--pt);max-height:var(--bh);box-sizing:border-box;position:relative;z-index:2}
  .sv-lp .sv-pic{border-bottom-width:1px}
  .sv-sp.has-pic b{font-size:12.5px;letter-spacing:0}
  .sv-vhs.has-pic b,.sv-clam.has-pic b{font-size:14px}
  .sv-cd.has-pic b{font-size:11px;padding:4px 0}
  .sv-sp.lean{transform:rotate(-5deg);transform-origin:0 100%;margin-left:6px}
  .sv-bd{padding-top:15px}
  .sv-bd::before{content:"";position:absolute;top:0;left:0;right:0;height:13px;background:linear-gradient(#2a74dd,#1a55b0);border-bottom:1px solid #0d3a80}
  .sv-bd::after{content:"";position:absolute;top:5px;left:3px;right:3px;height:3px;background:rgba(255,255,255,.85);border-radius:2px}
  .sv-dvd{border-top:4px solid #111;border-bottom:4px solid #111}
  .sv-dvd::after{content:"DVD";position:absolute;bottom:4px;font:700 6px/1 sans-serif;color:var(--fg);opacity:.8}
  .sv-vhs{box-shadow:inset 0 3px 0 rgba(255,255,255,.12),inset -4px 0 4px rgba(0,0,0,.4)}
  .sv-vhs b{font-size:15px}
  .sv-clam{background:#f3f1ea;border-radius:5px;padding:5px;box-shadow:inset -4px 0 5px rgba(0,0,0,.18),inset 3px 0 3px #fff}
  .sv-clam>span{position:relative;display:flex;justify-content:center;width:100%;height:100%;background:var(--bg);border-radius:2px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.5);overflow:hidden}
  .sv-cd{border-top:3px solid rgba(220,230,235,.75);border-bottom:3px solid rgba(220,230,235,.75)}
  .sv-cd b{font-size:11.5px;padding:4px 0}
  .sv-lp{box-shadow:inset -1px 0 1px rgba(0,0,0,.4)}
  .sv-bk{border-radius:2px 1px 1px 2px;box-shadow:inset 3px 0 2px rgba(255,255,255,.16),inset -2px 0 2px rgba(0,0,0,.3),inset 0 10px 0 -8px rgba(255,255,255,.2)}
  .sv-bin.dv{margin-top:84px}
  .sv-gd{flex:none;position:relative;width:23px;height:calc(var(--h) - 2px);margin:0 2px 0 2px;align-self:flex-end;background:linear-gradient(90deg,rgba(255,255,255,.22),transparent 40%,rgba(0,0,0,.25)),var(--g);color:var(--ink);border-radius:5px 5px 0 0;box-shadow:2px 0 4px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.3);display:flex;justify-content:center;overflow:hidden}
  .sv-gd::before{content:"";position:absolute;top:5px;left:50%;width:7px;height:7px;margin-left:-3.5px;border-radius:50%;background:rgba(0,0,0,.35);box-shadow:inset 0 1px 1px rgba(0,0,0,.5)}
  .sv-gd b{writing-mode:vertical-rl;transform:rotate(180deg);font:700 10px/1 "DM Sans",sans-serif;padding:8px 0 16px;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}
  .sv-gd i{font-style:normal;opacity:.7;margin-top:5px}
  /* a format's own bookcase */
  .sv-head{position:sticky;top:0;z-index:3;background:#141c2e;color:#e8e4de;padding:12px 16px 10px;margin-top:-12px;box-shadow:0 4px 10px rgba(0,0,0,.35)}
  .sv-t{display:flex;align-items:center;justify-content:space-between;gap:8px}
  .sv-back{background:none;border:0;color:#e0b25a;font:600 14px "DM Sans",sans-serif;cursor:pointer;padding:6px 0}
  .sv-t h2{font:italic 700 22px/1 "Playfair Display",Georgia,serif;margin:0}
  .sv-srch{width:32px;height:32px;border-radius:50%;background:#232d44;border:0;display:grid;place-items:center;cursor:pointer;color:#b8b0a4}
  .sv-q{width:100%;margin-top:10px;padding:8px 12px;border-radius:9px;border:1px solid #33405c;background:#1e2840;color:#efe8db;font:15px "DM Sans",sans-serif}
  .sv .sv-head.sv-still{position:relative;padding:6px 14px 8px}
  .sv-still .sv-t h2{font-size:18px;margin-right:auto;margin-left:6px}
  .sv-still .sv-t .sv-sort{margin-left:0}
  .sv-still .sv-srch{width:28px;height:28px}
  .sv-still .sv-chips{margin-top:6px}
  .sv-chips{display:flex;gap:6px;overflow-x:auto;margin:12px -16px 0;padding:0 16px 2px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
  .sv-chips::-webkit-scrollbar{display:none}
  .sv-chip{flex:none;padding:6px 11px;border-radius:15px;font:500 12px "DM Sans",sans-serif;background:#232d44;color:#c9c1b5;border:0;cursor:pointer;white-space:nowrap}
  .sv-chip em{font-style:normal;color:#8a8578;margin-left:4px}
  .sv-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:0;box-shadow:0 0 0 1px rgba(255,255,255,.25)}
  .sv-none .sv-dot{background:transparent;box-shadow:inset 0 0 0 1.5px #8a8578}.sv-none.on .sv-dot{box-shadow:inset 0 0 0 1.5px #1a1408}
  .sv-chip.on{background:#e0b25a;color:#1a1408;font-weight:700}.sv-chip.on em{color:#5a4410}
  .sv-tools{display:flex;gap:8px;margin-top:9px;align-items:center;flex-wrap:wrap}
  .sv-mini{display:flex;background:#232d44;border-radius:8px;padding:2px}
  .sv-mini button{padding:5px 9px;border-radius:6px;font:500 11.5px "DM Sans",sans-serif;color:#a9a296;background:none;border:0;cursor:pointer}
  .sv-mini .on{background:#e8e4de;color:#141c2e;font-weight:700}
  .sv-sort{margin-left:auto;font:500 11.5px "DM Sans",sans-serif;color:#c9c1b5;background:#232d44;border:0;border-radius:8px;padding:5px 8px}
  .sv-found{font-size:11.5px;color:#9c968c;margin-top:8px}
  .sv-look{display:flex;align-items:center;gap:8px;font-size:13px;color:#e0b25a;padding:0 18px 12px}
  .sv-look i{width:7px;height:7px;border-radius:50%;background:#e0b25a}
  /* pulled out */
  .sv-pull{position:fixed;inset:0;z-index:2000;background:rgba(10,8,6,.78);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;overflow:auto;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
  .sv-front{position:relative;box-shadow:0 24px 40px rgba(0,0,0,.6);flex:none}
  .sv-front img,.sv-cf img,.sv-typed{width:100%;height:100%;object-fit:cover;display:block}
  .sv-art{position:relative;display:block;width:100%;height:100%;overflow:hidden;background:#111}
  .sv-art::before{content:"";position:absolute;inset:-12%;background:var(--img) center/cover no-repeat;filter:blur(10px) brightness(.5)}
  .sv-art img{position:relative;object-fit:contain}
  .sv-art.bleed::before{display:none}
  .sv-art.bleed img{object-fit:cover}
  .sv-f-clam .sv-art{border-radius:4px}
  .sv-typed{display:flex;align-items:center;justify-content:center;text-align:center;padding:18px;box-sizing:border-box;background:linear-gradient(160deg,#1f2d44,#0e1524);color:#efe8db;font:italic 700 22px/1.15 "Playfair Display",Georgia,serif}
  .sv-f-clam{width:226px;height:410px;background:linear-gradient(100deg,#fbfaf6,#e9e6dd);border-radius:14px;padding:12px;box-shadow:0 24px 40px rgba(0,0,0,.6),inset 0 0 0 1px #fff}
  .sv-f-clam img,.sv-f-clam .sv-typed{border-radius:4px}
  .sv-f-clam::after{content:"";position:absolute;inset:12px;border-radius:4px;background:linear-gradient(115deg,rgba(255,255,255,.38) 0 18%,transparent 34%,transparent 70%,rgba(255,255,255,.12));pointer-events:none}
  .sv-f-clam .hinge{position:absolute;left:3px;top:40px;bottom:40px;width:4px;border-radius:2px;background:#d9d5ca}
  .sv-f-vhs{width:214px;height:392px;border-radius:2px;overflow:hidden;box-shadow:0 24px 40px rgba(0,0,0,.6),8px 0 0 -2px #1b1b1b}
  .sv-f-vhs::after{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(255,255,255,.22) 0 2%,transparent 6%);mix-blend-mode:screen;pointer-events:none}
  .sv-f-bd{width:232px;height:294px;border-radius:6px;background:#1660c4;padding:24px 7px 7px}
  .sv-f-bd::before{content:"Blu-ray";position:absolute;top:4px;left:0;right:0;text-align:center;font:700 11px/16px "DM Sans",sans-serif;color:#fff;letter-spacing:.06em}
  .sv-f-dvd{width:226px;height:320px;border-radius:5px;background:#111;padding:6px 6px 6px 12px}
  .sv-f-cd{width:270px;height:244px;background:linear-gradient(135deg,rgba(255,255,255,.55),rgba(220,230,235,.25));border-radius:3px;padding:6px 6px 6px 22px}
  .sv-f-cd::before{content:"";position:absolute;left:5px;top:6px;bottom:6px;width:10px;background:repeating-linear-gradient(180deg,rgba(255,255,255,.7) 0 3px,rgba(200,210,215,.4) 3px 6px);border-radius:2px}
  .sv-f-lp{width:280px;height:280px}
  .sv-f-lp .disc{position:absolute;top:8px;bottom:8px;right:-46px;width:264px;border-radius:50%;background:repeating-radial-gradient(circle,#111 0 2px,#1c1c1c 2px 3px);z-index:-1}
  .sv-f-bk{width:220px;height:330px;border-radius:2px 6px 6px 2px;overflow:hidden}
  .sv-f-bk::after{content:"";position:absolute;left:0;top:0;bottom:0;width:12px;background:linear-gradient(90deg,rgba(0,0,0,.35),transparent)}
  .sv-info{position:relative;z-index:20;margin-top:20px;width:min(320px,100%);text-align:center}
  .sv-info h3{font:italic 700 24px/1.12 "Playfair Display",Georgia,serif;margin:0;color:#efe8db}
  .sv-info p{color:#bdb3a2;margin:6px 0 0;font-size:14px}
  .sv-opts{display:flex;margin:14px auto 0;background:#2d2620;border-radius:9px;padding:3px;width:max-content}
  .sv-opts button{padding:7px 14px;font:500 13px "DM Sans",sans-serif;color:#bdb3a2;border-radius:7px;background:none;border:0;cursor:pointer}
  .sv-opts .on{background:#efe8db;color:#2b2119;font-weight:600}
  .sv-small{font-size:12px;color:#8f8676;margin-top:8px}
  .sv-done{margin-top:18px;color:#e0b25a;font:600 15px "DM Sans",sans-serif;background:none;border:0;cursor:pointer;padding:8px}
  .sv-stage{position:relative;width:100%;flex:none;perspective:800px;touch-action:pan-y;-webkit-user-select:none;user-select:none}
  .sv-cf{position:absolute!important;left:50%;top:50%;will-change:transform;cursor:pointer}
  .sv-cf.sv-front{cursor:default}
  .sv-cf img{-webkit-user-drag:none}
  .sv-genrow{margin-top:10px}
  .sv-gen{display:inline-block;padding:5px 12px;border-radius:999px;background:#2d2620;color:#e8dcc6;font:500 13px "DM Sans",sans-serif;border:1px solid #4a3f33;cursor:pointer}
  .sv-gen.add{background:none;border:1px dashed #8f8676;color:#e0b25a}
  .sv-gen.ro{cursor:default}
  .sv-pick{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:10px}
  .sv-pick button{padding:6px 11px;border-radius:999px;background:#2d2620;color:#e8dcc6;border:1px solid #4a3f33;font:500 13px "DM Sans",sans-serif;cursor:pointer}
  .sv-pick button.on{background:#e0b25a;color:#1a140e;border-color:#e0b25a}
  .sv-new{display:flex;gap:6px;width:100%;justify-content:center;margin-top:4px}
  .sv-new input{width:150px;padding:7px 11px;border-radius:999px;border:1px solid #4a3f33;background:#1c1713;color:#efe8db;font:14px "DM Sans",sans-serif}
  .sv-new button{background:#e0b25a!important;color:#1a140e!important;border-color:#e0b25a!important;font-weight:600!important}
  .sv-count{margin-top:12px;color:#8f8676;font:500 12px "DM Sans",sans-serif;letter-spacing:.04em}
  .sv-scrub{position:relative;width:min(300px,86%);height:44px;margin:10px auto 0;touch-action:none;cursor:pointer}
  .sv-scrub .tr{position:absolute;left:0;right:0;top:20px;height:4px;border-radius:2px;background:#4a3f33}
  .sv-scrub .tk{position:absolute;top:12px;width:20px;height:20px;margin-left:-10px;border-radius:50%;background:#e0b25a;box-shadow:0 2px 6px rgba(0,0,0,.5)}
  .sv-scrub .bub{position:absolute;bottom:40px;transform:translateX(-50%);background:#efe8db;color:#2b2119;font:700 15px "DM Sans",sans-serif;padding:6px 12px;border-radius:10px;white-space:nowrap;max-width:260px;overflow:hidden;text-overflow:ellipsis;opacity:0;transition:opacity .15s;pointer-events:none}
  .sv-scrub.on .bub{opacity:1}
  .sv-scrub .lt{position:absolute;top:-2px;font:600 10px "DM Sans",sans-serif;color:#8f8676;transform:translateX(-50%);pointer-events:none}
  .sv-acts{display:flex;justify-content:center;align-items:center;gap:22px;margin-top:26px}
  .sv-acts .sv-done{margin-top:0}
  .sv-edit{color:#efe8db;font:600 15px "DM Sans",sans-serif;background:#2d2620;border:1px solid #4a3f33;border-radius:9px;cursor:pointer;padding:8px 18px}
  /* the vinyl crate */
  .sv-crate-wall{background:radial-gradient(ellipse at 50% 30%,#3a2d22,#1d1611 70%);min-height:500px;position:relative;overflow:hidden}
  .sv-bin[data-swipe]{touch-action:none}
  .sv-bin{position:relative;height:350px;perspective:900px;margin-top:6px}
  .sv-rec{position:absolute;left:50%;top:60px;width:270px;height:270px;margin-left:-135px;background:#222 center/cover no-repeat;border-radius:2px;box-shadow:0 -1px 0 rgba(255,255,255,.15),0 -8px 14px rgba(0,0,0,.45);transform-origin:50% 100%}
  .sv-rec.front{box-shadow:0 18px 30px rgba(0,0,0,.6);cursor:pointer;transition:transform .25s}
  .sv-rec.front::after{content:"";position:absolute;inset:0;background:linear-gradient(120deg,rgba(255,255,255,.14),transparent 40%)}
  .sv-rec .sv-typed{font-size:20px}
  .sv-div{position:absolute;left:50%;top:60px;width:276px;height:270px;margin-left:-138px;transform-origin:50% 100%;background:linear-gradient(rgba(255,255,255,.12),transparent 30px),var(--g);border-radius:2px;box-shadow:0 -1px 0 rgba(255,255,255,.25),0 -6px 12px rgba(0,0,0,.45)}
  .sv-tabs{position:absolute;inset:0;z-index:115;pointer-events:none}
  .sv-tab{position:absolute;pointer-events:auto;height:25px;padding:0 13px;border:0;border-radius:7px 7px 0 0;background:var(--g);color:var(--ink);font:700 12px/25px "DM Sans",sans-serif;letter-spacing:.05em;text-transform:uppercase;white-space:nowrap;max-width:160px;overflow:hidden;text-overflow:ellipsis;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.3)}
  .sv-tab.m{transform:translateX(-50%)}
  .sv-crate{position:absolute;left:14px;right:14px;top:300px;height:132px;border-radius:3px;background:repeating-linear-gradient(180deg,transparent 0 44px,rgba(0,0,0,.35) 44px 48px),repeating-linear-gradient(90deg,rgba(0,0,0,.05) 0 2px,transparent 2px 13px),linear-gradient(#b98a55,#8a5d33);box-shadow:0 14px 24px rgba(0,0,0,.6),inset 0 2px 0 rgba(255,230,190,.35)}
  .sv-crate .tag{position:absolute;left:50%;top:50px;transform:translateX(-50%) rotate(-1.2deg);background:#efe3c8;color:#3a2c1a;padding:5px 12px;font:600 13px "DM Sans",sans-serif;box-shadow:0 1px 2px rgba(0,0,0,.4);white-space:nowrap}
  .sv-crate .handle{position:absolute;left:50%;top:14px;width:90px;height:22px;margin-left:-45px;border-radius:11px;background:#2a1d12;box-shadow:inset 0 3px 4px rgba(0,0,0,.6)}
  .sv-cb{position:absolute;bottom:12px;background:#efe3c8;color:#3a2c1a;border:0;border-radius:2px;padding:8px 14px;font:700 15px "DM Sans",sans-serif;box-shadow:0 1px 2px rgba(0,0,0,.45);cursor:pointer}
  .sv-cb.l{left:14px;transform:rotate(-.8deg)}.sv-cb.r{right:14px;transform:rotate(.8deg)}
  .sv-cb:disabled{opacity:.45;cursor:default}
  .sv-cn{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);color:#3a2c1a;font:600 12px "DM Sans",sans-serif;opacity:.75;white-space:nowrap}
  .sv-now{text-align:center;padding:0 20px 24px;margin-top:96px}
  .sv-now h3{font:italic 700 22px/1.15 "Playfair Display",Georgia,serif;margin:0}
  .sv-now p{color:#bdb3a2;font-size:14px;margin:4px 0 0}
  `;

  let root = null, all = [], opt = {}, view = { at: 'home' }, colors = {};
  try { colors = JSON.parse(localStorage.getItem('myshelf-spines') || '{}'); } catch (e) { colors = {}; }

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const sortKey = t => String(t || '').replace(/^(the|a|an)\s+/i, '').toLowerCase();
  const byTitle = (a, b) => sortKey(a.title).localeCompare(sortKey(b.title));
  const isClam = it => it.format === 'VHS' && it.case_style === 'clam';
  const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const inkFor = hex => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#14110d' : '#f4efe6'; };
  // Genre colours (2.4.18): the text part of a spine takes its genre's colour, the same genre the same colour on every shelf.
  // Spellings that differ share a colour (Score / Film Score, Rom Com / Romantic Comedy, Sci-Fi / SciFi, Misc / Misc.).
  // A genre not listed here still gets one steady colour of its own; a spine with no genre keeps its cover's colour.
  const GENRE_COLORS = { family: '#2e7d4f', action: '#b3302a', '80s': '#c2185b', comedy: '#e8b93a', drama: '#5b3a8c', television: '#2f63b0', holiday: '#0e5a3a',
    fantasy: '#1f8a85', romcom: '#e58aa0', musical: '#d0731f', broadway: '#d0731f', thriller: '#33363d', scifi: '#18a0c8', classic: '#8a6b3a', anime: '#ef5d3a',
    foreignfilm: '#6f8a28', misc: '#7c8089', score: '#24446e', soundtrack: '#4a62b0', '90salternative': '#6e8f2c', modernalternative: '#3aa58a', pop: '#f07aa8',
    folk: '#a0703a', singersongwriter: '#c4925a', rock: '#9b2d26', classicrock: '#7e2a22', jazz: '#28407a', lounge: '#7d4a8c', ya: '#3f8fb0', rb: '#6a2f5a',
    soul: '#8a3b20', blues: '#2b4f8a', metal: '#202020', emo: '#3b2a4a', disco: '#c9a227', reggae: '#2f8f3a', newage: '#6fa8a0', easylistening: '#b49a6a', postclassical: '#5a6e8a',
    mystery: '#5b3f6b', fiction: '#c0652a', historical: '#6f7f3a', horror: '#8b1a1a', memoir: '#b5838d', nonfiction: '#4f6d7a' };   // 2.4.22 the book genres (Mystery keeps the colour it had)
  const GENRE_ALIAS = { filmscore: 'score', romanticcomedy: 'romcom', sciencefiction: 'scifi', tv: 'television', randb: 'rb', singerandsongwriter: 'singersongwriter' };
  function genreColor(g) {
    if (!g || !String(g).trim()) return null;
    let k = String(g).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
    k = GENRE_ALIAS[k] || k;
    return GENRE_COLORS[k] || PALETTE[hash(k) % PALETTE.length];
  }
  function spineColor(it) {
    if (it.cover_url && colors[it.cover_url]) { if (!colors[it.cover_url][2]) learnColor(it.cover_url); return colors[it.cover_url]; }   // 2.4.10 kept no accent: read it again
    const bg = PALETTE[hash(it.title + it.format) % PALETTE.length];
    if (it.cover_url) learnColor(it.cover_url);
    return [bg, inkFor(bg)];
  }
  // The spine takes the cover's main colour, when the picture's host allows it to be read.
  // A few at a time, so the shelf stays quick; each picture fetched this way is also kept for no signal (sw.js).
  const learning = new Set(), waiting = [];
  let saveT = 0, busy = 0;
  function learnColor(url) {
    if (learning.has(url)) return;
    learning.add(url); waiting.push(url); pump();
  }
  function pump() {
    while (busy < 4 && waiting.length) readColor(waiting.shift());
  }
  function readColor(url) {
    busy++;
    const img = new Image();
    const done = () => { busy--; setTimeout(pump, 30); };
    img.crossOrigin = 'anonymous';
    img.onerror = done;
    img.onload = () => {
      done();
      try {
        const c = document.createElement('canvas'); c.width = c.height = 24;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 24, 24);
        const d = x.getImageData(0, 0, 24, 24).data, bins = {};
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i] >> 5, g = d[i + 1] >> 5, b = d[i + 2] >> 5, k = (r << 6) | (g << 3) | b;
          const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
          const sat = mx ? (mx - mn) / mx : 0, l = (mx + mn) / 510;
          const w = (0.6 + sat) * (l > 0.92 || l < 0.05 ? 0.35 : 1);
          (bins[k] = bins[k] || { w: 0, r: 0, g: 0, b: 0 }); bins[k].w += w; bins[k].r += d[i] * w; bins[k].g += d[i + 1] * w; bins[k].b += d[i + 2] * w;
        }
        const best = Object.values(bins).sort((a, b) => b.w - a.w)[0];
        const hex = '#' + [best.r, best.g, best.b].map(v => Math.round(v / best.w).toString(16).padStart(2, '0')).join('');
        // the accent: the brightest, most colourful pixel (the line under the art window)
        let ac = hex, top = -1;
        for (let i = 0; i < d.length; i += 4) {
          const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
          const sc = (mx ? (mx - mn) / mx : 0) * mx;
          if (mx > 60 && sc > top) { top = sc; ac = '#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); }
        }
        colors[url] = [hex, inkFor(hex), ac];
        clearTimeout(saveT);
        saveT = setTimeout(() => { try { localStorage.setItem('myshelf-spines', JSON.stringify(colors)); } catch (e) {} if (root && view.at !== 'crate') paintColors(); }, 400);
      } catch (e) { /* the host doesn't allow reading the picture: keep the made-up colour */ }
    };
    img.src = url;
  }
  function paintColors() {
    root.querySelectorAll('[data-cover]').forEach(el => {
      const c = colors[el.dataset.cover]; if (!c) return;
      if (el.classList.contains('gcol')) { if (c[2]) el.style.setProperty('--ac', c[2]); return; }   // its genre colours it; keep the window's line
      el.style.setProperty('--bg', c[0]); el.style.setProperty('--fg', c[1]); if (c[2]) el.style.setProperty('--ac', c[2]);
    });
  }

  // Box sets and series read alike on a thin spine: show the part that tells them apart.
  function spineTitles(list) {
    const out = new Map(), pre = {};
    list.forEach(it => {
      const m = String(it.title).match(/^(.{6,}?(?::\s+|\s+and the\s+|\s+-\s+))(.+)$/i);
      if (m) (pre[it.format + '|' + m[1].toLowerCase()] = pre[it.format + '|' + m[1].toLowerCase()] || []).push([it, m[2]]);
    });
    Object.values(pre).forEach(group => {
      if (group.length < 2) return;
      group.forEach(([it, rest]) => out.set(it, rest.charAt(0).toUpperCase() + rest.slice(1)));
    });
    return it => out.get(it) || it.title;
  }

  function spineSize(it) { return isClam(it) ? SPINE.clam : (SPINE[it.format] || SPINE.Books); }
  // 2.4.25 the Wish List's outlines, the series' gaps, and a series kept together
  function ghost(w) {
    const [sw, sh] = SPINE[w.format] || SPINE.Books;
    return `<button class="sv-ghost" style="width:${sw + 6}px;height:${sh - 6}px" data-wish="${esc(w.id)}" aria-label="Wanted: ${esc(w.title)}"><b>${esc(w.title)}</b><em>WANTED</em></button>`;
  }
  const cell = (it, i, last, label) => it.ghost ? ghost(it) : it.miss ? `<span class="sv-miss"><b>${it.miss}</b></span>` : spine(it, i, last, label);
  const cellW = it => it.ghost ? (SPINE[it.format] || SPINE.Books)[0] + 6 + GAP : it.miss ? 17 : wOf(it);
  const wishList = () => opt.owner && opt.wish ? (opt.wish() || []) : [];
  const wishOf = f => wishList().filter(w => w.format === f && w.title).map(w => ({ ...w, ghost: true }));
  const inSeries = it => !!(it.series && String(it.series).trim() && it.series_no);
  // a series stands where its lowest-numbered book would, in number order; a number missing between two you own shows as a gap
  function seriesOrder(list) {
    const out = [], done = new Set(), key = it => it.format + '|' + String(it.series).trim().toLowerCase();
    list.forEach(it => {
      if (it.ghost || !inSeries(it)) return out.push(it);
      const k = key(it); if (done.has(k)) return; done.add(k);
      const run = list.filter(x => !x.ghost && inSeries(x) && key(x) === k).sort((a, b) => a.series_no - b.series_no || byTitle(a, b));
      run.forEach((x, j) => { const prev = j && run[j - 1].series_no; if (j && x.series_no - prev > 1) out.push({ miss: x.series_no - prev === 2 ? `${prev + 1} missing` : `${prev + 1}–${x.series_no - 1} missing` }); out.push(x); });
    });
    return out;
  }
  function seriesLead(list) {   // where each series sorts: its lowest number's place
    const lead = {};
    list.forEach(it => { if (inSeries(it)) { const k = it.format + '|' + String(it.series).trim().toLowerCase(); if (!lead[k] || it.series_no < lead[k].series_no) lead[k] = it; } });
    return lead;
  }
  function spine(it, i, last, label) {
    let [bg, fg, ac] = spineColor(it);
    const gcol = genreColor(it.genre);
    if (gcol) { bg = gcol; fg = inkFor(gcol); }
    const [w, h] = spineSize(it);
    const jit = (it.format === 'CD' || it.format === 'Blu-ray') ? 0 : ((hash(it.title) % 5) - 2) * 2;
    const img = it.cover_url ? `;--img:url('${esc(it.cover_url)}')` : '';
    const st = `--bg:${bg};--fg:${fg}${ac ? ';--ac:' + ac : ''}${img};width:${w}px;height:${h + jit}px`;
    const pic = img ? '<i class="sv-pic"></i>' : '', hp = (img ? ' has-pic' : '') + (gcol ? ' gcol' : '');
    const cls = isClam(it) ? 'clam' : { 'Blu-ray': 'bd', DVD: 'dvd', VHS: 'vhs', CD: 'cd', Vinyl: 'lp', Books: 'bk' }[it.format] || 'bk';
    const stp = st + (img ? artPlace(cls, h + jit) : '');
    const t = esc(label(it));
    const data = `data-i="${all.indexOf(it)}"${it.cover_url ? ` data-cover="${esc(it.cover_url)}"` : ''}`;
    const aria = `aria-label="${esc(it.title)}"`;
    const sn = it.series_no && it.series && cls !== 'lp' ? `<i class="sv-sn">${+it.series_no}</i>` : '';
    const rib = it.reading && it.format === 'Books' ? '<i class="sv-rib"></i>' : '';
    const bkr = (cls === 'vhs' || cls === 'clam') && hash(it.title) % 3 === 0 ? '<i class="sv-bkr">BE KIND<br>REWIND!</i>' : '';
    const xc = (sn ? ' has-sn' : '') + (rib ? ' reading' : '');
    if (cls === 'clam') return `<button class="sv-sp sv-clam${hp}${xc}${last ? ' lean' : ''}" style="${stp}" ${data} ${aria}><span>${pic}<b>${t}</b>${sn}${bkr}</span></button>`;
    return `<button class="sv-sp sv-${cls}${hp}${xc}${last ? ' lean' : ''}" style="${stp}" ${data} ${aria}>${pic}${cls === 'lp' ? '' : `<b>${t}</b>`}${sn}${bkr}${rib}</button>`;
  }
  // Where the art window sits and where the title starts, for each case, from the spine's height H.
  //   top: the window's top inside the case (under the Blu-ray band); pad: what the case already takes at the top and bottom
  function artPlace(cls, H) {
    const c = { bd: [13, 15, 0, .30], dvd: [0, 0, 8 + 10, .34], cd: [0, 0, 6, .30], clam: [0, 0, 10, .34], lp: [0, 0, 0, .22] }[cls] || [0, 0, 0, .34];
    const [top, padTop, padOut, f] = c;
    const inner = H - padTop - padOut, ph = Math.round((H - (cls === 'clam' ? 10 : cls === 'dvd' ? 8 : cls === 'cd' ? 6 : top)) * f);
    const pt = top + ph + 2 - padTop;
    return `;--pt0:${top}px;--ph:${ph}px;--pt:${pt}px;--bh:${Math.max(20, inner - pt)}px`;
  }
  const width = () => Math.max(260, (root.clientWidth || 390) - 32);
  const wOf = it => spineSize(it)[0] + GAP;

  function enabled() { return opt.formats ? opt.formats() : FORMATS; }

  // ── the bookcase: one plank per format ──
  // the home plank: what you're reading first, then by title
  const homeRow = f => all.filter(it => it.format === f);
  const homeSort = (a, b) => (!!(b.reading && b.format === 'Books') - !!(a.reading && a.format === 'Books')) || byTitle(a, b);
  function home() {
    const W = width(), fmts = (opt.order ? opt.order() : ORDER).filter(f => enabled().includes(f));
    let html = opt.owner ? '' : `<div class="sv-look"><i></i>A shared shelf · look only</div>`;
    let any = false;
    fmts.forEach(f => {
      const list = homeRow(f).concat(wishOf(f)).sort(homeSort);
      if (!list.length) return;
      any = true;
      const label = spineTitles(list);
      // 2.4.26 the plank fills right across; "N more →" sits on the shelf's edge, by the label
      let used = 0, n = 0;
      for (const it of list) { if (used + cellW(it) > W) break; used += cellW(it); n++; }
      const shown = list.slice(0, n), more = list.slice(n).filter(x => !x.ghost).length;
      const lean = i => i === shown.length - 1 && f !== 'CD' && more && !shown[i].ghost && W - used >= 12;
      html += `<div class="sv-shelf"><div class="sv-row" style="--h:${PLANK[f]}px">${shown.map((it, i) => cell(it, i, lean(i), label)).join('')}</div>
        <div class="sv-plank"><button class="sv-label" data-open="${f}">${f} · ${list.filter(x => !x.ghost).length}</button>${more ? `<button class="sv-more" data-open="${f}">${more} more →</button>` : ''}</div></div><div class="sv-gap"></div>`;
    });
    if (!any) html += `<div class="sv-empty">The shelf is bare.</div>`;
    return html;
  }

  // ── one format's own bookcase, with genres and sorting ──
  function filtered(f) {
    const q = (view.q || '').toLowerCase().trim();
    return all.filter(it => it.format === f
      && (!view.genre || (view.genre === NO_GENRE ? !hasGenre(it) : (it.genre || '') === view.genre))
      && (!view.kind || (view.kind === 'TV' ? it.media_type === 'TV' : it.media_type !== 'TV'))
      && (!q || (it.title || '').toLowerCase().includes(q) || (it.artist_director || '').toLowerCase().includes(q)));
  }
  function sorted(list, bySeries) {
    const s = view.sort || 'title', lead = bySeries ? seriesLead(list) : null;
    const lk = x => lead && inSeries(x) ? lead[x.format + '|' + String(x.series).trim().toLowerCase()] || x : x;
    const by = (a0, b0) => { const a = lk(a0), b = lk(b0); return s === 'by' ? sortKey(a.artist_director || '~').localeCompare(sortKey(b.artist_director || '~')) || byTitle(a, b)
      : s === 'year' ? (a.year || 9999) - (b.year || 9999) || byTitle(a, b)
      : s === 'plays' ? (b.play_count || 0) - (a.play_count || 0) || byTitle(a, b)
      : s === 'genre' ? (!(a.genre || '').trim() - !(b.genre || '').trim()) || sortKey(a.genre || '').localeCompare(sortKey(b.genre || '')) || sortKey(a.artist_director || '~').localeCompare(sortKey(b.artist_director || '~')) || byTitle(a, b)
      : byTitle(a, b); };
    return list.slice().sort(by);
  }
  // 2.4.22 the "No genre" chip: last in the row, a hollow ring for a dot, only on a shelf with something that has no genre.
  const NO_GENRE = '~none', hasGenre = it => !!(it.genre || '').trim();
  const genreName = g => g === NO_GENRE ? 'No genre' : g;
  function noGenreChip(f) {
    const k = all.filter(it => it.format === f && !hasGenre(it)).length;
    return k ? `<button class="sv-chip sv-none${view.genre === NO_GENRE ? ' on' : ''}" data-genre="${NO_GENRE}"><i class="sv-dot"></i>No genre<em>${k}</em></button>` : '';
  }
  function genresOf(f) {
    const g = {};
    all.forEach(it => { if (it.format === f && hasGenre(it)) g[it.genre] = (g[it.genre] || 0) + 1; });
    return Object.entries(g).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }
  function headHTML(f) {
    const total = all.filter(it => it.format === f).length;
    const gs = genresOf(f), hasTV = all.some(it => it.format === f && it.media_type === 'TV');
    const who = VIDEO.has(f) ? 'Director' : f === 'Books' ? 'Author' : 'Artist';
    const crate = f === 'Vinyl';
    const sortSel = `<select class="sv-sort" data-act="sort" aria-label="Sort">
          <option value="title"${(view.sort || 'title') === 'title' ? ' selected' : ''}>Sort: Title</option>
          <option value="by"${view.sort === 'by' ? ' selected' : ''}>Sort: ${who}</option>
          <option value="year"${view.sort === 'year' ? ' selected' : ''}>Sort: Year</option>
          ${crate ? `<option value="genre"${view.sort === 'genre' ? ' selected' : ''}>Sort: Genre</option>` : ''}
          ${opt.owner ? `<option value="plays"${view.sort === 'plays' ? ' selected' : ''}>Sort: Most played</option>` : ''}
        </select>`;
    return `<div class="sv-head${crate ? ' sv-still' : ''}"><div class="sv-t"><button class="sv-back" data-go="home">‹ Shelf</button><h2>${f}</h2>${crate ? sortSel : ''}<button class="sv-srch" data-act="search" aria-label="Search">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></button></div>
      ${view.searching ? `<input class="sv-q" type="search" placeholder="Search ${f}…" value="${esc(view.q || '')}" data-act="q">` : ''}
      ${gs.length ? `<div class="sv-chips"><button class="sv-chip${view.genre ? '' : ' on'}" data-genre="">All<em>${total}</em></button>${gs.map(([g, n]) => `<button class="sv-chip${view.genre === g ? ' on' : ''}" data-genre="${esc(g)}">${genreColor(g) ? `<i class="sv-dot" style="background:${genreColor(g)}"></i>` : ''}${esc(g)}<em>${n}</em></button>`).join('')}${noGenreChip(f)}</div>` : ''}
      ${crate && !hasTV ? '' : `<div class="sv-tools">
        ${hasTV ? `<div class="sv-mini"><button data-kind=""${view.kind ? '' : ' class="on"'}>All</button><button data-kind="Movie"${view.kind === 'Movie' ? ' class="on"' : ''}>Movies</button><button data-kind="TV"${view.kind === 'TV' ? ' class="on"' : ''}>TV</button></div>` : ''}
        ${crate ? '' : `<div class="sv-mini"><button data-arr=""${view.arrange ? '' : ' class="on"'}>A–Z</button><button data-arr="genre"${view.arrange ? ' class="on"' : ''}>By genre</button></div>`}
        ${crate ? '' : sortSel}
      </div>`}
      ${opt.owner ? '' : '<div class="sv-found" style="color:#e0b25a">A shared shelf · look only</div>'}
      ${(view.genre || view.kind || view.q) ? `<div class="sv-found">${filtered(f).length} of ${total}${view.genre === NO_GENRE && opt.owner ? ' · tap a book, then + Add a genre' : ''}</div>` : ''}</div>`;
  }
  function plank(cells, f) { return `<div class="sv-shelf"><div class="sv-row" style="--h:${PLANK[f]}px">${cells}</div><div class="sv-plank"></div></div><div class="sv-gap"></div>`; }
  function bookcase(f) {
    const W = width(), plain = !view.genre && !view.kind && !view.q && view.arrange !== 'genre', bySeries = !view.sort || view.sort === 'title' || view.sort === 'by';
    let list = sorted(filtered(f).concat(plain && bySeries ? wishOf(f) : []), bySeries);
    if (bySeries) list = seriesOrder(list);
    if (view.arrange === 'genre') list = list.filter(x => !x.miss);
    const label = spineTitles(all.filter(it => it.format === f));
    let html = headHTML(f) + '<div style="height:16px"></div>';
    if (!list.length) return html + `<div class="sv-empty">Nothing here${view.q ? ' by that name' : ''}.</div>`;
    let rows = [];
    if (view.arrange === 'genre') {
      const G = {};
      list.forEach(it => (G[it.genre || ''] = G[it.genre || ''] || []).push(it));
      const names = Object.keys(G).sort((a, b) => (a === '') - (b === '') || G[b].length - G[a].length || a.localeCompare(b));
      let row = '', used = 0;
      names.forEach(g => {
        const gc = genreColor(g) || '#efe3c8', head = `<div class="sv-gd" style="--g:${gc};--ink:${inkFor(gc)}"><b>${esc(g || 'No genre')}<i> ${G[g].length}</i></b></div>`;
        const firstW = DIV + (G[g][0] ? wOf(G[g][0]) : 0);
        if (used && used + Math.min(DIV + G[g].reduce((s, it) => s + wOf(it), 0), firstW + 4 * 16) > W) { rows.push(row); row = ''; used = 0; }
        row += head; used += DIV;
        G[g].forEach((it, i) => {
          if (used + wOf(it) > W) { rows.push(row); row = ''; used = 0; }
          row += spine(it, i, false, label); used += wOf(it);
        });
      });
      if (row) rows.push(row);
    } else {
      let row = [], used = 0;
      list.forEach(it => {
        if (used + cellW(it) > W) { rows.push(row); row = []; used = 0; }
        row.push(it); used += cellW(it);
      });
      if (row.length) rows.push(row);
      rows = rows.map((r, k) => r.map((it, i) => cell(it, i, k === rows.length - 1 && i === r.length - 1 && r.length > 1 && f !== 'CD' && !it.ghost && !it.miss, label)).join(''));
    }
    while (rows.length < 3) rows.push('');
    return html + rows.map(r => plank(r, f)).join('');
  }

  // ── the vinyl crate: face out, one at a time ──
  function crate() {
    const list = sorted(filtered('Vinyl'));
    const at = Math.min(view.pos || 0, Math.max(0, list.length - 1));
    view.pos = at;
    const f = list[at];
    const behind = list.slice(at + 1, at + 8);
    const face = it => it.cover_url ? `background-image:url('${esc(it.cover_url)}')` : '';
    const typed = it => it.cover_url ? '' : `<div class="sv-typed">${esc(it.title)}</div>`;
    // Record-store dividers: sorted by genre, a coloured card with a tab stands in front of the first record of each genre.
    const dividers = view.sort === 'genre' && !view.genre;
    const gkey = it => (it.genre || '').trim();
    let grp = 0;
    const groupNo = {}; list.forEach((it, i) => { if (!i || gkey(it) !== gkey(list[i - 1])) grp++; groupNo[i] = grp; });
    const recs = behind.map((it, k) => {
      const d = k + 1, i = at + 1 + k;   // each record further back peeks a little higher, like a real bin
      const rec = `<div class="sv-rec" style="${face(it)};transform:translateY(${-d * 17}px) rotateX(${8 + d * 1.2}deg) scale(${1 - d * 0.012});filter:brightness(${0.9 - k * 0.07});z-index:${100 - d * 2}">${typed(it)}</div>`;
      if (!dividers || gkey(it) === gkey(list[i - 1])) return rec;
      const g = gkey(it), col = genreColor(g) || '#5a5148', dd = d - 0.45, side = ['l', 'm', 'r'][groupNo[i] % 3];
      const div = `<div class="sv-div" style="--g:${col};--ink:${inkFor(col)};transform:translateY(${-dd * 17}px) rotateX(${8 + dd * 1.2}deg) scale(${1 - dd * 0.012});filter:brightness(${0.95 - k * 0.07});z-index:${101 - d * 2}" data-tab="${esc(g || 'No genre')}" data-side="${side}" data-jump="${i}"></div>`;
      return [rec, div];
    }).reverse().flat().join('');
    const total = all.filter(it => it.format === 'Vinyl').length;
    return headHTML('Vinyl') + `<div class="sv-crate-wall"><div class="sv-bin${dividers ? ' dv' : ''}" data-swipe="1">${recs}
      ${f ? `<div class="sv-rec front" data-i="${all.indexOf(f)}" style="${face(f)};transform:rotateX(4deg);z-index:120">${typed(f)}</div>` : ''}
      <div class="sv-crate"><div class="handle"></div><div class="tag">Vinyl · ${view.genre ? esc(genreName(view.genre)) + ' · ' + list.length : dividers && f ? `${genreColor(gkey(f)) ? `<i class="sv-dot" style="background:${genreColor(gkey(f))}"></i>` : ''}${esc(gkey(f) || 'No genre')}` : total}</div>
        ${f ? `<button class="sv-cb l" data-flip="-1"${at ? '' : ' disabled'}>‹ Back</button><span class="sv-cn">${at + 1} of ${list.length}</span><button class="sv-cb r" data-flip="1"${at < list.length - 1 ? '' : ' disabled'}>Flip ›</button>` : ''}</div></div>
      ${f ? `<div class="sv-now"><h3>${esc(f.title)}</h3><p>${esc(f.artist_director || '')}${f.year ? ' · ' + f.year : ''}</p></div>`
      : `<div class="sv-empty" style="margin-top:110px">Nothing here${view.q ? ' by that name' : ''}.</div>`}</div>`;
  }

  // ── pull one out, then flow along the shelf (coverflow) ──
  // The case comes off the shelf as before; its neighbours on that shelf wait either side, turned away.
  // Swipe (or tap a side one, or the arrow keys) to move along; Back on the shelf puts the one in front back in its own place.
  const CLS = { 'Blu-ray': 'bd', DVD: 'dvd', CD: 'cd', Vinyl: 'lp', Books: 'bk' };
  const clsOf = it => it.format === 'VHS' ? (isClam(it) ? 'clam' : 'vhs') : CLS[it.format] || 'bk';
  let flow = null;   // { row: [items in shelf order], at }
  function shelfRow(it) {
    if (it.format === 'Vinyl') return sorted(filtered('Vinyl'));
    if (view.at === 'home') return homeRow(it.format).sort(homeSort);   // the whole shelf, not just the spines that fit
    const seen = new Set(), row = [];
    root.querySelectorAll('[data-i]').forEach(e => { const x = all[+e.dataset.i]; if (x && x.format === it.format && !seen.has(x)) { seen.add(x); row.push(x); } });
    return row.includes(it) ? row : [it];
  }
  const slotOf = it => root && root.querySelector(`[data-i="${all.indexOf(it)}"]`);
  function coverHTML(it, d) {
    const cls = clsOf(it);
    const art = it.cover_url ? `<span class="sv-art"><img alt="" draggable="false" src="${esc(it.cover_url)}" onload="svFit(this)"></span>` : `<div class="sv-typed">${esc(it.title)}</div>`;
    return `<div class="sv-cf${d ? '' : ' sv-front'} sv-f-${cls}" data-d="${d}">${cls === 'clam' ? '<div class="hinge"></div>' : ''}${cls === 'lp' && !d ? '<div class="disc"></div>' : ''}${art}</div>`;
  }
  // Where a cover sits when it is k places from the middle (k can be a fraction while your finger moves it): as in myStereo's Cover Flow.
  function place(node, k, S) {
    const ak = Math.abs(k), sg = Math.sign(k);
    const x = ak < 1 ? k * S * 0.62 : sg * (S * 0.62 + (ak - 1) * S * 0.26);
    const ry = ak < 1 ? -k * 66 : -sg * 66, z = ak < 1 ? -ak * S * 0.5 : -S * 0.5;
    node.style.transform = `translate(-50%,-50%) translateX(${x.toFixed(1)}px) translateZ(${z.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg)`;
    node.style.zIndex = String(100 - Math.round(ak * 10));
    node.style.filter = ak < 0.02 ? '' : `brightness(${Math.max(0.25, ak < 1 ? 1 - ak * 0.5 : 0.5 - (ak - 1) * 0.08).toFixed(2)})`;
  }
  function genresFor(f) {
    const c = {};
    all.forEach(x => { if (x.format === f && x.genre) c[x.genre] = (c[x.genre] || 0) + 1; });
    return Object.keys(c).sort((a, b) => c[b] - c[a] || a.localeCompare(b)).slice(0, 10);
  }
  function infoHTML(it) {
    const clam = isClam(it), f = it.format;
    const gen = opt.owner
      ? `<button class="sv-gen${it.genre ? '' : ' add'}" data-act="genre">${it.genre ? esc(it.genre) : '+ Add a genre'}</button>`
      : (it.genre ? `<span class="sv-gen ro">${esc(it.genre)}</span>` : '');
    const pick = opt.owner && flow.picking ? `<div class="sv-pick">${genresFor(f).map(g => `<button data-g="${esc(g)}"${g === it.genre ? ' class="on"' : ''}>${esc(g)}</button>`).join('')}
        <form class="sv-new" data-act="newg"><input placeholder="New genre" maxlength="40" autocomplete="off"><button>Add</button></form></div>` : '';
    return `<h3>${esc(it.title)}</h3><p>${[esc(it.artist_director || ''), esc(f), it.year || ''].filter(Boolean).join(' · ')}</p>
      <div class="sv-genrow">${gen}</div>${pick}${opt.owner && opt.onReading && f === 'Books' && !flow.picking ? `<button class="sv-read${it.reading ? ' on' : ''}" data-act="reading">${it.reading ? '🔖 Reading now' : '🔖 I’m reading this'}</button>` : ''}
      ${opt.owner && f === 'VHS' && !flow.picking ? `<div class="sv-opts"><button data-case="sleeve"${clam ? '' : ' class="on"'}>Sleeve</button><button data-case="clam"${clam ? ' class="on"' : ''}>Clamshell</button></div><div class="sv-small">Case style (only you see this)</div>` : ''}
      ${flow.row.length > 1 ? `<div class="sv-count"><span>${flow.at + 1} of ${flow.row.length}</span></div>` : ''}
      ${flow.row.length >= SCRUB_MIN ? '<div class="sv-scrubslot"></div>' : ''}
      <div class="sv-acts">${opt.owner && opt.onEdit ? '<button class="sv-edit" data-act="edit">Edit</button>' : ''}<button class="sv-done" data-act="close">Back on the shelf</button></div>`;
  }
  // flow.pos is where the shelf is (a fraction while it moves); flow.at is the one in the middle, whose details show.
  function paintStage() {
    const st = pulled.querySelector('.sv-stage'), n = flow.row.length;
    const c = Math.max(0, Math.min(n - 1, Math.round(flow.pos)));
    const have = {};
    st.querySelectorAll('.sv-cf').forEach(e => { have[e.dataset.k] = e; });
    let S = 0;
    for (let k = c - 6; k <= c + 6; k++) {
      if (k < 0 || k >= n) continue;
      let e = have[k];
      if (!e || e.dataset.cls !== clsOf(flow.row[k])) {
        if (e) e.remove();
        const t = document.createElement('div'); t.innerHTML = coverHTML(flow.row[k], k - c); e = t.firstChild;
        e.dataset.k = k; e.dataset.cls = clsOf(flow.row[k]);
        const img = e.querySelector('img'), x = flow.row[k];
        if (img) img.onerror = () => { const d = document.createElement('div'); d.className = 'sv-typed'; d.textContent = x.title; img.replaceWith(d); };
        st.appendChild(e);
      }
      delete have[k];
      e.classList.toggle('sv-front', k === c);
      if (k === c) S = e.offsetWidth;
    }
    Object.values(have).forEach(e => e.remove());
    S = S || 230;
    st.querySelectorAll('.sv-cf').forEach(e => place(e, +e.dataset.k - flow.pos, S));
    const front = st.querySelector('.sv-front');
    st.style.height = (front ? front.offsetHeight : 300) + 'px';
    if (c !== flow.at || !flow.painted) {
      if (c !== flow.at) {
        flow.at = c; flow.picking = false;
        if (pulledFrom) pulledFrom.style.visibility = '';
        const s = slotOf(flow.row[c]); pulledFrom = s && s.isConnected ? s : null;
        if (pulledFrom) pulledFrom.style.visibility = 'hidden';
      }
      flow.painted = true;
      pulled.querySelector('.sv-info').innerHTML = infoHTML(flow.row[c]);
      seatScrub();
    }
    if (flow.scrub && flow.scrubbing == null) knob(flow.pos);
  }
  function repaintInfo() { if (pulled && flow) { pulled.querySelector('.sv-info').innerHTML = infoHTML(flow.row[flow.at]); seatScrub(); } }
  // 2.4.24 the scrub bar under the title: drag the gold dot (or tap the bar) to jump far along a long shelf; a bubble
  // shows the letter and title as you go and the covers follow. It lives on through each repaint of the details.
  const SCRUB_MIN = 10;
  const initial = it => { const k = sortKey(it.title || ''), L = (k[0] || '').toUpperCase(); return /[A-Z]/.test(L) ? L : '#'; };
  function seatScrub() {
    const slot = pulled && pulled.querySelector('.sv-scrubslot');
    if (!slot) { flow.scrub = null; return; }
    const n = flow.row.length;
    if (!flow.scrub || flow.scrub.row !== flow.row) {
      const b = document.createElement('div'); b.className = 'sv-scrub'; b.setAttribute('aria-hidden', 'true');
      b.innerHTML = '<div class="tr"></div><div class="tk"></div><div class="bub"></div>';
      // Letters along the track, only when the row runs A to Z by title.
      const az = flow.row.every((x, i) => !i || byTitle(flow.row[i - 1], x) <= 0);
      if (az) { let last = -1, seen = ''; flow.row.forEach((x, i) => { const L = initial(x); if (seen.includes(L)) return; seen += L; const f = n > 1 ? i / (n - 1) : 0; if (last >= 0 && f - last < 0.12) return; last = f; const s = document.createElement('span'); s.className = 'lt'; s.textContent = L; s.style.left = (f * 100) + '%'; b.appendChild(s); }); }
      flow.scrub = { el: b, row: flow.row };
    }
    slot.appendChild(flow.scrub.el);
    knob(flow.scrubbing != null ? flow.target : flow.pos);
  }
  function knob(p) {
    if (!flow || !flow.scrub) return;
    const n = flow.row.length, f = n > 1 ? Math.max(0, Math.min(1, p / (n - 1))) : 0, b = flow.scrub.el;
    b.querySelector('.tk').style.left = b.querySelector('.bub').style.left = (f * 100) + '%';
  }
  function scrubAt(x) {
    const r = flow.scrub.rect, n = flow.row.length, i = Math.round(Math.max(0, Math.min(1, (x - r.left) / r.width)) * (n - 1));
    const it = flow.row[i];
    flow.scrub.el.querySelector('.bub').textContent = `${initial(it)} · ${it.title}`;
    flowTo(i); knob(i);
  }
  // Glide toward flow.target, easing in as myStereo's does; no glide with Reduce Motion.
  function glide() {
    if (!flow || flow.raf) return;
    const tick = () => {
      if (!flow || !pulled) return;
      if (!flow.drag) {
        const d = flow.target - flow.pos;
        flow.pos += d * 0.13;   // 2.4.24 a little slower, so the titles can be read going by
        if (Math.abs(d) < 0.002 || calm()) { flow.pos = flow.target; paintStage(); flow.raf = 0; return; }
      }
      paintStage(); flow.raf = requestAnimationFrame(tick);
    };
    flow.raf = requestAnimationFrame(tick);
  }
  function flowTo(i) {
    if (!flow) return;
    flow.target = Math.max(0, Math.min(flow.row.length - 1, Math.round(i)));
    if (calm()) { flow.pos = flow.target; return paintStage(); }
    glide();
  }
  function step(d) { if (flow) flowTo(flow.target + d); }
  // 2.4.24 a calmer swipe: one cover per 55% of a cover's width under the finger (was 30%), and a flick that carries at most six.
  const PER = 0.55, FLICK = 140, FLICK_CAP = 6, FLICK_MIN = 0.35;
  function pull(it, from, at) {
    const keep = at === true;   // repaint in place (case style changed, item edited)
    if (!keep) { close(true); const row = shelfRow(it), i = Math.max(0, row.indexOf(it)); flow = { row, at: i, pos: i, target: i }; }
    if (keep) { pulled.querySelector('.sv-stage').innerHTML = ''; flow.pos = flow.target = flow.at; flow.painted = false; return paintStage(); }
    const el = document.createElement('div');
    el.className = 'sv-pull';
    el.innerHTML = `<div class="sv-stage" data-flow="1"></div><div class="sv-info"></div>`;
    document.body.appendChild(el);
    pulled = el;
    paintStage();
    el.addEventListener('click', e => {
      if (flow.dragged) { flow.dragged = false; return; }   // the end of a swipe is not a tap
      const c = e.target.closest('[data-case]'), cur = flow.row[flow.at];
      if (c) {
        const style = c.dataset.case;
        if ((style === 'clam') === isClam(cur)) return;
        cur.case_style = style;
        if (opt.onCase) opt.onCase(cur, style);
        draw(); rehide(); pull(cur, null, true); return;
      }
      const side = e.target.closest('.sv-cf:not(.sv-front)');
      if (side) return flowTo(+side.dataset.k);
      if (e.target.closest('.sv-cf')) return;
      if (e.target.closest('[data-act=genre]')) { flow.picking = !flow.picking; repaintInfo(); const i = el.querySelector('.sv-new input'); if (i && !genresFor(cur.format).length) i.focus(); return; }
      const g = e.target.closest('[data-g]'); if (g) return setGenre(cur, g.dataset.g);
      if (e.target.closest('[data-act=edit]')) { if (opt.onEdit) opt.onEdit(cur); return; }
      if (e.target.closest('[data-act=reading]')) { cur.reading = !cur.reading; if (opt.onReading) opt.onReading(cur, cur.reading); draw(); rehide(); repaintInfo(); return; }
      if (e.target === el || e.target.closest('[data-act=close]')) close();
    });
    el.addEventListener('submit', e => { e.preventDefault(); const v = (e.target.querySelector('input').value || '').trim(); if (v) setGenre(flow.row[flow.at], v); });
    // Swipe as in myStereo: the covers follow your finger anywhere on the screen (not on a button), and a flick carries on
    // across several before it settles. Up and down still scrolls, for a small phone.
    let d = null;
    el.addEventListener('pointerdown', e => {
      if (!flow || e.button > 0) return;
      if (flow.scrub && e.target.closest('.sv-scrub')) {   // the scrub bar: held on the screen itself, as the details repaint under it
        d = null; flow.scrubbing = e.pointerId; flow.scrub.rect = flow.scrub.el.getBoundingClientRect(); flow.scrub.el.classList.add('on');
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        return scrubAt(e.clientX);
      }
      if (e.target.closest('button,input,form,.sv-pick')) return;
      // 2.4.24 a touch while it glides stops it on the nearest cover
      if (flow.raf && !flow.drag && Math.abs(flow.target - flow.pos) > 0.3) flow.target = Math.round(flow.pos + Math.sign(flow.target - flow.pos) * 0.5);
      d = { id: e.pointerId, x: e.clientX, y: e.clientY, pos: flow.pos, lx: e.clientX, lt: performance.now(), v: 0, on: false };
    });
    el.addEventListener('pointermove', e => {
      if (flow && flow.scrubbing === e.pointerId) return scrubAt(e.clientX);
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.on) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { d = null; return; }   // scrolling, not swiping
        if (Math.abs(dx) < 8) return;
        d.on = true; flow.drag = true; flow.dragged = true;
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        glide();
      }
      const now = performance.now(), dt = Math.max(1, now - d.lt);
      d.v = d.v * 0.5 + ((e.clientX - d.lx) / dt) * 0.5; d.lx = e.clientX; d.lt = now;
      const S = (el.querySelector('.sv-front') || {}).offsetWidth || 230, n = flow.row.length;
      flow.pos = Math.max(-0.45, Math.min(n - 0.55, d.pos - dx / (S * PER)));
      if (calm()) paintStage();
    });
    const end = e => {
      if (flow && flow.scrubbing === e.pointerId) { flow.scrubbing = null; flow.scrub.el.classList.remove('on'); flow.dragged = true; setTimeout(() => { if (flow) flow.dragged = false; }, 400); return; }
      if (!d || e.pointerId !== d.id) return;
      const was = d; d = null;
      if (!was.on) return;
      if (performance.now() - was.lt > 90) was.v = 0;   // the finger stopped before it lifted: no flick
      flow.drag = false;
      const S = (el.querySelector('.sv-front') || {}).offsetWidth || 230;
      // 2.4.24 calmer: a gentle flick moves one, a hard one six at most; a slow lift is no flick
      let go = -(was.v * FLICK) / (S * PER);
      go = Math.abs(was.v) < FLICK_MIN ? 0 : Math.sign(go) * Math.min(FLICK_CAP, Math.max(1, Math.abs(go)));
      flowTo(flow.pos + go);
      if (e.type === 'pointercancel') flow.dragged = false;
      else setTimeout(() => { if (flow) flow.dragged = false; }, 400);   // no click came (finger lifted off a cover)
    };
    el.addEventListener('pointerup', end);
    // A trackpad's sideways scroll moves along too.
    let wacc = 0;
    el.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); wacc += e.deltaX;
      while (wacc > 40) { wacc -= 40; step(1); } while (wacc < -40) { wacc += 40; step(-1); }
    }, { passive: false });
    el.addEventListener('pointercancel', end);
    pulledFrom = from && from.isConnected ? from : null;
    lift(el, pulledFrom, false);
    const done = el.querySelector('.sv-done'); if (done) done.focus({ preventScroll: true });
  }
  function setGenre(it, g) {
    it.genre = g; flow.picking = false;
    if (opt.onGenre) opt.onGenre(it, g);
    draw(); rehide();
    repaintInfo();
  }
  let pulled = null, pulledFrom = null;
  // After an edit the list is new objects: find ours again by id and repaint where we are.
  function repull() {
    if (!pulled || !flow) return;
    const same = (a, b) => a === b || (!!a.id && a.id === b.id);   // a shared shelf's items have no id
    const cur = flow.row[flow.at];
    if (!all.some(y => same(y, cur))) return close(true);   // it was deleted
    flow.row = flow.row.map(x => all.find(y => same(y, x))).filter(Boolean);
    flow.at = Math.max(0, flow.row.findIndex(x => same(x, cur)));
    rehide();
    pull(flow.row[flow.at], null, true);
  }
  // The shelf was drawn again underneath: keep the gap where the pulled-out case lives.
  function rehide() { if (!flow) return; const s = slotOf(flow.row[flow.at]); pulledFrom = s || null; if (s) s.style.visibility = 'hidden'; }
  function close(now) {
    const el = pulled; let from = pulledFrom; pulled = pulledFrom = null;
    if (!el) return;
    if (flow && !now && view.at === 'Vinyl' && flow.row[flow.at].format === 'Vinyl' && view.pos !== flow.at) { view.pos = flow.at; draw(); from = null; }
    if (flow) { const s = slotOf(flow.row[flow.at]); if (s) { if (from && from !== s) from.style.visibility = ''; from = s; } }
    flow = null;
    const end = () => { el.remove(); if (from) from.style.visibility = ''; };
    if (now || !from || !from.isConnected) return end();
    lift(el, from, true, end);
  }
  // Taking a case off the shelf: it slides up out of its place, turns from its spine to its front and comes forward;
  // putting it back runs the same the other way. Skipped when the phone asks for less motion.
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  function lift(el, from, back, then) {
    const front = el.querySelector('.sv-front'), info = el.querySelector('.sv-info');
    const finish = () => { if (then) then(); };
    if (!from || !front || !front.animate || calm()) return finish();
    const a = from.getBoundingClientRect(), b = front.getBoundingClientRect();
    if (!a.width || !b.width) return finish();
    const fly = front.cloneNode(true);
    fly.classList.remove('sv-cf'); fly.style.transform = ''; fly.style.filter = ''; fly.style.transition = 'none';
    Object.assign(fly.style, { position: 'fixed', left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px', margin: '0', zIndex: '2001', pointerEvents: 'none' });
    document.body.appendChild(fly);
    front.style.visibility = 'hidden'; from.style.visibility = 'hidden';
    const k = a.height / b.height, dx = (a.left + a.width / 2) - (b.left + b.width / 2), dy = (a.top + a.height / 2) - (b.top + b.height / 2);
    const up = Math.min(34, a.height * 0.2);
    const frames = [
      { transform: `translate(${dx}px,${dy}px) perspective(800px) rotateY(-86deg) scale(${k})`, offset: 0 },
      { transform: `translate(${dx}px,${dy - up}px) perspective(800px) rotateY(-80deg) scale(${k * 1.04})`, offset: 0.28 },
      { transform: 'translate(0px,0px) perspective(800px) rotateY(0deg) scale(1)', offset: 1 }
    ];
    const t = back ? 480 : 680;
    const anim = fly.animate(back ? frames.slice().reverse().map((f, i, l) => ({ ...f, offset: 1 - frames[l.length - 1 - i].offset })) : frames,
      { duration: t, easing: back ? 'cubic-bezier(.5,0,.75,.4)' : 'cubic-bezier(.25,.75,.2,1)', fill: 'forwards' });
    const dim = [{ backgroundColor: 'rgba(10,8,6,0)' }, { backgroundColor: 'rgba(10,8,6,.78)' }];
    el.animate(back ? dim.slice().reverse() : dim, { duration: back ? t : 420, fill: 'forwards' });
    if (info) info.animate(back ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
      back ? { duration: 160, fill: 'forwards' } : { duration: 280, delay: t - 220, fill: 'backwards' });
    anim.onfinish = () => { fly.remove(); if (!back) front.style.visibility = ''; finish(); };
  }

  // The dividers' tabs sit on a flat layer over the records (a tilted tab would slip behind the records further back).
  function placeTabs() {
    const bin = root.querySelector('.sv-bin.dv'); if (!bin) return;
    const b = bin.getBoundingClientRect();
    const layer = document.createElement('div'); layer.className = 'sv-tabs';
    bin.querySelectorAll('.sv-div').forEach(dv => {
      const r = dv.getBoundingClientRect(), t = document.createElement('button');
      t.className = 'sv-tab ' + dv.dataset.side; t.dataset.jump = dv.dataset.jump; t.textContent = dv.dataset.tab;
      t.style.cssText = dv.getAttribute('style').match(/--g:[^;]+;--ink:[^;]+/)[0] + `;top:${(r.top - b.top - 23).toFixed(1)}px;filter:${dv.style.filter}`;
      t.style.left = dv.dataset.side === 'l' ? (r.left - b.left + 12) + 'px' : dv.dataset.side === 'm' ? (r.left - b.left + r.width / 2) + 'px' : '';
      if (dv.dataset.side === 'r') t.style.right = (b.right - r.right + 12) + 'px';
      layer.appendChild(t);
    });
    bin.appendChild(layer);
  }
  // 2.4.25 the lamp: morning 6–11, day 11–5, evening 5–8, night 8–6, by the phone's clock
  function lampTime(d = new Date()) { const h = d.getHours(); return h >= 20 || h < 6 ? 'night' : h < 11 ? 'morning' : h >= 17 ? 'evening' : 'day'; }
  let lampT = 0;
  function lampTick() { clearTimeout(lampT); lampT = setTimeout(() => { const s = root && root.querySelector('.sv'); if (s && !s.classList.contains('lt-' + lampTime())) s.className = 'sv lt-' + lampTime(); lampTick(); }, 60000); }
  // 2.4.25 tapping a Wish List outline: Find It (a web search) or I Got It (add it, as the Wish List's Found It does)
  function wishSheet(w) {
    closeWish();
    const el = document.createElement('div'); el.className = 'sv-wsheet'; el.setAttribute('role', 'dialog');
    el.innerHTML = `<button class="x" data-w="x" aria-label="Close">×</button><h3>${esc(w.title)}</h3><p>On your Wish List · its space is kept on the shelf</p><div class="row"><button data-w="find">Find It</button><button class="go" data-w="got">I Got It</button></div>`;
    el.addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (!b) return; closeWish(); if (b.dataset.w === 'find' && opt.onWishFind) opt.onWishFind(w); if (b.dataset.w === 'got' && opt.onWishGot) opt.onWishGot(w); });
    document.body.appendChild(el);
  }
  function closeWish() { document.querySelectorAll('.sv-wsheet').forEach(e => e.remove()); }
  function draw() {
    if (!root) return;
    const keepQ = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.act === 'q';
    const oldChips = root.querySelector('.sv-chips'), chipsX = oldChips ? oldChips.scrollLeft : 0;   // 2.4.22 the genre row stays where it was scrolled
    if (view.genre === NO_GENRE && !all.some(it => it.format === view.at && !hasGenre(it))) view.genre = '';   // the last one got a genre: back to All
    root.innerHTML = `<div class="sv lt-${lampTime()}">${view.at === 'home' ? home() : view.at === 'Vinyl' ? crate() : bookcase(view.at)}</div>`;
    placeTabs();
    const chips = root.querySelector('.sv-chips');
    if (chips && chipsX) { chips.scrollLeft = chipsX; const on = chips.querySelector('.sv-chip.on'); if (on && (on.offsetLeft < chips.scrollLeft || on.offsetLeft + on.offsetWidth > chips.scrollLeft + chips.clientWidth)) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    if (keepQ) { const q = root.querySelector('.sv-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
  }
  function go(at) {
    view = { at, sort: view.sort };
    if (at === 'home') view.sort = undefined;
    if (at === 'Vinyl' && !view.sort) view.sort = 'genre';   // the crate opens in record-store order, with dividers
    if (at !== 'Vinyl' && view.sort === 'genre') view.sort = undefined;
    draw();
    window.scrollTo(0, Math.max(0, root.getBoundingClientRect().top + window.scrollY - 60));
  }

  function wire() {
    root.addEventListener('click', e => {
      const t = e.target.closest('button,[data-i]');
      if (!t || !root.contains(t)) return;
      if (t.dataset.wish !== undefined) { const w = wishList().find(x => String(x.id) === t.dataset.wish); if (w) wishSheet(w); return; }
      closeWish();
      if (t.dataset.open) return go(t.dataset.open);
      if (t.dataset.go) return go(t.dataset.go);
      if (t.dataset.act === 'search') { view.searching = !view.searching; if (!view.searching) view.q = ''; draw(); const q = root.querySelector('.sv-q'); if (q) q.focus(); return; }
      if (t.dataset.genre !== undefined) { view.genre = t.dataset.genre; view.pos = 0; return draw(); }
      if (t.dataset.kind !== undefined) { view.kind = t.dataset.kind; view.pos = 0; return draw(); }
      if (t.dataset.arr !== undefined) { view.arrange = t.dataset.arr; return draw(); }
      if (t.dataset.jump !== undefined) { view.pos = +t.dataset.jump; return draw(); }
      if (t.dataset.flip) { view.pos = (view.pos || 0) + (+t.dataset.flip); return draw(); }
      if (t.dataset.i !== undefined) { const it = all[+t.dataset.i]; if (!it) return; if (view.at === 'home' && it.format === 'Vinyl') return go('Vinyl'); return pull(it, t); }
    });
    root.addEventListener('input', e => { if (e.target.dataset.act === 'q') { view.q = e.target.value; view.pos = 0; draw(); } });
    root.addEventListener('change', e => { if (e.target.dataset.act === 'sort') { view.sort = e.target.value; view.pos = 0; draw(); } });
    let x0 = null;
    // Flip through the crate like the real thing (2.4.13): swipe down on the records tips the front one toward you (the next),
    // swipe up stands it back (the one before). The records don't scroll the page; the rest of the crate does.
    root.addEventListener('touchstart', e => { if (e.target.closest('[data-swipe]')) x0 = e.touches[0].clientY; }, { passive: true });
    root.addEventListener('touchend', e => {
      if (x0 == null) return;
      const dy = e.changedTouches[0].clientY - x0; x0 = null;
      if (Math.abs(dy) < 30) return;
      const n = filtered('Vinyl').length;
      view.pos = Math.max(0, Math.min(n - 1, (view.pos || 0) + (dy > 0 ? 1 : -1)));
      draw();
    });
    document.addEventListener('keydown', e => { if (!pulled || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    let rw = 0;
    window.addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(() => { if (root && root.isConnected) draw(); }, 150); });
  }

  window.ShelfView = {
    show(el, items, options) {
      if (!document.getElementById('sv-style')) { const s = document.createElement('style'); s.id = 'sv-style'; s.textContent = css; document.head.appendChild(s); }
      opt = options || {};
      all = (items || []).slice();
      if (root !== el) { root = el; wire(); view = { at: 'home' }; }
      draw(); repull(); lampTick();
      all.forEach(it => { if (it.cover_url && !colors[it.cover_url]) learnColor(it.cover_url); });
    },
    refresh(items) { if (!root || !root.isConnected) return; all = (items || []).slice(); draw(); repull(); },
    at() { return view.at; },
    home() { if (root) go('home'); },
    close(now) { closeWish(); clearTimeout(lampT); close(now); }
  };
})();
