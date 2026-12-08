# Manual de configuração dos hosts remotos

Este manual configura vários servidores FullTime Node para usarem **o mesmo MySQL** e **o mesmo segredo de sessão**. Assim, o balanceador pode enviar uma requisição a qualquer instância sem perder a sessão do usuário.

> O projeto lê as variáveis do ambiente do processo. Ele **não carrega arquivos `.env` automaticamente**. Configure as variáveis no serviço, contêiner ou shell que inicia o Node.

## 1. Arquitetura e valores compartilhados

Escolha um servidor MySQL central, acessível pela rede privada por todos os hosts da aplicação. Em cada host FullTime Node, configure os mesmos valores:

| Variável | Necessária em hosts remotos | Formato e regra | Exemplo |
|---|---:|---|---|
| `SESSION_SECRET` | Sim | Segredo aleatório com pelo menos **32 bytes**. Gere uma única vez e copie o mesmo valor para todos os hosts. Recomendação: 32 bytes aleatórios codificados em hexadecimal (64 caracteres `[0-9a-f]`). O código valida o tamanho, não a aleatoriedade. | Não inclua o valor real em documentação, Git ou comandos salvos. |
| `DB_HOST` | Sim | Nome DNS ou endereço IP do servidor MySQL; sem `https://` e sem a porta. `127.0.0.1` significa o próprio host, não o banco central. | `mysql.interno.exemplo` |
| `DB_PORT` | Sim | Número inteiro de `1` a `65535`; padrão `3306`. Configure a porta em que o MySQL realmente escuta. | `3306` |
| `DB_NAME` | Sim | Apenas letras ASCII, números e sublinhado (`^[A-Za-z0-9_]+$`); padrão `fulltime_db`. Não use espaços ou hífen. | `fulltime_prod` |
| `DB_USER` | Sim | Conta MySQL criada para a aplicação; padrão local `root`. O código não restringe o formato do usuário. Em produção, use uma conta dedicada. | `fulltime_app` |
| `DB_PASSWORD` | Sim | Senha da conta MySQL; o código não impõe formato nem limite próprio. Use uma senha aleatória forte e sem quebras de linha. | Obtenha do cofre de segredos; não use o exemplo literalmente. |

`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASSWORD` precisam apontar para o mesmo banco lógico em todas as instâncias. O projeto preserva os padrões locais (`127.0.0.1`, porta `3306`, banco `fulltime_db`, usuário `root` sem senha) para o ambiente portátil; **não use as credenciais padrão em produção**.

### Gerar o segredo de sessão

Gere o valor uma só vez em uma máquina confiável:

```powershell
node -p "require('crypto').randomBytes(32).toString('hex')"
```

Guarde o resultado em um cofre de segredos e injete exatamente o mesmo valor em todos os hosts. Não gere um segredo separado em cada servidor: isso invalidaria as sessões quando o balanceador alternasse de instância. A sessão expira após oito horas. Trocar o segredo encerra as sessões existentes.

O iniciador portátil local gera e persiste o segredo em `data/session-secret`, e o passa às quatro instâncias locais. Para hosts remotos, distribua o mesmo valor por meio do mecanismo de segredos do serviço de implantação.

## 2. Variáveis opcionais do servidor web

| Variável | Formato e regra | Padrão / uso |
|---|---|---|
| `PORT` | Número inteiro entre `1` e `65535`. Use uma porta livre; em hosts Unix, prefira `1024` ou superior. Instâncias no mesmo host precisam de portas diferentes. | `3000`; o iniciador local usa `3001` a `3004`. |
| `HOST` | Endereço/interface local para bind. | `127.0.0.1`; mantenha assim se o NGINX estiver no mesmo host. Use `0.0.0.0` somente quando um proxy remoto precisar conectar diretamente e houver firewall restringindo o acesso. |
| `NODE_ENV` | Texto; use `production` na implantação. | Sem padrão definido. |
| `SESSION_COOKIE_SECURE` | Texto literal `true` ou `false`, em minúsculas. | Só `true` habilita a flag `Secure` do cookie; habilite quando a aplicação for acessada por HTTPS. |

O cookie também tem `httpOnly` e `sameSite=lax`. O projeto confia atualmente em proxy apenas no endereço de loopback. Se TLS terminar em um proxy remoto, o proxy precisa ser configurado como confiável no Express antes de depender da detecção HTTPS; não amplie essa confiança para toda a rede sem restringir os proxies autorizados.

## 3. Configurar e iniciar no Windows

Para um teste manual, abra PowerShell **no host de aplicação** e defina os valores no processo antes de iniciar o Node. Substitua os exemplos não secretos pelos valores reais:

```powershell
$env:DB_HOST = 'mysql.interno.exemplo'
$env:DB_PORT = '3306'
$env:DB_NAME = 'fulltime_prod'
$env:DB_USER = 'fulltime_app'
$env:PORT = '3000'
$env:HOST = '127.0.0.1'
$env:NODE_ENV = 'production'
$env:SESSION_COOKIE_SECURE = 'true'

# Leia o mesmo valor guardado no cofre; não o coloque no histórico do shell.
$secureSecret = Read-Host 'SESSION_SECRET do cofre' -AsSecureString
$secretPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureSecret)
try {
    $env:SESSION_SECRET = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($secretPtr)
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($secretPtr)
}

$securePassword = Read-Host 'DB_PASSWORD do cofre' -AsSecureString
$passwordPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $env:DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPtr)
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPtr)
}

npm start
```

Essas variáveis existem apenas nesse processo do PowerShell e nos processos iniciados por ele. Para iniciar automaticamente após reinicializações, configure o serviço/supervisor usado no host para injetar as mesmas variáveis. Não use `setx` para senhas ou segredos: ele os grava como texto persistente no ambiente do Windows. Restrinja também quem pode ler a configuração do serviço.

`iniciar_ambiente.bat` é destinado ao conjunto portátil local (MySQL, quatro instâncias Node e NGINX). Em hosts remotos gerenciados individualmente, prefira o serviço/supervisor do host e configure nele as variáveis acima. Se usar o `.bat`, o `SESSION_SECRET` herdado do ambiente tem prioridade; se não estiver definido, o script usará o segredo local persistido, que não é automaticamente o mesmo de outros hosts.

## 4. Configurar em serviço Linux (systemd)

Um serviço systemd pode receber as variáveis de um arquivo protegido por permissões do sistema. Exemplo de `/etc/fulltime/fulltime.env` (preencha os valores reais; não coloque esse arquivo no repositório):

```ini
SESSION_SECRET=<mesmo-segredo-aleatorio-em-todos-os-hosts>
DB_HOST=mysql.interno.exemplo
DB_PORT=3306
DB_NAME=fulltime_prod
DB_USER=fulltime_app
DB_PASSWORD=<senha-do-cofre>
PORT=3000
HOST=127.0.0.1
NODE_ENV=production
SESSION_COOKIE_SECURE=true
```

Restrinja a leitura do arquivo à conta administrativa e ao serviço. Por exemplo, use proprietário `root`, grupo do serviço e permissão `640`; não o adicione ao Git nem a backups sem proteção. Em ambientes com um cofre de segredos integrado ao systemd/orquestrador, prefira injetar os valores diretamente do cofre.

No unit file, use `EnvironmentFile=/etc/fulltime/fulltime.env`, defina `WorkingDirectory` para a pasta do projeto e `ExecStart` com os caminhos absolutos do Node e do servidor (por exemplo, `/usr/bin/node /opt/fulltime-node/server.js`). Siga as regras de escape do `EnvironmentFile` se a senha tiver caracteres especiais. Reinicie o serviço depois de alterar as variáveis.

## 5. Preparar e proteger o MySQL compartilhado

1. Faça o MySQL escutar em um endereço alcançável pelos hosts da aplicação.
2. Libere a porta `DB_PORT` no firewall **somente** para os endereços dos hosts FullTime Node.
3. Crie uma conta MySQL dedicada. Na inicialização, a aplicação cria o banco/tabelas, executa `ALTER TABLE` para migração de senhas e cria `express_sessions`; portanto, a conta atual precisa de privilégios de criação/alteração de banco e tabelas, além de leitura, gravação e exclusão. Não conceda acesso remoto de `root`.
4. Não exponha a porta MySQL à Internet pública. O cliente MySQL do projeto não configura TLS atualmente; para tráfego entre hosts, use uma rede privada/VPN ou túnel protegido. Configure TLS no cliente antes de depender de conexão MySQL direta por uma rede não confiável.
5. O store cria automaticamente a tabela `express_sessions` no banco configurado e remove sessões expiradas. Todas as instâncias devem alcançar essa mesma tabela.

Como a sessão é armazenada no MySQL e o segredo é idêntico em todos os processos, não é necessário habilitar afinidade (*sticky sessions*) no balanceador. Toda instância precisa, porém, ter o mesmo `SESSION_SECRET` e apontar ao mesmo `DB_HOST`, `DB_PORT` e `DB_NAME`.

## 6. Verificação após implantação

Em cada host, confirme:

- o processo recebeu `SESSION_SECRET` com o mesmo valor; não imprima o segredo nos logs;
- `DB_HOST` resolve para o servidor central e `DB_PORT` está liberada a partir desse host;
- `DB_NAME`, `DB_USER` e `DB_PASSWORD` estão corretos e a conta tem os privilégios de inicialização;
- `HOST`/`PORT` estão acessíveis apenas pelo proxy autorizado;
- o log informa que o servidor iniciou e que o banco está pronto;
- após autenticar, novas requisições que cheguem a outra instância continuam autenticadas.

No Windows, a conectividade TCP pode ser verificada sem enviar credenciais:

```powershell
Test-NetConnection mysql.interno.exemplo -Port 3306
```

Não publique saídas de configuração que contenham segredos. Se uma variável for alterada, aplique-a a todos os hosts e reinicie todas as instâncias.
