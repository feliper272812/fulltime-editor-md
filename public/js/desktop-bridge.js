(function () {
  'use strict';

  const handlesExternos = new Map();
  const md = window.MarkdownItLib ? window.MarkdownItLib({ html: true, linkify: true, typographer: true }) : null;

  function renderizarMarkdown(texto) {
    if (!md) return '<pre>' + String(texto || '').replace(/</g, '&lt;') + '</pre>';
    const doc = new DOMParser().parseFromString(md.render(String(texto || '')), 'text/html');
    doc.querySelectorAll('script, iframe, object, embed, form').forEach(el => el.remove());
    return doc.body.innerHTML;
  }

  function jsonResp(dados, status = 200) {
    return new Response(JSON.stringify(dados), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  const fetchOriginal = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const url = typeof input === 'string' ? input : (input?.url || '');
    const metodo = (init.method || 'GET').toUpperCase();

    if (url.includes('/markdown-editor/api/preview') && metodo === 'POST') {
      let texto = '';
      if (typeof init.body === 'string') {
        try { const o = JSON.parse(init.body); texto = o.content ?? o.markdown ?? ''; }
        catch { texto = init.body; }
      }
      return jsonResp({ sucesso: true, html: renderizarMarkdown(texto) });
    }

    if (url.includes('/markdown-editor/api/files/')) {
      const nome = decodeURIComponent(url.split('/markdown-editor/api/files/')[1].split('?')[0]);
      if (handlesExternos.has(nome)) {
        const handle = handlesExternos.get(nome);
        if (metodo === 'GET') {
          const content = await (await handle.getFile()).text();
          return jsonResp({ sucesso: true, file: nome, content });
        }
        if (metodo === 'PUT' || metodo === 'POST') {
          const body = JSON.parse(init.body || '{}');
          const w = await handle.createWritable();
          await w.write(String(body.content ?? ''));
          await w.close();
          return jsonResp({ sucesso: true, file: nome });
        }
      }
    }

    if (url.includes('/markdown-editor/api/images') && metodo === 'POST' && init.body instanceof FormData) {
      const arquivo = init.body.get('image');
      if (!arquivo) return jsonResp({ sucesso: false, mensagem: 'Nenhuma imagem selecionada.' }, 400);
      const dataUrl = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(arquivo); });
      return jsonResp({ sucesso: true, path: dataUrl, label: arquivo.name });
    }

    return fetchOriginal(input, init);
  };
  async function carregarLista(selecionarNome = '') {
    const select = document.getElementById('markdown-file');
    const textarea = document.getElementById('markdown-content');
    if (!select || !textarea) return;

    const resp = await fetchOriginal('/api/files');
    const dados = await resp.json();
    const lista = Array.isArray(dados.files) ? dados.files : [];

    for (const nomeExt of handlesExternos.keys()) {
      if (!lista.includes(nomeExt)) lista.unshift(nomeExt);
    }

    select.innerHTML = '';
    lista.forEach(nome => {
      const opt = document.createElement('option');
      opt.value = nome;
      opt.textContent = nome;
      select.appendChild(opt);
    });

    if (!lista.length) return;
    const alvo = selecionarNome && lista.includes(selecionarNome) ? selecionarNome : lista[0];
    select.value = alvo;
    select.disabled = false;
    ['save-markdown', 'export-pdf', 'export-png', 'export-slides'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.disabled = false;
    });

    const rArq = await window.fetch(`/markdown-editor/api/files/${encodeURIComponent(alvo)}`);
    const dArq = await rArq.json();
    textarea.value = dArq.content || '';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function configurarBotoes() {
    document.getElementById('btn-open-md')?.addEventListener('click', async () => {
      if (!window.showOpenFilePicker) return;
      try {
        const [handle] = await window.showOpenFilePicker({
          types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md', '.markdown', '.txt'] } }]
        });
        handlesExternos.set(handle.name, handle);
        await carregarLista(handle.name);
      } catch {}
    });

    document.getElementById('btn-new-md')?.addEventListener('click', async () => {
      if (!window.showSaveFilePicker) return;
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: 'Novo-Documento.md',
          types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md'] } }]
        });
        const w = await handle.createWritable();
        await w.write(`# ${handle.name.replace(/\.md$/i, '')}\n\n`);
        await w.close();
        handlesExternos.set(handle.name, handle);
        await carregarLista(handle.name);
      } catch {}
    });

    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      const html = document.documentElement;
      const atual = html.getAttribute('data-bs-theme') || 'light';
      html.setAttribute('data-bs-theme', atual === 'dark' ? 'light' : 'dark');
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    configurarBotoes();
    await carregarLista();
  });
})();