import { tr } from '../i18n'
import { newGame } from '../engine/game'
import { PRESETS } from '../engine/rules'
import { createBoard } from './board'
import type { View } from '../main'

export function rulesView(): View {
  const main = document.createElement('main')
  main.className = 'page read'
  main.innerHTML = `
    <article>
      <h1>${tr('Regras', 'Rules')}</h1>
      <p class="lead">${tr('Duas pessoas, cinco arqueiros cada. Ganha quem levar mais peças ao acampamento inimigo.', 'Two players, five archers each. Bring more pieces into the enemy camp.')}</p>

      <div class="tabs" role="tablist">
        <button role="tab" data-tab="jarmo" aria-selected="true">Jarmo</button>
        <button role="tab" data-tab="jazir" aria-selected="false">Jazir</button>
        <button role="tab" data-tab="serie" aria-selected="false">${tr('Série e notação', 'Series and notation')}</button>
        <button role="tab" data-tab="historia" aria-selected="false">${tr('História', 'History')}</button>
        <button role="tab" data-tab="origem" aria-selected="false">${tr('Nome e origem', 'Name and origin')}</button>
      </div>
      <section role="tabpanel" data-panel="jarmo">
      <ol>
        <li>${tr('O tabuleiro tem 25 casas ligadas por linhas. Cada jogador começa com 5 peças na sua fileira inicial, a mais perto de si.', 'The board has 25 points joined by lines. Each player starts with 5 pieces on their home row.')}</li>
        <li>${tr('Na sua vez, mova uma peça para uma casa ligada por linha, em qualquer direção. Não pode entrar numa casa com peça sua.', 'On your turn, move a piece along a line to a connected point, in any direction. You cannot enter your own piece’s point.')}</li>
        <li>${tr('Entrar na casa de uma peça inimiga a captura (capturar é opcional). A peça que capturou é virada: fica promovida.', 'Entering an enemy piece’s point captures it (optional). The capturing piece is flipped: it is promoted.')}</li>
        <li>${tr('A fileira inicial do adversário é o campo inimigo. Peça que chega lá fica parada até o fim, e ainda pode ser capturada.', 'The opponent’s home row is the enemy camp. A piece that arrives stays there for the rest of the game and can still be captured.')}</li>
        <li>${tr('Reposição: se uma peça promovida sua está no campo inimigo e você tem peça capturada, no fim do seu turno você pode repor uma numa casa livre da sua fileira inicial. A promovida volta a ser comum. Você também pode não repor e guardar o direito para outro turno.', 'Re-entry: if a promoted piece of yours sits in the enemy camp and you have a captured piece, at the end of your turn you may put one back on a free point of your home row. The promoted piece turns back. You may also skip and keep the right.')}</li>
        <li>${tr('Repetição: a mesma peça não pode ficar indo e voltando entre duas casas; o 5º lance de vai-e-volta seguido é bloqueado.', 'Repetition: a piece cannot keep going back and forth between two points; the 5th move in a row is blocked.')}</li>
        <li>${tr('A partida acaba quando um jogador tem todas as peças que restam no campo inimigo. Também acaba se alguém fica sem lance, desiste ou fica sem tempo.', 'The game ends when a player has all remaining pieces in the enemy camp, or someone has no move, resigns or runs out of time.')}</li>
        <li>${tr('Pontos: 2 por peça no campo inimigo e 1 por peça ainda no tabuleiro. Mais pontos vence; pontos iguais, empate.', 'Points: 2 per piece in the enemy camp, 1 per piece still on the board. More points wins; equal points draw.')}</li>
      </ol>
      </section>

      <section role="tabpanel" data-panel="jazir" hidden>
      <p>${tr('A variante em que ninguém recua. Muda o seguinte:', 'The variant where nobody retreats. What changes:')}</p>
      <ul>
        <li>${tr('As peças só andam para frente ou para o lado, nunca de volta.', 'Pieces only move forward or sideways, never back.')}</li>
        <li>${tr('Uma ligação a mais, tracejada, une as duas casas do meio da fileira central.', 'One extra dashed link joins the two middle points of the centre row.')}</li>
        <li>${tr('Peça comum capturada sai do jogo. Peça promovida capturada volta a ser comum e fica fora do tabuleiro, ainda viva.', 'A captured common piece leaves the game. A captured promoted piece turns back and waits off the board, still alive.')}</li>
        <li>${tr('Repor uma peça viva na sua fileira inicial é o lance do turno.', 'Putting a living piece back on your home row is your move for the turn.')}</li>
        <li>${tr('Peças na própria fileira inicial não podem ser capturadas, a menos que o adversário não tenha outro lance.', 'Pieces on their own home row cannot be captured unless the opponent has no other move.')}</li>
        <li>${tr('Vence quem levar todas as peças do tabuleiro ao campo inimigo, ou quando todas as peças do outro saírem do jogo. O vencedor marca 1 ponto por peça no tabuleiro; o outro, nenhum.', 'You win by bringing all your board pieces to the enemy camp, or when all of the opponent’s pieces are out. The winner scores 1 per piece on the board; the loser none.')}</li>
      </ul>
      </section>

      <section role="tabpanel" data-panel="serie" hidden>
      <h2>${tr('Notação e marcas', 'Notation and marks')}</h2>
      <p>${tr('As casas têm nome como no xadrez: colunas a–e da esquerda para a direita e fileiras 1–5 de baixo para cima. Um lance se escreve b1-a3; uma captura, b1xa3; uma reposição, @c1; não repor, —.', 'Points are named like chess: files a–e left to right, ranks 1–5 bottom to top. A move is b1-a3; a capture b1xa3; a re-entry @c1; skipping it —.')}</p>
      <p>${tr('No tabuleiro: ponto verde = destino possível; anel tracejado = captura possível; anel cheio na fileira inicial = casa para repor; aro dourado apagado = casas do último lance; anel laranja = peça que pode mover. Peça com anéis gravados = promovida.', 'On the board: green dot = possible move; dashed ring = possible capture; solid ring on the home row = re-entry point; muted gold rim = last move; orange ring = piece that can move. A piece with engraved rings is promoted.')}</p>

      <h2>${tr('Série de partidas', 'Series')}</h2>
      <p>${tr('O tabuleiro não é simétrico, então a série troca os lados e quem começa: em 4 partidas, cada jogador joga de Cima e de Baixo, começando e sendo o segundo. Vitória vale 1, empate ½; empate no placar desempata pelos pontos somados das partidas.', 'The board is not symmetric, so the series swaps sides and starter: in 4 games each player plays Top and Bottom, first and second. Win = 1, draw = ½; ties break on summed game points.')}</p>

      </section>

      <section role="tabpanel" data-panel="historia" hidden>
      <h3>${tr('A lenda', 'The legend')}</h3>
      <p>${tr('Conta-se que o jogo nasceu entre os povos da estepe, perto do deserto de Gobi, e que Batu Khan, neto de Gengis Khan e fundador da Horda Dourada, o jogava sentado antes das batalhas para clarear a mente. Seus exércitos o teriam levado para a Europa no século XIII, e ele teria ficado entre poloneses e tártaros. Daí a frase que acompanha o jogo: "pelo menos 800 anos".', 'The story goes that the game was born among the steppe peoples near the Gobi desert, and that Batu Khan, grandson of Genghis Khan and founder of the Golden Horde, played it seated before battles to clear his mind. His armies supposedly carried it into Europe in the 13th century, where it stayed among Poles and Tatars. Hence the line that comes with the game: “at least 800 years old”.')}</p>
      <h3>${tr('O fundo histórico', 'The history behind it')}</h3>
      <p>${tr('A invasão foi real. Em 1241 os exércitos mongóis entraram na Polônia e na Hungria; em 9 de abril venceram em Legnica, na Silésia. Batu comandava a frente da Hungria; a da Polônia estava com Baidar e Kadan. No fim daquele ano morreu o grande khan Ögedei, e os mongóis voltaram para o leste.', 'The invasion was real. In 1241 Mongol armies entered Poland and Hungary; on 9 April they won at Legnica, in Silesia. Batu led the Hungarian front; the Polish one was under Baidar and Kadan. Late that year the Great Khan Ögedei died and the Mongols turned back east.')}</p>
      <p>${tr('Os tártaros ficaram na história da Polônia de outro jeito. A partir de 1397, o grão-duque Vytautas assentou na Lituânia famílias tártaras da Horda Dourada, que recebiam terras em troca de serviço militar. Esses tártaros lipka formaram cavalaria leve em quase todas as guerras da Polônia-Lituânia, e seus descendentes vivem até hoje na Polônia, na Lituânia e na Bielorrússia.', 'Tatars stayed in Polish history another way. From 1397 Grand Duke Vytautas settled Golden Horde Tatar families in Lithuania, granting land in return for military service. These Lipka Tatars rode as light cavalry in nearly every war of Poland-Lithuania, and their descendants still live in Poland, Lithuania and Belarus.')}</p>
      </section>

      <section role="tabpanel" data-panel="origem" hidden>
      <h3>${tr('O nome', 'The name')}</h3>
      <p>${tr('As fontes do jogo dizem que "jasir" quer dizer arqueiro em tártaro, por isso as peças são arqueiros. Em polonês, porém, "jasyr" é outra coisa: os cativos levados nas incursões tártaras e cossacas, palavra que veio do russo e, antes, do árabe "asīr", prisioneiro. Coincidência ou não, cabe bem num jogo em que peças capturadas podem voltar ao campo.', 'Game sources say “jasir” means archer in Tatar, which is why the pieces are archers. In Polish, though, “jasyr” is something else: the captives taken in Tatar and Cossack raids, a word that came through Russian from Arabic “asīr”, prisoner. Coincidence or not, it suits a game where captured pieces can come back.')}</p>
      <h3>${tr('O que se sabe do jogo', 'What we know about the game')}</h3>
      <p>${tr('Nenhum documento antigo, nem fonte tártara, cita o Jarmo antes do século XX. O registro impresso mais antigo citado é um livro polonês de 1972, e uma fonte sugere que o autor, Zdzisław Nowak, pode ter criado o jogo e a lenda. Isso também vem de uma fonte só. Depois vieram traduções, edições comerciais e versões online, cada uma com pequenas diferenças de regra, que este site reúne.', 'No old document or Tatar source mentions Jarmo before the 20th century. The earliest printed reference cited is a 1972 Polish book, and one source suggests its author, Zdzisław Nowak, may have created both game and legend. That too rests on a single source. Translations, commercial editions and online versions followed, each with small rule differences, which this site brings together.')}</p>
      </section>
    </article>
    <aside>
      <figure class="chest"><div data-fig="jarmo"></div><figcaption>${tr('Posição inicial: Cima em vermelho, Baixo em amarelo.', 'Start: Top in red, Bottom in yellow.')}</figcaption></figure>
      <figure class="chest" hidden><div data-fig="jazir"></div><figcaption>${tr('No Jazir, a ligação tracejada no meio do tabuleiro.', 'In Jazir, the dashed link in the middle of the board.')}</figcaption></figure>
      <p class="note">${tr('Regra padrão do Jarmo: BrainKing / Instituto Ludosofia. Jazir: ocastudios.', 'Default Jarmo rules: BrainKing / Ludosofia Institute. Jazir: ocastudios.')}</p>
    </aside>`
  const empty = { selected: null, from: null, targets: [], last: [], flip: false, movable: [] }
  for (const [key, preset] of [['jarmo', 'jarmo-brainking'], ['jazir', 'jasir-oca']] as const) {
    const b = createBoard(PRESETS[preset].jasirEdge)
    b.update(newGame(PRESETS[preset], 'bottom'), empty)
    main.querySelector(`[data-fig="${key}"]`)!.append(b.svg)
  }
  // abas: cada parte cabe na tela; o tabuleiro ao lado acompanha (Jazir mostra a ligação tracejada)
  const tabs = [...main.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
  function show(id: string) {
    for (const t of tabs) t.setAttribute('aria-selected', String(t.dataset.tab === id))
    for (const p of main.querySelectorAll<HTMLElement>('[role="tabpanel"]')) p.hidden = p.dataset.panel !== id
    main.querySelector<HTMLElement>('[data-fig="jarmo"]')!.parentElement!.hidden = id === 'jazir'
    main.querySelector<HTMLElement>('[data-fig="jazir"]')!.parentElement!.hidden = id !== 'jazir'
  }
  for (const t of tabs) t.addEventListener('click', () => show(t.dataset.tab!))
  main.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement as HTMLButtonElement)
    if (i < 0 || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]
    next.focus(); show(next.dataset.tab!)
  })
  return { main }
}
