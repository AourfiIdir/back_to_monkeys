/**
 * "La frise du futur": the interactive timeline of the hall (shared/content/timeline.json).
 * Each date says in which room it is told and how it relates to the others.
 * Keyboard: ← → (or Tab) to move, Échap to close.
 */
import { sfx } from '../audio/sfx';
import { CONTENT, roomContent } from '@museum/shared';
import type { Hud } from './Hud';

/** One colour per room (same accents as the room signposts in the hall). */
export const ROOM_ACCENT: Record<string, string> = {
  hall: '#c5a05b',
  tech: '#3fae98',
  nature: '#4d9a4f',
  culture: '#b5542d',
  garden: '#9b84cf',
};

export function openTimeline(hud: Hud): void {
  const events = CONTENT.timeline;
  let i = 0;

  const el = document.createElement('div');
  el.className = 'timeline-backdrop';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'timeline-title');
  el.innerHTML = `
    <section class="timeline">
      <p class="panel-sub">Hall d'accueil</p>
      <h2 id="timeline-title" class="panel-title">La frise du futur</h2>
      <ol class="timeline-track"></ol>
      <article class="timeline-detail" aria-live="polite">
        <p class="timeline-year"></p>
        <h3 class="timeline-name"></h3>
        <p class="timeline-text"></p>
        <p class="timeline-link"></p>
        <p class="timeline-room"></p>
      </article>
      <div class="timeline-legend"></div>
      <div class="panel-buttons"><span class="timeline-hint">← → pour parcourir les dates</span>
        <button type="button" class="panel-close">Fermer <kbd>Échap</kbd></button></div>
    </section>`;
  const $ = <T extends HTMLElement>(sel: string) => el.querySelector(sel) as T;
  const track = $('.timeline-track');

  const buttons = events.map((ev, k) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'timeline-dot';
    b.style.setProperty('--accent', ROOM_ACCENT[ev.room] ?? '#c5a05b');
    const y = document.createElement('span');
    y.className = 'y';
    y.textContent = ev.year;
    const t = document.createElement('span');
    t.className = 't';
    t.textContent = ev.title;
    b.append(y, t);
    b.addEventListener('click', () => select(k));
    b.addEventListener('focus', () => select(k, false));
    li.appendChild(b);
    track.appendChild(li);
    return b;
  });

  const legend = $('.timeline-legend');
  for (const r of CONTENT.rooms) {
    const s = document.createElement('span');
    s.style.setProperty('--accent', ROOM_ACCENT[r.id] ?? '#c5a05b');
    s.textContent = r.title;
    legend.appendChild(s);
  }

  function select(k: number, focus = true): void {
    const was = i;
    i = Math.max(0, Math.min(events.length - 1, k));
    if (i !== was) sfx('page');
    const ev = events[i];
    buttons.forEach((b, n) => {
      b.classList.toggle('on', n === i);
      b.setAttribute('aria-pressed', String(n === i));
    });
    const room = roomContent(ev.room);
    $('.timeline-detail').style.setProperty('--accent', ROOM_ACCENT[ev.room] ?? '#c5a05b');
    $('.timeline-year').textContent = ev.year;
    $('.timeline-name').textContent = ev.title;
    $('.timeline-text').textContent = ev.text;
    $('.timeline-link').textContent = ev.link ? `↳ ${ev.link}` : '';
    $('.timeline-room').textContent = room && room.id !== 'hall' ? `À découvrir : ${room.title}` : '';
    if (focus) buttons[i].focus();
    buttons[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }

  $('.panel-close').addEventListener('click', () => hud.closeModal());
  el.addEventListener('click', (e) => {
    if (e.target === el) hud.closeModal();
  });
  select(0, false);

  hud.openModal(el, {
    focus: buttons[0],
    onKey: (e) => {
      if (e.key === 'ArrowRight') select(i + 1);
      else if (e.key === 'ArrowLeft') select(i - 1);
      else if (e.key === 'Home') select(0);
      else if (e.key === 'End') select(events.length - 1);
      else return false;
      return true;
    },
  });
}
