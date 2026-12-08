(() => {
    const fileSelect = document.getElementById('markdown-file');
    const editor = document.getElementById('markdown-content');
    const preview = document.getElementById('markdown-preview');
    const saveButton = document.getElementById('save-markdown');
    const exportPdfButton = document.getElementById('export-pdf');
    const exportPngButton = document.getElementById('export-png');
    const exportSlidesButton = document.getElementById('export-slides');
    const saveStatus = document.getElementById('save-status');
    const imageModalElement = document.getElementById('image-picker-modal');
    const imageModal = bootstrap.Modal.getOrCreateInstance(imageModalElement);
    const imageSelect = document.getElementById('existing-image');
    const imageInput = document.getElementById('new-image');
    const imageStatus = document.getElementById('image-upload-status');

    let currentFile = fileSelect.value;
    let savedContent = editor.value;
    let previewTimer;
    let previewRequest = 0;

    function setSaveStatus(message, isError = false) {
        saveStatus.textContent = message;
        saveStatus.classList.toggle('text-danger', isError);
        saveStatus.classList.toggle('text-body-secondary', !isError);
    }

    function resetEditorPosition() {
        editor.setSelectionRange(0, 0);
        editor.scrollTop = 0;
        preview.scrollTop = 0;
    }

    function replaceSelection(value) {
        editor.setRangeText(value, editor.selectionStart, editor.selectionEnd, 'select');
        editor.focus();
        editor.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function insertText(before, after = '', placeholder = '') {
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        const selected = editor.value.slice(start, end) || placeholder;
        replaceSelection(`${before}${selected}${after}`);
    }

    function prefixSelectedLines(prefix) {
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        const lineStart = editor.value.lastIndexOf('\n', start - 1) + 1;
        const lineEndIndex = editor.value.indexOf('\n', end);
        const lineEnd = lineEndIndex === -1 ? editor.value.length : lineEndIndex;
        const selected = editor.value.slice(lineStart, lineEnd) || 'Texto';
        const formatted = selected.split('\n').map(line => `${prefix}${line}`).join('\n');
        editor.setRangeText(formatted, lineStart, lineEnd, 'select');
        editor.focus();
        editor.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function insertAlignment(align) {
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        const selected = editor.value.slice(start, end) || 'Texto';
        const formatted = `<div align="${align}">\n\n${selected}\n\n</div>`;
        replaceSelection(formatted);
    }

    function queuePreview() {
        window.clearTimeout(previewTimer);
        const requestId = ++previewRequest;
        previewTimer = window.setTimeout(() => renderPreview(requestId), 250);
    }
    async function renderMermaidDiagrams() {
        const allCodeBlocks = Array.from(preview.querySelectorAll('pre > code'));
        const mermaidBlocks = allCodeBlocks.filter(codeEl =>
            codeEl.classList.contains('language-mermaid') ||
            /^\s*(flowchart|graph|sequenceDiagram|classDiagram|stateDiagram|erDiagram|gantt|pie|mindmap)\b/.test(codeEl.textContent)
        );
        if (!mermaidBlocks.length || !window.mermaid) return;

        const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
        window.mermaid.initialize({
            startOnLoad: false,
            securityLevel: 'loose',
            theme: isDark ? 'dark' : 'default'
        });

        const nodes = [];
        for (const codeEl of mermaidBlocks) {
            const pre = codeEl.parentElement;
            const diagramDiv = document.createElement('div');
            diagramDiv.className = 'mermaid text-center my-3 overflow-auto';
            diagramDiv.textContent = codeEl.textContent;
            pre.replaceWith(diagramDiv);
            nodes.push(diagramDiv);
        }

        try {
            await window.mermaid.run({ nodes });
        } catch (err) {
            console.warn('Falha ao renderizar diagrama Mermaid:', err);
        }
    }

    async function renderPreview(requestId) {
        try {
            const response = await fetch('/markdown-editor/api/preview', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: editor.value })
            });
            const result = await response.json();
            if (requestId !== previewRequest) return;
            if (!response.ok || !result.sucesso) {
                throw new Error(result.mensagem || 'Não foi possível atualizar a pré-visualização.');
            }
            preview.innerHTML = result.html;
            await renderMermaidDiagrams();
        } catch (error) {
            if (requestId === previewRequest) {
                preview.textContent = error.message;
            }
        }
    }

    function exportToPdf() {
        const baseName = (currentFile || 'documento').replace(/\.md$/i, '');
        const originalTitle = document.title;
        document.title = baseName;
        window.print();
        window.setTimeout(() => { document.title = originalTitle; }, 500);
    }

    async function exportToPng() {
        if (!window.htmlToImage) {
            setSaveStatus('Biblioteca html-to-image.js não carregada.', true);
            return;
        }
        if (exportPngButton) exportPngButton.disabled = true;
        setSaveStatus('Gerando PNG em alta resolução...');

        const prevHeight = preview.style.height;
        const prevMaxHeight = preview.style.maxHeight;
        const prevOverflow = preview.style.overflow;
        const prevScrollTop = preview.scrollTop;

        try {
            preview.scrollTop = 0;
            preview.style.height = 'auto';
            preview.style.maxHeight = 'none';
            preview.style.overflow = 'visible';

            const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
            const dataUrl = await window.htmlToImage.toPng(preview, {
                pixelRatio: 2,
                backgroundColor: isDark ? '#212529' : '#ffffff',
                width: preview.scrollWidth,
                height: preview.scrollHeight
            });

            const baseName = (currentFile || 'documento').replace(/\.md$/i, '');
            const link = document.createElement('a');
            link.download = `${baseName}.png`;
            link.href = dataUrl;
            link.click();
            setSaveStatus('PNG exportado com sucesso.');
        } catch (error) {
            console.error('Erro ao exportar PNG:', error);
            setSaveStatus('Não foi possível exportar o PNG: ' + error.message, true);
        } finally {
            preview.style.height = prevHeight;
            preview.style.maxHeight = prevMaxHeight;
            preview.style.overflow = prevOverflow;
            preview.scrollTop = prevScrollTop;
            if (exportPngButton) exportPngButton.disabled = false;
        }
    }

    async function exportSlidesPng() {
        if (!window.htmlToImage) {
            setSaveStatus('Biblioteca html-to-image.js não carregada.', true);
            return;
        }
        if (exportSlidesButton) exportSlidesButton.disabled = true;
        setSaveStatus('Gerando slides 1080x1350 (4:5)...');

        const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
        const bgColor = isDark ? '#212529' : '#ffffff';

        const prevHeight = preview.style.height;
        const prevMaxHeight = preview.style.maxHeight;
        const prevOverflow = preview.style.overflow;
        const prevScrollTop = preview.scrollTop;

        try {
            preview.scrollTop = 0;
            preview.style.height = 'auto';
            preview.style.maxHeight = 'none';
            preview.style.overflow = 'visible';

            await new Promise(r => window.requestAnimationFrame(() => window.setTimeout(r, 120)));

            const fullDataUrl = await window.htmlToImage.toPng(preview, {
                pixelRatio: 1,
                backgroundColor: bgColor,
                width: preview.scrollWidth,
                height: preview.scrollHeight
            });

            const img = new Image();
            await new Promise((res, rej) => {
                img.onload = res;
                img.onerror = rej;
                img.src = fullDataUrl;
            });

            const slideW = 1080;
            const slideH = 1350;
            const scale = slideW / img.width;
            const sliceSrcH = Math.floor(slideH / scale);
            const totalSlides = Math.max(1, Math.ceil(img.height / sliceSrcH));
            const baseName = (currentFile || 'documento').replace(/\.md$/i, '');
            const slides = [];

            for (let i = 0; i < totalSlides; i++) {
                const canvas = document.createElement('canvas');
                canvas.width = slideW;
                canvas.height = slideH;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = bgColor;
                ctx.fillRect(0, 0, slideW, slideH);

                const sy = i * sliceSrcH;
                const sh = Math.min(sliceSrcH, img.height - sy);
                if (sh > 0) {
                    ctx.drawImage(img, 0, sy, img.width, sh, 0, 0, slideW, Math.round(sh * scale));
                }

                slides.push({
                    name: `${baseName}-slide-${i + 1}-de-${totalSlides}.png`,
                    url: canvas.toDataURL('image/png')
                });
            }

            let modalEl = document.getElementById('slides-export-modal');
            if (modalEl) modalEl.remove();

            modalEl = document.createElement('div');
            modalEl.id = 'slides-export-modal';
            modalEl.className = 'modal fade';
            modalEl.tabIndex = -1;
            modalEl.innerHTML = `
                <div class="modal-dialog modal-xl modal-dialog-scrollable">
                    <div class="modal-content">
                        <div class="modal-header bg-success text-white">
                            <h5 class="modal-title">📐 Slides Gerados (${totalSlides} imagens • 1080×1350 px)</h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <p class="small text-body-secondary mb-3">Confira as miniaturas abaixo e clique em <strong>Baixar</strong> em cada slide:</p>
                            <div class="row g-3" id="slides-grid"></div>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modalEl);

            const grid = modalEl.querySelector('#slides-grid');
            slides.forEach((slide, idx) => {
                const col = document.createElement('div');
                col.className = 'col-12 col-md-6 col-lg-4';
                col.innerHTML = `
                    <div class="card h-100 shadow-sm">
                        <img src="${slide.url}" class="card-img-top border-bottom" alt="Slide ${idx + 1}">
                        <div class="card-body d-flex justify-content-between align-items-center py-2">
                            <span class="small fw-semibold">Slide ${idx + 1} de ${totalSlides}</span>
                            <a href="${slide.url}" download="${slide.name}" class="btn btn-success btn-sm">⬇️ Baixar</a>
                        </div>
                    </div>
                `;
                grid.appendChild(col);
            });

            bootstrap.Modal.getOrCreateInstance(modalEl).show();
            setSaveStatus(`${totalSlides} slides prontos para download!`);
        } catch (error) {
            console.error('Erro ao exportar slides:', error);
            setSaveStatus('Não foi possível exportar os slides: ' + error.message, true);
        } finally {
            preview.style.height = prevHeight;
            preview.style.maxHeight = prevMaxHeight;
            preview.style.overflow = prevOverflow;
            preview.scrollTop = prevScrollTop;
            if (exportSlidesButton) exportSlidesButton.disabled = false;
        }
    }

    async function loadFile(fileName) {
        if (!fileName) return;
        setSaveStatus('Carregando arquivo...');
        const response = await fetch(`/markdown-editor/api/files/${encodeURIComponent(fileName)}`);
        const result = await response.json();
        if (!response.ok || !result.sucesso) {
            throw new Error(result.mensagem || 'Não foi possível carregar o arquivo.');
        }
        currentFile = result.fileName || fileName;
        savedContent = result.content;
        editor.value = result.content;
        resetEditorPosition();

        const url = new URL(window.location.href);
        url.searchParams.set('file', currentFile);
        window.history.replaceState({}, '', url.toString());

        setSaveStatus('');
        queuePreview();
    }

    async function saveFile() {
        if (!currentFile || saveButton.disabled) return;
        const fileName = currentFile;
        const contentToSave = editor.value;
        saveButton.disabled = true;
        setSaveStatus('Salvando...');
        try {
            const response = await fetch(`/markdown-editor/api/files/${encodeURIComponent(fileName)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: contentToSave })
            });
            const result = await response.json();
            if (!response.ok || !result.sucesso) {
                throw new Error(result.mensagem || 'Não foi possível salvar o arquivo.');
            }
            if (currentFile === fileName) {
                savedContent = contentToSave;
                setSaveStatus(editor.value === contentToSave ? 'Salvo.' : 'Alterações não salvas.');
            }
        } catch (error) {
            if (currentFile === fileName) setSaveStatus(error.message, true);
        } finally {
            saveButton.disabled = false;
        }
    }

    function insertImage(imagePath) {
        if (!imagePath) return;
        const alt = editor.value.slice(editor.selectionStart, editor.selectionEnd).trim() || 'Descrição da imagem';
        replaceSelection(`![${alt}](${imagePath})`);
        imageModal.hide();
    }

    document.querySelectorAll('[data-md-action]').forEach(button => {
        button.addEventListener('click', () => {
            const action = button.dataset.mdAction;
            if (action === 'bold') insertText('**', '**', 'texto');
            else if (action === 'italic') insertText('*', '*', 'texto');
            else if (action === 'strike') insertText('~~', '~~', 'texto');
            else if (action === 'heading') prefixSelectedLines('## ');
            else if (action === 'quote') prefixSelectedLines('> ');
            else if (action === 'unordered-list') prefixSelectedLines('- ');
            else if (action === 'ordered-list') prefixSelectedLines('1. ');
            else if (action === 'code') insertText('`', '`', 'código');
            else if (action === 'align-left') insertAlignment('left');
            else if (action === 'align-center') insertAlignment('center');
            else if (action === 'align-right') insertAlignment('right');
            else if (action === 'align-justify') insertAlignment('justify');
            else if (action === 'link') {
                const url = window.prompt('Informe a URL do link:');
                if (url) insertText('[', `](${url})`, 'texto do link');
            }
        });
    });

    editor.addEventListener('input', () => {
        setSaveStatus(editor.value === savedContent ? '' : 'Alterações não salvas.');
        queuePreview();
    });

    fileSelect.addEventListener('change', async () => {
        const selectedFile = fileSelect.value;
        if (editor.value !== savedContent && !window.confirm('Descartar as alterações não salvas?')) {
            fileSelect.value = currentFile;
            return;
        }
        try {
            await loadFile(selectedFile);
        } catch (error) {
            fileSelect.value = currentFile;
            setSaveStatus(error.message, true);
        }
    });

    saveButton.addEventListener('click', saveFile);
    if (exportPdfButton) exportPdfButton.addEventListener('click', exportToPdf);
    if (exportPngButton) exportPngButton.addEventListener('click', exportToPng);
    if (exportSlidesButton) exportSlidesButton.addEventListener('click', exportSlidesPng);

    document.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
            event.preventDefault();
            saveFile();
        }
    });

    document.getElementById('open-image-picker').addEventListener('click', () => {
        imageStatus.textContent = '';
        imageModal.show();
    });
    document.getElementById('insert-existing-image').addEventListener('click', () => {
        insertImage(imageSelect.value);
    });

    document.getElementById('upload-and-insert-image').addEventListener('click', () => {
        const file = imageInput.files.at(0);
        if (!file) {
            imageStatus.textContent = 'Selecione uma imagem primeiro.';
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            imageStatus.textContent = 'A imagem deve ter no máximo 10 MB.';
            return;
        }
        const reader = new FileReader();
        reader.onerror = () => {
            imageStatus.textContent = 'Não foi possível ler a imagem selecionada.';
        };
        reader.onload = async () => {
            imageStatus.textContent = 'Enviando imagem...';
            try {
                const response = await fetch('/markdown-editor/api/images', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ dataUrl: reader.result })
                });
                const result = await response.json();
                if (!response.ok || !result.sucesso) {
                    throw new Error(result.mensagem || 'Não foi possível enviar a imagem.');
                }
                const option = new Option(result.label, result.path, true, true);
                imageSelect.add(option);
                imageInput.value = '';
                imageStatus.textContent = 'Imagem enviada.';
                insertImage(result.path);
            } catch (error) {
                imageStatus.textContent = error.message;
            }
        };
        reader.readAsDataURL(file);
    });

    new MutationObserver(() => {
        if (preview.querySelector('.mermaid')) queuePreview();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-bs-theme'] });

    resetEditorPosition();
    queuePreview();
})();

