import { NICKNAME_MAX, NICKNAME_MIN, sanitizeNickname, type Welcome } from '@museum/shared';
import type { Network } from '../net/Network';

const STORAGE_KEY = 'musee.nickname';

/** HTML nickname form. Resolves once the server accepted us. */
export function showStartScreen(net: Network): Promise<Welcome> {
  const ui = document.getElementById('ui')!;
  const wrap = document.createElement('div');
  wrap.className = 'start-screen';
  wrap.innerHTML = `
    <form class="start-card" novalidate>
      <h1>Le Musée qui s'efface</h1>
      <p class="subtitle">2046. Tes souvenirs du futur s'effacent… Viens les sauver avec les autres visiteurs.</p>
      <label for="nickname">Ton pseudo</label>
      <input id="nickname" name="nickname" type="text" autocomplete="nickname"
             minlength="${NICKNAME_MIN}" maxlength="${NICKNAME_MAX}" required />
      <p class="error" role="alert" aria-live="assertive"></p>
      <button type="submit">Entrer dans le musée</button>
      <p class="help">Déplacement : flèches, WASD ou ZQSD</p>
    </form>`;
  ui.appendChild(wrap);

  const form = wrap.querySelector('form')!;
  const input = wrap.querySelector('input')!;
  const error = wrap.querySelector<HTMLParagraphElement>('.error')!;
  const button = wrap.querySelector('button')!;
  input.value = localStorage.getItem(STORAGE_KEY) ?? '';
  input.focus();

  return new Promise((resolve) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nick = sanitizeNickname(input.value);
      if (!nick) {
        error.textContent = `Pseudo de ${NICKNAME_MIN} à ${NICKNAME_MAX} lettres ou chiffres.`;
        input.focus();
        return;
      }
      error.textContent = '';
      button.disabled = true;
      button.textContent = 'Connexion…';
      const res = await net.join(nick);
      if (res.ok) {
        localStorage.setItem(STORAGE_KEY, nick);
        wrap.remove();
        resolve(res.welcome);
      } else {
        error.textContent = res.error;
        button.disabled = false;
        button.textContent = 'Entrer dans le musée';
        input.focus();
      }
    });
  });
}

/** Small banner for connection problems. */
export function showStatus(text: string | null): void {
  let el = document.getElementById('net-status');
  if (!text) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'net-status';
    el.setAttribute('role', 'status');
    document.getElementById('ui')!.appendChild(el);
  }
  el.textContent = text;
}
