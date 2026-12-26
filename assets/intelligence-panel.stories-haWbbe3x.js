import{j as S}from"./iframe-CupnK-LR.js";import{I as b}from"./intelligence-panel-CmJA5sgR.js";import{S as k}from"./spam-verdict-panel-B4LS3IB2.js";import"./preload-helper-PPVm8Dsz.js";import"./category-presentation-BH8V4nx6.js";import"./bell-off-HI6NVE6b.js";import"./createLucideIcon-DFQQEYhr.js";import"./sparkles-ewSvKJBF.js";import"./star-oWyN1JBF.js";import"./cn-9uPUWyqs.js";import"./calendar-days-DYYRIxZZ.js";import"./reply-Bq2LE81h.js";import"./globe-BLbXrCQc.js";import"./mail-DfVncj5I.js";import"./repeat-Bi3aTNPE.js";import"./calendar-color-B3b52UcH.js";import"./calendar-invite-card-CUIx74Ia.js";import"./calendar-BEjoeIRa.js";import"./check-DbeHJhw9.js";import"./clock-dlK01FE0.js";import"./map-pin--xDLZOMX.js";import"./trash-PLN4anYc.js";import"./x-B7EjNfBT.js";import"./calendar-clash-strip-K5eD3ucs.js";import"./triangle-alert-DZtnsUo5.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./calendar-parse-badge-CS_hikP-.js";import"./file-text-CH2L6TZi.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./button-link-D9aA2oKO.js";import"./alert-CUDljE4a.js";import"./rsvp-badge-ChtuYw-o.js";import"./minus-DX3fGSLu.js";import"./calendar-slot-offers-BYsnacQI.js";import"./calendar-suggestion-list-CZI2kXok.js";import"./empty-Bz_4lrTG.js";import"./event-suggestion-card-Ver4jFC6.js";import"./plus-D9iBd2RS.js";import"./blocked-reason-DhapV0vJ.js";import"./enums-DnN4MaBU.js";import"./badge-BS4pm0_1.js";import"./sender-avatar-BdEYjS5N.js";import"./avatar-DLrUXdg2.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./tabs-CyBH9rsH.js";import"./useControlled-B6t5pF-q.js";import"./CompositeList-CKemDRWv.js";import"./reason-parts-FpouY41m.js";import"./isElementDisabled-CwHw_lZC.js";import"./composite-f_NqReR6.js";import"./composite-DfJs4YWh.js";import"./DirectionContext-ABOZY7Yp.js";import"./useBaseUiId-C9QItP5R.js";import"./useCompositeItem-B0qzefNb.js";import"./inertValue-C8JTnffY.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./spam-row-marker-Dqevu4Ll.js";import"./label-chip-D8mFnXnb.js";import"./label-color-BDJ-ZUeE.js";const h={state:"Set",cleanBelow:.4,spamAt:.85},R={labelId:"label-spam",name:"Spam",color:"Orange"},u=(n,l,f=[])=>({name:n,symbol:n,score:l,options:f}),x={state:"Checked",score:.72,action:"Warn",kind:"Spam",modelOutcome:"OutOfBand",decidedBy:"Rspamd",reasons:[u("LinkTextMismatch",.3,["bank.example -> login-check.example"]),u("FirstContactDomain",.25,["sender-domain.example"]),u("ProviderSpam",.17)]},e={sender:{name:"Alex Rivera",email:"alex@example.com",trust:"wellknown",firstSeenLabel:"Jan 2025"},category:{value:"personal"},spamAction:"reportSpam"},Te={title:"Playground/Shipped/Mail/IntelligencePanel",component:b,parameters:{layout:"centered"}},r={args:{data:e}},o={args:{data:{...e,sender:{name:"Mailbox Admin",email:"missing_mailbox@missing_domain",trust:"unknown",firstSeenLabel:"today",addressUnverified:!0},category:{value:"uncategorized"}}}},t={args:{data:e,actions:{onReportSpam:()=>{}}}},a={args:{data:e,actions:{onReportSpam:()=>{}},spamCheck:S.jsx(k,{verdict:x,label:R,thresholds:h,placement:"MoveToSpam",linkComponent:({className:n,children:l})=>S.jsx("a",{href:"/settings/spam",className:n,children:l}),reportIssueHref:()=>"https://github.com/remit-mail/reader/issues/new",onNotSpam:()=>{}})}},s={args:{data:{...e,spamAction:"undoSpamReport"},actions:{onNotSpam:()=>{}}}},m={args:{data:e,actions:{onReportSpam:()=>{}},reportSpamPending:!0}},g={name:"Weekly Deals",email:"news@deals.example",trust:"unknown",firstSeenLabel:"today"},p={args:{data:{...e,sender:g,category:{value:"newsletter"},placement:{action:"MoveToInbox",confidence:"Unsure",fromPlacement:"junk",reasons:["no-confident-signal","junk-not-rescued"],dryRun:!1}},actions:{onReportSpam:()=>{}}}},i={args:{data:{...e,sender:g,category:{value:"automated"},placement:{action:"MoveToJunk",confidence:"Confident",fromPlacement:"junk",reasons:["classifier=spam"],dryRun:!1},spamAction:"notSpam"},actions:{onNotSpam:()=>{}}}},c={args:{data:e,actions:{onReportSpam:()=>{}}}},d={args:{data:{...e,spamAction:"undoSpamReport"},actions:{onNotSpam:()=>{}},notSpamPending:!0}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    data: base
  }
}`,...r.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
}`,...o.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    }
  }
}`,...t.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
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
}`,...a.parameters?.docs?.source},description:{story:"A warned message: the Spam check section sits under Sender.",...a.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      spamAction: "undoSpamReport"
    },
    actions: {
      onNotSpam: () => {}
    }
  }
}`,...s.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    },
    reportSpamPending: true
  }
}`,...m.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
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
}`,...p.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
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
}`,...i.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    }
  }
}`,...c.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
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
}`,...d.parameters?.docs?.source}}};const Ue=["Default","UnreadableSender","Reportable","WithSpamCheck","Reported","ReportSpamPending","MovedOutOfJunkUnsure","KeptInJunkByClassifier","LeftInInboxNoVerdict","NotSpamPending"];export{r as Default,i as KeptInJunkByClassifier,c as LeftInInboxNoVerdict,p as MovedOutOfJunkUnsure,d as NotSpamPending,m as ReportSpamPending,t as Reportable,s as Reported,o as UnreadableSender,a as WithSpamCheck,Ue as __namedExportsOrder,Te as default};
