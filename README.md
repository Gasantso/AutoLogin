# 🐻 AutoLogin Windows

Extensão experimental para Chrome que preenche formulários de login em sites HTTPS autorizados. Um componente local em C# consulta o Gerenciador de Credenciais do Windows. O ursinho no menu indica quando ativar o site ou cadastrar uma credencial. Ele também reage a sinais de sucesso e falha na página.

O projeto nasceu de um experimento com o Codex para automatizar uma tarefa simples e testar a integração entre o navegador e o Windows.

> **Antes de usar** — comece com uma conta de teste em um computador pessoal. Ao clicar em **Sair**, a extensão pode entrar novamente. Para terminar a sessão, desative o AutoLogin para o site, recarregue a aba e só então saia.

## Instalação

Use Windows de 64 bits com .NET Framework 4.8, Windows PowerShell e Google Chrome.

1. Baixe o código pelo botão **Code → Download ZIP** e extraia em uma pasta permanente que só você possa modificar.
2. Abra `chrome://extensions`, ative o modo do desenvolvedor e carregue a pasta `chrome` como extensão sem compactação.
3. Copie o ID que o Chrome atribuiu à extensão. Revise o código e execute `.\instalar.ps1` no Windows PowerShell a partir da pasta do projeto. Informe o ID quando solicitado.
4. Em um site de confiança, escolha **Ativar neste site**. A página recarrega. Se o menu indicar que falta uma credencial, copie o identificador exibido e clique em **Cadastrar no Windows**.
5. Em **Credenciais do Windows**, adicione uma credencial genérica. Para o domínio fictício `conta.example.org`, o identificador seria `AutoLogin:https://conta.example.org`. Digite os dados diretamente no Windows. Recarregue a página.

O instalador compila o componente local sem assinatura digital. Caso o Windows ou a organização bloqueie a execução, mantenha as proteções ativas. Consulte [o manual](LEIA-ME.txt) para ver compatibilidade, atualização e remoção.

## Como funciona

- [login.js](chrome/login.js) identifica formulários compatíveis e preserva campos que já contêm dados.
- [worker.js](chrome/worker.js) gerencia as permissões por site e a comunicação com o [componente nativo](Host.cs).
- [feedback.js](chrome/feedback.js) interpreta sinais visíveis da página. [bear.js](chrome/bear.js) desenha e anima o personagem. A confirmação final depende do próprio site.

## Privacidade e limites

A consulta de status no menu recebe apenas o estado do cadastro. Para efetuar o login, o aplicativo local envia o usuário e a senha à extensão, que preenche os campos. Scripts da página e as ferramentas de desenvolvedor podem inspecionar esses valores. Ative a extensão apenas em domínios confiáveis e evite computadores compartilhados.

A detecção de formulários e resultados é heurística. A extensão não automatiza CAPTCHA, segundo fator ou fluxos de login em várias etapas. A versão 1.3.2 mantém uma regra de compatibilidade para a Central do Aluno da Uninove, descrita no manual.

Não envie senhas, identificadores de matrícula, cookies, arquivos de configuração local ou capturas de tela com dados pessoais ao relatar problemas.

## P.S. 🐻

Eu só queria entrar mais rápido na Central do Aluno da Uninove. Aí resolvi aproveitar a ideia pra aprender na prática e, quando vi, já tinha até um ursinho comemorando o login comigo. 😄

Cada site tem seu jeitinho de fazer login, então o AutoLogin pode não funcionar em todos. Se o ursinho se enrolar por aí, me conta o que aconteceu!
