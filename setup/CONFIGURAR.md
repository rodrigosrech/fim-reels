# Configurar (uma vez por pessoa, ~15 min)

Cada pessoa usa a própria conta Claude, a própria conta GitHub e a **própria chave da Gemini** (a voz). Tudo roda na nuvem, em
sessões do Claude Code na web (claude.ai/code), no celular ou no computador. Nada precisa ser instalado na máquina de ninguém.

## 1. Acesso ao repositório (o dono do repositório faz)
1. No GitHub, no repositório `fim-reels`: **Settings → Collaborators → Add people**, e convide o usuário GitHub da pessoa.
2. A pessoa aceita o convite (chega por e-mail e aparece no GitHub).

## 2. GitHub no Claude (cada pessoa)
1. Entre em **claude.ai/code** com a sua conta Claude.
2. Conecte o GitHub em **https://claude.ai/connect-github**. Se o Claude GitHub App ainda não estiver instalado no repositório
   `fim-reels`, quem é dono do repositório instala pela mesma página.

## 3. A chave da Gemini (cada pessoa, grátis)
1. Entre no **Google AI Studio** (aistudio.google.com) com uma conta Google e crie uma chave de API ("Get API key").
   O plano gratuito basta: um vídeo usa uns 4 a 8 pedidos de voz.
2. **Não mande a chave pelo chat, para ninguém, nem para o Claude.** Ela vai só no ambiente (passo 4).

## 4. O ambiente na nuvem (cada pessoa)
No claude.ai/code, no menu do ambiente (no topo da sessão), crie um ambiente novo, ou edite um existente (**Edit**):
- **Nome:** `fim-reels`.
- **Acesso à rede:** o padrão (registros de pacotes e GitHub liberados).
- **Repositórios:** `fim-reels`.
- **Network secrets** (às vezes chamado "API credentials"): um novo, com
  - host: `generativelanguage.googleapis.com`
  - cabeçalho (header): `x-goog-api-key`, sem prefixo
  - valor: a sua chave da Gemini.
  O proxy da sessão coloca a chave nos pedidos de voz; ela não fica em arquivo nenhum e o Claude nunca vê o valor.
- **Setup script:**
  ```bash
  if [ -d fim-reels ]; then bash fim-reels/setup/instalar.sh; fi
  ```
  Ele instala, ao lado do kit, a biblioteca de animação, os instrumentos da trilha, o ffmpeg e o reconhecimento de fala das checagens
  (≈ 2,5 GB, uns 3 minutos quando a sessão começa do zero).

## 5. Primeira sessão
1. Nova sessão com o repositório `fim-reels` e o ambiente `fim-reels`.
2. Peça: **"confere se o kit está pronto"**. O Claude olha a instalação e testa a voz com um pedido curto.
3. Pronto. Para um vídeo: **`/novo-criativo`** e mande a referência (veja o `README.md`).

## Se algo der errado
- **"setup script failed"** ao abrir a sessão: o Claude diz qual comando falhou. Abra a sessão mesmo assim e peça
  "roda o setup/instalar.sh", que ele mostra o erro.
- **Erro 401/403 na voz:** a chave não está salva no ambiente (passo 4) ou foi digitada errada. Corrija em **Edit → Network secrets**
  e abra uma sessão nova.
- **Erro 429 na voz:** a cota grátis do dia acabou. O Claude pode adiantar a animação com voz provisória e gerar a voz no dia seguinte.
- **Não consegue fazer push:** o convite do passo 1 não foi aceito, ou o GitHub não está conectado (passo 2).
