// DOM rendering: the whole table is rebuilt from state on every change.
// Cards are real DOM (crisp text at any size), art is procedural inline SVG
// seeded by card id, and suits are always colour + shape together.

import { SUITS, SUIT_ORDER, counters, chainsWith } from './config.js';
import { validTargets, boardPower } from './state.js';

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
}

// A little night scene per card: suit-coloured sky, hanging lanterns, a
// moon, hills, and a motif silhouette that differs by art key.
export function artSvg(card) {
  const suit = SUITS[card.suit];
  const rnd = hash(card.id);
  const gid = `g${card.id.replace(/[^a-z0-9]/gi, '')}`;
  let lanterns = '';
  for (let i = 0; i < 3; i++) {
    const x = 14 + rnd() * 72;
    const y = 12 + rnd() * 22;
    const r = 4.5 + rnd() * 3.5;
    lanterns += `<line x1="${x}" y1="0" x2="${x}" y2="${y}" stroke="#00000055" stroke-width="1"/>`
      + `<ellipse cx="${x}" cy="${y + r}" rx="${r}" ry="${r * 1.25}" fill="${suit.soft}" opacity="0.95"/>`
      + `<ellipse cx="${x}" cy="${y + r}" rx="${r * 0.45}" ry="${r * 0.7}" fill="#fff7e0"/>`;
  }
  let stars = '';
  for (let i = 0; i < 9; i++) {
    stars += `<circle cx="${(rnd() * 100).toFixed(1)}" cy="${(rnd() * 46).toFixed(1)}" r="${(0.7 + rnd()).toFixed(1)}" fill="#ffffff" opacity="${(0.35 + rnd() * 0.6).toFixed(2)}"/>`;
  }
  const motifs = {
    flame: '<path d="M50 78 Q34 56 44 38 Q48 50 54 42 Q66 58 50 78Z" fill="#1b0f2e"/>',
    fox: '<path d="M30 78 L38 48 L46 60 L54 60 L62 48 L70 78Z" fill="#1b0f2e"/><circle cx="45" cy="66" r="2.4" fill="#ffd9c9"/><circle cx="55" cy="66" r="2.4" fill="#ffd9c9"/>',
    wing: '<path d="M18 72 Q44 34 84 30 Q64 52 78 58 Q50 66 40 80Z" fill="#1b0f2e"/>',
    drake: '<path d="M24 78 Q40 44 62 40 L80 30 L72 48 Q84 60 66 78Z" fill="#1b0f2e"/><circle cx="68" cy="42" r="2.4" fill="#ffd9c9"/>',
    tower: '<rect x="40" y="34" width="20" height="46" fill="#1b0f2e"/><path d="M36 36 L50 22 L64 36Z" fill="#1b0f2e"/><rect x="46" y="48" width="8" height="10" fill="#ffefc2"/>',
    drop: '<path d="M50 26 Q68 52 68 64 A18 15 0 1 1 32 64 Q32 52 50 26Z" fill="#0b1e33"/>',
    wave: '<path d="M6 66 Q24 48 42 62 Q60 76 78 58 Q90 48 96 56 L96 82 L6 82Z" fill="#0b1e33"/><path d="M14 58 Q30 44 46 54" stroke="#cfe9ff" stroke-width="3" fill="none" stroke-linecap="round"/>',
    jelly: '<path d="M30 52 A20 17 0 0 1 70 52Z" fill="#0b1e33"/><path d="M36 52 q-3 14 2 24 M50 54 q0 14 4 24 M64 52 q3 14 -2 24" stroke="#0b1e33" stroke-width="4" fill="none" stroke-linecap="round"/>',
    anchor: '<circle cx="50" cy="32" r="6" fill="none" stroke="#0b1e33" stroke-width="5"/><path d="M50 38 L50 74 M28 58 Q30 78 50 78 Q70 78 72 58 M28 58 L22 66 M72 58 L78 66" stroke="#0b1e33" stroke-width="6" fill="none" stroke-linecap="round"/>',
    whale: '<path d="M14 62 Q34 40 64 46 L88 34 L82 56 Q86 70 62 76 Q30 80 14 62Z" fill="#0b1e33"/><circle cx="34" cy="60" r="2.6" fill="#cfe9ff"/>',
    sprout: '<path d="M50 80 L50 52" stroke="#0d2b18" stroke-width="5" stroke-linecap="round"/><path d="M50 56 Q30 56 26 36 Q46 38 50 56Z" fill="#0d2b18"/><path d="M50 50 Q70 50 74 30 Q54 32 50 50Z" fill="#14532d"/>',
    hound: '<path d="M26 78 L34 52 L58 50 L70 38 L74 52 L68 78Z" fill="#0d2b18"/><circle cx="66" cy="48" r="2.4" fill="#d2f4dc"/>',
    golem: '<rect x="32" y="40" width="36" height="40" rx="9" fill="#0d2b18"/><circle cx="43" cy="54" r="3" fill="#d2f4dc"/><circle cx="57" cy="54" r="3" fill="#d2f4dc"/><path d="M38 40 q6 -12 14 -6 q10 -8 12 6Z" fill="#14532d"/>',
    petal: '<g fill="#0d2b18"><ellipse cx="50" cy="38" rx="9" ry="16"/><ellipse cx="34" cy="52" rx="9" ry="16" transform="rotate(-50 34 52)"/><ellipse cx="66" cy="52" rx="9" ry="16" transform="rotate(50 66 52)"/></g><circle cx="50" cy="56" r="7" fill="#ffefc2"/>',
    tree: '<path d="M46 82 L48 58 L52 58 L54 82Z" fill="#0d2b18"/><circle cx="50" cy="42" r="22" fill="#0d2b18"/><circle cx="34" cy="54" r="13" fill="#14532d"/><circle cx="66" cy="54" r="13" fill="#14532d"/>',
    crown: '<path d="M26 74 L30 44 L44 58 L50 38 L56 58 L70 44 L74 74Z" fill="#0d2b18"/><circle cx="50" cy="64" r="4" fill="#d2f4dc"/>',
    moth: '<ellipse cx="34" cy="52" rx="17" ry="10" transform="rotate(-28 34 52)" fill="#241a02"/><ellipse cx="66" cy="52" rx="17" ry="10" transform="rotate(28 66 52)" fill="#241a02"/><rect x="46" y="40" width="8" height="34" rx="4" fill="#241a02"/>',
    comet: '<circle cx="66" cy="40" r="11" fill="#241a02"/><path d="M58 48 L20 78 M64 52 L34 80 M52 44 L14 62" stroke="#ffefc2" stroke-width="4" stroke-linecap="round"/>',
    map: '<path d="M24 34 L42 28 L58 36 L76 30 L76 70 L58 76 L42 68 L24 74Z" fill="#241a02"/><path d="M34 62 Q48 44 64 52" stroke="#ffefc2" stroke-width="3" fill="none" stroke-dasharray="5 4"/>',
    stag: '<path d="M38 80 L44 54 L62 52 L74 40 L78 54 L66 80Z" fill="#241a02"/><path d="M70 42 q-8 -14 -18 -16 M74 40 q2 -16 12 -22" stroke="#241a02" stroke-width="4" fill="none" stroke-linecap="round"/>',
    lantern: '<rect x="36" y="30" width="28" height="42" rx="13" fill="#241a02"/><rect x="43" y="38" width="14" height="26" rx="7" fill="#ffefc2"/><path d="M50 30 L50 18 M38 82 L62 82" stroke="#241a02" stroke-width="4" stroke-linecap="round"/>',
  };
  const motif = motifs[card.art] || motifs.lantern;
  return `<svg viewBox="0 0 100 84" class="card-art" aria-hidden="true">`
    + `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0" stop-color="${suit.deep}"/><stop offset="1" stop-color="${suit.color}"/></linearGradient></defs>`
    + `<rect width="100" height="84" fill="url(#${gid})"/>${stars}`
    + `<circle cx="82" cy="16" r="8" fill="#fff7e0" opacity="0.9"/><circle cx="78" cy="13" r="7" fill="${suit.deep}" opacity="0.55"/>`
    + `<text x="50" y="58" text-anchor="middle" font-size="52" fill="#ffffff" opacity="0.16" font-weight="bold">${suit.glyph}</text>`
    + `${lanterns}${motif}`
    + `<path d="M0 84 L0 76 Q26 66 52 74 Q78 82 100 72 L100 84Z" fill="#120a24" opacity="0.85"/></svg>`;
}

function abilityChips(card) {
  const chips = [];
  if (card.ability === 'guard') chips.push('<span class="chip chip-guard">⛨ Guard</span>');
  if (card.ability === 'swift') chips.push('<span class="chip chip-swift">» Swift</span>');
  if (card.wardUp) chips.push('<span class="chip chip-ward">◌ Ward</span>');
  if (card.chained) chips.push('<span class="chip chip-chain">Chain +1/+1</span>');
  return chips.join('');
}

export function handCardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const cls = ['card', 'hand-card', `suit-${card.suit}`];
  if (opts.affordable) cls.push('affordable'); else cls.push('unaffordable');
  if (opts.selected) cls.push('selected');
  if (opts.chainHint) cls.push('chain-hint');
  return `<div class="${cls.join(' ')}" data-hand-uid="${card.uid}" role="button" tabindex="-1"
      aria-label="${esc(card.name)}, cost ${card.cost}, ${card.atk} attack, ${card.hp} health">
    <div class="card-top"><span class="cost-gem">${card.cost}</span>
      <span class="card-name">${esc(card.name)}</span>
      <span class="suit-glyph" style="color:${suit.color}">${suit.glyph}</span></div>
    ${artSvg(card)}
    <div class="card-text">${esc(card.text)}</div>
    <div class="card-stats"><span class="stat-atk">${card.atk}</span>
      <span class="suit-tag" style="background:${suit.deep};color:${suit.soft}">${suit.glyph} ${suit.name}</span>
      <span class="stat-hp">${card.hp}</span></div>
    ${opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : ''}
  </div>`;
}

function boardCardHtml(g, who, card, ui) {
  const suit = SUITS[card.suit];
  const enemy = who === 'player' ? g.keeper : g.player;
  const countersSomething = enemy.board.some((m) => counters(card.suit, m.suit));
  const cls = ['card', 'board-card', `suit-${card.suit}`];
  if (who === 'player' && card.ready && !card.attacked && g.turn === 'player' && g.phase === 'play') cls.push('ready');
  if (card.attacked) cls.push('exhausted');
  if (ui.selectedAttacker === card.uid) cls.push('selected-attacker');
  if (ui.justPlayed === card.uid) cls.push('just-played');
  if (ui.targetUids && ui.targetUids.includes(card.uid)) cls.push('targetable');
  if (ui.cursorUid === card.uid) cls.push('cursor-target');
  if (card.hp < card.maxHp) cls.push('wounded');
  return `<div class="${cls.join(' ')}" data-board-uid="${card.uid}" data-side="${who}"
      aria-label="${esc(card.name)}, ${card.atk} attack, ${card.hp} of ${card.maxHp} health">
    <div class="card-top"><span class="cost-gem small">${card.cost}</span>
      <span class="card-name">${esc(card.name)}</span>
      <span class="suit-glyph" style="color:${suit.color}">${suit.glyph}</span></div>
    ${artSvg(card)}
    <div class="board-chips">${abilityChips(card)}${countersSomething ? '<span class="chip chip-counter" title="Counters an enemy suit: +1 damage">▲ counter</span>' : ''}</div>
    <div class="card-stats"><span class="stat-atk">${card.atk}</span>
      <span class="suit-tag" style="background:${suit.deep};color:${suit.soft}">${suit.glyph} ${suit.name}</span>
      <span class="stat-hp">${card.hp}</span></div>
  </div>`;
}

function cardBackHtml(i) {
  return `<div class="card-back" style="--i:${i}"><span class="back-lantern">✦</span></div>`;
}

function portraitHtml(g, who, ui) {
  const s = who === 'player' ? g.player : g.keeper;
  const isKeeper = who === 'keeper';
  const gems = Array.from({ length: 8 }, (_, i) =>
    `<span class="mana-gem ${i < s.mana ? 'full' : i < s.maxMana ? 'spent' : 'locked'}"></span>`).join('');
  const targetable = ui.heroTargetable === who;
  return `<div class="portrait ${isKeeper ? 'portrait-keeper' : 'portrait-player'} ${targetable ? 'targetable' : ''} ${ui.cursorHero === who ? 'cursor-target' : ''}"
      data-hero="${who}" aria-label="${esc(s.name)}, ${s.hp} health, ${s.mana} of ${s.maxMana} mana">
    <div class="portrait-face">${isKeeper
      ? '<svg viewBox="0 0 60 60"><path d="M30 4 Q52 14 50 34 Q48 54 30 56 Q12 54 10 34 Q8 14 30 4Z" fill="#4a2f7a" stroke="#ffc53d" stroke-width="1.6"/><circle cx="22" cy="30" r="3.4" fill="#ffc53d"/><circle cx="38" cy="30" r="3.4" fill="#ffc53d"/><path d="M22 44 Q30 40 38 44" stroke="#ffc53d" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 60 60"><rect x="17" y="12" width="26" height="38" rx="12" fill="#3a2410"/><rect x="23" y="19" width="14" height="24" rx="7" fill="#ffefc2"/><circle cx="30" cy="31" r="4.5" fill="#ff9a3d"/><path d="M30 12 L30 5 M20 54 L40 54" stroke="#3a2410" stroke-width="3.4" stroke-linecap="round"/></svg>'}
      <span class="hp-badge ${s.hp <= 10 ? 'hp-low' : ''}">♥ ${s.hp}</span>
    </div>
    <div class="portrait-meta">
      <div class="portrait-name">${esc(s.name)}</div>
      <div class="mana-row" title="Mana ${s.mana}/${s.maxMana}">${gems}<span class="mana-num">${s.mana}/${s.maxMana}</span></div>
      <div class="portrait-sub">Deck ${s.deck.length} · Hand ${s.hand.length}${isKeeper ? '' : ` · Power ${boardPower(s)}`}</div>
    </div>
  </div>`;
}

function suitLegendHtml() {
  return SUIT_ORDER.map((key) => {
    const s = SUITS[key];
    const beats = s.beats ? `counters ${SUITS[s.beats].glyph} ${SUITS[s.beats].name}` : 'wild — chains with all';
    return `<div class="legend-suit" style="border-color:${s.color}">
      <span class="legend-glyph" style="color:${s.color}">${s.glyph}</span>
      <span><b>${s.name}</b><small>${beats}</small></span></div>`;
  }).join('');
}

function titleHtml(ui) {
  return `<div class="overlay title-overlay">
    <div class="title-panel">
      <div class="title-lanterns">${SUIT_ORDER.map((k) => `<span style="color:${SUITS[k].color}">${SUITS[k].glyph}</span>`).join('')}</div>
      <h1 class="game-title">Lanternfall Duel</h1>
      <p class="title-sub">A one-on-one card duel against <b>The Keeper</b>. Chain matching suits,
        counter the triangle, and gutter every last lantern on the other side of the table.</p>
      <div class="legend-row">${suitLegendHtml()}</div>
      <div class="howto">
        <div><h3>How to play</h3>
          <ul>
            <li>Both heroes start at <b>♥ 30</b>. Reduce the Keeper to 0.</li>
            <li>Mana grows 1 → 8 and refills each turn. Draw 1 card a turn.</li>
            <li>Click a hand card, click again (or <b>Enter</b>) to play it. Keys <b>1–7</b> select.</li>
            <li>Click a glowing minion, then a target. <b>E</b> ends your turn.</li>
          </ul></div>
        <div><h3>Combos</h3>
          <ul>
            <li><b>Chain:</b> play a suit matching your previous card this turn for <b>+1/+1</b>. ★ Star chains with everything.</li>
            <li><b>Counter ▲:</b> Ember &gt; Thorn &gt; Tide &gt; Ember deals <b>+1 damage</b> in a clash.</li>
            <li><b>Guard</b> must be attacked first · <b>Swift</b> attacks at once · <b>Ward</b> blocks one hit.</li>
            <li><b>Spark</b> burns the hero · <b>Drain</b> mends yours · <b>Surge</b> draws.</li>
          </ul></div>
      </div>
      <button class="big-btn" data-action="start">Start Duel</button>
      <div class="title-foot">${ui.best ? `Best: ${esc(ui.best)} · ` : ''}H help · M mute · keyboard + mouse</div>
    </div>
  </div>`;
}

function endHtml(g, ui) {
  const won = g.winner === 'player';
  const st = g.stats;
  return `<div class="overlay end-overlay">
    <div class="end-panel ${won ? 'end-win' : 'end-lose'}">
      <div class="end-glyph">${won ? '★' : '●'}</div>
      <h1 class="end-title">${won ? 'VICTORY' : 'DEFEAT'}</h1>
      <p class="end-sub">${won
        ? 'The Keeper\'s last lantern falls, and the night is yours.'
        : 'Your lanterns gutter out. The Keeper keeps the dark — this time.'}</p>
      <div class="end-stats">
        <div><b>${st.turns}</b><small>turns</small></div>
        <div><b>${st.damageDealt}</b><small>damage dealt</small></div>
        <div><b>×${Math.max(1, st.biggestChain)}</b><small>biggest chain</small></div>
        <div><b>${st.cardsPlayed}</b><small>cards played</small></div>
        <div><b>♥ ${Math.max(0, g.player.hp)} – ${Math.max(0, g.keeper.hp)}</b><small>final life</small></div>
      </div>
      ${ui.best ? `<div class="end-best">Best: ${esc(ui.best)}</div>` : ''}
      <div class="end-buttons">
        <button class="big-btn" data-action="again">Play Again (R)</button>
        <button class="ghost-btn" data-action="title">Title</button>
      </div>
    </div>
  </div>`;
}

function helpHtml() {
  return `<div class="overlay help-overlay">
    <div class="help-panel">
      <h2>How to play</h2>
      <div class="legend-row">${suitLegendHtml()}</div>
      <ul class="help-list">
        <li><b>Goal:</b> bring The Keeper from ♥ 30 to 0 before it does the same to you.</li>
        <li><b>Mana:</b> +1 each of your turns (max 8), refilled fully. Draw 1 card per turn; hand limit 7, board limit 5.</li>
        <li><b>Play:</b> click a hand card to lift it, click again or press Enter to play. Number keys 1–7 select.</li>
        <li><b>Attack:</b> click a glowing ready minion, then an enemy minion or the Keeper. Arrow keys cycle targets, Enter confirms, Esc cancels.</li>
        <li><b>Chain:</b> a card whose suit matches the previous card you played this turn arrives +1/+1. Star ★ is wild.</li>
        <li><b>Counter:</b> ▲ Ember beats ◆ Thorn beats ● Tide beats ▲ Ember — +1 damage in that clash.</li>
        <li><b>Abilities:</b> Guard blocks attacks, Swift attacks immediately, Ward shrugs off one hit, Spark burns the enemy hero, Drain mends yours, Surge draws a card.</li>
        <li><b>Fatigue:</b> an empty deck deals growing damage each draw. Do not stall forever.</li>
        <li><b>Keys:</b> E end turn · H help · M mute · R restart on end screens.</li>
      </ul>
      <button class="big-btn" data-action="close-help">Back to the duel</button>
    </div>
  </div>`;
}

// Main render. ui carries transient selection/cursor/banner state.
export function render(root, g, ui) {
  const targets = ui.selectedAttacker && g.turn === 'player' ? validTargets(g, 'player') : [];
  const targetUids = targets.filter((t) => t.kind === 'minion').map((t) => t.uid);
  const heroTargetable = targets.some((t) => t.kind === 'hero') ? 'keeper' : null;
  const cursor = targets.length && ui.targetCursor != null ? targets[ui.targetCursor % targets.length] : null;
  const view = {
    ...ui,
    targetUids,
    heroTargetable,
    cursorUid: cursor && cursor.kind === 'minion' ? cursor.uid : null,
    cursorHero: cursor && cursor.kind === 'hero' ? 'keeper' : null,
  };

  const keeperHand = g.keeper.hand.map((_, i) => cardBackHtml(i)).join('');
  const keeperBoard = g.keeper.board.map((c) => boardCardHtml(g, 'keeper', c, view)).join('')
    || '<div class="empty-board">The Keeper\'s side is empty</div>';
  const playerBoard = g.player.board.map((c) => boardCardHtml(g, 'player', c, view)).join('')
    || '<div class="empty-board">Your side is empty — play a lantern-spirit</div>';
  const playerHand = g.player.hand.map((c, i) => handCardHtml(c, {
    affordable: c.cost <= g.player.mana && g.turn === 'player' && g.phase === 'play' && g.player.board.length < 5,
    selected: ui.selectedHand === c.uid,
    chainHint: g.turn === 'player' && !!g.chainSuit && chainsWith(c.suit, g.chainSuit) && c.cost <= g.player.mana,
    keyHint: i + 1,
  })).join('') || '<div class="empty-hand">No cards in hand</div>';

  const chainBanner = g.chainCount >= 2 && g.phase === 'play'
    ? `<div class="chain-banner">✦ CHAIN ×${g.chainCount} — ${SUITS[g.chainSuit].glyph} ${SUITS[g.chainSuit].name} is lit ✦</div>`
    : '';
  const logLines = g.log.slice(-6).map((l) => `<div class="log-line">${esc(l)}</div>`).join('');

  root.innerHTML = `
  <div class="table ${g.turn === 'keeper' && g.phase === 'play' ? 'keeper-turn' : ''}">
    <header class="topbar">
      <div class="brand"><span class="brand-glyphs">${SUIT_ORDER.map((k) => `<span style="color:${SUITS[k].color}">${SUITS[k].glyph}</span>`).join('')}</span> Lanternfall Duel</div>
      <div class="intent" role="status">${esc(ui.intent || '')}</div>
      <div class="topbar-btns">
        <button class="icon-btn" data-action="help" title="Help (H)">?</button>
        <button class="icon-btn" data-action="mute" title="Mute (M)">${ui.muted ? '✕♪' : '♪'}</button>
      </div>
    </header>
    <div class="play-area">
      <main class="board-area">
        <section class="keeper-zone">
          ${portraitHtml(g, 'keeper', view)}
          <div class="keeper-hand" aria-label="The Keeper holds ${g.keeper.hand.length} cards">${keeperHand}</div>
        </section>
        <section class="board-row keeper-board">${keeperBoard}</section>
        <section class="midbar">
          <div class="turn-pill ${g.turn === 'player' ? 'your-turn' : ''}">${g.phase === 'over' ? 'Duel over' : g.turn === 'player' ? `Your turn ${g.turnNum}` : 'Keeper\'s turn'}</div>
          ${chainBanner}
          <div class="midbar-actions">
            ${g.mulliganAvailable && g.phase === 'play' && g.turnNum === 1 && g.turn === 'player'
              ? '<button class="ghost-btn" data-action="mulligan">Redraw hand (once)</button>' : ''}
            <button class="end-turn-btn" data-action="end-turn" ${g.turn !== 'player' || g.phase !== 'play' || ui.busy ? 'disabled' : ''}>End Turn (E)</button>
          </div>
        </section>
        <section class="board-row player-board">${playerBoard}</section>
        <section class="player-zone">
          ${portraitHtml(g, 'player', view)}
          <div class="player-hand">${playerHand}</div>
        </section>
      </main>
      <aside class="rail">
        <div class="rail-box">
          <h4>Counter triangle</h4>
          <div class="triangle">
            <span style="color:${SUITS.ember.color}">▲ Ember</span> &gt;
            <span style="color:${SUITS.thorn.color}">◆ Thorn</span> &gt;<br>
            <span style="color:${SUITS.tide.color}">● Tide</span> &gt;
            <span style="color:${SUITS.ember.color}">▲ Ember</span><br>
            <span style="color:${SUITS.star.color}">★ Star</span> chains with all
          </div>
        </div>
        <div class="rail-box">
          <h4>Score</h4>
          <div class="score-line">You <b>♥ ${Math.max(0, g.player.hp)}</b> — Keeper <b>♥ ${Math.max(0, g.keeper.hp)}</b></div>
          <div class="score-line">Board power <b>${boardPower(g.player)}</b> vs <b>${boardPower(g.keeper)}</b></div>
          <div class="score-line">Biggest chain <b>×${Math.max(1, g.stats.biggestChain)}</b></div>
        </div>
        <div class="rail-box rail-log">
          <h4>Table talk</h4>
          ${logLines || '<div class="log-line">The lanterns are lit.</div>'}
        </div>
        <div class="rail-box rail-keys">1–7 select · Enter play<br>Click minion → target<br>E end turn · H help · M mute</div>
      </aside>
    </div>
    ${ui.banner ? `<div class="center-banner banner-${ui.banner.kind}">${esc(ui.banner.text)}</div>` : ''}
    ${g.phase === 'title' ? titleHtml(ui) : ''}
    ${g.phase === 'over' ? endHtml(g, ui) : ''}
    ${ui.helpOpen ? helpHtml() : ''}
  </div>`;
}
