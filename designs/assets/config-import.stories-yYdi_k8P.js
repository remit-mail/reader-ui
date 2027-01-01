import{j as e,H as Be,r as De}from"./iframe-AD56Mv96.js";import{s as Te}from"./Wizard-xUFGzElT.js";import{A as Ke,S as d,a as m,b as u,g as ue,C as xe,c as ge,w as p,s as we,d as Se,p as Pe,e as fe,f as Ge,r as Ve,I as ke}from"./ConfigExportCard-MYweAHMD.js";import{Q as be}from"./client-Cwpb_6sy.js";import{Q as Ce}from"./sidebar-BgDK1pOp.js";import{h as Me}from"./index-Vewnw1e0.js";import{w as Ue}from"./error-classifier-CS1jy8Vc.js";import{N as We}from"./network-error-DXb2C41y.js";import{o as Ae}from"./onboarding-handlers-IoWRNOG7.js";import{C as ne,a as Re,b as Fe}from"./OnboardingWizard-C3qT2i_r.js";import"./preload-helper-PPVm8Dsz.js";import"./button-CQZoAGh1.js";import"./cn-9uPUWyqs.js";import"./spinner-Dc5coYr8.js";import"./loader-circle-Dq9IqyMI.js";import"./createLucideIcon-B59oU-0Y.js";import"./Sheet-Bre8yzsM.js";import"./x-CbrOED-o.js";import"./FloatingRootStore-DovCMPBO.js";import"./createBaseUIEventDetails-C-djqUfd.js";import"./visuallyHidden-BI2aS7uD.js";import"./useTimeout-yBjmUrok.js";import"./index-BhfCnihb.js";import"./with-selector-CU324WWs.js";import"./useScrollLock-CWDnd4AD.js";import"./store-YZjvI25G.js";import"./clamp-DyuOe9kr.js";import"./scrollable-BdVRJQ9z.js";import"./composite-D-OLORHE.js";import"./circle-alert-Bo5rHl5H.js";import"./check-DNgOmhZJ.js";import"./failure-alert-B9we_8_c.js";import"./triangle-alert-BvnZVvgo.js";import"./button-link-DI_7Fy9u.js";import"./alert-D-Qc31Jr.js";import"./badge-C298_RRD.js";import"./inbox-Dx3gu1YJ.js";import"./card-DI6xykCw.js";import"./download-Cowv-l-d.js";import"./client-error-beacon-7ByDG_p0.js";import"./app-info-CsR34Rhj.js";import"./client.gen-84yaupxO.js";import"./api-DcCm-flr.js";import"./useHoldUpdates-B2LrPQVz.js";import"./getPseudoElementBounds-Dfu7tt5e.js";import"./useValueChanged-DtAD1_3y.js";import"./select-Dte8XZFl.js";import"./chevron-down-TJalW0cz.js";import"./ItemIndicator-CAYfonMY.js";import"./useLabelableId-CWQraR-Z.js";import"./usePositioner-CPTzMfe3.js";import"./ToolbarRootContext-BOZ0Tk6v.js";import"./format-CoGNgaeh.js";import"./category-presentation-CaSbieOE.js";import"./bug-report-Cpj-U-AF.js";import"./fixtures-CjdLT_Bj.js";import"./field-Dtgfc3eO.js";import"./label-DCMQuIp2.js";import"./input-DF_Z54Qk.js";import"./CompositeItem-B65qie4o.js";import"./useCompositeItem-BH112nKR.js";import"./checkbox-CtU57VTe.js";import"./input-group-D81Jc0ev.js";import"./kbd-DoafJKKe.js";import"./account-service-choice-CC0WXgY-.js";import"./mail-Dv89gNPB.js";import"./notice-place-Bq3TARh6.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-DdOTyQdv.js";import"./password-input-D1KepM4v.js";import"./eye-off-DU9SaLZ7.js";const n="reader-config.example.json",s=(r,o,c,ce)=>({section:r,key:o,verdict:c,reason:ce}),Ne=[s("accounts","reader@example.com","created"),s("accounts","work@example.org","created"),s("accounts","shop@example.net","updated"),s("accounts","reader@example.net","updated"),s("labels","Invoices","created"),s("labels","Reports","unchanged"),s("filters","Receipts","created"),s("filters","Mute newsletters","created"),s("filters","Garden","skipped","The folder this rule files into is not here yet. The rule is imported switched off and turns itself on once Projects/Garden appears."),s("filters","Mark reports","updated"),s("filters","Old spam rule","rejected","This rule uses an action this version does not have (moveToServerRule). Nothing was imported for it. Rebuild the rule in Settings › Filters."),s("addressFlags","colleague@example.org","created"),s("addressFlags","newsletter@example.net","created"),s("addressFlags","no-reply@promo.example","unchanged"),s("settings","Density","updated"),s("settings","Theme","unchanged"),s("settings","PinnedFolders","created"),s("settings","FolderRoleAppointment#Archive","created")],ze=Ne.filter(r=>r.verdict!=="rejected").map(r=>({section:r.section,key:r.key,verdict:"created"})),ve=(r,o,c)=>({code:r,message:o,details:c}),Ee=[ve("folder_not_found_yet",'Filter "Garden" files mail into "Projects/Garden", which this account does not hold yet. It is bound once the folder list has been read.',{filter:"Garden",folderPath:"Projects/Garden"}),ve("folder_not_found_yet",'Filter "Keep statements" files mail into "Archive/Statements", which this account does not hold yet. It is bound once the folder list has been read.',{filter:"Keep statements",folderPath:"Archive/Statements"}),ve("folder_not_found_yet",'"Reports" is not a folder this account holds yet. It is bound once the folder list has been read.',{folderPath:"Reports",accountId:"acct-work"})],i=r=>({valid:!0,schemaVersion:1,applied:!1,items:Ne,errors:[],warnings:[],accountsNeedingCredentials:[],...r}),f=i({warnings:Ee}),Qe=i({items:ze}),Je={wrongKind:i({valid:!1,schemaVersion:0,items:[],errors:[{code:"WrongKind",message:'Not a reader configuration document: expected kind "reader.config", found "photo-album".'}]}),newerSchema:i({valid:!1,schemaVersion:5,items:[],errors:[{code:"UnsupportedVersion",message:"Document schemaVersion 5 was written by a newer reader; this one reads up to 1. Upgrade before importing."}]}),unknownKey:i({valid:!1,items:[],errors:[{code:"UnknownKeys",message:"Unknown keys at filters[3]: serverSideCopy, retentionDays. A document this reader does not fully understand is refused rather than partly applied."}]}),credentialField:i({valid:!1,items:[],errors:[{code:"CredentialPresent",message:"Credential field at accounts[1]: imapPassword. A configuration document declares which credential an account needs; it never carries one."}]})},a=i({applied:!0,items:[...Ne.filter(r=>r.section==="accounts"||r.section==="labels"),s("filters","Receipts","rejected","the filter store refused the write")],errors:[{code:"import_write_failed",message:"the filter store refused the write The items above it were written and remain; import the same file again with merge to finish.",details:{section:"filters",key:"Receipts"}}],warnings:Ee}),pe=i({applied:!1,items:[s("accounts","reader@example.com","rejected","the account store refused the write")],errors:[{code:"import_write_failed",message:"the account store refused the write The items above it were written and remain; import the same file again with merge to finish.",details:{section:"accounts",key:"reader@example.com"}}],warnings:[]}),ae=[{accountId:"acct-example",address:"reader@example.com",displayName:"Reader Example",server:"imap.example.com:993",state:"entered"},{accountId:"acct-shop",address:"shop@example.net",displayName:"Shop Example",server:"mail.example.net:993",state:"needed"},{accountId:"acct-work",address:"work@example.org",displayName:"Work Example",provider:"Microsoft",server:"outlook.office365.com",state:"needed"}],$e=ae.map(r=>({...r,state:"needed"})),He=ae.map(r=>({...r,state:"entered"})),_e=ae.map(r=>r.accountId==="acct-shop"?{...r,state:"failed",failure:"535 5.7.8 Authentication credentials invalid — this server wants the mailbox password, not your control-panel login."}:r),{expect:l,within:he}=__STORYBOOK_MODULE_TEST__,gt={title:"Onboarding/Config import",parameters:{layout:"fullscreen"},decorators:[r=>e.jsx("div",{className:"flex h-dvh flex-col bg-background font-sans text-foreground",children:e.jsx(r,{})})]},t=r=>({title:"Import a config file",steps:Te(ke,r,r>1),activeStep:r,onStepChange:()=>{},onExit:()=>{}}),Oe={...t(1),steps:Te(ke,1,!0),onExit:void 0},je={title:"Set up Remit",steps:[{title:"Welcome",description:"What Remit does."}],activeStep:0,onStepChange:()=>{}},ye=r=>{const o=Ve(Je[r]);if(!o)throw new Error(`fixture ${r} carries no blocking error`);return o},ie=ue(f.items);function qe(){const[r,o]=De.useState(0),c=()=>o(Le=>Math.max(Le-1,0));return[e.jsx(Fe,{flow:je,onStart:()=>{},onImportConfig:()=>o(1)},"entry"),e.jsx(m,{flow:t(0),file:{name:n,size:18432},ready:!0,onNext:()=>o(2)},"file"),e.jsx(d,{flow:t(1),sections:ie,fileName:n,onBack:c,onNext:()=>o(3)},"report"),e.jsx(u,{flow:t(2),accounts:ae,onNext:()=>o(4)},"credentials"),e.jsx(Se,{flow:t(3),folders:Pe(f),onNext:()=>o(0)},"folders")][r]}const h={render:()=>e.jsx(qe,{})},y={render:()=>e.jsx(Fe,{flow:je,onStart:()=>{},onImportConfig:()=>{}})},v={globals:{viewport:{value:"mobile"}},render:()=>e.jsx(Fe,{flow:je,onStart:()=>{},onImportConfig:()=>{}})},x={render:()=>e.jsx(m,{flow:t(0)})},S={render:()=>e.jsx(m,{flow:t(0),state:"dragging"})},b={render:()=>e.jsx(m,{flow:t(0),file:{name:n,size:18432},ready:!0})},C={render:()=>e.jsx(m,{flow:t(0),state:"reading",file:{name:n,size:18432}})},R={render:()=>e.jsx(m,{flow:t(0),state:"checking",file:{name:n,size:18432},ready:!0})},F={render:()=>e.jsx(m,{flow:t(0),file:{name:"vakantiefotos.zip",size:4194304},failure:{title:"That file is not JSON",explanation:"vakantiefotos.zip could not be read as JSON at all, so there is nothing in it to import.",fix:"Pick the .json file written by Settings › Advanced, or by remit config save.",raw:`Unexpected token 'P', "PK..." is not valid JSON`}})},N={render:()=>e.jsx(d,{flow:t(1),sections:ie,fileName:n,warnings:f.warnings.map(r=>r.message)})},j={render:()=>e.jsx(d,{flow:t(1),sections:ue(Qe.items),fileName:n})},I={render:()=>e.jsx(d,{flow:Oe,sections:ie,fileName:n,applying:!0})},T={render:()=>e.jsx(d,{flow:t(1),sections:ue([...f.items,{section:"messageDecisions",key:"3.412 message labels",verdict:"created"}]),fileName:n})},P={globals:{viewport:{value:"mobile"}},render:()=>e.jsx(d,{flow:t(1),sections:ie,fileName:n})},k={globals:{viewport:{value:"laptopShort"}},render:()=>e.jsx(d,{flow:t(1),sections:ue(Array.from({length:6},()=>f.items).flat()),fileName:n})},A={render:()=>e.jsx(d,{flow:t(1),sections:ie,fileName:n,warnings:["This preview merges into the configuration already here. Existing accounts get the file's server settings, and an account whose server changes may need its password again. Nothing changes until you apply."]})},E={render:()=>e.jsx(u,{flow:t(2),accounts:ae})},_={render:()=>e.jsx(u,{flow:t(2),accounts:$e})},O={render:()=>e.jsx(u,{flow:t(2),accounts:void 0})},L={render:()=>e.jsx(u,{flow:t(2),accounts:void 0,readFailure:{error:new Error("The server did not answer."),onRetry:()=>{}}})},B={render:()=>e.jsx(u,{flow:t(2),accounts:_e})},D={render:()=>e.jsx(u,{flow:t(2),accounts:He})},K={render:()=>e.jsx("div",{className:"min-h-dvh bg-background p-6 font-sans",children:e.jsx("div",{className:"max-w-2xl",children:e.jsx(Ke,{accounts:_e})})})},de={title:"Sign in to shop@example.net",subtitle:"Account 2 of 3 · mail.example.net:993",email:"shop@example.net",username:"shop@example.net",password:"",continueLabel:"Test and continue",notice:e.jsxs("div",{className:"flex items-center gap-2 text-xs text-muted-foreground",children:[e.jsx(Ge,{className:"size-3.5"}),"Server settings came from the config file — edit them in Settings if they are wrong."]}),onContinue:()=>{},onBack:()=>{},onChange:()=>{}},G={render:()=>e.jsx(ne,{flow:t(2),...de})},V={render:()=>e.jsx(ne,{flow:t(2),...de,smtpLogin:{username:"sender@example.net",host:"smtp.example.net"}})},M={globals:{viewport:{value:"mobileNarrow",isRotated:!1}},render:()=>e.jsx("div",{className:"flex h-105 flex-col",children:e.jsx(ne,{flow:t(2),...de,smtpLogin:{username:"sender@example.net",host:"smtp.example.net",isOff:!0}})}),play:async({canvasElement:r})=>{const o=he(r);o.getByLabelText("Password for sending mail").focus();const c=o.getByText(/When you turn it on, mail goes out as/),ce=o.getByRole("button",{name:"Test and continue"});await l(c.getBoundingClientRect().bottom).toBeLessThan(ce.getBoundingClientRect().top)}},U={globals:{viewport:{value:"mobile",isRotated:!1}},render:()=>e.jsx(ne,{flow:t(2),...de,password:"mailbox-password",error:Ue(new We(new TypeError("Failed to fetch")))})},Ie={flow:t(2),email:"shop@example.net",imapConfig:{host:"mail.example.net",port:993,security:"tls"},smtpConfig:{host:"smtp.example.net",port:465,security:"tls"},username:"shop@example.net",password:"mailbox-password",credentialsBackLabel:"Back to the password",serversBackLabel:"Back to the password",successLabel:"Save and continue",onSuccess:()=>{},onBackToCredentials:()=>{},onBackToServers:()=>{}},g={parameters:{msw:{handlers:Ae()}},render:()=>e.jsx(Ce,{client:new be,children:e.jsx(Re,{...Ie,smtpUntested:"Not tested: sending is turned off"})}),play:async({canvasElement:r})=>{const o=he(r);await l(await o.findByText("Connection verified")).toBeVisible(),await l(o.getByText("Not tested: sending is turned off")).toBeVisible()}},le={...g,globals:{viewport:{value:"mobile",isRotated:!1}}},W={parameters:{msw:{handlers:Ae()}},render:()=>e.jsx(Ce,{client:new be,children:e.jsx(Re,{...Ie,smtpConfig:{host:"",port:587,security:"starttls"}})}),play:async({canvasElement:r})=>{const o=he(r);await l(await o.findByText("Connection verified")).toBeVisible(),await l(o.getByText(/^Not set up/)).toBeVisible()}},w={parameters:{msw:{handlers:[Me.post("/api/accounts/test-connection",()=>Be.error())]}},render:()=>e.jsx(Ce,{client:new be,children:e.jsx(Re,{...Ie})}),play:async({canvasElement:r})=>{const o=he(r);await l(await o.findByText(/Check your internet connection and try again/)).toBeVisible(),await l(o.getByRole("button",{name:"Retry"})).toBeVisible()}},me={...w,globals:{viewport:{value:"mobile",isRotated:!1}}},z={render:()=>e.jsx(ne,{flow:t(2),...de,error:"535 5.7.8 Authentication credentials invalid. this server wants the mailbox password, not your control-panel login."})},Q={render:()=>e.jsx(Se,{flow:t(3),folders:Pe(f)})},J={render:()=>e.jsx(Se,{flow:t(3),folders:[]})},$={render:()=>e.jsx(fe,{flow:t(0),failure:ye("wrongKind")})},H={render:()=>e.jsx(fe,{flow:t(0),failure:ye("newerSchema")})},q={render:()=>e.jsx(fe,{flow:t(0),failure:ye("unknownKey")})},Y={render:()=>e.jsx(fe,{flow:t(0),failure:ye("credentialField")})},X={render:()=>{const r={...a,errors:[{code:"import_write_failed",message:"the store refused the write"}]};return e.jsx(ge,{flow:t(1),results:we(r),message:p(r)?.message??"",raw:"import_write_failed: the store refused the write",nothingLanded:!r.applied})}},Z={render:()=>e.jsx(ge,{flow:t(1),results:we(a),message:p(a)?.message??"",raw:`import_write_failed: ${p(a)?.message??""}`,nothingLanded:!a.applied})},ee={render:()=>e.jsx(ge,{flow:Oe,results:we(a),message:p(a)?.message??"",raw:`import_write_failed: ${p(a)?.message??""}`,nothingLanded:!a.applied,applying:!0})},re={render:()=>e.jsx(ge,{flow:t(1),results:we(pe),message:p(pe)?.message??"",raw:`import_write_failed: ${p(pe)?.message??""}`,nothingLanded:!pe.applied})},te={render:()=>e.jsx("div",{className:"min-h-dvh bg-background p-6 font-sans",children:e.jsx(xe,{fileName:"reader-config.2026-08-28.json"})})},oe={render:()=>e.jsx("div",{className:"min-h-dvh bg-background p-6 font-sans",children:e.jsx(xe,{fileName:"reader-config.2026-08-28.json",state:"downloading"})})},se={render:()=>e.jsx("div",{className:"min-h-dvh bg-background p-6 font-sans",children:e.jsx(xe,{fileName:"reader-config.2026-08-28.json",state:"failed",error:"500 Internal Server Error — GET /config/export: sender store unreadable"})})};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  render: () => <ConfigImportWalkthrough />
}`,...h.parameters?.docs?.source},description:{story:"Full click-through: onboarding entry through to the pending folders.",...h.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  render: () => <StepWelcome flow={welcomeFlow} onStart={() => undefined} onImportConfig={() => undefined} />
}`,...y.parameters?.docs?.source},description:{story:"Onboarding: importing sits beside adding the first account, not under it.",...y.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "mobile"
    }
  },
  render: () => <StepWelcome flow={welcomeFlow} onStart={() => undefined} onImportConfig={() => undefined} />
}`,...v.parameters?.docs?.source},description:{story:"Same entry at phone width.",...v.parameters?.docs?.description}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  render: () => <StepChooseFile flow={importFlow(0)} />
}`,...x.parameters?.docs?.source},description:{story:"Drop target at rest.",...x.parameters?.docs?.description}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  render: () => <StepChooseFile flow={importFlow(0)} state="dragging" />
}`,...S.parameters?.docs?.source},description:{story:"A file is over the drop target.",...S.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  render: () => <StepChooseFile flow={importFlow(0)} file={{
    name: CONFIG_FILE_NAME,
    size: 18_432
  }} ready />
}`,...b.parameters?.docs?.source},description:{story:"A file is chosen and parsed; the check is armed, nothing has been sent.",...b.parameters?.docs?.description}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  render: () => <StepChooseFile flow={importFlow(0)} state="reading" file={{
    name: CONFIG_FILE_NAME,
    size: 18_432
  }} />
}`,...C.parameters?.docs?.source},description:{story:"The browser is still pulling the file off disk — there is nothing to send yet.",...C.parameters?.docs?.description}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  render: () => <StepChooseFile flow={importFlow(0)} state="checking" file={{
    name: CONFIG_FILE_NAME,
    size: 18_432
  }} ready />
}`,...R.parameters?.docs?.source},description:{story:"The dry run is in flight against the server.",...R.parameters?.docs?.description}}};F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  render: () => <StepChooseFile flow={importFlow(0)} file={{
    name: "vakantiefotos.zip",
    size: 4_194_304
  }} failure={{
    title: "That file is not JSON",
    explanation: "vakantiefotos.zip could not be read as JSON at all, so there is nothing in it to import.",
    fix: "Pick the .json file written by Settings › Advanced, or by remit config save.",
    raw: "Unexpected token 'P', \\"PK...\\" is not valid JSON"
  }} />
}`,...F.parameters?.docs?.source},description:{story:"A file that is not JSON at all, refused before anything leaves the browser.",...F.parameters?.docs?.description}}};N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  render: () => <StepDryRunReport flow={importFlow(1)} sections={dryRunSections} fileName={CONFIG_FILE_NAME} warnings={dryRunReport.warnings.map(warning => warning.message)} />
}`,...N.parameters?.docs?.source},description:{story:`The dry run: every section with a per-entry verdict, and a stated reason
under everything that will not land.`,...N.parameters?.docs?.description}}};j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  render: () => <StepDryRunReport flow={importFlow(1)} sections={groupReportSections(cleanRunReport.items)} fileName={CONFIG_FILE_NAME} />
}`,...j.parameters?.docs?.source},description:{story:"A fresh instance — the same file with nothing to skip or reject.",...j.parameters?.docs?.description}}};I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  render: () => <StepDryRunReport flow={writingFlow} sections={dryRunSections} fileName={CONFIG_FILE_NAME} applying />
}`,...I.parameters?.docs?.source},description:{story:"The apply is in flight; the control says so rather than going quiet.",...I.parameters?.docs?.description}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  render: () => <StepDryRunReport flow={importFlow(1)} sections={groupReportSections([...dryRunReport.items, {
    section: "messageDecisions",
    key: "3.412 message labels",
    verdict: "created"
  }])} fileName={CONFIG_FILE_NAME} />
}`,...T.parameters?.docs?.source},description:{story:`A file from a newer Reader carrying a section this one does not know. It gets
its own heading rather than being filed under a section we recognise, because
telling someone their settings landed somewhere they did not is the failure
the whole format exists to prevent.`,...T.parameters?.docs?.description}}};P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "mobile"
    }
  },
  render: () => <StepDryRunReport flow={importFlow(1)} sections={dryRunSections} fileName={CONFIG_FILE_NAME} />
}`,...P.parameters?.docs?.source},description:{story:"Dry run at phone width — the verdict badges wrap rather than clip.",...P.parameters?.docs?.description}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "laptopShort"
    }
  },
  render: () => <StepDryRunReport flow={importFlow(1)} sections={groupReportSections(Array.from({
    length: 6
  }, () => dryRunReport.items).flat())} fileName={CONFIG_FILE_NAME} />
}`,...k.parameters?.docs?.source},description:{story:`A household's worth of rules and senders, on the 1512×827 laptop where this
report was found running off the bottom of the screen with "Import n changes"
unreachable below it (#1021). The report scrolls inside the card; the
verdict summary at the top and the import button at the bottom both stay put.`,...k.parameters?.docs?.description}}};A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  render: () => <StepDryRunReport flow={importFlow(1)} sections={dryRunSections} fileName={CONFIG_FILE_NAME} warnings={["This preview merges into the configuration already here. Existing accounts get the file's server settings, and an account whose server changes may need its password again. Nothing changes until you apply."]} />
}`,...A.parameters?.docs?.source},description:{story:"The warning is part of the preview, alongside every proposed change.",...A.parameters?.docs?.description}}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  render: () => <StepCredentialsOverview flow={importFlow(2)} accounts={importedAccounts} />
}`,...E.parameters?.docs?.source},description:{story:"Two of three accounts cannot sync until someone signs in.",...E.parameters?.docs?.description}}};_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  render: () => <StepCredentialsOverview flow={importFlow(2)} accounts={accountsAllPending} />
}`,..._.parameters?.docs?.source},description:{story:"Straight after the import: no account has credentials yet.",..._.parameters?.docs?.description}}};O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  render: () => <StepCredentialsOverview flow={importFlow(2)} accounts={undefined} />
}`,...O.parameters?.docs?.source},description:{story:"The import is done and the accounts are being read again.",...O.parameters?.docs?.description}}};L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  render: () => <StepCredentialsOverview flow={importFlow(2)} accounts={undefined} readFailure={{
    error: new Error("The server did not answer."),
    onRetry: () => undefined
  }} />
}`,...L.parameters?.docs?.source},description:{story:"The accounts could not be read after the import.",...L.parameters?.docs?.description}}};B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  render: () => <StepCredentialsOverview flow={importFlow(2)} accounts={accountsOneFailed} />
}`,...B.parameters?.docs?.source},description:{story:"A password was entered and the server refused it — the row says why.",...B.parameters?.docs?.description}}};D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  render: () => <StepCredentialsOverview flow={importFlow(2)} accounts={accountsAllConnected} />
}`,...D.parameters?.docs?.source},description:{story:"Every account connected — the step is finally satisfiable.",...D.parameters?.docs?.description}}};K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  render: () => <div className="min-h-dvh bg-background p-6 font-sans">
            <div className="max-w-2xl">
                <AccountCredentialsList accounts={accountsOneFailed} />
            </div>
        </div>
}`,...K.parameters?.docs?.source},description:{story:"The same account rows as they read in Settings, outside the wizard.",...K.parameters?.docs?.description}}};G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  render: () => <CredentialsStep flow={importFlow(2)} {...passwordStepProps} />
}`,...G.parameters?.docs?.source},description:{story:"Password entry for one imported IMAP account.",...G.parameters?.docs?.description}}};V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  render: () => <CredentialsStep flow={importFlow(2)} {...passwordStepProps} smtpLogin={{
    username: "sender@example.net",
    host: "smtp.example.net"
  }} />
}`,...V.parameters?.docs?.source},description:{story:"The account sends with a login of its own, so it needs both passwords.",...V.parameters?.docs?.description}}};M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "mobileNarrow",
      isRotated: false
    }
  },
  render: () => <div className="flex h-105 flex-col">
            <CredentialsStep flow={importFlow(2)} {...passwordStepProps} smtpLogin={{
      username: "sender@example.net",
      host: "smtp.example.net",
      isOff: true
    }} />
        </div>,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    canvas.getByLabelText("Password for sending mail").focus();
    const sentence = canvas.getByText(/When you turn it on, mail goes out as/);
    const button = canvas.getByRole("button", {
      name: "Test and continue"
    });
    await expect(sentence.getBoundingClientRect().bottom).toBeLessThan(button.getBoundingClientRect().top);
  }
}`,...M.parameters?.docs?.source},description:{story:"A narrow phone with the keyboard open: what the field is for stays readable.",...M.parameters?.docs?.description}}};U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "mobile",
      isRotated: false
    }
  },
  render: () => <CredentialsStep flow={importFlow(2)} {...passwordStepProps} password="mailbox-password" error={whyItFailed(new NetworkError(new TypeError("Failed to fetch")))} />
}`,...U.parameters?.docs?.source},description:{story:"The connection was lost while the passwords were saved.",...U.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  parameters: {
    msw: {
      handlers: onboardingHandlers()
    }
  },
  render: () => <QueryClientProvider client={new QueryClient()}>
            <ConnectionTestStep {...connectionTestProps} smtpUntested="Not tested: sending is turned off" />
        </QueryClientProvider>,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Connection verified")).toBeVisible();
    await expect(canvas.getByText("Not tested: sending is turned off")).toBeVisible();
  }
}`,...g.parameters?.docs?.source},description:{story:"Sending is turned off, so only the server for reading mail gets a check.",...g.parameters?.docs?.description}}};le.parameters={...le.parameters,docs:{...le.parameters?.docs,source:{originalSource:`{
  ...ConnectionTestSendingOff,
  globals: {
    viewport: {
      value: "mobile",
      isRotated: false
    }
  }
}`,...le.parameters?.docs?.source}}};W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  parameters: {
    msw: {
      handlers: onboardingHandlers()
    }
  },
  render: () => <QueryClientProvider client={new QueryClient()}>
            <ConnectionTestStep {...connectionTestProps} smtpConfig={{
      host: "",
      port: 587,
      security: "starttls"
    }} />
        </QueryClientProvider>,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Connection verified")).toBeVisible();
    await expect(canvas.getByText(/^Not set up/)).toBeVisible();
  }
}`,...W.parameters?.docs?.source},description:{story:"No server for sending, so there was nothing to test and it gets no check.",...W.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  parameters: {
    msw: {
      handlers: [http.post("/api/accounts/test-connection", () => HttpResponse.error())]
    }
  },
  render: () => <QueryClientProvider client={new QueryClient()}>
            <ConnectionTestStep {...connectionTestProps} />
        </QueryClientProvider>,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText(/Check your internet connection and try again/)).toBeVisible();
    await expect(canvas.getByRole("button", {
      name: "Retry"
    })).toBeVisible();
  }
}`,...w.parameters?.docs?.source},description:{story:"Remit didn't answer, so neither mail server is marked.",...w.parameters?.docs?.description}}};me.parameters={...me.parameters,docs:{...me.parameters?.docs,source:{originalSource:`{
  ...ConnectionTestNoAnswer,
  globals: {
    viewport: {
      value: "mobile",
      isRotated: false
    }
  }
}`,...me.parameters?.docs?.source}}};z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  render: () => <CredentialsStep flow={importFlow(2)} {...passwordStepProps} error="535 5.7.8 Authentication credentials invalid. this server wants the mailbox password, not your control-panel login." />
}`,...z.parameters?.docs?.source},description:{story:"Retry after a refused password: the server's own words, then the fix.",...z.parameters?.docs?.description}}};Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  render: () => <StepPendingFolders flow={importFlow(3)} folders={pendingFolders(dryRunReport)} />
}`,...Q.parameters?.docs?.source},description:{story:"Imported settings that name folders discovery has not produced yet.",...Q.parameters?.docs?.description}}};J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  render: () => <StepPendingFolders flow={importFlow(3)} folders={[]} />
}`,...J.parameters?.docs?.source},description:{story:"Nothing left waiting: every folder the file named already resolved.",...J.parameters?.docs?.description}}};$.parameters={...$.parameters,docs:{...$.parameters?.docs,source:{originalSource:`{
  render: () => <StepFileRejected flow={importFlow(0)} failure={rejectionFor("wrongKind")} />
}`,...$.parameters?.docs?.source},description:{story:"Not a Reader config file at all.",...$.parameters?.docs?.description}}};H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  render: () => <StepFileRejected flow={importFlow(0)} failure={rejectionFor("newerSchema")} />
}`,...H.parameters?.docs?.source},description:{story:"Written by a newer Reader — update before importing.",...H.parameters?.docs?.description}}};q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  render: () => <StepFileRejected flow={importFlow(0)} failure={rejectionFor("unknownKey")} />
}`,...q.parameters?.docs?.source},description:{story:"Keys this version does not know: refused rather than silently ignored.",...q.parameters?.docs?.description}}};Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  render: () => <StepFileRejected flow={importFlow(0)} failure={rejectionFor("credentialField")} />
}`,...Y.parameters?.docs?.source},description:{story:"The file carries a password: rejected outright, never quietly stripped.",...Y.parameters?.docs?.description}}};X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  render: () => {
    const report = {
      ...partialImportReport,
      errors: [{
        code: "import_write_failed",
        message: "the store refused the write"
      }]
    };
    return <StepPartialImport flow={importFlow(1)} results={sectionResults(report)} message={writeFailure(report)?.message ?? ""} raw="import_write_failed: the store refused the write" nothingLanded={!report.applied} />;
  }
}`,...X.parameters?.docs?.source},description:{story:`The same stop, with a server that did not say where. Nothing here may read
"landed": the reader has to go and look, and the screen says so.`,...X.parameters?.docs?.description}}};Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:'{\n  render: () => <StepPartialImport flow={importFlow(1)} results={sectionResults(partialImportReport)} message={writeFailure(partialImportReport)?.message ?? ""} raw={`import_write_failed: ${writeFailure(partialImportReport)?.message ?? ""}`} nothingLanded={!partialImportReport.applied} />\n}',...Z.parameters?.docs?.source},description:{story:"An import that stopped half-way, saying exactly what landed.",...Z.parameters?.docs?.description}}};ee.parameters={...ee.parameters,docs:{...ee.parameters?.docs,source:{originalSource:'{\n  render: () => <StepPartialImport flow={writingFlow} results={sectionResults(partialImportReport)} message={writeFailure(partialImportReport)?.message ?? ""} raw={`import_write_failed: ${writeFailure(partialImportReport)?.message ?? ""}`} nothingLanded={!partialImportReport.applied} applying />\n}',...ee.parameters?.docs?.source},description:{story:"The retry is in flight; both buttons wait for the server.",...ee.parameters?.docs?.description}}};re.parameters={...re.parameters,docs:{...re.parameters?.docs,source:{originalSource:'{\n  render: () => <StepPartialImport flow={importFlow(1)} results={sectionResults(nothingLandedImportReport)} message={writeFailure(nothingLandedImportReport)?.message ?? ""} raw={`import_write_failed: ${writeFailure(nothingLandedImportReport)?.message ?? ""}`} nothingLanded={!nothingLandedImportReport.applied} />\n}',...re.parameters?.docs?.source},description:{story:`The same stop with no section written — the first write was the one that
failed. No section may carry a
tick, and the screen counts nothing as landed.`,...re.parameters?.docs?.description}}};te.parameters={...te.parameters,docs:{...te.parameters?.docs,source:{originalSource:`{
  render: () => <div className="min-h-dvh bg-background p-6 font-sans">
            <ConfigExportCard fileName="reader-config.2026-08-28.json" />
        </div>
}`,...te.parameters?.docs?.source},description:{story:"Settings → Advanced: the export half of the pair.",...te.parameters?.docs?.description}}};oe.parameters={...oe.parameters,docs:{...oe.parameters?.docs,source:{originalSource:`{
  render: () => <div className="min-h-dvh bg-background p-6 font-sans">
            <ConfigExportCard fileName="reader-config.2026-08-28.json" state="downloading" />
        </div>
}`,...oe.parameters?.docs?.source},description:{story:"The export is being read; the button says so rather than going quiet.",...oe.parameters?.docs?.description}}};se.parameters={...se.parameters,docs:{...se.parameters?.docs,source:{originalSource:`{
  render: () => <div className="min-h-dvh bg-background p-6 font-sans">
            <ConfigExportCard fileName="reader-config.2026-08-28.json" state="failed" error="500 Internal Server Error — GET /config/export: sender store unreadable" />
        </div>
}`,...se.parameters?.docs?.source},description:{story:"The export failed — a dead download button would be the worse outcome.",...se.parameters?.docs?.description}}};const wt=["Walkthrough","OnboardingEntry","OnboardingEntryPhone","ChooseFile","ChooseFileDragging","ChooseFileChosen","ChooseFileReading","ChooseFileChecking","ChooseFileNotJson","DryRunReport","DryRunReportCleanInstance","DryRunReportApplying","DryRunReportUnknownSection","DryRunReportPhone","DryRunReportLongShortViewport","AlreadyConfigured","CredentialsOverview","CredentialsOverviewAllPending","CredentialsOverviewLoading","CredentialsOverviewNotRead","CredentialsOverviewSignInFailed","CredentialsOverviewComplete","AccountsNeedingCredentialsInSettings","AccountPassword","AccountPasswordForSending","AccountPasswordForSendingKeyboard","AccountPasswordNotSaved","ConnectionTestSendingOff","ConnectionTestSendingOffPhone","ConnectionTestSendingNotSetUp","ConnectionTestNoAnswer","ConnectionTestNoAnswerPhone","AccountPasswordRejected","PendingFolders","PendingFoldersNone","RejectedWrongFileKind","RejectedNewerSchema","RejectedUnknownKey","RejectedCredentialField","PartiallyLandedImportUnnamed","PartiallyLandedImport","PartiallyLandedImportRetrying","NothingLandedImport","ExportCard","ExportCardDownloading","ExportCardFailed"];export{G as AccountPassword,V as AccountPasswordForSending,M as AccountPasswordForSendingKeyboard,U as AccountPasswordNotSaved,z as AccountPasswordRejected,K as AccountsNeedingCredentialsInSettings,A as AlreadyConfigured,x as ChooseFile,R as ChooseFileChecking,b as ChooseFileChosen,S as ChooseFileDragging,F as ChooseFileNotJson,C as ChooseFileReading,w as ConnectionTestNoAnswer,me as ConnectionTestNoAnswerPhone,W as ConnectionTestSendingNotSetUp,g as ConnectionTestSendingOff,le as ConnectionTestSendingOffPhone,E as CredentialsOverview,_ as CredentialsOverviewAllPending,D as CredentialsOverviewComplete,O as CredentialsOverviewLoading,L as CredentialsOverviewNotRead,B as CredentialsOverviewSignInFailed,N as DryRunReport,I as DryRunReportApplying,j as DryRunReportCleanInstance,k as DryRunReportLongShortViewport,P as DryRunReportPhone,T as DryRunReportUnknownSection,te as ExportCard,oe as ExportCardDownloading,se as ExportCardFailed,re as NothingLandedImport,y as OnboardingEntry,v as OnboardingEntryPhone,Z as PartiallyLandedImport,ee as PartiallyLandedImportRetrying,X as PartiallyLandedImportUnnamed,Q as PendingFolders,J as PendingFoldersNone,Y as RejectedCredentialField,H as RejectedNewerSchema,q as RejectedUnknownKey,$ as RejectedWrongFileKind,h as Walkthrough,wt as __namedExportsOrder,gt as default};
