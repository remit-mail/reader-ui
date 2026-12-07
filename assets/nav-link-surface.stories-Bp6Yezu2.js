import{j as t,r as b}from"./iframe-DcQUd8TX.js";import{N as I}from"./nav-link-surface-9i5M-1YO.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-IyxL_b2c.js";const{expect:a,fireEvent:B,userEvent:m,within:y}=__STORYBOOK_MODULE_TEST__,w=390,H=n=>t.jsx("div",{className:"relative overflow-hidden rounded-lg border border-line",style:{width:w,height:844},children:t.jsx(n,{})}),O={title:"Layout/NavLinkSurface",parameters:{layout:"centered"}},f=["nav","row","inline"],h=[{id:"brief",href:"/mail/brief",label:"Daily brief"},{id:"flagged",href:"/mail/flagged",label:"Starred"},{id:"outbox",href:"/mail/outbox",label:"Outbox"}],T="nothing activated";function o({width:n=320,shown:e=f}){const[i,c]=b.useState(T),l=s=>r=>{r.preventDefault(),c(r.metaKey?`${s} with Meta`:s)};return t.jsxs("div",{className:"flex flex-col gap-5 bg-canvas p-4 text-fg",style:{width:n},children:[e.map(s=>t.jsxs("section",{className:"flex flex-col items-start gap-1",children:[t.jsx("h3",{className:"text-2xs uppercase tracking-wider text-fg-subtle",children:s}),h.map((r,k)=>t.jsx(I,{current:k===0?"page":void 0,"data-testid":`link-${s}-${r.id}`,href:r.href,onClick:l(r.label),variant:s,children:s==="row"?t.jsx("span",{className:"flex-1 px-3 py-2",children:r.label}):r.label},r.id))]},s)),t.jsx("p",{className:"text-xs text-fg-muted","data-testid":"last-activation",children:i})]})}const d={render:()=>t.jsx(o,{})},v={parameters:{layout:"centered",viewport:{value:"mobile"}},decorators:[H],render:()=>t.jsx(o,{shown:["nav"],width:w})},u={render:()=>t.jsx(o,{}),play:async({canvasElement:n})=>{const e=y(n);for(const i of f)for(const c of h){const l=e.getByTestId(`link-${i}-${c.id}`);await a(l.tagName).toBe("A"),await a(l).toHaveAttribute("href",c.href)}await a(e.getAllByRole("link")).toHaveLength(f.length*h.length)}},p={render:()=>t.jsx(o,{}),play:async({canvasElement:n})=>{const e=y(n);await a(e.getByTestId("link-nav-brief")).toHaveAttribute("aria-current","page"),await a(e.getByTestId("link-nav-flagged")).not.toHaveAttribute("aria-current"),await m.click(e.getByTestId("link-nav-flagged")),await a(e.getByTestId("link-nav-brief")).toHaveAttribute("aria-current","page"),await a(e.getByTestId("link-nav-flagged")).not.toHaveAttribute("aria-current")}},g={render:()=>t.jsx(o,{}),play:async({canvasElement:n})=>{const e=y(n);await a(e.getByTestId("last-activation")).toHaveTextContent(T),await m.tab(),await a(e.getByTestId("link-nav-brief")).toHaveFocus(),await m.keyboard("{Enter}"),await a(e.getByTestId("last-activation")).toHaveTextContent("Daily brief"),await a(e.getByTestId("link-nav-brief")).toHaveFocus()}},x={render:()=>t.jsx(o,{}),play:async({canvasElement:n})=>{const e=y(n),i=e.getByTestId("link-nav-outbox");await m.click(i),await a(e.getByTestId("last-activation")).toHaveTextContent("Outbox"),B.click(i,{metaKey:!0}),await a(e.getByTestId("last-activation")).toHaveTextContent("Outbox with Meta")}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  render: () => <NavLinkMatrix />
}`,...d.parameters?.docs?.source}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  parameters: {
    layout: "centered",
    viewport: {
      value: "mobile"
    }
  },
  decorators: [phoneFrame],
  render: () => <NavLinkMatrix shown={["nav"]} width={PHONE_WIDTH} />
}`,...v.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  render: () => <NavLinkMatrix />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    for (const variant of variants) {
      for (const destination of destinations) {
        const link = canvas.getByTestId(\`link-\${variant}-\${destination.id}\`);
        await expect(link.tagName).toBe("A");
        await expect(link).toHaveAttribute("href", destination.href);
      }
    }
    await expect(canvas.getAllByRole("link")).toHaveLength(variants.length * destinations.length);
  }
}`,...u.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: () => <NavLinkMatrix />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId("link-nav-brief")).toHaveAttribute("aria-current", "page");
    await expect(canvas.getByTestId("link-nav-flagged")).not.toHaveAttribute("aria-current");
    await userEvent.click(canvas.getByTestId("link-nav-flagged"));
    await expect(canvas.getByTestId("link-nav-brief")).toHaveAttribute("aria-current", "page");
    await expect(canvas.getByTestId("link-nav-flagged")).not.toHaveAttribute("aria-current");
  }
}`,...p.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  render: () => <NavLinkMatrix />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId("last-activation")).toHaveTextContent(NOTHING_ACTIVATED);
    await userEvent.tab();
    await expect(canvas.getByTestId("link-nav-brief")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByTestId("last-activation")).toHaveTextContent("Daily brief");
    await expect(canvas.getByTestId("link-nav-brief")).toHaveFocus();
  }
}`,...g.parameters?.docs?.source}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  render: () => <NavLinkMatrix />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByTestId("link-nav-outbox");
    await userEvent.click(link);
    await expect(canvas.getByTestId("last-activation")).toHaveTextContent("Outbox");
    fireEvent.click(link, {
      metaKey: true
    });
    await expect(canvas.getByTestId("last-activation")).toHaveTextContent("Outbox with Meta");
  }
}`,...x.parameters?.docs?.source}}};const C=["Variants","Phone","IsARealAnchor","MarksTheCurrentDestination","ActivatesOnTabThenEnter","PassesModifiedClicksThrough"];export{g as ActivatesOnTabThenEnter,u as IsARealAnchor,p as MarksTheCurrentDestination,x as PassesModifiedClicksThrough,v as Phone,d as Variants,C as __namedExportsOrder,O as default};
