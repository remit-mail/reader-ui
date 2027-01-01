import{j as n}from"./iframe-wrmODriB.js";import{a as P,I as D}from"./intelligence-panel-zYt5yUwh.js";import{c as _}from"./cn-9uPUWyqs.js";import{S as I}from"./spam-row-marker-CZhrgbiJ.js";import{B as L}from"./button-C3pL_-zL.js";import"./preload-helper-PPVm8Dsz.js";import"./category-presentation-DSVhe8pq.js";import"./layout-breakpoints-B9fiK4Ag.js";import"./use-match-media-BpMfV3et.js";import"./calendar-color-B3b52UcH.js";import"./repeat-UsH827by.js";import"./createLucideIcon-r-G-k1tZ.js";import"./mail-Dp0y4tWB.js";import"./globe-DDcAEHA3.js";import"./calendar-invite-card-6A6zBOoT.js";import"./calendar-clash-strip-B--z6b5a.js";import"./clock-DzhCmjk9.js";import"./triangle-alert-_kawEMNS.js";import"./check-C2zXITCu.js";import"./calendar-parse-badge-BgWh3pfW.js";import"./file-text-D1BRCAQg.js";import"./failure-alert-CNfo3E6S.js";import"./button-link-DiBkZBzz.js";import"./alert-B-HMsB2R.js";import"./index-BFE4cMjq.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./rsvp-badge-DmMYtCX8.js";import"./minus-CNt3r8oI.js";import"./trash-BOTUFfr_.js";import"./calendar-CJz4o8-C.js";import"./bell-off-DjfaMHtp.js";import"./calendar-slot-offers-Dd0Yyvxg.js";import"./calendar-suggestion-list-DL1oaGij.js";import"./empty-DISn1LlA.js";import"./sparkles-Bj-aTMbM.js";import"./event-suggestion-card-fhZQFPqI.js";import"./blocked-reason-D9i2WeOJ.js";import"./plus-BQReLriB.js";import"./calendar-days-2ahY0jwz.js";import"./reply-D2gmoaEf.js";import"./badge-BQFo9QPS.js";import"./useRenderElement-j4MJjc1F.js";import"./sender-avatar-DI4QIa4_.js";import"./avatar-DJohDZqT.js";import"./formatErrorMessage-ChoxhDD1.js";import"./useTimeout-CCzm40A2.js";import"./useOnMount-Cq9AWpC8.js";import"./tabs-BNP20Mnr.js";import"./useControlled-DINU6rKk.js";import"./useButton-4f5BQkbv.js";import"./CompositeList-CNNy3XjV.js";import"./reason-parts-_Kal8T7D.js";import"./CompositeRoot-DN2Ab1P2.js";import"./isElementDisabled-CwHw_lZC.js";import"./composite-DDjo2qYd.js";import"./composite-Bm-A_iuB.js";import"./DirectionContext-CdUgSuM5.js";import"./owner-CvMgaIeV.js";import"./useCompositeItem-DZwW_5ck.js";import"./inertValue-BmLeUZ14.js";import"./stateAttributesMapping-D--T85Cb.js";import"./index-DRubCVoR.js";import"./star-Da6V-JXp.js";import"./code-C4FcRASy.js";import"./label-chip-Db1DwYpC.js";import"./label-color-BDJ-ZUeE.js";const F={state:"Set",cleanBelow:.4,spamAt:.85},V={labelId:"label-spam",name:"Spam",color:"Orange"},R=(e,t,a=[])=>({name:e,symbol:e,score:t,options:a}),W={state:"Checked",score:.72,action:"Warn",kind:"Spam",modelOutcome:"OutOfBand",decidedBy:"Rspamd",reasons:[R("LinkTextMismatch",.3,["bank.example -> login-check.example"]),R("FirstContactDomain",.25,["sender-domain.example"]),R("ProviderSpam",.17)]},C={DmarcFail:"It failed the sender domain's DMARC check.",DkimDmarcFail:"The sender's domain did not sign it, and its authentication failed.",SignerMismatch:"It was signed by a different domain than its sender.",ReplyToMismatch:"Replies would go to a different domain than the sender's.",LinkTextMismatch:"A link's text shows one domain and opens another.",LinkDomainDistant:"A link leads to a domain unrelated to the sender's.",PunycodeDomain:"A domain in it is written in punycode, which can hide lookalike letters.",MixedScriptDomain:"A domain in it mixes letters from different alphabets.",ConfusableDomains:"Two different domains in it look the same.",SingleOffDomainLink:"Its only link leads away from the sender's domain.",GeneratedName:"The sender's address looks machine-generated.",FirstContactDomain:"The sender's domain has sent you nothing before.",RecentlyRegisteredDomain:"The sender's domain was registered recently.",UnknownRegistrationDate:"The sender's domain has no public registration date.",ClassifierSpam:"Remit's classifier rated it as likely spam.",ClassifierPhishing:"Remit's classifier rated it as likely phishing.",ProviderSpam:"Your provider marked it as spam.",DisplayNameForeignAddress:"The display name spells out an address at another domain.",DisplayNameLookalike:"The display name looks like a different domain's name.",ModelImpersonation:"The model judged that it claims an organisation its sender does not belong to.",ModelSpam:"The model judged it spam.",ModelClean:"The model judged it legitimate.",ListedPhishingLink:"A link in it is on a list of known phishing pages."},B=new Set(["ModelImpersonation","ModelSpam","ModelClean"]),A=e=>B.has(e.name),U="Remit ran a check this version can't describe.",H="Remit couldn't check this message",K="Only the basic checks ran",$=e=>Object.hasOwn(C,e);function q(e){return $(e)?C[e]:void 0}function J(e){if(e.modelOutcome!=="Answered")return;const t=e.reasons.find(A);if(!(!t||t.options.length===0))return t.options.join(" ")}const Y={NotConfigured:"this account has no model set up.",DailyLimit:"this account reached its daily model limit.",RateLimited:"the model provider asked Remit to slow down."};function z(e){const t=e.modelOutcome;if(!(t==="Answered"||t==="OutOfBand"))return Y[t]}const G={Unreachable:"the spam service could not be reached",TimedOut:"the spam service did not answer in time",ServiceError:"the spam service answered with an error",Unparseable:"Remit could not read the spam service's answer"},Q={NeverSpam:"You marked this sender Never in Spam.",Vip:"This sender is a VIP.",WellKnown:"You know this sender well.",KnownSender:"You have written to this sender before.",Newsletter:"It is a newsletter from a sender you already get mail from."},X=e=>`Your filter "${e}" matched it.`,Z={Spam:"Remit suspects this is spam",Phishing:"Remit suspects this message impersonates someone"},m=e=>e.toFixed(2),ee=(e,t)=>t.state==="Set"?`Score ${m(e)}. Remit warns from ${m(t.cleanBelow)} and moves to Spam from ${m(t.spamAt)}.`:`Score ${m(e)}. The spam service applies its own thresholds.`,ne="spam-check-heading",b="text-link hover:underline";function d({children:e}){return n.jsx(P,{label:"Spam check",headingId:ne,children:n.jsx("div",{className:"space-y-2 text-dense",children:e})})}function c({children:e}){return n.jsx("p",{className:"font-semibold text-foreground",children:e})}function te({score:e,thresholds:t}){const a=s=>`${Math.min(100,Math.max(0,s*100))}%`;return n.jsxs("div",{"aria-hidden":"true",className:"pt-4 pb-1",children:[n.jsxs("div",{className:"relative h-1.5 rounded-full bg-muted",children:[n.jsx("div",{className:"absolute inset-y-0 rounded-r-full bg-warning/30",style:{left:a(t.cleanBelow),right:0}}),n.jsx("div",{className:"absolute inset-y-0 rounded-r-full bg-destructive/30",style:{left:a(t.spamAt),right:0}}),[{key:"warn",value:t.cleanBelow,text:"Warn"},{key:"junk",value:t.spamAt,text:"Spam"}].map(s=>n.jsx("span",{className:"absolute -top-4 -translate-x-1/2 text-xs text-faint tabular-nums",style:{left:a(s.value)},children:`${s.text} ${m(s.value)}`},s.key)),n.jsx("span",{className:"absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-foreground",style:{left:a(e)}})]}),n.jsxs("div",{className:"mt-1 flex justify-between text-xs text-faint tabular-nums",children:[n.jsx("span",{children:"0"}),n.jsx("span",{children:"1"})]})]})}function v({text:e}){return n.jsx("code",{className:"mt-0.5 inline-block max-w-full break-all rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground",children:e})}function ae({reason:e,reportIssueHref:t}){const a=q(e.name);return a?n.jsxs("li",{children:[n.jsx("p",{className:"text-foreground",children:a}),e.options.length>0&&n.jsx(v,{text:e.options.join(", ")})]}):n.jsxs("li",{children:[n.jsx("p",{className:"text-foreground",children:U}),n.jsx(v,{text:e.symbol}),n.jsx("a",{href:t(e.symbol),target:"_blank",rel:"noopener noreferrer",className:_("ml-2 text-xs",b),children:"Report an issue"})]})}function se({verdict:e,label:t,thresholds:a,placement:s,linkComponent:N,reportIssueHref:o}){const j=J(e),w=z(e),M=e.action==="Junk"?"Remit moved this to Spam":e.action==="Warn"?Z[e.kind]:"Remit found too little to act on",O=e.action!=="None"&&s==="WarnOnly"&&a.state==="Set"&&e.score>=a.spamAt;return n.jsxs(d,{children:[n.jsx(c,{children:M}),t&&e.action!=="None"&&n.jsx(I,{label:t,suspected:e.action==="Warn"}),n.jsx("p",{className:"text-muted-foreground",children:ee(e.score,a)}),a.state==="Set"&&n.jsx(te,{score:e.score,thresholds:a}),n.jsxs("div",{children:[n.jsx("h4",{className:"text-xs font-semibold text-foreground",children:"Why"}),n.jsx("ul",{className:"mt-1 list-disc space-y-1.5 pl-4 marker:text-faint",children:e.reasons.filter(p=>!A(p)).map(p=>n.jsx(ae,{reason:p,reportIssueHref:o},p.symbol))})]}),j!==void 0&&n.jsxs("div",{className:"text-muted-foreground",children:[n.jsx("p",{children:"Remit asked the model. It said:"}),n.jsx("blockquote",{className:"mt-0.5 border-l-2 border-border pl-2 italic",children:j})]}),w!==void 0&&n.jsx("p",{className:"text-muted-foreground",children:`${K}: ${w}`}),O&&n.jsxs("p",{className:"text-muted-foreground",children:["The score reached your Spam threshold. Spam is set to Warn only, so it stays here."," ",n.jsx(N,{target:{kind:"SpamSettings"},className:b,children:"Change in Spam & phishing settings"})]})]})}function re({verdict:e,label:t,filterName:a,linkComponent:s,onNotSpam:N}){const{screen:o}=e;return o.rule==="ReportedSender"?n.jsxs(d,{children:[n.jsx(c,{children:"You reported this sender"}),t&&n.jsx(I,{label:t,suspected:!1}),n.jsx("p",{className:"text-muted-foreground",children:"Remit sent their mail to Spam without checking it."}),n.jsx(L,{variant:"secondary",onClick:N,children:"Not spam"})]}):o.rule==="Filter"?n.jsxs(d,{children:[n.jsx(c,{children:"Remit skipped the spam check"}),n.jsx("p",{className:"text-muted-foreground",children:a?X(a):"One of your filters matched it."}),n.jsx(s,{target:{kind:"Filter",filterId:o.filterId},className:b,children:"Open the filter in Settings"})]}):n.jsxs(d,{children:[n.jsx(c,{children:"Remit skipped the spam check"}),n.jsx("p",{className:"text-muted-foreground",children:Q[o.rule]}),o.rule==="NeverSpam"&&n.jsx(s,{target:{kind:"NeverInSpamSenders"},className:b,children:"Manage in Senders & Rules"})]})}function T(e){const{verdict:t}=e;return t.state==="ScreenedOut"?n.jsx(re,{...e,verdict:t}):t.state==="Failed"?n.jsxs(d,{children:[n.jsx(c,{children:H}),n.jsx("p",{className:"text-muted-foreground",children:`The spam check failed: ${G[t.kind]}.`})]}):n.jsx(se,{...e,verdict:t})}T.__docgenInfo={description:`The message details' Spam check section: what the check concluded, the
score against the thresholds, and one sentence per reason. Why on the
banner focuses its heading by {@link SPAM_CHECK_HEADING_ID}.`,methods:[],displayName:"SpamVerdictPanel",props:{verdict:{required:!0,tsType:{name:"union",raw:`| RemitImapSpamChecked
| RemitImapSpamFailed
| RemitImapSpamVerdictScreenedOut`,elements:[{name:"RemitImapSpamChecked"},{name:"RemitImapSpamFailed"},{name:"RemitImapSpamVerdictScreenedOut"}]},description:""},label:{required:!1,tsType:{name:"LabelChipData"},description:"The Remit label the message carries, when it carries one."},thresholds:{required:!0,tsType:{name:"RemitImapSpamThresholds"},description:""},placement:{required:!0,tsType:{name:"RemitImapSpamLabelPlacement"},description:""},filterName:{required:!1,tsType:{name:"string"},description:""},linkComponent:{required:!0,tsType:{name:"signature",type:"function",raw:`(
	props: SpamVerdictLinkProps,
) => ReactElement`,signature:{arguments:[{type:{name:"SpamVerdictLinkProps"},name:"props"}],return:{name:"ReactElement"}}},description:""},reportIssueHref:{required:!0,tsType:{name:"signature",type:"function",raw:"(symbol: string) => string",signature:{arguments:[{type:{name:"string"},name:"symbol"}],return:{name:"string"}}},description:""},onNotSpam:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""}}};const r={sender:{name:"Alex Rivera",email:"alex@example.com",trust:"wellknown",firstSeenLabel:"Jan 2025"},category:{value:"personal"},spamAction:"reportSpam"},yn={title:"Design System/Mail/IntelligencePanel",component:D,parameters:{layout:"centered"}},l={args:{data:r}},u={args:{data:{...r,sender:{name:"Mailbox Admin",email:"missing_mailbox@missing_domain",trust:"unknown",firstSeenLabel:"today",addressUnverified:!0},category:{value:"uncategorized"}}}},h={args:{data:r,actions:{onReportSpam:()=>{}}}},i={args:{data:r,actions:{onReportSpam:()=>{}},spamCheck:n.jsx(T,{verdict:W,label:V,thresholds:F,placement:"MoveToSpam",linkComponent:({className:e,children:t})=>n.jsx("a",{href:"/settings/spam",className:e,children:t}),reportIssueHref:()=>"https://github.com/remit-mail/reader/issues/new",onNotSpam:()=>{}})}},S={args:{data:{...r,spamAction:"undoSpamReport"},actions:{onNotSpam:()=>{}}}},g={args:{data:r,actions:{onReportSpam:()=>{}},reportSpamPending:!0}},E={name:"Weekly Deals",email:"news@deals.example",trust:"unknown",firstSeenLabel:"today"},f={args:{data:{...r,sender:E,category:{value:"newsletter"},placement:{action:"MoveToInbox",confidence:"Unsure",fromPlacement:"junk",reasons:["no-confident-signal","junk-not-rescued"],dryRun:!1}},actions:{onReportSpam:()=>{}}}},x={args:{data:{...r,sender:E,category:{value:"automated"},placement:{action:"MoveToJunk",confidence:"Confident",fromPlacement:"junk",reasons:["classifier=spam"],dryRun:!1},spamAction:"notSpam"},actions:{onNotSpam:()=>{}}}},k={args:{data:r,actions:{onReportSpam:()=>{}}}},y={args:{data:{...r,spamAction:"undoSpamReport"},actions:{onNotSpam:()=>{}},notSpamPending:!0}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    data: base
  }
}`,...l.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      sender: {
        name: "Mailbox Admin",
        email: "missing_mailbox@missing_domain",
        trust: "unknown",
        firstSeenLabel: "today",
        addressUnverified: true
      },
      category: {
        value: "uncategorized"
      }
    }
  }
}`,...u.parameters?.docs?.source}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    }
  }
}`,...h.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    },
    spamCheck: <SpamVerdictPanel verdict={warnSpamVerdict} label={spamLabelFixture} thresholds={spamThresholdsFixture} placement="MoveToSpam" linkComponent={({
      className,
      children
    }) => <a href="/settings/spam" className={className}>
                        {children}
                    </a>} reportIssueHref={() => "https://github.com/remit-mail/reader/issues/new"} onNotSpam={() => {}} />
  }
}`,...i.parameters?.docs?.source},description:{story:"A warned message: the Spam check section sits under Sender.",...i.parameters?.docs?.description}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      spamAction: "undoSpamReport"
    },
    actions: {
      onNotSpam: () => {}
    }
  }
}`,...S.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    },
    reportSpamPending: true
  }
}`,...g.parameters?.docs?.source}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      sender: unknownSender,
      category: {
        value: "newsletter"
      },
      placement: {
        action: "MoveToInbox",
        confidence: "Unsure",
        fromPlacement: "junk",
        reasons: ["no-confident-signal", "junk-not-rescued"],
        dryRun: false
      }
    },
    actions: {
      onReportSpam: () => {}
    }
  }
}`,...f.parameters?.docs?.source}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      sender: unknownSender,
      category: {
        value: "automated"
      },
      placement: {
        action: "MoveToJunk",
        confidence: "Confident",
        fromPlacement: "junk",
        reasons: ["classifier=spam"],
        dryRun: false
      },
      spamAction: "notSpam"
    },
    actions: {
      onNotSpam: () => {}
    }
  }
}`,...x.parameters?.docs?.source}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    }
  }
}`,...k.parameters?.docs?.source}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      spamAction: "undoSpamReport"
    },
    actions: {
      onNotSpam: () => {}
    },
    notSpamPending: true
  }
}`,...y.parameters?.docs?.source}}};const bn=["Default","UnreadableSender","Reportable","WithSpamCheck","Reported","ReportSpamPending","MovedOutOfJunkUnsure","KeptInJunkByClassifier","LeftInInboxNoVerdict","NotSpamPending"];export{l as Default,x as KeptInJunkByClassifier,k as LeftInInboxNoVerdict,f as MovedOutOfJunkUnsure,y as NotSpamPending,g as ReportSpamPending,h as Reportable,S as Reported,u as UnreadableSender,i as WithSpamCheck,bn as __namedExportsOrder,yn as default};
