import { AI_DIFFICULTIES, MATCH_CONFIG, WEIGHT_PRESETS } from './constants.js';

const HAMMER_SVG = `
<svg class="hammer-svg" viewBox="0 0 28 20" width="22" height="16" aria-label="Hammer">
  <rect x="2" y="8" width="18" height="3.8" rx="1.6" fill="#d4ab5a" stroke="#5a3e0d" stroke-width="0.9"/>
  <path d="M18 3h6.5a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5H18a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 18 3z" fill="#facc15" stroke="#6b4b0a" stroke-width="1"/>
  <rect x="19" y="5" width="4.5" height="2" rx="1" fill="#fef9c3" opacity="0.8"/>
</svg>`;

const TURN_IN_SVG = `
<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
  <path d="M6 17a7 7 0 1 1 11.2-2.2"/>
  <polyline points="17 10.5 17.6 15.2 12.8 14.8"/>
</svg>`;

const TURN_OUT_SVG = `
<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
  <path d="M18 17a7 7 0 1 0-11.2-2.2"/>
  <polyline points="7 10.5 6.4 15.2 11.2 14.8"/>
</svg>`;

export class HudController {
  constructor(root, handlers) {
    this.root = root;
    this.handlers = handlers;
    this.buildDom();
  }

  buildDom() {
    this.root.innerHTML = `
      <header class="scoreboard-bar" id="scoreboard">
        <div class="club-brand">
          <div class="club-title">GRANITE <span class="amp">&amp;</span> ICE</div>
          <div class="club-meta">
            <span class="end-pill" id="hud-end-pill">END 1 / 6</span>
            <span class="status-pill" id="hud-status-pill">FGZ 5-ROCK</span>
          </div>
        </div>

        <div class="score-matrix-wrap">
          <table class="score-matrix" aria-label="Curling scoreboard">
            <thead>
              <tr id="hud-score-head">
                <th class="col-team">TEAM</th>
                <th class="col-hammer" title="Hammer">H</th>
                <th class="col-total">TOT</th>
                <th class="col-stones">STONES</th>
              </tr>
            </thead>
            <tbody>
              <tr class="team-row red" id="row-red">
                <td class="col-team"><span class="team-dot red"></span>RED</td>
                <td class="col-hammer" id="hammer-red"></td>
                <td class="col-total" id="total-red">0</td>
                <td class="col-stones" id="stones-red"></td>
              </tr>
              <tr class="team-row gold" id="row-gold">
                <td class="col-team"><span class="team-dot gold"></span>GOLD</td>
                <td class="col-hammer" id="hammer-gold"></td>
                <td class="col-total" id="total-gold">0</td>
                <td class="col-stones" id="stones-gold"></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="measure-box">
          <div class="measure-label">HOUSE MEASURE</div>
          <div class="measure-value" id="hud-measure">CLEAR HOUSE</div>
          <div class="turn-indicator" id="hud-turn-indicator">RED TO PLAY</div>
        </div>
      </header>

      <div class="overlay-card title-card hidden" id="title-overlay">
        <div class="overlay-eyebrow">SCOTTISH–NORDIC CLUB CHAMPIONSHIP</div>
        <h1 class="overlay-title">Granite &amp; Ice</h1>
        <p class="overlay-copy">
          Throw authentic curled draws, protect the center with Free Guard Zone strategy, sweep the pebbled ice to bend your line, and measure every millimeter on the button.
        </p>
        <div class="overlay-options">
          <div class="opt-group">
            <span>MATCH</span>
            <button type="button" class="mini-btn" data-ends="4">4 ENDS</button>
            <button type="button" class="mini-btn active" data-ends="6">6 ENDS</button>
            <button type="button" class="mini-btn" data-ends="8">8 ENDS</button>
          </div>
          <div class="opt-group">
            <span>MODE</span>
            <button type="button" class="mini-btn active" data-mode="ai">VS AI SKIP</button>
            <button type="button" class="mini-btn" data-mode="local">2P LOCAL</button>
          </div>
        </div>
        <div class="overlay-actions">
          <button type="button" class="primary-btn" id="btn-start-match">START MATCH</button>
        </div>
      </div>

      <div class="overlay-card summary-card hidden" id="summary-overlay">
        <div class="overlay-eyebrow" id="summary-eyebrow">END 4 MEASUREMENT</div>
        <h2 class="overlay-title" id="summary-headline">GOLD SCORES 3</h2>
        <div class="summary-hammer-row" id="summary-hammer-row"></div>
        <div class="summary-caliper-list" id="summary-caliper-list"></div>
        <div class="overlay-actions">
          <button type="button" class="primary-btn" id="btn-next-end">NEXT END</button>
          <button type="button" class="secondary-btn" id="btn-summary-reset">NEW MATCH</button>
        </div>
      </div>

      <footer class="control-rail" id="control-rail">
        <div class="ctrl-section spin-section">
          <div class="ctrl-label">CURL TURN <kbd>Q</kbd></div>
          <div class="spin-toggle">
            <button type="button" class="spin-btn active" id="btn-spin-in">${TURN_IN_SVG} IN</button>
            <button type="button" class="spin-btn" id="btn-spin-out">${TURN_OUT_SVG} OUT</button>
          </div>
        </div>

        <div class="ctrl-section weight-section">
          <div class="weight-top">
            <span class="ctrl-label">WEIGHT <kbd>W/S</kbd></span>
            <span class="weight-readout" id="hud-weight-readout">DRAW · 44%</span>
          </div>
          <div class="weight-track" id="weight-track" role="slider" aria-label="Delivery weight" tabindex="0">
            <div class="weight-zones">
              <span style="left: 30%">GUARD</span>
              <span style="left: 44%">DRAW</span>
              <span style="left: 52%">HACK</span>
              <span style="left: 76%">TAKEOUT</span>
              <span style="left: 94%">PEEL</span>
            </div>
            <div class="weight-fill" id="weight-fill"></div>
            <div class="weight-thumb" id="weight-thumb"></div>
          </div>
          <div class="preset-row">
            <button type="button" class="chip-btn" data-preset="guard"><kbd>1</kbd> GUARD</button>
            <button type="button" class="chip-btn" data-preset="draw"><kbd>2</kbd> DRAW</button>
            <button type="button" class="chip-btn" data-preset="takeout"><kbd>3</kbd> TAKEOUT</button>
          </div>
        </div>

        <div class="ctrl-section sweep-section">
          <div class="weight-top">
            <span class="ctrl-label">SWEEP <kbd>SPACE</kbd></span>
            <span class="sweep-readout" id="hud-sweep-readout">READY</span>
          </div>
          <div class="sweep-bar">
            <div class="sweep-fill" id="sweep-fill"></div>
          </div>
          <div class="sweep-hint">Hold Space or scrub mouse</div>
        </div>

        <div class="ctrl-section action-section">
          <button type="button" class="throw-btn" id="btn-primary-action">THROW</button>
          <div class="utility-btns">
            <button type="button" class="util-btn" id="btn-mode-toggle" title="Toggle AI vs 2P Local">AI</button>
            <button type="button" class="util-btn" id="btn-diff-toggle" title="Cycle AI Difficulty">PRO</button>
            <button type="button" class="util-btn" id="btn-mute-toggle" title="Mute Audio (M)">SND</button>
            <button type="button" class="util-btn" id="btn-reset-match" title="New Match (R)">NEW</button>
          </div>
        </div>
      </footer>
    `;

    this.refs = {
      endPill: this.root.querySelector('#hud-end-pill'),
      statusPill: this.root.querySelector('#hud-status-pill'),
      scoreHead: this.root.querySelector('#hud-score-head'),
      rowRed: this.root.querySelector('#row-red'),
      rowGold: this.root.querySelector('#row-gold'),
      hammerRed: this.root.querySelector('#hammer-red'),
      hammerGold: this.root.querySelector('#hammer-gold'),
      totalRed: this.root.querySelector('#total-red'),
      totalGold: this.root.querySelector('#total-gold'),
      stonesRed: this.root.querySelector('#stones-red'),
      stonesGold: this.root.querySelector('#stones-gold'),
      measure: this.root.querySelector('#hud-measure'),
      turnIndicator: this.root.querySelector('#hud-turn-indicator'),
      spinIn: this.root.querySelector('#btn-spin-in'),
      spinOut: this.root.querySelector('#btn-spin-out'),
      weightTrack: this.root.querySelector('#weight-track'),
      weightFill: this.root.querySelector('#weight-fill'),
      weightThumb: this.root.querySelector('#weight-thumb'),
      weightReadout: this.root.querySelector('#hud-weight-readout'),
      sweepFill: this.root.querySelector('#sweep-fill'),
      sweepReadout: this.root.querySelector('#hud-sweep-readout'),
      primaryBtn: this.root.querySelector('#btn-primary-action'),
      modeBtn: this.root.querySelector('#btn-mode-toggle'),
      diffBtn: this.root.querySelector('#btn-diff-toggle'),
      muteBtn: this.root.querySelector('#btn-mute-toggle'),
      resetBtn: this.root.querySelector('#btn-reset-match'),
      titleOverlay: this.root.querySelector('#title-overlay'),
      startBtn: this.root.querySelector('#btn-start-match'),
      summaryOverlay: this.root.querySelector('#summary-overlay'),
      summaryEyebrow: this.root.querySelector('#summary-eyebrow'),
      summaryHeadline: this.root.querySelector('#summary-headline'),
      summaryHammerRow: this.root.querySelector('#summary-hammer-row'),
      summaryCaliperList: this.root.querySelector('#summary-caliper-list'),
      nextEndBtn: this.root.querySelector('#btn-next-end'),
      summaryResetBtn: this.root.querySelector('#btn-summary-reset'),
    };

    this.bindEvents();
  }

  bindEvents() {
    this.refs.spinIn.addEventListener('click', () => this.handlers.onSetSpin(1));
    this.refs.spinOut.addEventListener('click', () => this.handlers.onSetSpin(-1));

    this.root.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => this.handlers.onPresetWeight(btn.dataset.preset));
    });

    const updateWeightFromEvent = (event) => {
      const rect = this.refs.weightTrack.getBoundingClientRect();
      const pct = ((event.clientX - rect.left) / (rect.width || 1)) * 100;
      this.handlers.onSetWeight(Math.max(18, Math.min(98, pct)));
    };
    let draggingWeight = false;
    this.refs.weightTrack.addEventListener('pointerdown', (e) => {
      draggingWeight = true;
      this.refs.weightTrack.setPointerCapture(e.pointerId);
      updateWeightFromEvent(e);
    });
    this.refs.weightTrack.addEventListener('pointermove', (e) => {
      if (draggingWeight) updateWeightFromEvent(e);
    });
    this.refs.weightTrack.addEventListener('pointerup', () => {
      draggingWeight = false;
    });

    this.refs.primaryBtn.addEventListener('click', () => this.handlers.onPrimaryAction());
    this.refs.modeBtn.addEventListener('click', () => this.handlers.onToggleMode());
    this.refs.diffBtn.addEventListener('click', () => this.handlers.onCycleDifficulty());
    this.refs.muteBtn.addEventListener('click', () => this.handlers.onToggleMute());
    this.refs.resetBtn.addEventListener('click', () => this.handlers.onRestart());
    this.refs.summaryResetBtn.addEventListener('click', () => this.handlers.onRestart());
    this.refs.nextEndBtn.addEventListener('click', () => this.handlers.onNextEnd());
    this.refs.startBtn.addEventListener('click', () => this.handlers.onStartMatch());

    this.root.querySelectorAll('[data-ends]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.root.querySelectorAll('[data-ends]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.handlers.onSelectTotalEnds(Number(btn.dataset.ends));
      });
    });

    this.root.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.root.querySelectorAll('[data-mode]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.handlers.onSelectMode(btn.dataset.mode);
      });
    });
  }

  renderScoreColumns(match) {
    const endsCount = match.totalEnds;
    if (this.lastRenderedEnds === endsCount) return;
    this.lastRenderedEnds = endsCount;

    const rebuildHeader = () => {
      this.refs.scoreHead.innerHTML =
        `<th class="col-team">TEAM</th><th class="col-hammer" title="Last stone advantage">H</th>` +
        Array.from({ length: endsCount }, (_, idx) => `<th class="col-end">${idx + 1}</th>`).join('') +
        `<th class="col-total">TOT</th><th class="col-stones">LEFT</th>`;
    };
    const rebuildRow = (row, team) => {
      row.innerHTML =
        `<td class="col-team"><span class="team-dot ${team}"></span>${team.toUpperCase()}</td>` +
        `<td class="col-hammer" id="hammer-${team}"></td>` +
        Array.from({ length: endsCount }, (_, idx) => `<td class="col-end" id="cell-${team}-${idx + 1}">-</td>`).join('') +
        `<td class="col-total" id="total-${team}">0</td>` +
        `<td class="col-stones" id="stones-${team}"></td>`;
    };
    rebuildHeader();
    rebuildRow(this.refs.rowRed, 'red');
    rebuildRow(this.refs.rowGold, 'gold');

    this.refs.hammerRed = this.root.querySelector('#hammer-red');
    this.refs.hammerGold = this.root.querySelector('#hammer-gold');
    this.refs.totalRed = this.root.querySelector('#total-red');
    this.refs.totalGold = this.root.querySelector('#total-gold');
    this.refs.stonesRed = this.root.querySelector('#stones-red');
    this.refs.stonesGold = this.root.querySelector('#stones-gold');
  }

  describeWeight(weightPct) {
    const entries = Object.values(WEIGHT_PRESETS);
    let closest = entries[0];
    let bestDiff = Infinity;
    for (const item of entries) {
      const diff = Math.abs(weightPct - item.weight);
      if (diff < bestDiff) {
        bestDiff = diff;
        closest = item;
      }
    }
    return `${closest.label} · ${Math.round(weightPct)}%`;
  }

  update(state) {
    const { match, aim, sweepIntensity, sweeping, liveMeasurement, muted } = state;
    this.renderScoreColumns(match);

    this.refs.endPill.textContent = `END ${match.end} / ${match.totalEnds}`;

    let statusText = 'FREE PLAY';
    let statusClass = 'status-pill';
    if (match.phase === 'delivering' && sweeping) {
      statusText = 'SWEEPING';
      statusClass = 'status-pill sweep-on';
    } else if (match.phase === 'end_summary') {
      statusText = 'MEASURING';
      statusClass = 'status-pill measure-on';
    } else if (match.phase === 'match_over') {
      statusText = 'FINAL';
      statusClass = 'status-pill measure-on';
    } else if (match.fgzActive) {
      statusText = `FGZ ${Math.max(0, 5 - match.stonesThrownThisEnd)} LEFT`;
      statusClass = 'status-pill fgz-on';
    }
    this.refs.statusPill.textContent = statusText;
    this.refs.statusPill.className = statusClass;

    // Hammer SVG badge
    this.refs.hammerRed.innerHTML = match.hammer === 'red' ? HAMMER_SVG : '';
    this.refs.hammerGold.innerHTML = match.hammer === 'gold' ? HAMMER_SVG : '';
    this.refs.hammerRed.classList.toggle('has-hammer', match.hammer === 'red');
    this.refs.hammerGold.classList.toggle('has-hammer', match.hammer === 'gold');

    // End-by-end scoreboard cells
    for (let e = 1; e <= match.totalEnds; e += 1) {
      const redCell = this.root.querySelector(`#cell-red-${e}`);
      const goldCell = this.root.querySelector(`#cell-gold-${e}`);
      const hist = match.endHistory.find((h) => h.end === e);
      if (redCell && goldCell) {
        if (hist) {
          redCell.textContent = hist.red > 0 ? String(hist.red) : '0';
          goldCell.textContent = hist.gold > 0 ? String(hist.gold) : '0';
          redCell.className = hist.red > 0 ? 'col-end scored-red' : 'col-end done';
          goldCell.className = hist.gold > 0 ? 'col-end scored-gold' : 'col-end done';
        } else if (e === match.end && match.phase !== 'match_over') {
          redCell.textContent = '•';
          goldCell.textContent = '•';
          redCell.className = 'col-end current';
          goldCell.className = 'col-end current';
        } else {
          redCell.textContent = '·';
          goldCell.textContent = '·';
          redCell.className = 'col-end';
          goldCell.className = 'col-end';
        }
      }
    }

    this.refs.totalRed.textContent = String(match.scores.red);
    this.refs.totalGold.textContent = String(match.scores.gold);

    const renderPips = (team, count) =>
      Array.from({ length: match.stonesPerTeam }, (_, idx) => {
        const active = idx < count;
        return `<span class="stone-pip ${team} ${active ? 'left' : 'used'}"></span>`;
      }).join('');
    this.refs.stonesRed.innerHTML = renderPips('red', match.stonesLeft.red);
    this.refs.stonesGold.innerHTML = renderPips('gold', match.stonesLeft.gold);

    this.refs.rowRed.classList.toggle('active-turn', match.turnTeam === 'red' && match.phase === 'aim');
    this.refs.rowGold.classList.toggle('active-turn', match.turnTeam === 'gold' && match.phase === 'aim');

    // House measurement readout
    if (liveMeasurement && liveMeasurement.scoringTeam) {
      const tName = liveMeasurement.scoringTeam.toUpperCase();
      const dist = liveMeasurement.shotStone.distFeet.toFixed(1);
      this.refs.measure.textContent = `${tName} × ${liveMeasurement.points}  (${dist} ft)`;
      this.refs.measure.className = `measure-value team-${liveMeasurement.scoringTeam}`;
    } else {
      this.refs.measure.textContent = 'NO SCORE IN HOUSE';
      this.refs.measure.className = 'measure-value';
    }

    const turnName = match.turnTeam.toUpperCase();
    const aiTag = match.mode === 'ai' && match.turnTeam === 'gold' ? ' (AI)' : '';
    if (match.phase === 'end_summary') {
      this.refs.turnIndicator.textContent = `END ${match.end} COMPLETE`;
    } else if (match.phase === 'match_over') {
      this.refs.turnIndicator.textContent = 'MATCH COMPLETE';
    } else if (match.phase === 'delivering') {
      this.refs.turnIndicator.textContent = `${turnName} STONE SLIDING`;
    } else {
      this.refs.turnIndicator.textContent = `${turnName}${aiTag} TO PLAY`;
    }
    this.refs.turnIndicator.className = `turn-indicator turn-${match.turnTeam}`;

    // Controls state
    this.refs.spinIn.classList.toggle('active', aim.spin > 0);
    this.refs.spinOut.classList.toggle('active', aim.spin < 0);
    this.refs.weightFill.style.width = `${aim.weight}%`;
    this.refs.weightThumb.style.left = `${aim.weight}%`;
    this.refs.weightReadout.textContent = this.describeWeight(aim.weight);

    const sweepPct = Math.round(sweepIntensity * 100);
    this.refs.sweepFill.style.width = `${sweepPct}%`;
    this.refs.sweepReadout.textContent = sweeping
      ? `ACTIVE · ${sweepPct}%`
      : match.phase === 'delivering'
        ? 'PRESS SPACE'
        : 'READY';
    this.refs.sweepReadout.classList.toggle('hot', sweeping);

    // Primary action button label
    if (match.phase === 'delivering') {
      this.refs.primaryBtn.textContent = sweeping ? 'SWEEPING!' : 'SWEEP';
      this.refs.primaryBtn.className = 'throw-btn sweep-mode';
    } else if (match.phase === 'end_summary') {
      this.refs.primaryBtn.textContent = 'NEXT END';
      this.refs.primaryBtn.className = 'throw-btn';
    } else if (match.phase === 'match_over') {
      this.refs.primaryBtn.textContent = 'PLAY AGAIN';
      this.refs.primaryBtn.className = 'throw-btn';
    } else {
      this.refs.primaryBtn.textContent = 'THROW';
      this.refs.primaryBtn.className = 'throw-btn';
    }

    this.refs.modeBtn.textContent = match.mode === 'ai' ? 'VS AI' : '2P';
    this.refs.diffBtn.textContent = (AI_DIFFICULTIES[match.difficulty]?.label ?? 'PRO').slice(0, 4);
    this.refs.diffBtn.disabled = match.mode !== 'ai';
    this.refs.muteBtn.textContent = muted ? 'MUTE' : 'SND';
    this.refs.muteBtn.classList.toggle('muted', muted);

    // Title overlay
    this.refs.titleOverlay.classList.toggle('hidden', match.phase !== 'title');

    // End summary / match over card (anchored on LEFT so the right house & calipers stay crystal clear!)
    const showSummary = match.phase === 'end_summary' || match.phase === 'match_over';
    this.refs.summaryOverlay.classList.toggle('hidden', !showSummary);
    if (showSummary) {
      const res = match.lastEndResult ?? liveMeasurement;
      if (match.phase === 'match_over') {
        this.refs.summaryEyebrow.textContent = `FINAL SCORE · ${match.totalEnds} ENDS`;
        const winText =
          match.matchWinner === 'tie'
            ? `DRAW ${match.scores.red} – ${match.scores.gold}`
            : `${match.matchWinner.toUpperCase()} WINS ${match.scores.red} – ${match.scores.gold}`;
        this.refs.summaryHeadline.textContent = winText;
        this.refs.nextEndBtn.textContent = 'PLAY AGAIN';
      } else {
        this.refs.summaryEyebrow.textContent = `END ${match.end} OF ${match.totalEnds} · MEASUREMENT`;
        this.refs.summaryHeadline.textContent = res?.label ?? 'BLANK END';
        this.refs.nextEndBtn.textContent = `START END ${match.end + 1}`;
      }

      const hammerOwner = match.hammer.toUpperCase();
      this.refs.summaryHammerRow.innerHTML = `
        <span class="hammer-award ${match.hammer}">${HAMMER_SVG}<span>HAMMER → ${hammerOwner}</span></span>
        <span class="score-inline">MATCH ${match.scores.red} – ${match.scores.gold}</span>
      `;

      const ranked = (res?.ranked ?? []).slice(0, 5);
      if (ranked.length === 0) {
        this.refs.summaryCaliperList.innerHTML = `<div class="caliper-empty">No stones touching the 12-ft house. Hammer retained.</div>`;
      } else {
        this.refs.summaryCaliperList.innerHTML = ranked
          .map((item, idx) => {
            const counting = item.team === res.scoringTeam && idx < res.points;
            return `
              <div class="caliper-row ${counting ? 'counting' : ''}">
                <span class="cal-rank">#${idx + 1}</span>
                <span class="team-dot ${item.team}"></span>
                <span class="cal-team">${item.team.toUpperCase()}</span>
                <span class="cal-dist">${item.distFeet.toFixed(2)} ft from pin</span>
                <span class="cal-badge">${counting ? '+1 PT' : 'OUT'}</span>
              </div>
            `;
          })
          .join('');
      }
    }
  }
}

export function createHud(root, handlers) {
  return new HudController(root, handlers);
}
