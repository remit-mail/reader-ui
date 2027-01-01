import{r as oe,j as o}from"./iframe-wrmODriB.js";import{s as je,i as ge}from"./use-swipe-navigation-BIMpsWbT.js";import"./preload-helper-PPVm8Dsz.js";const ze=()=>`
/* Zero the UA default body margin and clamp the document to the iframe width so
   wide author markup can't push the body (and the page) past the viewport. */
html, body {
  margin: 0;
  padding: 0;
  max-width: 100%;
}
body {
  overflow-wrap: anywhere;
  word-break: break-word;
}
/* Media never wider than the frame; keep aspect ratio when width is capped. */
img, video, iframe, svg, canvas {
  max-width: 100% !important;
  height: auto;
}
/* Fixed-width author tables (\`<table width="600">\`) collapse to fit. */
table {
  max-width: 100% !important;
  table-layout: auto;
}
/* Cells carry the fixed widths in real newsletters (\`<td width="600">\`);
   cap them too or the table can't actually shrink. */
td, th {
  max-width: 100% !important;
}
/* \`max-width\` alone can't beat an inline \`min-width\`; zeroing the min lets
   flex / grid / table children actually collapse to the clamped width. */
* {
  min-width: 0;
}
/* An author \`nowrap\` assumes a viewport as wide as the line. The frame is the
   pane's width whatever the mail is, so a pinned paragraph turns reading one
   sentence into a sideways drag — and inside an author \`overflow:hidden\` it is
   cut mid-character with nothing left to scroll at all. Flowing text wraps. The
   \`i\` flag is load-bearing: Outlook and older generators emit \`WHITE-SPACE:
   NOWRAP\`, and an attribute value match is case-sensitive without it. */
[nowrap]:not(pre, code, pre *, code *),
[style*="nowrap" i]:not(pre, code, pre *, code *) {
  white-space: normal !important;
}
/* Long unbroken strings (URLs, tokens) wrap instead of forcing a wide line. */
pre, code {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: break-word;
}
/* Preformatted text keeps its spacing even where a nowrap is declared — on the
   block or on a span inside it. \`normal\` would collapse the runs of spaces that
   are the entire content of a \`pre\`, and the un-important rule above cannot
   defend an inline style, so this wraps to \`pre-wrap\` instead of unwrapping. */
:is(pre, code, pre *, code *):is([nowrap], [style*="nowrap" i]) {
  white-space: pre-wrap !important;
}
`,Ue='"Inter Variable", "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',ie={light:{foreground:"#171a20",background:"#f5f6f8",link:"#3451b2"},dark:{foreground:"#e7eaf0",background:"#111318",link:"#93aaff"}},Ke={background:!1,spacing:!1},Ve="16px",Ye=()=>`html{padding:0}body{padding:${Ve};box-sizing:border-box}`,Xe=()=>"html{overflow:hidden}body{overflow-x:auto}",Ze=/prefers-color-scheme\s*:\s*dark|color-scheme\s*:\s*[^;}"']*\bdark\b/i,Je='<meta name="viewport" content="width=device-width, initial-scale=1">',Qe=e=>{const a=e?ie.dark:ie.light;return`
/* Plain-email base: UI font-stack + theme-aware colors (#424) */
html, body {
  font-family: ${Ue};
  font-size: 14px;
  line-height: 1.6;
  color: ${a.foreground};
  background-color: ${a.background};
  margin: 0;
  padding: 0;
}
/* Strip author unreadable text colors and element backgrounds, scoped to body
   descendants so the themed html/body surface above survives this reset. */
body * {
  color: inherit !important;
  background-color: transparent !important;
}
a, a:visited {
  color: ${a.link} !important;
  text-decoration: underline;
}
`},ye="invert(0.92) hue-rotate(180deg)",Ae=`img,picture,video,svg,canvas,[style*='background-image'],[background]{filter:${ye}}`,ea=(e,a,t)=>{const r=e?ie.dark.background:ie.light.background;return t?e?a?`html,body{margin:0;background-color:${r};color-scheme:dark light}`:`html{margin:0;background-color:#ffffff;filter:${ye}}body{margin:0}${Ae}`:"html,body{margin:0;background-color:#ffffff;color-scheme:light}":e?a?`html,body{margin:0;background-color:${r};color-scheme:dark light}`:`html{margin:0;background-color:${r}}body{margin:0;filter:${ye}}${Ae}`:`html,body{margin:0;background-color:${r};color-scheme:light}`},aa=(e,a,t,r=Ke)=>{const c=a==="plain"?Qe(t):ea(t,Ze.test(e),r.background),p=r.spacing?"":Ye();return`${Je}<style>${c}</style>${e}<style>${Xe()}${p}</style>`},De=5e4,ta="allow-same-origin allow-popups allow-popups-to-escape-sandbox",Ne=(e,a,t)=>Math.min(Math.ceil(Math.max(e,a)),t),te=.5,Ie=(e,a)=>a>0&&e>a+1?Math.max(a/e,te):1,ra=["box-sizing","width","max-width","transform","transform-origin","margin-bottom","overflow-x"],na=e=>{for(const f of ra)e.style.removeProperty(f);const a=e.clientWidth,t=e.scrollWidth;if(Ie(t,a)===1)return 1;const r=(f,k)=>e.style.setProperty(f,k,"important");r("box-sizing","border-box"),r("max-width","none"),r("width",`${t}px`);const c=Math.max(t,e.scrollWidth),p=Ie(c,a);return p>te?r("overflow-x","visible"):r("width",`${a/te}px`),r("transform-origin","0 0"),r("transform",`scale(${p})`),r("margin-bottom",`${-e.offsetHeight*(1-p)}px`),p},sa=new Set(["Enter","Escape","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Home","End"]),oa=e=>e===" "?!1:e.length===1?!0:sa.has(e),we=e=>{if(e.metaKey||e.ctrlKey||e.altKey||!oa(e.key))return;const a=e.currentTarget??e.target,t=a?.defaultView?.parent;!t||t===a?.defaultView||t.dispatchEvent(new KeyboardEvent("keydown",{key:e.key,code:e.code,shiftKey:e.shiftKey,bubbles:!0,cancelable:!0}))},ia=["pointerdown","pointermove","pointerup","pointercancel"],la=10,da=(e,a)=>{const{body:t}=a;let r={x:0,y:0,scrolled:0},c;const p=(n,m=n.type)=>{const{left:u,top:x}=e.getBoundingClientRect();e.dispatchEvent(new PointerEvent(m,{bubbles:!0,pointerId:n.pointerId,pointerType:n.pointerType,isPrimary:n.isPrimary,buttons:n.buttons,clientX:n.clientX+u,clientY:n.clientY+x}))},f=(n,m)=>a.getSelection()?.isCollapsed===!1?"mail":Math.abs(n)<la||Math.abs(n)<Math.abs(m)?void 0:(n>0?t.scrollLeft:t.scrollWidth-t.clientWidth-t.scrollLeft)>1?"mail":"pane",k=n=>{if(n.pointerType!=="touch"||ge())return;if(!n.isPrimary)return p(n);n.type==="pointerdown"&&(r={x:n.clientX,y:n.clientY,scrolled:t.scrollLeft},c=void 0);const m=n.clientX-r.x;if(c||(c=f(m,n.clientY-r.y),c==="mail"&&p(n,"pointercancel")),c!=="mail")return p(n);const u=t.getBoundingClientRect().width/t.offsetWidth;t.scrollLeft=r.scrolled-m/u};for(const n of ia)a.addEventListener(n,k);a.addEventListener("touchmove",n=>{c&&!ge()&&n.cancelable&&n.preventDefault()},{passive:!1})},le=({html:e,variant:a="framed",isDark:t=!1,declares:r,className:c})=>{const p=oe.useRef(null),[f,k]=oe.useState(0),n=oe.useMemo(()=>aa(e,a,t,r),[e,a,t,r]);return oe.useEffect(()=>{const m=p.current;if(!m)return;const u=()=>{const i=m.contentDocument;if(!i?.body)return;fe();const se=i.documentElement,Te=na(i.body)<1?Ne(i.body.getBoundingClientRect().height,0,De):Ne(i.body.scrollHeight,se?.scrollHeight??0,De);k(Se=>Se===Te?Se:Te)};let x=0;const qe=()=>{cancelAnimationFrame(x),x=requestAnimationFrame(u)},fe=()=>{const i=m.contentDocument;if(!i?.body)return;const se=ge()?"auto":"pan-y pinch-zoom";i.documentElement.style.touchAction=se,i.body.style.touchAction=se};let y,E;const Ge=je(fe),xe=()=>{u(),y?.disconnect(),y=void 0,E?.removeEventListener("keydown",we),E?.removeEventListener("load",u,!0),E=void 0;const i=m.contentDocument;i?.body&&(fe(),da(m,i),y=new ResizeObserver(qe),y.observe(i.body),i.documentElement&&y.observe(i.documentElement),i.addEventListener("load",u,!0),i.fonts?.ready.then(u),i.addEventListener("keydown",we),E=i)};return m.addEventListener("load",xe),()=>{m.removeEventListener("load",xe),E?.removeEventListener("keydown",we),E?.removeEventListener("load",u,!0),y?.disconnect(),Ge(),cancelAnimationFrame(x)}},[]),o.jsx("iframe",{ref:p,title:"Email content",sandbox:ta,srcDoc:n,className:c,style:{width:"100%",border:"none",display:"block",height:f===0?"1px":`${f}px`,colorScheme:"normal"}})};le.__docgenInfo={description:`Render untrusted (sanitized) email HTML in a sandboxed iframe that is exactly
as wide as the pane holding it and isolates the email's CSS from the app
chrome.

Presentational: HTML + treatment + theme come in via props; the component owns
the srcDoc assembly and the height. The width is the app's layout and nothing
else — the frame is never widened to fit the mail, so no measurement of the
email can move a box the reader can see. Content that genuinely cannot wrap (a
fixed-width table, an oversized image, a \`pre\` the author pinned) is laid out
at its own width and scaled down inside the document to fit the frame; the
pane and the page never learn about it.

Height is the one axis the frame reads off its content: a seamless inline
frame has to grow to the mail it shows or it would scroll internally against
the page's own scrollbar.`,methods:[],displayName:"IsolatedEmailFrame",props:{html:{required:!0,tsType:{name:"string"},description:`Sanitized email HTML. Must already be DOMPurify'd and carry the
sanitizer's layout-clamp \`<style>\` block; this component only adds the
colour / font / dark-mode canvas and isolates the result in a sandboxed
iframe. Never pass raw, untrusted HTML here.`},variant:{required:!1,tsType:{name:"union",raw:'"plain" | "framed"',elements:[{name:"literal",value:'"plain"'},{name:"literal",value:'"framed"'}]},description:`Render treatment:

- \`"plain"\` — weakly-marked / personal mail. UI sans-serif + theme-aware
  colours are injected so black-text-on-dark is readable.
- \`"framed"\` — designed mail (newsletter / marketing / author background).
  The author's colours are preserved; in dark mode the email is darkened
  via a smart-invert unless it opts into its own dark design.`,defaultValue:{value:'"framed"',computed:!1}},isDark:{required:!1,tsType:{name:"boolean"},description:`Whether the app is in dark mode. The plain branch picks theme-aware
colours; the framed branch decides whether to render as-authored on white
or apply the smart-invert.`,defaultValue:{value:"false",computed:!1}},declares:{required:!1,tsType:{name:"AuthorDeclarations"},description:`What the mail declares about its own presentation, from the sanitizer. A
declared background renders as authored; where the mail declares none the
frame's ground is the reading pane's own colour. A mail that declares no
padding or margin is given breathing room inside that ground.`},className:{required:!1,tsType:{name:"string"},description:""}}};const{expect:s,waitFor:g}=__STORYBOOK_MODULE_TEST__,h=`<style>${ze()}</style>`,Ee=`data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="200" viewBox="0 0 600 200">
        <rect width="600" height="200" fill="#1d1d2b"/>
        <circle cx="300" cy="100" r="60" fill="#e23a78"/>
    </svg>`)}`,Be=`${h}
<table width="600" cellpadding="0" cellspacing="0" style="margin:0 auto;border-collapse:collapse;">
    <tr>
        <td width="600" style="width:600px;min-width:600px;background:#83cd29;padding:24px;font-family:Helvetica,Arial,sans-serif;color:#ffffff;">
            <h1 style="margin:0;font-size:26px;">Node Weekly</h1>
            <p style="margin:4px 0 0;font-size:14px;">Issue 540 — June 18, 2026</p>
        </td>
    </tr>
    <tr>
        <td width="600" style="width:600px;padding:24px;font-family:Georgia,serif;color:#1a1a1a;">
            <h2 style="font-size:18px;color:#111;">Node.js 24 hits LTS</h2>
            <p>The release line is now Active LTS. The permission model graduated
            from experimental, and the built-in test runner picked up snapshot
            testing — all without a single dependency.</p>
            <p>https://nodejs.example/blog/release/v24.0.0-this-is-a-deliberately-very-long-unbroken-url-to-prove-wrapping</p>
            <p><a href="https://example.com/issue/540" style="color:#43853d;">Read the full issue &rarr;</a></p>
        </td>
    </tr>
</table>
`,We=`${h}
<div style="font-family: Helvetica, Arial, sans-serif; color: #1a1a1a; width: 600px; max-width: 600px;">
    <img src="${Ee}" alt="Hero" width="600" style="display:block;width:100%;height:auto;" />
    <div style="padding: 20px;">
        <h1 style="font-size: 22px; margin: 0 0 8px;">Bespaar op je energierekening</h1>
        <p style="margin: 0 0 16px; line-height: 1.5;">Vergelijk vandaag nog alle
        energieleveranciers en stap eenvoudig over. Onze klanten besparen gemiddeld
        honderden euro's per jaar.</p>
        <a href="https://example.com" style="display:inline-block;background:#e23a78;color:#fff;text-decoration:none;padding:12px 28px;border-radius:6px;font-weight:bold;">Vergelijk nu</a>
    </div>
</div>
`,de=`${h}
<div style="font-family: Georgia, serif; max-width: 640px; margin: 0 auto; padding: 24px; color: #1a1a1a;">
    <h1 style="font-size: 24px; margin: 0 0 4px;">The Weekly Dispatch</h1>
    <p style="color: #666; margin: 0 0 24px;">June 2026</p>
    <p>This is a fluid newsletter with a 640px max-width body. On desktop it fills
    the reading column; on a phone it reflows to the viewport with no horizontal
    scroll.</p>
    <p><a href="https://example.com" style="color: #268bd2;">Read online &rarr;</a></p>
</div>
`,be=`${h}
<div style="color:#000">
    <p>Hi there,</p>
    <p>Just confirming our call for tomorrow at 10am. Let me know if that still
    works for you.</p>
    <p>Thanks,<br>Alex</p>
</div>
`,re=`${h}
<div style="font-family: Helvetica, Arial, sans-serif; color:#1a1a1a;">
    <h1 style="font-size:20px;margin:0 0 12px;">Q2 regional breakdown</h1>
    <table cellpadding="8" cellspacing="0" style="min-width:1200px;border-collapse:collapse;">
        <tr style="background:#efefef;">
            <th style="min-width:200px;text-align:left;">Region</th>
            <th style="min-width:200px;text-align:left;">Pipeline</th>
            <th style="min-width:200px;text-align:left;">Closed won</th>
            <th style="min-width:200px;text-align:left;">Closed lost</th>
            <th style="min-width:200px;text-align:left;">Forecast</th>
            <th style="min-width:200px;text-align:left;">Owner</th>
        </tr>
        <tr>
            <td>Benelux</td><td>&euro;1.2M</td><td>&euro;480k</td><td>&euro;120k</td><td>&euro;1.6M</td><td>Sanne de Vries</td>
        </tr>
        <tr style="background:#f8f8f8;">
            <td>DACH</td><td>&euro;2.4M</td><td>&euro;910k</td><td>&euro;300k</td><td>&euro;3.1M</td><td>Jonas Brandt</td>
        </tr>
    </table>
    <p>Full detail in the attached sheet.</p>
</div>
`,ce=`${h}
<div>
    <p>Hoi allemaal,</p>
    <p>De repetitie van donderdag gaat door. We beginnen met het nieuwe stuk en
    repeteren om 20.00 uur verder aan het programma voor het najaarsconcert.</p>
    <p>Groeten,<br>Ingrid</p>
</div>
`,ca=`${h}
<div style="white-space:nowrap">
    <p>Hoi allemaal,</p>
    <p>De repetitie van donderdag gaat door. We beginnen met het nieuwe stuk en repeteren om 20.00 uur verder aan het programma voor het najaarsconcert.</p>
    <p>Groeten,<br>Ingrid</p>
</div>
`,ma=`${h}
<div STYLE="WHITE-SPACE: NOWRAP" id="shouted">
    <p>De repetitie van donderdag gaat door. We beginnen met het nieuwe stuk en repeteren om 20.00 uur verder aan het programma voor het najaarsconcert.</p>
</div>
`,ha=`${h}
<pre id="listing">outer    <span style="white-space:nowrap" id="inner">A    B</span></pre>
`,me=e=>o.jsx("div",{className:"overflow-x-auto bg-background",style:{width:720},children:o.jsx(e,{})}),ne=e=>o.jsx("div",{className:"overflow-x-auto",style:{width:390},children:o.jsx(e,{})}),Oe=e=>o.jsx("div",{className:"overflow-x-auto",style:{width:720.5,outline:"1px dashed rgba(120,120,120,0.6)"},children:o.jsx(e,{})}),b=e=>o.jsx("div",{className:"overflow-x-auto",style:{width:720},children:o.jsx(e,{})}),l={background:!0,spacing:!0},d={background:!1,spacing:!1},ka={title:"Design System/Mail/IsolatedEmailFrame",component:le,parameters:{layout:"fullscreen"},argTypes:{variant:{control:"inline-radio",options:["plain","framed"]},isDark:{control:"boolean"}}},T={args:{html:Be,variant:"framed",isDark:!1,declares:l},decorators:[ne]},S={args:{html:Be,variant:"framed",isDark:!1,declares:l},decorators:[b]},A={args:{html:We,variant:"framed",isDark:!1,declares:l},decorators:[ne]},D={args:{html:de,variant:"framed",isDark:!1,declares:l},decorators:[b]},N={args:{html:de,variant:"framed",isDark:!1,declares:l},decorators:[ne]},I={args:{html:We,variant:"framed",isDark:!0,declares:l},parameters:{theme:"dark"},decorators:[b]},B={args:{html:be,variant:"plain",isDark:!1,declares:d},decorators:[b]},W={args:{html:be,variant:"plain",isDark:!0,declares:d},parameters:{theme:"dark"},decorators:[b]},O={args:{html:be,variant:"plain",isDark:!1,declares:d},decorators:[Oe]},R={args:{html:de,variant:"framed",isDark:!1,declares:l},decorators:[Oe]},P={args:{html:re,variant:"framed",isDark:!1,declares:l},decorators:[b]},L={args:{html:re,variant:"framed",isDark:!1,declares:l},decorators:[ne]},C={args:{html:ce,variant:"framed",isDark:!1,declares:d},decorators:[me]},F={args:{html:ce,variant:"framed",isDark:!0,declares:d},parameters:{theme:"dark"},decorators:[me]},_={args:{html:ca,variant:"framed",isDark:!1,declares:d},decorators:[me]},he=async(e,a)=>{const t=e.querySelector("iframe");if(!t)throw new Error("no email frame in the story");return await g(()=>{const r=t.contentDocument?.getElementById(a);if(!r)throw new Error(`the frame has not rendered #${a} yet`);return r})},Re=e=>e.ownerDocument.defaultView?.getComputedStyle(e).whiteSpace??"",M={args:{html:ma,variant:"framed",isDark:!1,declares:d},decorators:[ne],play:async({canvasElement:e})=>{const a=await he(e,"shouted");await s(Re(a)).toBe("normal")}},H={args:{html:ha,variant:"framed",isDark:!1,declares:d},decorators:[me],play:async({canvasElement:e})=>{const a=await he(e,"inner"),t=a.ownerDocument;await s(Re(a)).toBe("pre-wrap");const r=t.createElement("span");r.style.whiteSpace="normal",r.textContent=a.textContent,a.parentElement?.appendChild(r),await s(a.getBoundingClientRect().width).toBeGreaterThan(r.getBoundingClientRect().width)}},ve=`${h}
<div style="font-family: Helvetica, Arial, sans-serif; color:#1a1a1a;">
    <h1 style="font-size:20px;margin:0 0 12px;">Site plan, revision C</h1>
    <img src="${Ee}" alt="Site plan" width="1400" style="min-width:1400px;height:auto;" />
    <p>The lot boundary moved two metres north.</p>
</div>
`,Pe=`${h}
<div style="font-family: Helvetica, Arial, sans-serif; color:#1a1a1a;">
    <p>The failing command, verbatim:</p>
    <pre style="white-space:pre">rsync --archive --compress --delete --exclude node_modules --exclude .git ./packages/backend deploy@build-01.internal:/srv/releases/2026-08-11
rsync error: some files could not be transferred (code 23) at main.c(1338)</pre>
</div>
`,ke=e=>o.jsx("div",{"data-pane":!0,className:"bg-background",style:{width:720},children:o.jsx(e,{})}),w=e=>o.jsx("div",{"data-pane":!0,className:"bg-background",style:{width:390},children:o.jsx(e,{})}),pe=e=>e.ownerDocument.defaultView?.getComputedStyle(e).transform??"",Le=e=>e.getBoundingClientRect().width/e.offsetWidth,pa=e=>Math.max(e.getBoundingClientRect().right,...[...e.querySelectorAll("*")].map(a=>a.getBoundingClientRect().right)),Ce=e=>e.ownerDocument.defaultView?.getComputedStyle(e).overflowX!=="visible"&&e.scrollWidth>e.clientWidth,Fe=async e=>{const a=e.querySelector("iframe");if(!a)throw new Error("no email frame in the story");return await g(()=>{const t=a.contentDocument,r=t?.body;if(!t||!r)throw new Error("the frame has not parsed its document yet");if(pe(r)==="none")throw new Error("the document has not been scaled to the frame yet");const c=r.getBoundingClientRect().height;if(Math.abs(a.getBoundingClientRect().height-c)>1)throw new Error("the frame is not as tall as the scaled mail");return{iframe:a,body:r,frameWidth:t.documentElement.clientWidth}})},_e=async(e,a)=>{const t=e.querySelector("[data-pane]");if(!t)throw new Error("no pane in the story");await s(a.getBoundingClientRect().width).toBeLessThanOrEqual(t.clientWidth),await s(t.scrollWidth).toBeLessThanOrEqual(t.clientWidth)},v=async e=>{const{iframe:a,body:t,frameWidth:r}=await Fe(e);await s(Le(t)).toBeGreaterThan(te),await s(pa(t)).toBeLessThanOrEqual(r+.5),await s(Ce(t)).toBe(!1),await _e(e,a)},ue=async e=>{const{iframe:a,body:t,frameWidth:r}=await Fe(e);await s(Math.abs(Le(t)-te)).toBeLessThan(.01),await s(t.getBoundingClientRect().right).toBeLessThanOrEqual(r+.5),await s(Ce(t)).toBe(!0),await _e(e,a)},$={args:{html:re,variant:"framed",isDark:!1,declares:l},decorators:[ke],play:async({canvasElement:e})=>{await v(e)}},q={args:{html:re,variant:"framed",isDark:!1,declares:l},decorators:[w],play:async({canvasElement:e})=>{await ue(e)}},G={args:{html:ve,variant:"framed",isDark:!1,declares:d},decorators:[ke],play:async({canvasElement:e})=>{await v(e)}},j={args:{html:ve,variant:"framed",isDark:!1,declares:d},decorators:[w],play:async({canvasElement:e})=>{await ue(e)}},z={args:{html:Pe,variant:"framed",isDark:!1,declares:d},decorators:[ke],play:async({canvasElement:e})=>{await v(e)}},U={args:{html:Pe,variant:"framed",isDark:!1,declares:d},decorators:[w],play:async({canvasElement:e})=>{await ue(e)}},Me=async e=>{const a=[...e.querySelectorAll("[data-pane]")];await s(a.length).toBe(2);for(const t of a){const r=t.querySelector("iframe");if(!r)throw new Error("no email frame in the pane");await g(()=>{if(!r.contentDocument?.body)throw new Error("the frame has not parsed its document yet")}),await s(Math.abs(r.getBoundingClientRect().width-t.clientWidth)).toBeLessThanOrEqual(1),await s(t.scrollWidth).toBeLessThanOrEqual(t.clientWidth)}},He=e=>o.jsxs("div",{className:"flex flex-col gap-4",children:[o.jsx("div",{"data-pane":!0,className:"bg-background",style:{width:e},children:o.jsx(le,{html:ce,variant:"framed",isDark:!1,declares:d})}),o.jsx("div",{"data-pane":!0,className:"bg-background",style:{width:e},children:o.jsx(le,{html:re,variant:"framed",isDark:!1,declares:l})})]}),K={render:()=>He(720),play:async({canvasElement:e})=>{await Me(e)}},V={render:()=>He(390),play:async({canvasElement:e})=>{await Me(e)}},ua=e=>o.jsx("div",{"data-pane":!0,className:"w-full bg-background",children:o.jsx(e,{})}),Y={args:{html:ve,variant:"framed",isDark:!1,declares:d},decorators:[ua],play:async({canvasElement:e})=>{const a=e.querySelector("[data-pane]");if(!a)throw new Error("no pane in the story");const t=a.querySelector("iframe");if(!t)throw new Error("no email frame in the pane");await g(()=>{if(!t.contentDocument?.body)throw new Error("the frame has not parsed its document yet")}),await s(a.scrollWidth).toBeLessThanOrEqual(a.clientWidth);const r=e.ownerDocument.documentElement;await s(r.scrollWidth).toBeLessThanOrEqual(r.clientWidth)}},$e=`${h}
<table width="600" cellpadding="0" cellspacing="0" style="width:600px;min-width:600px;margin:0 auto;border-collapse:collapse;font-family:Helvetica,Arial,sans-serif;color:#1a1a1a;">
    <tr>
        <td style="min-width:600px;padding:0;">
            <img src="${Ee}" alt="Weekly digest" width="600" height="200" style="display:block;min-width:600px;" />
        </td>
    </tr>
    <tr>
        <td style="min-width:552px;padding:24px;background:#ffffff;">
            <h1 style="margin:0 0 12px;font-size:24px;">This week in cloud</h1>
            <p style="margin:0 0 12px;line-height:1.5;">Three pricing changes shipped on
            Tuesday, one of them quietly. The storage tier nobody used is gone, and
            the one everybody used costs a little more.</p>
            <p style="margin:0;line-height:1.5;"><a id="read-more" href="https://example.com/issue/412" style="color:#1a6fb5;">Read the whole issue &rarr;</a></p>
        </td>
    </tr>
</table>
`,X={args:{html:$e,variant:"framed",isDark:!1,declares:l},globals:{viewport:{value:"mobile"}},decorators:[w],play:async({canvasElement:e})=>{await v(e);const a=await he(e,"read-more");await s(a.getAttribute("href")).toBe("https://example.com/issue/412");const t=a.getBoundingClientRect(),r=a.ownerDocument.elementFromPoint(t.left+t.width/2,t.top+t.height/2);await s(r).toBe(a)}},Z={args:{html:ce,variant:"framed",isDark:!1,declares:d},globals:{viewport:{value:"mobile"}},decorators:[w],play:async({canvasElement:e})=>{const a=e.querySelector("iframe");if(!a)throw new Error("no email frame in the story");await g(()=>{if(a.getBoundingClientRect().height<=1)throw new Error("the frame has not measured its mail yet")});const t=a.contentDocument?.body;if(!t)throw new Error("the frame has not parsed its document yet");await s(pe(t)).toBe("none");const r=a.contentDocument?.documentElement.clientWidth??0;await s(Math.abs(t.getBoundingClientRect().width-r)).toBeLessThanOrEqual(1)}},J={args:{html:$e,variant:"framed",isDark:!1,declares:l},decorators:[w],play:async({canvasElement:e})=>{await v(e);const a=e.querySelector("[data-pane]"),t=e.querySelector("iframe")?.contentDocument?.body;if(!a||!t)throw new Error("no framed mail in the story");a.style.width="720px",await g(()=>s(pe(t)).toBe("none")),await s(t.scrollWidth).toBeLessThanOrEqual(t.clientWidth)}},fa=e=>o.jsx("div",{"data-pane":!0,className:"bg-background",style:{width:390.5},children:o.jsx(e,{})}),Q={args:{html:de,variant:"framed",isDark:!1,declares:l},decorators:[fa],play:async({canvasElement:e})=>{const a=e.querySelector("iframe");if(!a)throw new Error("no email frame in the story");await g(()=>{if(a.getBoundingClientRect().height<=1)throw new Error("the frame has not measured its mail yet")});const t=a.contentDocument?.body;if(!t)throw new Error("the frame has not parsed its document yet");await s(pe(t)).toBe("none")}},wa=`${h}
<div style="width:100000px;font-family:Helvetica,Arial,sans-serif;color:#1a1a1a;">
    <p>A generator that set its container a hundred thousand pixels wide.</p>
</div>
`,ee={args:{html:wa,variant:"framed",isDark:!1,declares:l},decorators:[w],play:async({canvasElement:e})=>{await ue(e)}},ga=`${h}
<table width="600" style="width:600px;min-width:600px;border-collapse:collapse;">
    <tr><td style="min-width:600px;padding:0;background:#1d1d2b;color:#ffffff;">Weekly digest</td></tr>
</table>
<div id="padded" style="width:100%;padding:0 40px;background:#efefef;font-family:Helvetica,Arial,sans-serif;">
    <p>A block as wide as the mail plus padding of its own, which overflows any width it is given.</p>
</div>
`,ae={args:{html:ga,variant:"framed",isDark:!1,declares:l},decorators:[w],play:async({canvasElement:e})=>{await v(e);const a=await he(e,"padded");await s(a.getBoundingClientRect().right).toBeLessThanOrEqual(a.ownerDocument.documentElement.clientWidth+.5)}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  args: {
    html: NODE_WEEKLY,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [PHONE]
}`,...T.parameters?.docs?.source},description:{story:"#727: a 600px fixed-width Node Weekly table at a 390px phone width. The inline\n `min-width:600px` on the `<td>` beats the clamp so the table can't collapse;\n it is scaled down to fit instead, and the phone-width box around it stays\n put.",...T.parameters?.docs?.description}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  args: {
    html: NODE_WEEKLY,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [COLUMN]
}`,...S.parameters?.docs?.source},description:{story:"The same Node Weekly newsletter on a desktop reading column.",...S.parameters?.docs?.description}}};A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  args: {
    html: GASLICHT,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [PHONE]
}`,...A.parameters?.docs?.source},description:{story:`Gaslicht.com-style 600px fixed-width marketing mail at phone width: the hero
 image reflows to the frame and the fixed body is scaled down to fit.`,...A.parameters?.docs?.description}}};D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  args: {
    html: SUBSTACK,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [COLUMN]
}`,...D.parameters?.docs?.source},description:{story:"Substack-style fluid newsletter on a desktop column: fills the reading\n width via the framed `max(100%, content)` path.",...D.parameters?.docs?.description}}};N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  args: {
    html: SUBSTACK,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [PHONE]
}`,...N.parameters?.docs?.source},description:{story:"Substack fluid newsletter reflowed to a phone width.",...N.parameters?.docs?.description}}};I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  args: {
    html: GASLICHT,
    variant: "framed",
    isDark: true,
    declares: DESIGNED
  },
  parameters: {
    theme: "dark"
  },
  decorators: [COLUMN]
}`,...I.parameters?.docs?.source},description:{story:`Framed newsletter on the DARK reading pane: smart-inverted to charcoal with
 the hero re-inverted back to natural color.`,...I.parameters?.docs?.description}}};B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  args: {
    html: PLAIN,
    variant: "plain",
    isDark: false,
    declares: BARE
  },
  decorators: [COLUMN]
}`,...B.parameters?.docs?.source},description:{story:`Plain personal email: UI font-stack + theme-aware colors injected so the
 black-on-white author text stays readable in either theme.`,...B.parameters?.docs?.description}}};W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  args: {
    html: PLAIN,
    variant: "plain",
    isDark: true,
    declares: BARE
  },
  parameters: {
    theme: "dark"
  },
  decorators: [COLUMN]
}`,...W.parameters?.docs?.source},description:{story:`Plain email in dark mode: must be light text on the dark surface, never
 black-on-dark.`,...W.parameters?.docs?.description}}};O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  args: {
    html: PLAIN,
    variant: "plain",
    isDark: false,
    declares: BARE
  },
  decorators: [FRACTIONAL_COLUMN]
}`,...O.parameters?.docs?.source},description:{story:`A short plain email in a fractional-width column: nothing overflows, so no
 horizontal scrollbar may appear under it.`,...O.parameters?.docs?.description}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  args: {
    html: SUBSTACK,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [FRACTIONAL_COLUMN]
}`,...R.parameters?.docs?.source},description:{story:"A fluid newsletter filling the same fractional column: still no scrollbar.",...R.parameters?.docs?.description}}};P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  args: {
    html: WIDE_TABLE,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [COLUMN]
}`,...P.parameters?.docs?.source},description:{story:`A 1200px table that genuinely does not fit: it is scaled down to the frame,
 and the column holding the frame never grows a scrollbar of its own.`,...P.parameters?.docs?.description}}};L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  args: {
    html: WIDE_TABLE,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [PHONE]
}`,...L.parameters?.docs?.source},description:{story:`The same table on a phone, where fitting it would take it below the readable
 floor: it is shown at the floor scale and scrolls sideways for the rest.`,...L.parameters?.docs?.description}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  args: {
    html: BARE_MAIL,
    variant: "framed",
    isDark: false,
    declares: BARE
  },
  decorators: [PANE]
}`,...C.parameters?.docs?.source},description:{story:`Mail that brings no ground of its own: the frame's is the pane's, so there
 is no seam and no inner rectangle, and the injected inset reads as margin
 rather than a colour change.`,...C.parameters?.docs?.description}}};F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  args: {
    html: BARE_MAIL,
    variant: "framed",
    isDark: true,
    declares: BARE
  },
  parameters: {
    theme: "dark"
  },
  decorators: [PANE]
}`,...F.parameters?.docs?.source},description:{story:`The same on the dark pane, where an app-supplied white canvas used to be
 inverted into a charcoal slab sitting inside the pane.`,...F.parameters?.docs?.description}}};_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  args: {
    html: NOWRAP_MAIL,
    variant: "framed",
    isDark: false,
    declares: BARE
  },
  decorators: [PANE]
}`,..._.parameters?.docs?.source},description:{story:"Author `nowrap` on flowing text: wrapped to the frame, never cut.",..._.parameters?.docs?.description}}};M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  args: {
    html: SHOUTED_NOWRAP_MAIL,
    variant: "framed",
    isDark: false,
    declares: BARE
  },
  decorators: [PHONE],
  play: async ({
    canvasElement
  }) => {
    const shouted = await frameElement(canvasElement, "shouted");
    await expect(computedWhiteSpace(shouted)).toBe("normal");
  }
}`,...M.parameters?.docs?.source},description:{story:`The same nowrap in the case Outlook writes it. An attribute-value match is
 case-sensitive by default, so this line stayed pinned while its lowercase
 twin wrapped.`,...M.parameters?.docs?.description}}};H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  args: {
    html: PREFORMATTED_MAIL,
    variant: "framed",
    isDark: false,
    declares: BARE
  },
  decorators: [PANE],
  play: async ({
    canvasElement
  }) => {
    const inner = await frameElement(canvasElement, "inner");
    const doc = inner.ownerDocument;
    await expect(computedWhiteSpace(inner)).toBe("pre-wrap");
    // Computed style is the rule; the rendered width is the spaces surviving.
    // The twin sits in the same block so it inherits the same monospace font
    // and the only difference between the two is the whitespace handling.
    const collapsed = doc.createElement("span");
    collapsed.style.whiteSpace = "normal";
    collapsed.textContent = inner.textContent;
    inner.parentElement?.appendChild(collapsed);
    await expect(inner.getBoundingClientRect().width).toBeGreaterThan(collapsed.getBoundingClientRect().width);
  }
}`,...H.parameters?.docs?.source},description:{story:"A `<pre>` keeps its spacing. Unwrapping a nowrap span inside it to `normal`\n collapses the runs of spaces the block exists to preserve, so the clamp\n wraps it to `pre-wrap` rather than flattening it.",...H.parameters?.docs?.description}}};$.parameters={...$.parameters,docs:{...$.parameters?.docs,source:{originalSource:`{
  args: {
    html: WIDE_TABLE,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [BARE_PANE],
  play: async ({
    canvasElement
  }) => {
    await assertScaledToFit(canvasElement);
  }
}`,...$.parameters?.docs?.source},description:{story:"A 1200px table on a desktop reading column.",...$.parameters?.docs?.description}}};q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  args: {
    html: WIDE_TABLE,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [BARE_PHONE],
  play: async ({
    canvasElement
  }) => {
    await assertScrollsAtTheFloor(canvasElement);
  }
}`,...q.parameters?.docs?.source},description:{story:"The same table on a phone, a third of it wide: past the floor.",...q.parameters?.docs?.description}}};G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  args: {
    html: OVERSIZED_IMAGE,
    variant: "framed",
    isDark: false,
    declares: BARE
  },
  decorators: [BARE_PANE],
  play: async ({
    canvasElement
  }) => {
    await assertScaledToFit(canvasElement);
  }
}`,...G.parameters?.docs?.source},description:{story:"A 1400px image on a desktop reading column.",...G.parameters?.docs?.description}}};j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  args: {
    html: OVERSIZED_IMAGE,
    variant: "framed",
    isDark: false,
    declares: BARE
  },
  decorators: [BARE_PHONE],
  play: async ({
    canvasElement
  }) => {
    await assertScrollsAtTheFloor(canvasElement);
  }
}`,...j.parameters?.docs?.source},description:{story:"The same image on a phone: past the floor.",...j.parameters?.docs?.description}}};z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  args: {
    html: PINNED_PRE,
    variant: "framed",
    isDark: false,
    declares: BARE
  },
  decorators: [BARE_PANE],
  play: async ({
    canvasElement
  }) => {
    await assertScaledToFit(canvasElement);
  }
}`,...z.parameters?.docs?.source},description:{story:"A pinned code listing on a desktop reading column.",...z.parameters?.docs?.description}}};U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  args: {
    html: PINNED_PRE,
    variant: "framed",
    isDark: false,
    declares: BARE
  },
  decorators: [BARE_PHONE],
  play: async ({
    canvasElement
  }) => {
    await assertScrollsAtTheFloor(canvasElement);
  }
}`,...U.parameters?.docs?.source},description:{story:"The same listing on a phone: past the floor.",...U.parameters?.docs?.description}}};K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  render: () => twoColumns(720),
  play: async ({
    canvasElement
  }) => {
    await assertBothFramesAreTheirColumn(canvasElement);
  }
}`,...K.parameters?.docs?.source},description:{story:"A desktop reading column.",...K.parameters?.docs?.description}}};V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  render: () => twoColumns(390),
  play: async ({
    canvasElement
  }) => {
    await assertBothFramesAreTheirColumn(canvasElement);
  }
}`,...V.parameters?.docs?.source},description:{story:"The same pair on a phone, where the table is three times the column.",...V.parameters?.docs?.description}}};Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  args: {
    html: OVERSIZED_IMAGE,
    variant: "framed",
    isDark: false,
    declares: BARE
  },
  decorators: [PAGE_WIDE_PANE],
  play: async ({
    canvasElement
  }) => {
    const pane = canvasElement.querySelector<HTMLElement>("[data-pane]");
    if (!pane) throw new Error("no pane in the story");
    const iframe = pane.querySelector("iframe");
    if (!iframe) throw new Error("no email frame in the pane");
    await waitFor(() => {
      if (!iframe.contentDocument?.body) {
        throw new Error("the frame has not parsed its document yet");
      }
    });
    await expect(pane.scrollWidth).toBeLessThanOrEqual(pane.clientWidth);
    const page = canvasElement.ownerDocument.documentElement;
    await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
  }
}`,...Y.parameters?.docs?.source},description:{story:`A 1400px image in a pane the width of the page. The mail is scaled to its
frame and the page holds still — the app never learns how wide the picture
was.`,...Y.parameters?.docs?.description}}};X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  args: {
    html: FIXED_WIDTH_NEWSLETTER,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  globals: {
    viewport: {
      value: "mobile"
    }
  },
  decorators: [BARE_PHONE],
  play: async ({
    canvasElement
  }) => {
    await assertScaledToFit(canvasElement);
    const link = await frameElement(canvasElement, "read-more");
    await expect(link.getAttribute("href")).toBe("https://example.com/issue/412");
    const target = link.getBoundingClientRect();
    const tapped = link.ownerDocument.elementFromPoint(target.left + target.width / 2, target.top + target.height / 2);
    await expect(tapped).toBe(link);
  }
}`,...X.parameters?.docs?.source},description:{story:`A 600px newsletter on a phone: laid out at its own width and scaled down to
 the screen, links and all.`,...X.parameters?.docs?.description}}};Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  args: {
    html: BARE_MAIL,
    variant: "framed",
    isDark: false,
    declares: BARE
  },
  globals: {
    viewport: {
      value: "mobile"
    }
  },
  decorators: [BARE_PHONE],
  play: async ({
    canvasElement
  }) => {
    const iframe = canvasElement.querySelector("iframe");
    if (!iframe) throw new Error("no email frame in the story");
    await waitFor(() => {
      if (iframe.getBoundingClientRect().height <= 1) {
        throw new Error("the frame has not measured its mail yet");
      }
    });
    const body = iframe.contentDocument?.body;
    if (!body) throw new Error("the frame has not parsed its document yet");
    await expect(transformOf(body)).toBe("none");
    const frameWidth = iframe.contentDocument?.documentElement.clientWidth ?? 0;
    await expect(Math.abs(body.getBoundingClientRect().width - frameWidth)).toBeLessThanOrEqual(1);
  }
}`,...Z.parameters?.docs?.source},description:{story:"Mail that fits the phone is shown at its own size: never scaled, up or down.",...Z.parameters?.docs?.description}}};J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  args: {
    html: FIXED_WIDTH_NEWSLETTER,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [BARE_PHONE],
  play: async ({
    canvasElement
  }) => {
    await assertScaledToFit(canvasElement);
    const pane = canvasElement.querySelector<HTMLElement>("[data-pane]");
    const body = canvasElement.querySelector("iframe")?.contentDocument?.body;
    if (!pane || !body) throw new Error("no framed mail in the story");
    pane.style.width = "720px";
    await waitFor(() => expect(transformOf(body)).toBe("none"));
    await expect(body.scrollWidth).toBeLessThanOrEqual(body.clientWidth);
  }
}`,...J.parameters?.docs?.source},description:{story:`The phone turns to landscape and the frame widens past the newsletter's
 600px: the mail is refitted, which here means shown at its own size.`,...J.parameters?.docs?.description}}};Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  args: {
    html: SUBSTACK,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [FRACTIONAL_PHONE],
  play: async ({
    canvasElement
  }) => {
    const iframe = canvasElement.querySelector("iframe");
    if (!iframe) throw new Error("no email frame in the story");
    await waitFor(() => {
      if (iframe.getBoundingClientRect().height <= 1) {
        throw new Error("the frame has not measured its mail yet");
      }
    });
    const body = iframe.contentDocument?.body;
    if (!body) throw new Error("the frame has not parsed its document yet");
    await expect(transformOf(body)).toBe("none");
  }
}`,...Q.parameters?.docs?.source},description:{story:`A fluid newsletter in a phone column on a fractional boundary. The DOM rounds
 the widths it reports, so the mail can measure a pixel wider than the frame;
 that pixel is not a reason to shrink it and blur the text.`,...Q.parameters?.docs?.description}}};ee.parameters={...ee.parameters,docs:{...ee.parameters?.docs,source:{originalSource:`{
  args: {
    html: VERY_WIDE_MAIL,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [BARE_PHONE],
  play: async ({
    canvasElement
  }) => {
    await assertScrollsAtTheFloor(canvasElement);
  }
}`,...ee.parameters?.docs?.source},description:{story:`A mail a hundred thousand pixels wide: fitting it would shrink it to nothing,
 so it stops at the readable floor and scrolls sideways for the rest.`,...ee.parameters?.docs?.description}}};ae.parameters={...ae.parameters,docs:{...ae.parameters?.docs,source:{originalSource:`{
  args: {
    html: PADDED_FULL_WIDTH_MAIL,
    variant: "framed",
    isDark: false,
    declares: DESIGNED
  },
  decorators: [BARE_PHONE],
  play: async ({
    canvasElement
  }) => {
    await assertScaledToFit(canvasElement);
    const padded = await frameElement(canvasElement, "padded");
    await expect(padded.getBoundingClientRect().right).toBeLessThanOrEqual(padded.ownerDocument.documentElement.clientWidth + 0.5);
  }
}`,...ae.parameters?.docs?.source},description:{story:"A `width:100%` block with padding beside a 600px table: it overflows the\n width the mail is laid out at, and the scale covers that overflow too, so no\n sliver is left to scroll.",...ae.parameters?.docs?.description}}};const xa=["NodeWeeklyMobile","NodeWeeklyDesktop","GaslichtMobile","SubstackDesktop","SubstackMobile","NewsletterDarkPane","PlainEmail","PlainEmailDark","FitsFractionalColumn","SubstackFractionalColumn","WideTableScalesToTheColumn","WideTableMobile","BareMailIsOneSurfaceWithThePane","BareMailIsOneSurfaceWithThePaneDark","NowrapTextStillWraps","ShoutedNowrapStillWraps","PreformattedTextKeepsItsSpacing","WideTableScalesToFitTheFrame","WideTableScrollsAtTheFloorOnAPhone","OversizedImageScalesToFitTheFrame","OversizedImageScrollsAtTheFloorOnAPhone","PinnedPreScalesToFitTheFrame","PinnedPreScrollsAtTheFloorOnAPhone","FrameIsTheColumnWhateverTheMail","FrameIsTheColumnWhateverTheMailOnAPhone","OversizedImageLeavesThePageStill","FixedWidthNewsletterFitsThePhone","NarrowMailIsShownAtItsOwnSize","FixedWidthNewsletterRefitsWhenTheFrameWidens","FractionalPhoneColumnIsNotScaled","VeryWideMailScrollsAtTheFloor","PaddedFullWidthBlockFitsWithTheRest"];export{C as BareMailIsOneSurfaceWithThePane,F as BareMailIsOneSurfaceWithThePaneDark,O as FitsFractionalColumn,X as FixedWidthNewsletterFitsThePhone,J as FixedWidthNewsletterRefitsWhenTheFrameWidens,Q as FractionalPhoneColumnIsNotScaled,K as FrameIsTheColumnWhateverTheMail,V as FrameIsTheColumnWhateverTheMailOnAPhone,A as GaslichtMobile,Z as NarrowMailIsShownAtItsOwnSize,I as NewsletterDarkPane,S as NodeWeeklyDesktop,T as NodeWeeklyMobile,_ as NowrapTextStillWraps,Y as OversizedImageLeavesThePageStill,G as OversizedImageScalesToFitTheFrame,j as OversizedImageScrollsAtTheFloorOnAPhone,ae as PaddedFullWidthBlockFitsWithTheRest,z as PinnedPreScalesToFitTheFrame,U as PinnedPreScrollsAtTheFloorOnAPhone,B as PlainEmail,W as PlainEmailDark,H as PreformattedTextKeepsItsSpacing,M as ShoutedNowrapStillWraps,D as SubstackDesktop,R as SubstackFractionalColumn,N as SubstackMobile,ee as VeryWideMailScrollsAtTheFloor,L as WideTableMobile,$ as WideTableScalesToFitTheFrame,P as WideTableScalesToTheColumn,q as WideTableScrollsAtTheFloorOnAPhone,xa as __namedExportsOrder,ka as default};
