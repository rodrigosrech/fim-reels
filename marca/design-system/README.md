# fim.

O Fim abre o Instagram e o YouTube sem Reels, sem Shorts e sem sugestões. Você vê quem você segue, e acabou. A marca inteira gira em torno disso: **a rolagem infinita ganha um fim**.

Este é o sistema final (v7) do canvas de marca, com o ajuste de 25/11: fundo em grafite quente bem escuro (Carvão, #171614) em vez de quase preto, grão de filme visível, uma luz só (o off-white), Newsreader para a voz e Inter para a interface. Interfaces seguem as Human Interface Guidelines da Apple.

## A ideia

- **O infinito com ruptura.** O símbolo é o ∞ da rolagem infinita com o laço aberto de um lado e um ponto ocupando a pausa. O ciclo para, e o fim vira escolha. É construído sobre a geometria da Semente da Vida.
- **fim.** O nome é sempre minúsculo, com o i sem pingo (ı) e ponto final. É desenho próprio, vetorizado a partir da Newsreader no traço fino original. Nunca digite o logo como texto: use os arquivos de Logos.
- **Fundo escuro, uma luz só.** Sem cor de marca saturada. O off-white faz o papel de destaque, como papel aceso numa sala escura.

## Voz

Frases curtas, calmas e finais. A marca não comemora, não grita e não usa emoji. Fala como alguém que fecha a porta com cuidado.

| Assim sim | Assim não |
| --- | --- |
| Você chegou ao fim. | Parabéns!! Você zerou o feed 🎉 |
| A rolagem infinita *tem saída.* | Diga adeus ao vício em redes sociais! |
| Viu tudo de quem você segue. O resto do dia é seu. | Você economizou 47 minutos hoje! Continue assim! |
| O feed não tem fim. A gente tem. | O melhor app de bem-estar digital. |
| Seu tempo de volta, *todos os dias.* | Desbloqueie todo o seu potencial. |

- Títulos em Newsreader; a última parte da frase pode ir em itálico (`<i>`), e o ponto final às vezes também.
- Botões são verbos simples: Começar, Continuar, Abrir, Fechar.
- Números falam por si: "18 min", "14 posts", "0 Reels". Sem adjetivo do lado.

## Cores

| Token | Hex | Uso | Contraste sobre carvão |
| --- | --- | --- | --- |
| `carvao` | #171614 | Fundo do app e das páginas | — |
| `preto` | #0D0D0B | Logo e ícone sobre off-white; texto do botão principal | — |
| `superficie` | #2A2824 | Cartões, campos, grupos de lista | — |
| `elevado` | #37342F | Segmento selecionado, controle sobre superfície | — |
| `linha` | #3D3A35 | Divisórias 1px e contornos | — |
| `grafite` | #7B776B | Chave desligada, ícones inativos, divisórias fortes | 3,7:1 (só ícone e borda) |
| `pedra` | #AEA897 | Texto secundário, legendas | 7,0:1 |
| `offwhite` | #F2EEE6 | Marca, texto principal, botão principal, chave ligada, progresso | 14,6:1 |
| `alerta` | #EE7F8E | Só erro, sempre com ícone e texto | 6,4:1 |

Regras:
- O app é **sempre escuro, mas nunca quase preto**: o fundo é o `carvao`. O `preto` fica para o logo, o ícone e o texto do botão. Não existe tela clara; o off-white só aparece como texto, botão, ícone do app ou no degradê Luz.
- **Uma cor de ação só:** `offwhite` com texto `preto`. Botão secundário é texto ou contorno.
- **Fica de fora:** azul (a cor das redes e da luz das telas), vermelho vivo (a cor das notificações) e degradê vibrante (a assinatura do Instagram).
- `alerta` nunca aparece sozinha nem como decoração.
- Off-white sobre superfície: 12,7:1. Pedra sobre superfície passa para texto; grafite nunca é cor de texto.

### Luz (o único degradê)

`linear-gradient(180deg, #F2EEE6 0%, #7B776B 42%, #0D0D0B 100%)` com grão por cima (overlay, 0,55). Só no topo do onboarding e da tela de fim do feed, onde depois entra a foto. É a luz acendendo no fim da sessão. Nunca em botão, cartão ou logo.

## Tipografia

- **Newsreader** (Production Type, Google Fonts): a voz. Títulos, frases e o momento de fim. Regular 400 e Itálico 400, tamanho óptico automático.
- **Inter** (Rasmus Andersson): a interface. Regular 400, Medium 500, SemiBold 600. Algarismos tabulares (`font-feature-settings: 'tnum'`) em todo contador.
- A regra: **a serifa fala, a sans funciona.** Nunca peso acima de 600, nunca Inter em título de tela.
- As duas são gratuitas (SIL OFL) e vão embutidas no app como .ttf. Na web: `https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,300..700;1,6..72,300..700&family=Inter:wght@400;500;600&display=swap`

Escala (pt no iOS, tela de 390): display 40, título 34, frase 20 itálico, contador 86, número 48, destaque 22, corpo 15, secundário 13, legenda 12, rótulo 11 em caixa alta com +8% de espaço.

## Logo e ícone

Arquivos em **Logos** e **Ícone do app**:
- `wordmark-offwhite.svg` / `wordmark-preto.svg`: o "fim." (viewBox 832 × 427).
- `simbolo-*.svg`: o infinito no corte de **display**, traço igual à haste das letras. Para 32px ou mais.
- `simbolo-icone-*.svg`: o corte mais **grosso**, para ícone do app e tamanhos pequenos (barra de abas, 26px).
- `icone-app-offwhite.svg`: o ícone oficial (off-white com o infinito em preto). `icone-app-preto.svg` é o alternativo, escolhido nos Ajustes.

Regras: sem degradê, sombra ou contorno no logo. **O símbolo e a wordmark nunca aparecem lado a lado.** Onde a marca assina (menu do topo, rodapé, fim de vídeo), vai só a wordmark. O símbolo aparece sozinho: na abertura da home, no ícone do app, na aba Início e no momento de fim do feed. Sobre fundo claro, preto; sobre preto ou superfície, off-white. O símbolo substitui o ícone de casa na aba Início.

## Imagem

Grão de 35 mm, luz natural, gente real em lugares reais (Floripa encaixa: praia, rua, mesa). **O celular nunca aparece na foto**, porque a foto é o que acontece quando o app termina.

O grão oficial vai por cima de toda tela: um `feTurbulence` (fractalNoise, baseFrequency 0,9, 2 oitavas, sem saturação) num SVG absoluto do tamanho da tela, `pointer-events:none`, opacidade 0,7, blend `soft-light`. Aparece de perto como filme e não escurece o fundo. Veja o componente Grão.

## Iconografia

Ícones de linha em grade de 24, traço 1,6 (abas) a 2 (ações), pontas e cantos redondos, sem preenchimento. Cor `offwhite` quando ativo, `grafite` quando inativo. Erro: círculo com "!" em `alerta`. Os apps aparecem como selo de 44px com a sigla em Newsreader itálico ("Ig", "Yt"), nunca com o logo oficial da rede.

## Movimento

O momento-assinatura é a tela de fim do feed: o ∞ gira como um carregamento sem fim (traço tracejado 18/82, 1,5 s linear), é cortado (0,35 s), a foto entra em fade (0,9 s) e a folha sobe com `cubic-bezier(.2,.8,.2,1)` em 0,7 s. Fora isso, transições curtas e sem quique.

## Aplicando na interface crua

A lista de espera e as telas cruas usam Inter Tight 800 e preto/branco puros. Troca direta:

| Na interface crua | Vira |
| --- | --- |
| `Inter Tight` 800 em títulos | `Newsreader` 400, letter-spacing −0,02em, fim da frase em itálico |
| `Inter Tight` em texto e botões | `Inter` 400/500/600 |
| logo "fim." digitado | `wordmark-offwhite.svg` |
| #0A0A0A, #000000 | `carvao` #1D1C19 |
| #FFFFFF (texto, botão) | `offwhite` #F2EEE6 |
| #171717, #141414 (cartões, campos) | `superficie` #2A2824, ou preto com `contorno` |
| #333333, #3A3A3A, #262626 (bordas) | `linha` #3D3A35 |
| #A3A3A3, #BDBDBD, #D4D4D4, #737373 (texto apagado) | `pedra` #AEA897 |
| cartão branco com texto preto | cartão `superficie` com texto `offwhite` (o app não tem bloco claro) |
| botão 58px raio 16 peso 800 | botão principal: 56px, raio 14, Inter 600 16px |

Os componentes deste sistema (Botão, Chave, Grupo de lista, Linha de app, Cartão de tempo, Opção de plano, Barra de abas, Indicador de página, Rótulo, Grão, Luz) são copiados das telas v7. As classes estão em `components/bundle.css`, prefixo `fim-`.

## Apple (HIG) nas interfaces

- Texto corrido a 17px, campos a 17px (não dá zoom no iPhone), notas a 13px.
- Toda área de toque com pelo menos 44 × 44: botões, opções, links de rodapé, a chave.
- Um botão de destaque (`acao`) por tela. Os outros são `botao-2` (Superfície) ou texto.
- Todo botão tem estado de toque (`:active` opacidade 0,7 e escala 0,98) e foco visível (anel off-white de 2px).
- Listas em grupo: Superfície com raio 16 e divisória que começa depois da margem (16px).
- Campos com `autocomplete`, `inputmode` e teclado certo para cada tipo.
- `prefers-reduced-motion` desliga o feed animado e as transições; `prefers-contrast: more` clareia Pedra, Linha e Grafite.
- Nada só pela cor: "some" e "fica" vêm com ícone de X e de check.
