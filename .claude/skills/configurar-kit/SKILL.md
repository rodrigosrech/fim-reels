---
name: configurar-kit
description: Configura o kit fim. na conta de quem vai produzir os Reels (instala a biblioteca, o ffmpeg e o reconhecimento de fala, cria o ambiente fim-reels, pede a chave da Gemini pelo formulário seguro, testa a voz, o render e o acesso ao GitHub). Use quando pedirem para configurar, instalar ou preparar o kit, na primeira sessão de alguém, ou com /configurar-kit.
---

# Configurar o kit fim. nesta conta

Fale em português, curto, um passo de cada vez. A pessoa não é programadora: diga o que ela precisa clicar, e só isso.
Nunca peça chave, senha ou token no chat. A chave da Gemini vai só pelo formulário seguro do ambiente.

## 1. O repositório na sessão
O kit é o repositório `rodrigosrech/fim-reels` (https://github.com/rodrigosrech/fim-reels). Se ele não estiver na sessão, anexe-o
(com acesso de escrita) e clone na pasta das checkouts, de modo que fique `<pasta>/fim-reels`.

## 2. Instalar (≈ 3 min)
Da pasta que contém `fim-reels/`: `bash fim-reels/setup/instalar.sh`, em segundo plano. Siga com os passos 3 e 4 enquanto isso.

## 3. O ambiente `fim-reels`
Veja o ambiente desta sessão. Se ainda não houver um ambiente da pessoa salvo para este repositório com o script de instalação,
proponha um ambiente **pessoal** chamado `fim-reels`:
- repositório `rodrigosrech/fim-reels`;
- rede padrão (registros de pacotes e servidores MCP liberados, nenhum host a mais);
- script de setup, exatamente: `if [ -d fim-reels ]; then bash fim-reels/setup/instalar.sh; fi`;
- e mova esta sessão para ele (só a rede), para a chave do passo 4 ficar salva nele.

Antes, diga numa frase o que vai criar e por quê ("um ambiente só para os vídeos do fim., que instala o kit sozinho ao abrir a sessão").
Se a pessoa recusar, siga sem ele e, no fim, aponte o passo a passo manual de `setup/CONFIGURAR.md`.

## 4. A chave da Gemini (a voz)
1. Explique: a voz dos vídeos é o Gemini TTS; cada pessoa usa a própria chave, grátis. Ela cria em **aistudio.google.com** (entrar com a
   conta Google → "Get API key" → criar chave) e copia.
2. Peça a chave pelo **formulário seguro de credencial** do ambiente: host `generativelanguage.googleapis.com`, cabeçalho
   `x-goog-api-key`, sem prefixo, nome "Gemini (voz do fim.)". O proxy coloca a chave nos pedidos; você nunca vê o valor.
3. Se o formulário não estiver disponível, mande a pessoa salvar no ambiente: menu do ambiente → Edit → Network secrets, com esses
   mesmos host e cabeçalho, e abrir uma sessão nova.

## 5. Testar tudo
Quando a instalação terminar: `sh fim-reels/ferramentas/conferir.sh` (biblioteca, Python, ffmpeg, reconhecimento de fala, um quadro do
modelo e um pedido curto de voz). Voz com 401/403 logo depois de salvar a chave: espere um minuto e rode de novo uma vez.

## 6. Acesso ao GitHub (para salvar os vídeos)
`git -C fim-reels push --dry-run origin HEAD:refs/heads/teste-de-acesso` (não cria nada). Se for recusado:
- a pessoa aceita o convite do repositório (github.com/rodrigosrech/fim-reels/invitations), que o Rodrigo manda;
- e conecta o GitHub ao Claude em https://claude.ai/connect-github.
Sem isso ela já pode produzir; só não consegue salvar no GitHub.

## 7. Fechar
Diga, numa lista curta, o que ficou pronto e o que falta ela fazer (se faltar). Termine com:
"Para fazer um vídeo: abra uma sessão nova no ambiente **fim-reels**, com o repositório fim-reels, e digite **/novo-criativo**."
