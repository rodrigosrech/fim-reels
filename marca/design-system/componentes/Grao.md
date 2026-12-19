# Grão

O grão de filme oficial que vai por cima de toda tela.

Um SVG absoluto do tamanho da tela (o último elemento, por cima de tudo), `pointer-events:none`, com `feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"` + `feColorMatrix saturate 0`, num `rect` com opacidade `grao` (0,7) e blend `soft-light`. Fica visível de perto, como filme, sem escurecer o Carvão. Sobre o degradê Luz, overlay a 0,55 (`grao-luz`). No app nativo, use uma textura PNG equivalente no mesmo blend.
