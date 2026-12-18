// Input: mouse clicks on cards/portraits/buttons and full keyboard play.
// This module only translates events into named actions; main.js owns the
// game and decides what each action means.

export function bindInput(root, actions) {
  root.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-action]');
    if (btn) { actions.button(btn.dataset.action); return; }
    const hand = ev.target.closest('[data-hand-uid]');
    if (hand) { actions.handCard(Number(hand.dataset.handUid)); return; }
    const board = ev.target.closest('[data-board-uid]');
    if (board) { actions.boardCard(Number(board.dataset.boardUid), board.dataset.side); return; }
    const hero = ev.target.closest('[data-hero]');
    if (hero) { actions.hero(hero.dataset.hero); return; }
    actions.background();
  });

  window.addEventListener('keydown', (ev) => {
    const k = ev.key;
    if (k >= '1' && k <= '7') { actions.selectHandIndex(Number(k) - 1); return; }
    switch (k) {
      case 'Enter': ev.preventDefault(); actions.confirm(); break;
      case 'e': case 'E': actions.button('end-turn'); break;
      case 'Escape': actions.cancel(); break;
      case 'h': case 'H': actions.button('help'); break;
      case 'm': case 'M': actions.button('mute'); break;
      case 'r': case 'R': actions.restart(); break;
      case 'ArrowRight': case 'ArrowDown': ev.preventDefault(); actions.cycleTarget(1); break;
      case 'ArrowLeft': case 'ArrowUp': ev.preventDefault(); actions.cycleTarget(-1); break;
      case 'Tab': ev.preventDefault(); actions.cycleAttacker(); break;
      default: break;
    }
  });
}
