import{ax as u,ay as x,a0 as f,J as p}from"./index-B4rPcfZx.js";function l(a){return`"${String(a??"").replace(/"/g,'""')}"`}function $(a){const e=["Autor","Mensagem","Status","Resposta do Casal","Data"],r=a.map(n=>[n.nome,n.mensagem,n.status,n.resposta??"",n.criado_em]);return"\uFEFF"+[e,...r].map(n=>n.map(l).join(";")).join(`
`)}function h(a,e){const r=["Origem","Item","Convidado","Valor (R$)","Valor Extra (R$)","Status","Mensagem","Contato","Data"],n=[...a.map(t=>["Lista de Presentes",t.nome_presente,t.nome_convidado,t.valor.toFixed(2),(t.valor_extra??0).toFixed(2),t.status,t.mensagem,t.contato_convidado,t.criado_em]),...e.map(t=>["Gravata Digital","Gravata",t.nome_convidado,t.valor.toFixed(2),"0.00",t.status,t.mensagem,t.contato_convidado,t.criado_em])];return"\uFEFF"+[r,...n].map(t=>t.map(l).join(";")).join(`
`)}function _(a){return JSON.stringify(a,null,2)}function s(a){return String(a??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function y(a){var c;const e=a.casamento,r=((c=e.cores)==null?void 0:c.primaria)||"#B08D57",n=u(e.nome_1,e.nome_2,e.monograma_iniciais),t=x({initials:n,style:e.monograma_estilo??"classico",primaryColor:r}),i=a.recados.filter(o=>o.status==="aprovado"),m=a.confirmacoes.filter(o=>o.vai_comparecer),g=a.contribuicoes.reduce((o,d)=>o+d.valor+(d.valor_extra??0),0),v=a.gravata_contribuicoes.reduce((o,d)=>o+d.valor,0);return`<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Recordação — ${s(e.nome_1)} &amp; ${s(e.nome_2)}</title>
  <style>
    @page { size: A4; margin: 18mm; }
    body { font-family: Georgia, 'Times New Roman', serif; color: #292524; background: #fff; margin: 0; line-height: 1.6; }
    .cover { text-align: center; padding: 48px 24px; border: 2px solid ${r}; border-radius: 16px; page-break-after: always; }
    .cover h1 { font-size: 36px; margin: 16px 0 8px; color: #1c1917; }
    .cover p { color: #57534e; font-size: 15px; }
    .section { margin-bottom: 32px; }
    .section h2 { font-size: 22px; color: ${r}; border-bottom: 1px solid #e7e5e4; padding-bottom: 6px; margin-bottom: 14px; }
    .card { border: 1px solid #e7e5e4; border-radius: 10px; padding: 12px 14px; margin-bottom: 10px; break-inside: avoid; }
    .meta { font-family: sans-serif; font-size: 12px; color: #78716c; }
    .reply { margin-top: 8px; padding-left: 10px; border-left: 3px solid ${r}; font-style: italic; font-size: 14px; }
    .stats { display: flex; gap: 16px; justify-content: center; flex-wrap: wrap; margin-top: 24px; font-family: sans-serif; font-size: 13px; }
    .stat { border: 1px solid #e7e5e4; border-radius: 10px; padding: 10px 16px; min-width: 120px; }
    .stat strong { display: block; font-size: 18px; color: ${r}; }
    @media print { .no-print { display: none !important; } }
  </style>
</head>
<body>
  <div class="no-print" style="background:#FAF8F5;padding:12px 20px;border-bottom:1px solid #e7e5e4;display:flex;justify-content:space-between;align-items:center;font-family:sans-serif;font-size:13px;">
    <span>Recordação do site <strong>${s(e.nome_1)} &amp; ${s(e.nome_2)}</strong> — use Imprimir &gt; Salvar como PDF.</span>
    <button onclick="window.print()" style="background:${r};color:#fff;border:none;border-radius:999px;padding:8px 18px;cursor:pointer;font-weight:600;">Imprimir / Salvar PDF</button>
  </div>

  <div class="cover">
    <div style="width:130px;margin:0 auto;">${t}</div>
    <h1>${s(e.nome_1)} &amp; ${s(e.nome_2)}</h1>
    <p>${s(f(e.data))}</p>
    <p style="max-width:520px;margin:18px auto 0;">${s(e.mensagem_boas_vindas||"")}</p>
    <div class="stats">
      <div class="stat"><strong>${m.length}</strong>Confirmações</div>
      <div class="stat"><strong>${i.length}</strong>Recados</div>
      <div class="stat"><strong>${p(g+v)}</strong>Presentes &amp; Gravata</div>
    </div>
  </div>

  ${e.historia_texto?`<div class="section">
    <h2>${s(e.historia_titulo||"Nossa História")}</h2>
    <p style="white-space:pre-line;">${s(e.historia_texto)}</p>
  </div>`:""}

  ${a.linha_tempo.length>0?`<div class="section">
    <h2>Cronograma do Grande Dia</h2>
    ${a.linha_tempo.map(o=>`<div class="card">
      <strong>${s(o.hora)} — ${s(o.titulo)}</strong>
      ${o.local?`<div class="meta">${s(o.local)}</div>`:""}
      ${o.descricao?`<p style="margin:6px 0 0;">${s(o.descricao)}</p>`:""}
    </div>`).join("")}
  </div>`:""}

  <div class="section">
    <h2>Livro de Recados (${i.length})</h2>
    ${i.length===0?"<p class='meta'>Nenhum recado aprovado ainda.</p>":i.map(o=>`<div class="card">
          <strong>${s(o.nome)}</strong>
          <p style="margin:6px 0 0;">${s(o.mensagem)}</p>
          ${o.resposta??""?`<div class="reply">Resposta do casal: ${s(o.resposta??"")}</div>`:""}
        </div>`).join("")}
  </div>

  <div class="section">
    <h2>Presentes &amp; Gravata Digital</h2>
    ${a.contribuicoes.length+a.gravata_contribuicoes.length===0?"<p class='meta'>Nenhuma contribuição registrada.</p>":[...a.contribuicoes.map(o=>`<div class="card">
            <strong>${s(o.nome_convidado)}</strong> — ${s(o.nome_presente)} (${p(o.valor+(o.valor_extra??0))})
            ${o.mensagem?`<p style="margin:4px 0 0;">"${s(o.mensagem)}"</p>`:""}
          </div>`),...a.gravata_contribuicoes.map(o=>`<div class="card">
            <strong>${s(o.nome_convidado)}</strong> — Gravata Digital (${p(o.valor)})
            ${o.mensagem?`<p style="margin:4px 0 0;">"${s(o.mensagem)}"</p>`:""}
          </div>`)].join("")}
  </div>
</body>
</html>`}function w(a,e,r){const n=new Blob([e],{type:r}),t=URL.createObjectURL(n),i=document.createElement("a");i.href=t,i.download=a,document.body.appendChild(i),i.click(),document.body.removeChild(i),setTimeout(()=>URL.revokeObjectURL(t),1e3)}export{$ as a,y as b,h as c,_ as s,w as t};
