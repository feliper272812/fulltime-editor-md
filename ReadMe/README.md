# 🌐 FullTime Node — Arquitetura Portável (NGINX + Cluster Node.js + MySQL)
---
Uma aplicação web full‑stack que combina:
---
---
- **Node.js/Express** (EJS) em 4 instâncias clusterizadas
- **MySQL** portátil como banco de dados
- **NGINX** como proxy reverso e load‑balancer
- Front‑end em **HTML 5**, **CSS 3** (Bootstrap 5) e **JavaScript ES6**

---
## Pré‑requisitos
---
- **Baixar o zip com os binários do Node.js** (Descompactar em `/dev/nodejs`, inclui npm)
- **Baixar o zip com os binários do MySQL** (Descompactar em `/dev/mysql`)
- **Baixar o zip com os binários do NGINX** (Descompactar em `/dev/nginx`)
- Permissão para abrir portas acima de 1024 (execução sem privilégios de administrador)
---
## 🚀 Instalação do Zero (Sem Conta GitHub)
---
### 1️⃣ Baixar ou clonar o repositório

#### Com Git instalado (via terminal)
```powershell
git clone https://github.com
cd fulltime-node
```
*(O `git clone` cria a pasta `fulltime-node` automaticamente e baixa todo o código sem exigir login).*

---
#### Sem Git instalado (alternativas via navegador)
---
1. **Baixar o código completo (Download ZIP)**
   Ideal se você só precisa dos arquivos atualizados na pasta do projeto (`D:\dev\fulltime-node`):
   1. Acesse a página do repositório no GitHub pelo navegador.
   2. Clique no botão verde **`<> Code`**.
   3. Selecione **`Download ZIP`**.
   4. Extraia o arquivo baixado (ele virá como `fulltime-node-main.zip`) e renomeie a pasta extraída para `fulltime-node`.
   > **Nota:** Essa opção baixa apenas os arquivos atuais, sem a pasta oculta `.git` de histórico de commits.

2. **Usar o GitHub.dev (Editor web sem instalar nada)**
   Se quiser editar arquivos, fazer commits e navegar no repositório direto do navegador:
   1. Abra a página do seu repositório no GitHub.
   2. Pressione a tecla **`.`** (ponto) no teclado — ou troque `github.com` por `github.dev` na barra de endereços.
   3. O **VS Code Web** abrirá com todo o repositório clonado na nuvem, permitindo editar e enviar commits sem instalar nada no computador.

3. **Usar o GitHub Codespaces (Terminal completo no navegador)**
   Se você realmente precisa rodar `git clone`, `npm` ou comandos de terminal na nuvem:
   1. Na página do repositório, clique em **`<> Code` → aba `Codespaces` → `Create codespace on main`**.
   2. Ele abre um ambiente completo com terminal Linux no navegador onde o Git já vem instalado e pronto para uso.
---

### 2️⃣ Configurar o ambiente
Como o arquivo `.env` não é versionado no GitHub por segurança, execute o script de inicialização com o parâmetro `novo`:
```powershell
.\iniciar_ambiente.bat novo
```
Esse comando gera automaticamente um `.env` limpo com uma nova `SESSION_SECRET` exclusiva, inicializa o banco MySQL portável, instala as dependências (`npm ci`), inicia as 4 instâncias Node.js (`3001`–`3004`) e sobe o proxy NGINX em **`http://localhost:8080`**.

---
### 3️⃣ Iniciar os serviços
```powershell
.\iniciar_ambiente.bat   # já inclui NGINX + 4 instâncias Node + MySQL
```

> Para atualizações futuras basta rodar `git pull` e depois `.\iniciar_ambiente.bat`.

---
Sistema web completo e portável projetado para execução direta em pendrive ou drive local sem necessidade de privilégios de administrador, utilizando proxy reverso e balanceamento de carga com **NGINX**, múltiplas instâncias **Node.js/Express (EJS)** em arquitetura modular e persistência em **MySQL**.

---

O **Sistema FullTime-Node** é uma aplicação não bloqueante e escalável baseada nos loops de eventos do **NGINX** e do **Node.js**.

O **NGINX** atua como Proxy Reverso e o **Node.js** como Servidor Web. Ambos são orientados a eventos, assíncronos e não bloqueantes: cada requisição HTTP recebida gera um callback assíncrono e libera o sistema imediatamente para a próxima requisição. Desta forma, a disponibilidade é altíssima, pois o sistema continua recebendo e processando outras requisições simultaneamente e encaminha cada resposta à sua origem assim que concluída.

O Proxy Reverso NGINX foi configurado para distribuir o tráfego entre **4 instâncias** do servidor Node.js (`server.js`), que escutam respectivamente nas portas TCP **3001, 3002, 3003 e 3004**. Assim, quando uma instância está ocupada, outra responde imediatamente à próxima requisição. Como os servidores são virtuais e gerenciados pelo proxy reverso, novas instâncias podem ser adicionadas facilmente, promovendo alta escalabilidade e balanceamento de carga (*Round-Robin*).

---

## 🔄 Loop de Eventos do Node.js

```mermaid
%%{init: {'themeVariables': {'fontSize': '18px'}}}%%
flowchart TD
    Q1["<b>Req 01</b><br/>Cliente 1"]
    Q2["<b>Req 02</b><br/>Cliente 2"]
    Q3["<b>Req 03</b><br/>Cliente 3"]
    Q4["<b>Req 04</b><br/>Cliente 4"]

    EL(("<b>🔄 Event Loop</b><br/><i>(Single-Thread<br/>Não Bloqueante)</i>"))

    subgraph Pool["<b>⚙️ Thread Pool (Operações Assíncronas)</b>"]
        direction LR
        FS["&nbsp;&nbsp;filesystem&nbsp;&nbsp;"]
        NW["&nbsp;&nbsp;network&nbsp;&nbsp;"]
        PR["&nbsp;&nbsp;process&nbsp;&nbsp;"]
        OT["&nbsp;&nbsp;other&nbsp;&nbsp;"]
    end

    Q1 --> EL
    Q2 --> EL
    Q3 --> EL
    Q4 --> EL

    EL <==>|"Delega I/O / Callback concluído"| Pool

    style Q1 fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
    style Q2 fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
    style Q3 fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
    style Q4 fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff

    style EL fill:#68a347,stroke:#ffffff,stroke-width:3px,color:#ffffff

    style Pool fill:#3f4438,stroke:#68a347,stroke-width:2px,color:#ffffff
    style FS fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
    style NW fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
    style PR fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
    style OT fill:#68a347,stroke:#ffffff,stroke-width:1px,color:#ffffff
```

---

## 📌 Como usar
- Abra o navegador e acesse **http://localhost:8080** (NGINX proxy).
- As rotas da aplicação estão disponíveis em `/api/...` (ex.: `http://localhost:8080/api/usuarios`).
- Front‑end está em `public/` e serve páginas EJS renderizadas pelo Express.
---

## 🏗️ Diagrama de Arquitetura (Proxy Reverso e Balanceamento)

```mermaid
flowchart TD
    Cliente(["🌐 Navegador do Usuário<br/>http://localhost:8080"])

    subgraph AmbientePortavel["💾 Ambiente Portável (/dev - Sem Admin)"]
        NGINX["🛡️ NGINX (Proxy Reverso & Load Balancer)<br/>/dev/nginx | Porta: 8080 | Round-Robin"]

        subgraph ClusterNode["⚙️ Cluster Backend: fulltime-node (Node.js + Express + EJS)"]
            N1["🟢 Instância Node 1<br/>127.0.0.1:3001"]
            N2["🟢 Instância Node 2<br/>127.0.0.1:3002"]
            N3["🟢 Instância Node 3<br/>127.0.0.1:3003"]
            N4["🟢 Instância Node 4<br/>127.0.0.1:3004"]
        end

        DB[("🗄️ MySQL Portável<br/>/dev/mysql | 127.0.0.1:3306<br/>(mysql2/promise)")]
    end

    Cliente <-->|"HTTP / WebSockets"| NGINX
    NGINX <-->|"proxy_pass"| N1
    NGINX <-->|"proxy_pass"| N2
    NGINX <-->|"proxy_pass"| N3
    NGINX <-->|"proxy_pass"| N4

    N1 <-->|"TCP / SQL"| DB
    N2 <-->|"TCP / SQL"| DB
    N3 <-->|"TCP / SQL"| DB
    N4 <-->|"TCP / SQL"| DB

    style NGINX fill:#009639,stroke:#004d1d,color:#fff,stroke-width:2px
    style N1 fill:#339933,stroke:#1b5e20,color:#fff
    style N2 fill:#339933,stroke:#1b5e20,color:#fff
    style N3 fill:#339933,stroke:#1b5e20,color:#fff
    style N4 fill:#339933,stroke:#1b5e20,color:#fff
    style DB fill:#00758F,stroke:#003b49,color:#fff,stroke-width:2px
```
---
## 📁 Estrutura de Diretórios do Ambiente

```text
/dev/
├── nginx/                         # Binários portáveis do NGINX
│   ├── conf/
│   │   └── nginx.conf             # Configuração de upstream (4 portas) e proxy reverso
│   ├── logs/                      # Logs de acesso e erros do proxy
│   └── nginx.exe                  # Executável principal
│
├── nodejs/                        # Binários portáveis do Node.js
│   ├── node.exe                   # Runtime Node.js
│   └── npm.cmd                    # Gerenciador de pacotes
│
├── mysql/                         # Binários e dados do MySQL Portável
│   ├── bin/
│   │   ├── mysqld.exe             # Servidor MySQL
│   │   └── mysql.exe              # Cliente CLI
│   └── data/                      # Arquivos do banco de dados
│
├── fulltime-node/                 # Aplicação Web Principal (Arquitetura Modular)
│   ├── routes/                    # Controladores e rotas Express por domínio
│   │   ├── index.js               # Autenticação e páginas institucionais/iniciais
│   │   ├── usuarios.js            # CRUD de usuários e upload/webcam de perfil
│   │   ├── clientes.js            # CRUD e CSV de Clientes PF e PJ
│   │   ├── fornecedores.js        # CRUD e CSV de Fornecedores
│   │   ├── produtos.js            # CRUD, API e CSV de Produtos
│   │   ├── orcamentos.js          # CRUD, API, CSV e JSON de Orçamentos
│   │   ├── ordens-servico.js      # CRUD e CSV de Ordens de Serviço
│   │   ├── news.js                # Edições e matérias (Constantino News)
│   │   ├── markdown-editor.js     # Editor integrado de documentação Markdown
│   │   ├── apresentador.js        # Transmissão P2P e gravação (Apresentador)
│   │   ├── conversor-webm-mp4.js  # Conversor nativo de vídeo WebM para MP4
│   │   ├── pdv.js                 # Frente de Caixa (PDV) e leitor de código de barras
│   │   ├── jsonreader5.js         # Editor JSON Hierárquico
│   │   ├── remover-fundo.js       # Processador de imagem com IA (Fundo Transparente)
│   │   └── video-chat.js          # Chamada de vídeo P2P e sala em grupo (WebRTC)
│   │
│   ├── private/
│   │   └── js/                    # Lógica de servidor, validações, schemas SQL e helpers
│   │       ├── shared.js          # Configuração MySQL, autenticação e CSV
│   │       ├── password-utils.js  # Hash e verificação segura de senhas
│   │       └── *-utils.js / *-schema.js # Validações de domínio e DDL das tabelas
│   │
│   ├── public/                    # Arquivos estáticos servidos pelo Express
│   │   ├── css/                   # Bootstrap 5.3 e estilos locais
│   │   ├── js/                    # Scripts de frontend organizados por módulo e bibliotecas
│   │   │   ├── apresentador/      # Scripts do módulo Apresentador
│   │   │   ├── conversor-webm-mp4/# Scripts do conversor WebM para MP4
│   │   │   ├── pdv/               # Scripts da Frente de Caixa e scanner
│   │   │   ├── jsonreader5/       # Scripts do Editor JSON Hierárquico
│   │   │   ├── remover-fundo/     # Motor de IA para remoção de fundo
│   │   │   └── video-chat/        # Scripts de sinalização e WebRTC Multi-Peer
│   │   └── images/                # Logotipos, ícones e imagens de produtos/matérias
│   │
│   ├── views/                     # Templates dinâmicos EJS organizados por módulo
│   │   ├── partials/              # Componentes reutilizáveis (head, navbar, nav-sistema, dropdowns, footer, scripts)
│   │   ├── index/                 # Páginas iniciais e retaguarda do sistema
│   │   ├── usuarios/              # Listagem e formulário de usuários
│   │   ├── clientes/              # Listagem e formulários de Clientes PF e PJ
│   │   ├── fornecedores/          # Listagem e formulário de fornecedores
│   │   ├── produtos/              # Listagem e formulário de produtos
│   │   ├── orcamentos/            # Listagem e formulário de orçamentos
│   │   ├── ordens-servico/        # Listagem e formulário de ordens de serviço
│   │   ├── news/                  # Edições, matérias, grade e preview PDF do jornal
│   │   ├── markdown-editor/       # Interface do editor Markdown
│   │   ├── apresentador/          # Interface do módulo Apresentador
│   │   ├── conversor-webm-mp4/    # Interface do conversor WebM para MP4
│   │   ├── pdv/                   # Interface da Frente de Caixa (PDV)
│   │   ├── jsonreader5/           # Interface do Editor JSON Hierárquico
│   │   ├── remover-fundo/         # Interface do removedor de fundo com IA
│   │   └── video-chat/            # Interface do VideoChat P2P e sala em grupo
│   │
│   ├── data/                      # Arquivos JSON legados e backups de migração
│   ├── scripts/                   # Scripts CLI de importação/migração e utilitários (extrair-commits.js)
│   ├── test/                      # Suíte de testes automatizados (node --test)
│   ├── logs/                      # Logs diários estruturados por instância (Pino)
│   ├── ReadMe/                    # Documentação e recursos visuais
│   │   ├── README.md              # Documentação principal da arquitetura
│   │   └── EventLoop.jpg          # Diagrama do Loop de Eventos do Node.js
│   ├── mensagens_commit.txt       # Histórico cronológico de commits extraído em UTF-8
│   ├── .env.example               # Modelo padrão de variáveis de ambiente (banco, sessão e empresa)
│   ├── server.js                  # Núcleo Express, sessão, middlewares e init do MySQL
│   └── package.json               # Dependências e scripts NPM
│
├── iniciar_ambiente.bat           # Sobe MySQL, 4 instâncias Node.js e NGINX
└── parar_ambiente.bat             # Encerra todos os serviços com segurança
```
---
## 📊 Modelo da Base de Dados
---
A aplicação utiliza um **MySQL** portável com o seguinte modelo relacional (ER). O diagrama abaixo está em **Mermaid** e pode ser visualizado em editores compatíveis (ex.: VS Code com a extensão *Markdown Preview Mermaid* ou em sites como https://mermaid.live).

---
```mermaid
erDiagram
    express_sessions {
        BIGINT id PK "auto increment"
        VARCHAR session_id "chave da sessão"
        TEXT data "dados da sessão (JSON)"
        TIMESTAMP expires "expiração"
    }
    usuarios {
        INT id PK "auto increment"
        VARCHAR username "login"
        VARCHAR email "e‑mail"
        VARCHAR password_hash "hash da senha"
        VARCHAR nome "nome completo"
        VARCHAR foto "caminho da foto"
        ENUM role "admin | user"
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    clientes {
        INT id PK
        VARCHAR tipo "PF | PJ"
        VARCHAR nome
        VARCHAR cpf_cnpj
        VARCHAR telefone
        VARCHAR email
        TEXT endereco
        TIMESTAMP created_at
    }
    fornecedores {
        INT id PK
        VARCHAR nome
        VARCHAR cnpj
        VARCHAR contato
        VARCHAR telefone
        VARCHAR email
        TEXT endereco
        TIMESTAMP created_at
    }
    produtos {
        INT id PK
        VARCHAR codigo "código interno"
        VARCHAR descricao
        DECIMAL preco
        INT estoque
        INT fornecedor_id FK "referência a fornecedores.id"
        TIMESTAMP created_at
    }
    orcamentos {
        INT id PK
        INT cliente_id FK "referência a clientes.id"
        DECIMAL total
        DATE data
        ENUM status "aberto | aprovado | rejeitado"
        TIMESTAMP created_at
    }
    ordem_servico {
        INT id PK
        INT cliente_id FK "referência a clientes.id"
        INT produto_id FK "referência a produtos.id"
        VARCHAR descricao
        ENUM status "pendente | em_execucao | concluida"
        TIMESTAMP created_at
    }
    noticias {
        INT id PK
        VARCHAR titulo
        TEXT conteudo
        DATE data_publicacao
        VARCHAR autor
        TIMESTAMP created_at
    }
    express_sessions ||--o{ usuarios : "session_user"
    usuarios ||--o{ orcamentos : "cria"
    clientes ||--o{ orcamentos : "possui"
    fornecedores ||--o{ produtos : "fornece"
    produtos ||--o{ ordem_servico : "é usado em"
    clientes ||--o{ ordem_servico : "solicita"
    usuarios ||--o{ noticias : "escreve"
```

> **Observação**: os nomes das tabelas e colunas são definidos nos arquivos `*_schema.js` dentro de `private/js/`. Caso altere o modelo, lembre‑se de atualizar os scripts de migração e os testes correspondentes.

---

## 🔄 Fluxo de Funcionamento

1. **Entrada Única (`/dev/nginx` — Porta `8080`):**
   * O usuário acessa `http://localhost:8080`.
   * Como não há exigência de privilégios de administrador, o NGINX escuta na porta `8080` (acima de `1024`) e atua como proxy reverso.
   * Distribui as requisições recebidas entre as 4 instâncias do `fulltime-node` via bloco `upstream`.
2. **Camada de Aplicação (`/dev/fulltime-node` — Portas `3001` a `3004`):**
   * Executada utilizando o binário portável `/dev/nodejs/node.exe`.
   * Quatro processos independentes do `server.js` rodam simultaneamente nas portas `3001`, `3002`, `3003` e `3004`, delegando as requisições para os módulos especializados em `routes/`.
3. **Camada de Dados (`/dev/mysql` — Porta `3306`):**
   * Todas as 4 instâncias compartilham o mesmo banco MySQL portável (`/dev/mysql/bin/mysqld.exe`), criando e migrando automaticamente as tabelas na inicialização e garantindo consistência independentemente de qual instância atendeu a requisição.

---

## 🚀 Como Executar

1. Execute o script **`iniciar_ambiente.bat`** em `/dev/` para iniciar:
   * O servidor **MySQL Portável** (`/dev/mysql/bin/mysqld.exe` na porta `3306`)
   * As **4 instâncias do Node.js** (`/dev/nodejs/node.exe` rodando `fulltime-node/server.js` nas portas `3001` a `3004`)
   * O **NGINX** (`/dev/nginx/nginx.exe` na porta `8080`)
2. Acesse no navegador: **`http://localhost:8080`**
3. Para validar os testes automatizados: execute **`npm test`** dentro de `/dev/fulltime-node`.
4. Para gerar ou atualizar o arquivo `mensagens_commit.txt` na raiz do projeto com todas as mensagens de commit em ordem cronológica (do mais antigo para o mais recente) e codificação UTF-8 preservada: execute **`npm run commits`** (ou **`node scripts/extrair-commits.js`**).
5. Ao finalizar o trabalho, execute **`parar_ambiente.bat`** para encerrar os processos com segurança.

---
As sessões são armazenadas na tabela `express_sessions` do MySQL para serem compartilhadas pelas quatro instâncias. O iniciador carrega o segredo persistido em `data/session-secret` uma vez e o passa às quatro instâncias; mantenha esse arquivo entre reinicializações e não o compartilhe. Também é possível configurar `SESSION_SECRET` no ambiente (mínimo de 32 bytes). Em instalações com servidores separados, configure o mesmo `SESSION_SECRET` em todos eles.

Por padrão, todas as instâncias usam o MySQL local (`127.0.0.1:3306`, banco `fulltime_db`). Para compartilhar o banco entre hosts, configure `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASSWORD` com os mesmos valores em cada instância, apontando para um único servidor MySQL. `DB_NAME` aceita apenas letras, números e sublinhados. Para HTTPS, defina `SESSION_COOKIE_SECURE=true`; em HTTP local, mantenha essa opção desativada.

---
Consulte o [manual de configuração dos hosts remotos](./ReadMe/MANUAL-HOSTS-REMOTOS.md) para formatos, valores válidos, exemplos de configuração e requisitos de rede/segurança.

---

## 🤝 Contribuindo
---
1. Faça um **fork** do repositório.
2. Crie uma branch para sua feature: `git checkout -b minha-feature`.
3. Commit das alterações: `git commit -m "Descrição da feature"`.
4. Envie para o seu fork: `git push origin minha-feature`.
5. Abra um **Pull Request** descrevendo as mudanças.

---
### Boas práticas
---
- Siga o padrão de código ES6 (arrow functions, `const/let`).
- Atualize os testes (`npm test`) e a documentação de rotas quando necessário.
- Mantenha o `.env.example` sincronizado com novas variáveis.

---

## ⚖️ Licença
---
Este projeto é um Software Livre desenvolvido por **Felipe de Oliveira Rodrigues** e licenciado sob a **GNU Affero General Public License v3.0 ou posterior** (`AGPL-3.0-or-later`).

> **Importante:** qualquer modificação, distribuição ou implantação em rede deve manter o código‑fonte completo aberto sob os mesmos termos da AGPL‑v3.
