/** Radix / Vaul can leave the page non-interactive after dialogs close. */
export function unlockBodyScroll() {
  if (typeof document === "undefined") return;

  document.body.style.pointerEvents = "";
  document.body.style.overflow = "";
  document.documentElement.style.overflow = "";
  document.body.removeAttribute("data-scroll-locked");

  const vaulWrapper = document.querySelector("[data-vaul-drawer-wrapper]") as HTMLElement | null;
  if (vaulWrapper) {
    vaulWrapper.style.pointerEvents = "";
  }

  document.querySelectorAll('[data-state="closed"]').forEach((node) => {
    const el = node as HTMLElement;
    if (el.classList.contains("fixed") && el.classList.contains("inset-0")) {
      el.style.pointerEvents = "none";
      el.style.display = "none";
    }
  });
}

/** Run unlock after Radix/Vaul finish close animations. */
export function scheduleUnlockBody() {
  unlockBodyScroll();
  requestAnimationFrame(unlockBodyScroll);
  setTimeout(unlockBodyScroll, 0);
  setTimeout(unlockBodyScroll, 150);
  setTimeout(unlockBodyScroll, 350);
}