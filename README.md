# LN CHAT IA

Aplicativo de chat com IA (Groq API), pronto para gerar APK Android via GitHub Actions.

## Estrutura

```
www/                  -> código do app (HTML/CSS/JS)
resources/icon.png    -> ícone do app (1024x1024)
resources/splash.png  -> splash screen (2732x2732)
capacitor.config.json -> configuração do app (nome, appId)
.github/workflows/    -> workflow que gera o APK automaticamente
```

## Como gerar o APK

1. Crie um repositório novo no GitHub.
2. Suba TODOS os arquivos desta pasta para o repositório (incluindo pastas ocultas como `.github`).
3. Vá em **Actions** no repositório → o workflow "Build APK - LN CHAT IA" vai rodar automaticamente no push (ou clique em "Run workflow" para rodar manualmente).
4. Quando terminar (ícone verde ✅), abra a execução do workflow, role até **Artifacts** e baixe **LN-CHAT-IA-apk**.
5. Extraia o `.zip` baixado → dentro está o `app-debug.apk`.
6. Transfira o APK para o celular Android e instale (pode ser necessário permitir "instalar de fontes desconhecidas").

## Personalização

- **Nome do app**: editar `appName` em `capacitor.config.json`.
- **Ícone/Splash**: substituir `resources/icon.png` e `resources/splash.png` (mantenha tamanhos: ícone 1024x1024, splash 2732x2732, fundo transparente ou cor sólida).
- **Chave da API Groq**: editar a constante `GROQ_API_KEY` em `www/app.js`.
- **Modelo de IA padrão**: editar a opção selecionada no `<select id="aiModel">` em `www/index.html`.

## Sobre a API

O app usa a [Groq API](https://console.groq.com) (endpoint compatível com OpenAI) para conversar com modelos como Llama 3.3 70B, Llama 3.1 8B, Mixtral e Gemma2. A chave já está embutida no código (`www/app.js`).

> ⚠️ Como a chave está fixa no código, qualquer pessoa que descompilar o APK pode visualizá-la. Para uso pessoal/teste isso é aceitável, mas para distribuição pública considere usar um backend próprio.
