import { tr } from '../i18n'
import { loadSettings, saveSettings, type Settings } from '../settings'
import type { View } from '../main'

export function configView(): View {
  const s = loadSettings()
  const main = document.createElement('main')
  main.className = 'page'
  main.innerHTML = `
    <div class="config">
      <h1>${tr('Configurações', 'Settings')}</h1>
      <p class="lead">${tr('Valem para este aparelho. Regras, partidas e relógio se escolhem antes de cada série.', 'Saved on this device. Rules, games and clock are chosen before each series.')}</p>
      <div class="chest">
        <div class="field"><span>${tr('Tema', 'Theme')}</span>
          <div class="seg">${(['system', 'light', 'dark'] as const).map((v, i) => `<input type="radio" name="theme" id="t${i}" value="${v}"${s.theme === v ? ' checked' : ''}><label for="t${i}">${[tr('Do sistema', 'System'), tr('Dia', 'Day'), tr('Noite', 'Night')][i]}</label>`).join('')}</div>
          <small>${tr('Noite: a ger à luz do fogão.', 'Night: the ger by stove light.')}</small></div>
        <label class="switch"><span>${tr('Animações', 'Animations')}<br><small class="meta">${tr('Desligadas também quando o sistema pede menos movimento.', 'Also off when the system asks for reduced motion.')}</small></span><input type="checkbox" name="motion"${s.motion ? ' checked' : ''}></label>
        <label class="switch"><span>${tr('Mostrar destinos ao escolher uma peça', 'Show destinations when a piece is picked')}</span><input type="checkbox" name="showTargets"${s.showTargets ? ' checked' : ''}></label>
        <label class="switch"><span>${tr('Girar o tabuleiro para quem está na vez', 'Turn the board toward the player to move')}<br><small class="meta">${tr('Útil com o celular deitado na mesa entre os dois.', 'Handy with the phone flat between both players.')}</small></span><input type="checkbox" name="rotate"${s.rotate ? ' checked' : ''}></label>
      </div>
    </div>`
  main.addEventListener('change', () => {
    const f = (n: string) => main.querySelector<HTMLInputElement>(`[name="${n}"]`)!
    const next: Settings = {
      ...loadSettings(),
      theme: (main.querySelector<HTMLInputElement>('[name="theme"]:checked')!.value) as Settings['theme'],
      motion: f('motion').checked,
      showTargets: f('showTargets').checked,
      rotate: f('rotate').checked,
    }
    saveSettings(next)
  })
  return { main }
}
