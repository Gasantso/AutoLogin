const bearDrawing = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 -9 240 176\" aria-hidden=\"true\">\n <path fill=\"#cfe6ff\" d=\"M23 107Q12 48 73 29T174 26Q230 34 221 95Q217 131 173 133H64Q29 132 23 107\"/>\n <g class=\"body\" fill=\"#df985b\" stroke=\"#492f29\" stroke-width=\"3.5\" stroke-linejoin=\"round\">\n  <circle cx=\"73\" cy=\"42\" r=\"20\"/><circle cx=\"167\" cy=\"42\" r=\"20\"/>\n  <g fill=\"#f8c695\" stroke=\"none\"><circle cx=\"73\" cy=\"42\" r=\"11\"/><circle cx=\"167\" cy=\"42\" r=\"11\"/></g>\n  <path d=\"M79 139Q80 104 120 104T161 139Z\"/>\n  <path d=\"M55 84C55 48 81 24 120 24S185 48 185 84C185 114 157 127 120 127S55 114 55 84Z\"/>\n  <g fill=\"#f98970\" stroke=\"none\"><ellipse cx=\"79\" cy=\"92\" rx=\"10\" ry=\"5\"/><ellipse cx=\"161\" cy=\"92\" rx=\"10\" ry=\"5\"/></g>\n  <ellipse cx=\"120\" cy=\"96\" rx=\"25\" ry=\"20\" stroke=\"none\" fill=\"#ffdfb8\"/>\n  <path fill=\"#492f29\" d=\"M113 89Q120 85 127 89Q127 94 120 96Q113 94 113 89\"/>\n  <path class=\"smile\" fill=\"none\" stroke-linecap=\"round\" stroke-width=\"2.6\" d=\"M120 96V99Q114 106 109 100M120 99Q126 106 131 100\"/>\n  <g class=\"eyes\" fill=\"#362824\" stroke=\"none\"><ellipse cx=\"91\" cy=\"76\" rx=\"5\" ry=\"7\"/><ellipse cx=\"149\" cy=\"76\" rx=\"5\" ry=\"7\"/><g fill=\"white\"><circle cx=\"92\" cy=\"74\" r=\"1.6\"/><circle cx=\"150\" cy=\"74\" r=\"1.6\"/></g></g>\n  <path class=\"closed\" d=\"M83 75q8 9 16 0M141 75q8 9 16 0\" stroke-linecap=\"round\" fill=\"none\"/>\n  \n  <g class=\"happy\" fill=\"none\" stroke-linecap=\"round\">\n   <path d=\"M82 78q9-13 18 0m40 0q9-13 18 0\"/>\n   <path fill=\"#a74549\" d=\"M109 99h22q-11 23-22 0Z\"/>\n  </g>\n  <g class=\"sad\" stroke-width=\"3\" stroke-linecap=\"round\" fill=\"none\">\n   <path d=\"M81 66q10 0 15-6m48 0q5 6 15 6M112 106q8-8 16 0\"/>\n   <path class=\"tear\" fill=\"#479df6\" stroke=\"#2164bb\" stroke-width=\"1.4\" d=\"M155 83q-9 13 0 13t0-13\"/>\n  </g>\n  <g class=\"paws\">\n   <g id=\"paw\"><rect x=\"57\" y=\"111\" width=\"44\" height=\"34\" rx=\"17\"/><path d=\"M69 116v5m9-7v5m9-4v5\" fill=\"none\" stroke-linecap=\"round\" stroke-width=\"2.3\"/></g>\n   <g class=\"right\"><rect x=\"139\" y=\"111\" width=\"44\" height=\"34\" rx=\"17\"/><path d=\"M151 116v5m9-7v5m9-4v5\" fill=\"none\" stroke-linecap=\"round\" stroke-width=\"2.3\"/></g>\n  </g>\n </g>\n <g fill=\"#ffca57\" stroke=\"#705027\" stroke-width=\"1.6\"><path d=\"M36 46l3 9 9 3-9 3-3 9-3-9-9-3 9-3z\"/><path d=\"M204 17l3 8 8 3-8 3-3 8-3-8-8-3 8-3z\"/></g>\n\n <g class=\"guide\">\n  <path fill=\"#df985b\" stroke=\"#492f29\" stroke-width=\"3.5\" d=\"M109 145q-11 1-13-11-2-15 14-18 17-3 27 6 11 11 0 20-4 3-10 3v9q-1 14-16 5z\"/>\n  <path d=\"M122 134v7m9-8v5\" stroke=\"#492f29\" stroke-width=\"2.6\" stroke-linecap=\"round\"/>\n </g>\n <g class=\"party\" stroke-width=\"6\" stroke-linecap=\"round\"><path stroke=\"#2579f2\" d=\"M28 89l-9 5m149-75 5-10M68 12l7 6m132 67 11 7\"/><path stroke=\"#f47b76\" d=\"M22 27l12 8m172 17 11-6M108 4l-3 8\"/></g>\n</svg>";
function drawBear(mount, mood) {
  const root=mount.shadowRoot || mount.attachShadow({mode:"open"});
  const style=document.createElement("style");
  style.textContent=`
    svg{display:block;width:100%;overflow:visible}
    .closed,.guide,.happy,.sad,.party{display:none}
    .eyes{transform-origin:120px 76px;animation:blink 5s infinite}
    @keyframes blink{0%,45%,49%,100%{transform:scaleY(1)}47%{transform:scaleY(.06)}}
    .cover .closed,.point .guide,.joy .party,.joy .happy,.oops .sad{display:inline}
    .cover .eyes,.point .right,.joy .eyes,.joy .smile,.oops .smile{display:none}
    .cover .paws{transform:translateY(-38px);animation:hide .4s ease-out}
    @keyframes hide{from{transform:translateY(0)}}
    .point .guide{animation:point 1.25s ease-in-out infinite}
    @keyframes point{0%,100%{transform:translateY(-5px)}50%{transform:translateY(4px)}}
    .joy .body{animation:jump .65s ease-in-out 4;transform-origin:120px 145px}
    @keyframes jump{0%,100%{transform:scale(1.03,.97)}50%{transform:translateY(-14px) rotate(-4deg)}}
    .joy #paw{transform:translate(-33px,-44px)}
    .joy .right{transform:translate(33px,-44px)}
    .party{animation:pop .65s ease-out 4;transform-origin:center}
    @keyframes pop{from{opacity:0;transform:scale(.82)}60%{opacity:1}to{transform:scale(1.08)}}
    .oops .body{animation:sigh 1.9s ease-in-out infinite;transform-origin:120px 140px}
    @keyframes sigh{50%{transform:translateY(5px) rotate(3deg)}}
    .tear{animation:drop 1.8s ease-in infinite}
    @keyframes drop{0%{opacity:0}35%{opacity:1}100%{opacity:0;transform:translateY(18px)}}
    @media(prefers-reduced-motion:reduce){*{animation:none!important}}
  `;
  const drawing=new DOMParser().parseFromString(bearDrawing,"image/svg+xml").documentElement;
  drawing.setAttribute("class",mood);
  root.replaceChildren(style,document.importNode(drawing,true));
}

let currentBear;
function showBearResult(mood,container=document.documentElement) {
  currentBear?.remove();
  const overlay=document.createElement("div");
  overlay.style.cssText="all:initial!important;position:fixed!important;right:14px!important;bottom:16px!important;z-index:2147483647!important;pointer-events:none!important;";
  const root=overlay.attachShadow({mode:"closed"});
  const card=document.createElement("div"), bubble=document.createElement("div");
  card.style.cssText="width:146px;margin:9px auto 0";
  bubble.setAttribute("role","status");
  bubble.style.cssText="background:#1559cb;color:white;padding:11px 16px;border-radius:18px 18px 18px 4px;font:600 15px/1.4 Segoe UI,sans-serif;max-width:242px;text-align:center;box-shadow:0 5px 20px #14366930";
  bubble.textContent=mood==="joy"?"Login realizado!":"OPS! Algo de errado aconteceu.";
    const tip=document.createElement("div");
  tip.style.cssText="width:12px;height:12px;margin:-6px auto 0;transform:rotate(45deg);background:#1559cb";
  root.append(bubble,tip,card);
  drawBear(card,mood);
  currentBear=overlay;
  container.append(overlay);
  setTimeout(()=>overlay.remove(),mood==="joy"?3500:5000);
}


