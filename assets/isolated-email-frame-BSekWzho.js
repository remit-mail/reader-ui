import{r as g,j as _}from"./iframe-CupnK-LR.js";import{s as C,i as k}from"./use-swipe-navigation-D3r5otQR.js";const ne=()=>`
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
`,N='"Inter Variable", "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',w={light:{foreground:"#171a20",background:"#f5f6f8",link:"#3451b2"},dark:{foreground:"#e7eaf0",background:"#111318",link:"#93aaff"}},P={background:!1,spacing:!1},F="16px",D=()=>`html{padding:0}body{padding:${F};box-sizing:border-box}`,O=()=>"html{overflow:hidden}body{overflow-x:auto}",H=/prefers-color-scheme\s*:\s*dark|color-scheme\s*:\s*[^;}"']*\bdark\b/i,z='<meta name="viewport" content="width=device-width, initial-scale=1">',K=e=>{const t=e?w.dark:w.light;return`
/* Plain-email base: UI font-stack + theme-aware colors (#424) */
html, body {
  font-family: ${N};
  font-size: 14px;
  line-height: 1.6;
  color: ${t.foreground};
  background-color: ${t.background};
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
  color: ${t.link} !important;
  text-decoration: underline;
}
`},E="invert(0.92) hue-rotate(180deg)",A=`img,picture,video,svg,canvas,[style*='background-image'],[background]{filter:${E}}`,W=(e,t,o)=>{const a=e?w.dark.background:w.light.background;return o?e?t?`html,body{margin:0;background-color:${a};color-scheme:dark light}`:`html{margin:0;background-color:#ffffff;filter:${E}}body{margin:0}${A}`:"html,body{margin:0;background-color:#ffffff;color-scheme:light}":e?t?`html,body{margin:0;background-color:${a};color-scheme:dark light}`:`html{margin:0;background-color:${a}}body{margin:0;filter:${E}}${A}`:`html,body{margin:0;background-color:${a};color-scheme:light}`},V=(e,t,o,a=P)=>{const l=t==="plain"?K(o):W(o,H.test(e),a.background),s=a.spacing?"":D();return`${z}<style>${l}</style>${e}<style>${O()}${s}</style>`},I=5e4,X="allow-same-origin allow-popups allow-popups-to-escape-sandbox",L=(e,t,o)=>Math.min(Math.ceil(Math.max(e,t)),o),x=.5,M=(e,t)=>t>0&&e>t+1?Math.max(t/e,x):1,B=["box-sizing","width","max-width","transform","transform-origin","margin-bottom","overflow-x"],U=e=>{for(const c of B)e.style.removeProperty(c);const t=e.clientWidth,o=e.scrollWidth;if(M(o,t)===1)return 1;const a=(c,u)=>e.style.setProperty(c,u,"important");a("box-sizing","border-box"),a("max-width","none"),a("width",`${o}px`);const l=Math.max(o,e.scrollWidth),s=M(l,t);return s>x?a("overflow-x","visible"):a("width",`${t/x}px`),a("transform-origin","0 0"),a("transform",`scale(${s})`),a("margin-bottom",`${-e.offsetHeight*(1-s)}px`),s},q=new Set(["Enter","Escape","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Home","End"]),Y=e=>e===" "?!1:e.length===1?!0:q.has(e),y=e=>{if(e.metaKey||e.ctrlKey||e.altKey||!Y(e.key))return;const t=e.currentTarget??e.target,o=t?.defaultView?.parent;!o||o===t?.defaultView||o.dispatchEvent(new KeyboardEvent("keydown",{key:e.key,code:e.code,shiftKey:e.shiftKey,bubbles:!0,cancelable:!0}))},j=["pointerdown","pointermove","pointerup","pointercancel"],Z=10,G=(e,t)=>{const{body:o}=t;let a={x:0,y:0,scrolled:0},l;const s=(n,i=n.type)=>{const{left:d,top:p}=e.getBoundingClientRect();e.dispatchEvent(new PointerEvent(i,{bubbles:!0,pointerId:n.pointerId,pointerType:n.pointerType,isPrimary:n.isPrimary,buttons:n.buttons,clientX:n.clientX+d,clientY:n.clientY+p}))},c=(n,i)=>t.getSelection()?.isCollapsed===!1?"mail":Math.abs(n)<Z||Math.abs(n)<Math.abs(i)?void 0:(n>0?o.scrollLeft:o.scrollWidth-o.clientWidth-o.scrollLeft)>1?"mail":"pane",u=n=>{if(n.pointerType!=="touch"||k())return;if(!n.isPrimary)return s(n);n.type==="pointerdown"&&(a={x:n.clientX,y:n.clientY,scrolled:o.scrollLeft},l=void 0);const i=n.clientX-a.x;if(l||(l=c(i,n.clientY-a.y),l==="mail"&&s(n,"pointercancel")),l!=="mail")return s(n);const d=o.getBoundingClientRect().width/o.offsetWidth;o.scrollLeft=a.scrolled-i/d};for(const n of j)t.addEventListener(n,u);t.addEventListener("touchmove",n=>{l&&!k()&&n.cancelable&&n.preventDefault()},{passive:!1})},J=({html:e,variant:t="framed",isDark:o=!1,declares:a,className:l})=>{const s=g.useRef(null),[c,u]=g.useState(0),n=g.useMemo(()=>V(e,t,o,a),[e,t,o,a]);return g.useEffect(()=>{const i=s.current;if(!i)return;const d=()=>{const r=i.contentDocument;if(!r?.body)return;b();const f=r.documentElement,T=U(r.body)<1?L(r.body.getBoundingClientRect().height,0,I):L(r.body.scrollHeight,f?.scrollHeight??0,I);u(S=>S===T?S:T)};let p=0;const R=()=>{cancelAnimationFrame(p),p=requestAnimationFrame(d)},b=()=>{const r=i.contentDocument;if(!r?.body)return;const f=k()?"auto":"pan-y pinch-zoom";r.documentElement.style.touchAction=f,r.body.style.touchAction=f};let m,h;const $=C(b),v=()=>{d(),m?.disconnect(),m=void 0,h?.removeEventListener("keydown",y),h?.removeEventListener("load",d,!0),h=void 0;const r=i.contentDocument;r?.body&&(b(),G(i,r),m=new ResizeObserver(R),m.observe(r.body),r.documentElement&&m.observe(r.documentElement),r.addEventListener("load",d,!0),r.fonts?.ready.then(d),r.addEventListener("keydown",y),h=r)};return i.addEventListener("load",v),()=>{i.removeEventListener("load",v),h?.removeEventListener("keydown",y),h?.removeEventListener("load",d,!0),m?.disconnect(),$(),cancelAnimationFrame(p)}},[]),_.jsx("iframe",{ref:s,title:"Email content",sandbox:X,srcDoc:n,className:l,style:{width:"100%",border:"none",display:"block",height:c===0?"1px":`${c}px`,colorScheme:"normal"}})};J.__docgenInfo={description:`Render untrusted (sanitized) email HTML in a sandboxed iframe that is exactly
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
padding or margin is given breathing room inside that ground.`},className:{required:!1,tsType:{name:"string"},description:""}}};export{J as I,x as M,ne as g};
