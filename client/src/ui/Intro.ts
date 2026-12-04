/**
 * Narrative introduction (4 tableaux from shared/content/museum.json, then the museum's
 * name and slogan). Shown automatically on a first visit, skippable at any time,
 * replayable from the help box (H) and the welcome desk.
 */
import { sfx } from '../audio/sfx';
import { CONTENT } from '@museum/shared';
import type { Hud } from './Hud';

export function openIntro(hud: Hud): void {
  const m = CONTENT.museum;
  const steps = [
    ...m.intro.map((s) => ({ years: s.years, title: s.title, text: s.text, last: false })),
    { years: '2046', title: m.name, text: m.slogan, last: true },
  ];
  let i = 0;

  const el = document.createElement('div');
  el.className = 'intro';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'intro-title');
  el.innerHTML = `
    <div class="intro-card">
      <p class="intro-kicker"></p>
      <div class="intro-slide" aria-live="polite">
        <p class="intro-years"></p>
        <h2 id="intro-title" class="intro-title"></h2>
        <p class="intro-text"></p>
        <p class="intro-notice"></p>
      </div>
      <ol class="intro-dots" aria-hidden="true"></ol>
      <div class="intro-actions">
        <button type="button" class="intro-skip">Passer l'introduction <kbd>Échap</kbd></button>
        <button type="button" class="intro-prev">← Précédent</button>
        <button type="button" class="intro-next"></button>
      </div>
    </div>`;
  const $ = <T extends HTMLElement>(sel: string) => el.querySelector(sel) as T;
  const dots = $('.intro-dots');
  dots.innerHTML = steps.map(() => '<li></li>').join('');
  const next = $<HTMLButtonElement>('.intro-next');
  const prev = $<HTMLButtonElement>('.intro-prev');

  const render = () => {
    const s = steps[i];
    el.dataset.step = String(i);
    $('.intro-kicker').textContent = s.last ? 'Bienvenue' : `Introduction · ${i + 1} / ${steps.length - 1}`;
    $('.intro-years').textContent = s.years;
    $('.intro-title').textContent = s.title;
    $('.intro-text').textContent = s.text;
    $('.intro-notice').textContent = s.last ? m.fictionNotice : '';
    next.textContent = s.last ? 'Entrer dans le musée' : 'Suivant →';
    prev.hidden = i === 0;
    dots.querySelectorAll('li').forEach((d, k) => d.classList.toggle('on', k === i));
    // restart the fade-in
    const slide = $('.intro-slide');
    slide.classList.remove('in');
    void slide.offsetWidth;
    slide.classList.add('in');
  };
  const go = (d: number) => {
    if (i + d >= steps.length) return hud.closeModal();
    if (i + d >= 0) sfx('page');
    i = Math.max(0, i + d);
    render();
    next.focus();
  };
  next.addEventListener('click', () => go(1));
  prev.addEventListener('click', () => go(-1));
  $('.intro-skip').addEventListener('click', () => hud.closeModal());
  render();

  hud.openModal(el, {
    focus: next,
    onKey: (e) => {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else return false;
      return true;
    },
  });
}
