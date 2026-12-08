/* =========================================================
  ARQUIVO: public/js/desktop-bridge.js
  PONTE NATIVA NEUTRALINOJS PARA O EDITOR MARKDOWN PORTÁTIL
  Autor: Felipe Rodrigues - FullTime Technology (2026)
========================================================= */
(function () {
  'use strict';

  const md = window.MarkdownItLib ? window.MarkdownItLib({
    html: true,
    linkify: true,
    typographer: true,
    breaks: false
  }) : null;

  let pastaTrabalho = '';
  const arquivosExternos = new Map();

  function juntarCaminho(base, nome) {
    const b = String(base || '').replace(/[\\/]+$/, '');
    const n = String(nome || '').replace(/^[\\/]+/, '');
    return b ? `${b}/${n}` : n;
  }

  function nomeBase(caminho) {
    return String(caminho || '').split(/[\\/]/).pop() || '';
  }

  function sanitizarHtmlBasico(html) {
    const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    doc.querySelectorAll('script, iframe, object, embed, form').forEach(el => el.remove());
    doc.querySelectorAll('*').forEach(el => {
      for (const attr of Array.from(el.attributes)) {
        const nome = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (nome.startsWith('on') || val.startsWith('javascript:')) {
          el.removeAttribute(attr.name);
        }
      }
    });
    return doc.body.innerHTML;
  }

  function renderizarMarkdownLocal(texto) {
    if (!md) return `<pre>${String(texto || '').replace(/</g, '&lt;')}</pre>`;
    return sanitizarHtmlBasico(md.render(String(texto || '')));
  }

  async function garantirPastaTrabalho() {
    if (pastaTrabalho) return pastaTrabalho;
    const baseApp = window.NL_PATH || '.';
    const dirReadMe = juntarCaminho(baseApp, 'ReadMe');
    try {
      await Neutralino.filesystem.getStats(dirReadMe);
    } catch {
      await Neutralino.filesystem.createDirectory(dirReadMe);
    }
    const dirImgs = juntarCaminho(dirReadMe, 'imagens');
    try {
      await Neutralino.filesystem.getStats(dirImgs);
    } catch {
      await Neutralino.filesystem.createDirectory(dirImgs);
    }
    pastaTrabalho = dirReadMe;
    return pastaTrabalho;
  }
  function respostaJson(dados, status = 200) {
    return new Response(JSON.stringify(dados), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  function resolverCaminhoArquivo(nome) {
    if (arquivosExternos.has(nome)) return arquivosExternos.get(nome);
    return juntarCaminho(pastaTrabalho, nome);
  }

  const fetchOriginal = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const url = typeof input === 'string' ? input : (input?.url || '');
    const metodo = (init.method || 'GET').toUpperCase();

    if (url === '/markdown-editor/api/preview' && metodo === 'POST') {
      const body = JSON.parse(init.body || '{}');
      return respostaJson({ html: renderizarMarkdownLocal(body.content || '') });
    }

    if (url.startsWith('/markdown-editor/api/files/')) {
      await garantirPastaTrabalho();
      const nome = decodeURIComponent(url.replace('/markdown-editor/api/files/', '').split('?')[0]);
      const caminho = resolverCaminhoArquivo(nome);

      if (metodo === 'GET') {
        try {
          const content = await Neutralino.filesystem.readFile(caminho);
          return respostaJson({ file: nome, content });
        } catch {
          return respostaJson({ erro: 'Arquivo não encontrado.' }, 404);
        }
      }

      if (metodo === 'PUT' || metodo === 'POST') {
        const body = JSON.parse(init.body || '{}');
        await Neutralino.filesystem.writeFile(caminho, String(body.content ?? ''));
        return respostaJson({ ok: true, file: nome });
      }
    }

    if (url === '/markdown-editor/api/images' && metodo === 'POST' && init.body instanceof FormData) {
      await garantirPastaTrabalho();
      const arquivo = init.body.get('image');
      if (!arquivo) return respostaJson({ erro: 'Nenhuma imagem enviada.' }, 400);
      const nomeLimpo = `${Date.now()}-${arquivo.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const caminhoImg = juntarCaminho(juntarCaminho(pastaTrabalho, 'imagens'), nomeLimpo);
      const buffer = await arquivo.arrayBuffer();
      await Neutralino.filesystem.writeBinaryFile(caminhoImg, buffer);
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(arquivo);
      });
      return respostaJson({ path: dataUrl, label: nomeLimpo });
    }

    return fetchOriginal(input, init);
  };

  async function atualizarListaArquivos(selecionarNome = '') {
    const dir = await garantirPastaTrabalho();
    const select = document.getElementById('markdown-file');
    const textarea = document.getElementById('markdown-content');
    if (!select || !textarea) return;

    const entradas = await Neutralino.filesystem.readDirectory(dir);
    const mds = entradas
      .filter(e => e.type === 'FILE' && /\.md$/i.test(e.entry))
      .map(e => e.entry);

    for (const nomeExt of arquivosExternos.keys()) {
      if (!mds.includes(nomeExt)) mds.unshift(nomeExt);
    }

    if (!mds.length) {
      const padrao = 'Documento.md';
      const conteudoInicial = '# Novo Documento Markdown\n\nEscreva aqui seu conteúdo em **Markdown**.\n';
      await Neutralino.filesystem.writeFile(juntarCaminho(dir, padrao), conteudoInicial);
      mds.push(padrao);
    }

    select.innerHTML = '';
    mds.forEach(nome => {
      const opt = document.createElement('option');
      opt.value = nome;
      opt.textContent = nome;
      select.appendChild(opt);
    });

    const alvo = selecionarNome && mds.includes(selecionarNome) ? selecionarNome : mds[0];
    select.value = alvo;
    select.disabled = false;
    ['save-markdown', 'export-pdf', 'export-png', 'export-slides'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.disabled = false;
    });

    const conteudo = await Neutralino.filesystem.readFile(resolverCaminhoArquivo(alvo));
    textarea.value = conteudo;
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function configurarBotoesNativos() {
    document.getElementById('btn-open-md')?.addEventListener('click', async () => {
      const selecionados = await Neutralino.os.showOpenDialog('Abrir arquivo Markdown', {
        filters: [{ name: 'Markdown (*.md)', extensions: ['md', 'markdown', 'txt'] }]
      });
      if (!selecionados || !selecionados.length) return;
      const caminhoCompleto = selecionados[0];
      const nome = nomeBase(caminhoCompleto);
      arquivosExternos.set(nome, caminhoCompleto);
      await atualizarListaArquivos(nome);
    });

    document.getElementById('btn-new-md')?.addEventListener('click', async () => {
      const dir = await garantirPastaTrabalho();
      const caminhoNovo = await Neutralino.os.showSaveDialog('Criar novo arquivo Markdown', {
        defaultPath: juntarCaminho(dir, 'Novo-Documento.md'),
        filters: [{ name: 'Markdown (*.md)', extensions: ['md'] }]
      });
      if (!caminhoNovo) return;
      const caminhoFinal = /\.md$/i.test(caminhoNovo) ? caminhoNovo : `${caminhoNovo}.md`;
      const nome = nomeBase(caminhoFinal);
      await Neutralino.filesystem.writeFile(caminhoFinal, `# ${nome.replace(/\.md$/i, '')}\n\n`);
      arquivosExternos.set(nome, caminhoFinal);
      await atualizarListaArquivos(nome);
    });

    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      const html = document.documentElement;
      const atual = html.getAttribute('data-bs-theme') || 'light';
      html.setAttribute('data-bs-theme', atual === 'dark' ? 'light' : 'dark');
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (window.Neutralino) {
      Neutralino.init();
      Neutralino.events.on('windowClose', () => Neutralino.app.exit());
    }
    configurarBotoesNativos();
    await atualizarListaArquivos();
  });
})();