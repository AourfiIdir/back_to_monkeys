/**
 * Room activities (shared/content/activities.json), opened from an exhibit's panel:
 *  - quiz: one right answer per question, explained; a wrong answer can be retried, and only
 *    first tries count in the (local) result;
 *  - dilemma: no right answer; each choice shows its consequences, then the other choices'.
 * Clues: exhibits to examine first (their text appears once the exhibit has been opened).
 * Results stay in this browser (localStorage); nothing is scored or ranked on the server.
 * All texts are inserted with textContent.
 */
import { activityContent, exhibitContent, zoneContent, type ActivityContent } from '@museum/shared';
import type { Hud } from '../ui/Hud';
import { sfx } from '../audio/sfx';
import type { Soundscape } from '../audio/soundscape';
import { isDiscovered } from '../exhibits/discovery';
import { emitExhibitEvent } from '../exhibits/events';

const KEY = 'musee.activities';

export interface ActivityResult {
  done: boolean;
  /** Quiz: questions answered right at the first try. */
  score?: number;
  total?: number;
}

function loadAll(): Record<string, ActivityResult> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, ActivityResult>;
  } catch {
    return {};
  }
}

export function activityResult(id: string): ActivityResult | undefined {
  return loadAll()[id];
}

function saveResult(id: string, r: ActivityResult): void {
  const all = loadAll();
  const prev = all[id];
  // keep the best quiz result
  if (prev?.score !== undefined && r.score !== undefined && prev.score > r.score) r = { ...r, score: prev.score };
  all[id] = r;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // private mode: remembered for this visit only
  }
}

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function button(label: string, cls: string, onClick: () => void): HTMLButtonElement {
  const b = h('button', cls, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/** Short status line for an exhibit panel: "Pas encore faite" / "Terminée · 3/4 du premier coup". */
export function activityStatus(a: ActivityContent): string {
  const r = activityResult(a.id);
  if (!r?.done) return 'Pas encore faite';
  if (a.kind === 'quiz' && r.score !== undefined) return `✓ Terminée · ${r.score}/${r.total} du premier coup`;
  return '✓ Terminée';
}

export interface ActivityUiOptions {
  sound: Soundscape;
  /** Called before the panel opens (the view pauses movement). */
  onOpen(): void;
}

export function openActivity(hud: Hud, id: string, o: ActivityUiOptions): void {
  const a = activityContent(id);
  if (!a) return;
  o.onOpen();
  const zone = zoneContent(a.zone);

  const panel = h('aside', 'exhibit activity');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-labelledby', 'act-title');
  panel.tabIndex = -1;
  const head = h('header', 'ex-head');
  const where = h('p', 'ex-where');
  where.append(h('span', 'ex-chip', zone?.title ?? ''), document.createTextNode(' Activité'));
  const title = h('h2', 'ex-title', a.title);
  title.id = 'act-title';
  const status = h('p', 'ex-status');
  status.append(h('span', 'ex-count', a.kind === 'dilemma' ? 'Dilemme · aucune réponse n’est « la bonne »' : `${a.questions.length} questions`));
  if (a.draft) status.append(h('span', 'ex-draft', 'texte provisoire'));
  head.append(where, title, status);
  const body = h('div', 'ex-body');
  const foot = h('footer', 'ex-foot');
  const close = button('Fermer', 'ex-close', () => hud.closeModal());
  close.append(h('kbd', undefined, 'Échap'));
  panel.append(head, body, foot);

  let q = 0;
  let score = 0;
  let firstTry = true;
  let next: (() => void) | null = null;

  const setFoot = (...btns: HTMLButtonElement[]) => {
    foot.replaceChildren(...btns, close);
    (btns[0] ?? close).focus();
  };

  // ---- intro: what to do + clues
  const intro = () => {
    body.replaceChildren(h('p', 'ex-label', a.intro));
    if (a.clues?.length) {
      const box = h('div', 'act-clues');
      const found = a.clues.filter((c) => isDiscovered(c.exhibit)).length;
      box.append(h('h3', 'ex-sub', `Indices : ${found}/${a.clues.length}`));
      const ul = h('ul');
      for (const c of a.clues) {
        const li = h('li', isDiscovered(c.exhibit) ? 'found' : 'missing');
        if (isDiscovered(c.exhibit)) {
          li.append(h('strong', undefined, `✓ ${c.title} : `), document.createTextNode(c.text));
        } else {
          li.append(h('strong', undefined, `○ ${c.title} : `), document.createTextNode(`à examiner (${exhibitContent(c.exhibit)?.name ?? c.exhibit})`));
        }
        ul.append(li);
      }
      box.append(ul);
      if (found < a.clues.length) box.append(h('p', 'ex-note', 'Vous pouvez commencer tout de suite, mais les indices vous aideront : examinez les objets de la zone, puis revenez ici.'));
      body.append(box);
    }
    const r = activityResult(a.id);
    if (r?.done) body.append(h('p', 'ex-note', activityStatus(a)));
    next = () => {
      q = 0;
      score = 0;
      question();
      o.sound.cue('start');
    };
    setFoot(button(r?.done ? 'Recommencer' : 'Commencer', 'ex-action', () => next?.()));
  };

  // ---- one question
  const question = () => {
    const qu = a.questions[q];
    firstTry = true;
    body.replaceChildren(h('p', 'act-progress', `Question ${q + 1} / ${a.questions.length}`), h('p', 'act-prompt', qu.prompt));
    if (qu.data?.length) {
      const ul = h('ul', 'act-data');
      qu.data.forEach((d) => ul.append(h('li', undefined, d)));
      body.append(ul);
    }
    const opts = h('div', 'act-options');
    const fb = h('p', 'act-feedback');
    fb.hidden = true;
    fb.setAttribute('aria-live', 'polite');
    const last = q === a.questions.length - 1;
    const goOn = button(last ? 'Voir la conclusion' : 'Question suivante', 'ex-action', () => {
      if (last) end();
      else {
        q++;
        question();
        o.sound.cue('step');
      }
    });
    const buttons = qu.options.map((op) => {
      const b = button(op.text, 'act-option', () => {
        fb.hidden = false;
        fb.textContent = op.feedback;
        if (a.kind === 'dilemma') {
          sfx('page');
          buttons.forEach((x) => (x.disabled = true));
          b.classList.add('chosen');
          const others = qu.options.filter((x) => x !== op);
          const more = h('details', 'ex-more act-others');
          more.append(h('summary', undefined, 'Et si vous aviez choisi autrement ?'));
          others.forEach((x) => {
            const p = h('p');
            p.append(h('strong', undefined, `${x.text} : `), document.createTextNode(x.feedback));
            more.append(p);
          });
          fb.after(more);
          setFoot(goOn);
          return;
        }
        if (op.correct) {
          sfx('right');
          if (firstTry) score++;
          buttons.forEach((x) => (x.disabled = true));
          b.classList.add('right');
          fb.className = 'act-feedback right';
          setFoot(goOn);
        } else {
          sfx('wrong');
          firstTry = false;
          b.disabled = true;
          b.classList.add('wrong');
          fb.className = 'act-feedback wrong';
          fb.textContent = `${op.feedback} Essayez une autre réponse.`;
        }
      });
      return b;
    });
    opts.append(...buttons);
    body.append(opts, fb);
    foot.replaceChildren(close);
    buttons[0]?.focus();
  };

  // ---- conclusion
  const end = () => {
    body.replaceChildren();
    if (a.kind === 'quiz') body.append(h('p', 'act-score', `${score} / ${a.questions.length} bonnes réponses du premier coup`));
    body.append(h('p', 'ex-label', a.conclusion));
    if (a.reveal) {
      const ex = exhibitContent(a.reveal);
      if (ex && document.querySelector('.view3d')) body.append(h('p', 'ex-note', `Regardez dans la salle : ${ex.name}.`));
      emitExhibitEvent({ exhibit: a.reveal, type: 'action' });
    }
    body.append(h('p', 'ex-note', 'Résultat gardé dans ce navigateur seulement : pas de classement pour l’instant.'));
    saveResult(a.id, { done: true, score: a.kind === 'quiz' ? score : undefined, total: a.kind === 'quiz' ? a.questions.length : undefined });
    o.sound.cue('done');
    setFoot(button('Recommencer', 'ex-action', () => intro()));
  };

  hud.openModal(panel, { focus: panel });
  intro();
}
