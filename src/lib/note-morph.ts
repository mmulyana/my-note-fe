import { flushSync } from "react-dom";

const NAME = "note-morph";
const EDITOR_TIMEOUT = 300;

const findModal = () => document.querySelector<HTMLElement>("[data-note-modal]");

function findCard(id: string): HTMLElement | null {
  const card = document.querySelector<HTMLElement>(`[data-note-card="${CSS.escape(id)}"]`);
  if (!card) return null;
  const rect = card.getBoundingClientRect();
  const visible =
    rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
  return visible ? card : null;
}

const setName = (el: HTMLElement | null, name: string) =>
  el?.style.setProperty("view-transition-name", name);

// note: memakai timer, bukan requestAnimationFrame, karena browser menahan frame selama callback view transition berjalan
async function editorReady(modal: HTMLElement) {
  const deadline = performance.now() + EDITOR_TIMEOUT;
  while (!modal.querySelector(".ProseMirror") && performance.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 8));
  }
}

export function morphNoteOpen(id: string, update: () => void) {
  const card = findCard(id);
  if (!card || findModal() || !document.startViewTransition) {
    update();
    return;
  }

  setName(card, NAME);
  const transition = document.startViewTransition(async () => {
    flushSync(update);
    setName(card, "");
    const modal = findModal();
    if (!modal) return;
    // note: animasi masuk bawaan modal mulai dari transparan dan akan bertumpuk dengan morph
    modal.style.animation = "none";
    modal.closest<HTMLElement>("[data-note-backdrop]")?.style.setProperty("animation", "none");
    await editorReady(modal);
    setName(modal, NAME);
  });
  transition.finished
    .catch(() => {})
    .finally(() => {
      setName(card, "");
      setName(findModal(), "");
    });
}

export async function morphNoteClose(id: string | null, update: () => void) {
  const modal = findModal();
  if (!id || !modal || !findCard(id) || !document.startViewTransition) {
    update();
    return;
  }

  setName(modal, NAME);
  const transition = document.startViewTransition(() => {
    flushSync(update);
    setName(findCard(id), NAME);
  });
  transition.finished.catch(() => {}).finally(() => setName(findCard(id), ""));
  await transition.updateCallbackDone;
}
