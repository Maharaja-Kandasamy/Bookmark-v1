(function (root) {
  function mount({ document, window, store, controller, lifecycle, recovery, onKilled }) {
    const Engine = root.PickerDuplicateEngine;
    const Layout = root.PickerBotLayout;
    const host = document.createElement('div');
    host.id = 'picker-bookmark-v1-host';
    host.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483647;font-family:Inter,Segoe UI,Arial,sans-serif';
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        *{box-sizing:border-box}.shell{--accent:#2563eb;--accent-hover:#1d4ed8;--text:#111827;--muted:#64748b;--surface:#fff;--subtle:#f8fafc;--border:#e2e8f0;--success:#15803d;--warning:#b45309;--error:#b91c1c;position:relative;color:var(--text)}.bot{padding:0;border:0;background:transparent;cursor:grab}.bot:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:8px}
        .panel{display:none;position:fixed;width:min(430px,calc(100vw - 24px));max-height:calc(100vh - 24px);background:var(--surface);border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 32px rgba(15,23,42,.18);overflow:hidden}.panel.open{display:flex;flex-direction:column}.head{min-height:62px;padding:11px 12px;background:#092554;border-bottom:1px solid #193c70;display:flex;align-items:center;gap:10px}.logo{width:34px;height:34px;border-radius:7px;background:#0875ec;color:#fff;display:grid;place-items:center;font-size:11px;font-weight:750}.title{font-size:15px;font-weight:700;color:#fff}.sub{font-size:11px;color:#d7e7ff;margin-top:1px}.panel-state{flex:none;margin-left:auto;padding:5px 8px;border-radius:999px;background:#dcfce7;color:#166534;font-size:11px;font-weight:750}.panel-state[data-status=running],.panel-state[data-status=waiting],.panel-state[data-status=paused]{background:#dbeafe;color:#1e40af}.panel-state[data-status=incomplete],.panel-state[data-status=error]{background:#fee2e2;color:#991b1b}.panel-state[data-status=completed]{background:#dcfce7;color:#166534}.close{margin-left:0;width:34px;padding:0;justify-content:center;background:#fff;color:#17417c}.scroll{padding:12px;overflow:auto}.source{padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--subtle)}.source strong{display:block;font-size:14px;font-weight:700}.meta,.notice{font-size:11px;color:var(--muted);line-height:1.5;margin-top:4px;overflow-wrap:anywhere}.notice{padding:9px 10px;background:#eff6ff;color:#1e40af;border:1px solid #bfdbfe;border-radius:6px;margin:12px 0}.label{font-size:11px;font-weight:750;color:#334155;text-transform:uppercase;letter-spacing:.06em;margin:16px 0 7px}.fields,.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.field,.btn{min-height:38px;border:1px solid #cbd5e1;background:var(--surface);color:#24354b;border-radius:7px;padding:8px 9px;font-family:inherit;font-size:12px;font-weight:650;cursor:pointer;text-align:left;transition:background .15s,border-color .15s}.btn{display:inline-flex;align-items:center;gap:6px}.btn svg{width:15px;height:15px;flex:none}.field span{display:block;font-size:10px;color:var(--muted);text-transform:uppercase;font-weight:700}.field b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;font-size:12px}.field:hover,.btn:hover:not(:disabled){border-color:#94a3b8;background:#f1f5f9}.field:focus-visible,.btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.btn:disabled,.field:disabled{opacity:.48;cursor:not-allowed}.primary{background:var(--accent);border-color:var(--accent);color:#fff}.primary:hover:not(:disabled){background:var(--accent-hover);border-color:var(--accent-hover)}.controls .run{grid-column:1/-1;justify-content:center;min-height:44px;font-size:14px;text-align:center}.progress{height:7px;background:#e2e8f0;border-radius:6px;overflow:hidden;margin-top:8px}.fill{height:100%;width:0;background:var(--accent);transition:width .25s}.result{border:1px solid var(--border);border-left:4px solid var(--warning);border-radius:8px;padding:10px;margin-top:8px}.result.direct{border-left-color:var(--error);background:#fffafa}.result.exact{border-left-color:var(--success)}.result h4{font-size:12px;margin:0 0 5px;font-weight:700}.result p{font-size:11px;color:#405168;margin:4px 0;line-height:1.45}.result-actions{display:flex;gap:8px;margin-top:8px}.empty{border:1px dashed #cbd5e1;border-radius:8px;padding:14px;text-align:center;color:var(--muted);font-size:11px}.actions{padding:10px 12px;border-top:1px solid var(--border);background:var(--subtle);display:flex;justify-content:flex-end}.danger{color:var(--error);border-color:#fecaca}.dragging{user-select:none}
        .result-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.result-heading h4{min-width:0;overflow-wrap:anywhere}.record-status{display:inline-block;flex:none;max-width:50%;overflow-wrap:anywhere;border:1px solid #cbd5e1;border-radius:999px;padding:3px 7px;font-size:11px;font-weight:650;line-height:1.4;background:#f1f5f9;color:#475569}.record-status[data-status=open]{background:#f0fdf4;border-color:#bbf7d0;color:#166534}.record-status[data-status=closed]{background:#fef2f2;border-color:#fecaca;color:#991b1b}.record-status[data-status=unverified]{background:#fffbeb;border-color:#fde68a;color:#92400e}.record-status[data-status=duplicate]{background:#eff6ff;border-color:#bfdbfe;color:#1e40af}
        .notice[data-tone=warning]{background:#fffbeb;border-color:#fde68a;color:#92400e;font-weight:600}
        .quick-searches{position:absolute;bottom:calc(100% + 4px);left:calc(50% + var(--toolbar-offset,0px));transform:translateX(-50%);display:flex;gap:3px;padding:3px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;box-shadow:0 2px 8px #0f172a18}.quick-search{width:30px;height:30px;padding:0;border:1px solid #cbd5e1;border-radius:5px;background:#fff;color:#1e40af;font:600 11px Segoe UI,sans-serif;cursor:pointer}.quick-search:hover{background:#eff6ff}.quick-search:disabled{opacity:.4;cursor:not-allowed}.quick-search:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
        .bot-status{position:absolute;right:calc(100% + 10px);bottom:42px;display:flex;align-items:center;gap:8px;width:max-content;max-width:min(290px,calc(100vw - 164px));flex-wrap:wrap;padding:7px 9px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#334155;box-shadow:0 2px 8px #0f172a18;font:500 11px Segoe UI,sans-serif}.bot-status[hidden]{display:none}.status-right .bot-status{right:auto;left:calc(100% + 10px)}.bot-progress{max-width:160px;overflow-wrap:anywhere}.quick-pause{border:1px solid #bfdbfe;background:#eff6ff;color:#1e40af;border-radius:5px;padding:4px 7px;font-size:10px;cursor:pointer}.quick-pause[hidden]{display:none}.quick-stop{border:1px solid #fecaca;background:#fef2f2;color:#991b1b;border-radius:5px;padding:4px 7px;font-size:10px;cursor:pointer}.quick-stop[hidden]{display:none}.conflicts{color:#92400e!important}.source-inference{font-size:10px;color:#64748b}
        .capture-note{font-size:10px;line-height:1.45;color:var(--muted);margin:2px 0 9px}.captures{display:grid;gap:7px;max-height:210px;overflow:auto;overscroll-behavior:contain}.capture{border:1px solid #bfdbfe;border-left:4px solid #2563eb;border-radius:7px;padding:9px;background:#f5f9ff}.capture[data-status=searching]{border-color:#93c5fd;border-left-color:#1d4ed8;background:#eff6ff}.capture[data-status=complete]{border-left-color:#2563eb}.capture[data-status=incomplete]{border-color:#fecaca;border-left-color:#b91c1c;background:#fffafa}.capture-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;font-size:11px}.capture-head strong{min-width:0;overflow-wrap:anywhere}.capture-state{flex:none;color:#475569;font-size:10px;font-weight:650}.capture[data-status=searching] .capture-state{color:#1d4ed8;font-weight:700}.capture-meta{font-size:10px;color:#475569;margin-top:4px}.capture-row{padding:6px 7px;margin-top:6px;border:1px solid #dbeafe;border-radius:5px;background:#fff;font-size:10px;line-height:1.45}.capture-row strong{display:block;color:#1e3a8a;font-size:10px}.capture-row span{display:block;color:#475569;overflow-wrap:anywhere;margin-top:2px}.capture-diagnostic{font-size:10px;color:var(--error);margin-top:5px;overflow-wrap:anywhere}.data-section{margin-top:16px;padding:11px;border:1px solid var(--border);border-radius:9px;background:#fff}.captured-section{border-color:#bfdbfe;background:#f8fbff}.duplicate-section{border-color:#fde68a;background:#fffdf5}.data-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:5px}.data-heading h2{margin:0;color:var(--text);font-size:13px;line-height:1.35}.data-heading p{margin:3px 0 0;color:var(--muted);font-size:10px;line-height:1.4}.data-count{flex:none;padding:4px 7px;border-radius:999px;background:#dbeafe;color:#1e40af;font-size:10px;font-weight:750;line-height:1.2}.duplicate-section .data-count{background:#fef3c7;color:#92400e}.result{border:1px solid #fcd34d;border-left:4px solid #d97706;border-radius:8px;padding:10px;margin-top:8px;background:#fff}.result.direct{border-color:#fca5a5;border-left-color:#dc2626;background:#fffafa}.result.exact{border-color:#86efac;border-left-color:#16a34a;background:#f7fff9}.result-type{display:inline-block;margin-bottom:6px;padding:3px 7px;border-radius:4px;background:#fef3c7;color:#92400e;font-size:11px;font-weight:800;letter-spacing:.04em}.result.direct .result-type{background:#fee2e2;color:#991b1b}.result.exact .result-type{background:#dcfce7;color:#166534}.result-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.result-heading h4{min-width:0;overflow-wrap:anywhere}.result-heading h4{font-size:12px}.result p{font-size:11px;line-height:1.45}.recovery-context{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:9px}.map-title{grid-column:1/-1;color:#334155;font-size:11px;font-weight:750}.recovery-field{min-width:0;padding:7px 8px;border:1px solid #c7d8ee;border-radius:6px;background:#fff}.recovery-field span{display:block;color:#52647b;font-size:11px;font-weight:750;text-transform:uppercase;letter-spacing:.04em}.recovery-field b{display:block;margin-top:2px;color:#173866;font-size:12px;overflow-wrap:anywhere}.recovery-route{grid-column:1/-1;font-size:11px}.capture-toggle{min-height:36px;margin:1px 0 7px;padding:5px 8px;font-size:11px}.capture-content[hidden]{display:none}.data-heading h2{font-size:15px}.data-heading p{font-size:11px}.data-count{font-size:11px}.capture-note{font-size:11px}.capture-head{font-size:12px}.capture-state,.capture-meta{font-size:11px}.capture-row{font-size:11px}.capture-row strong{font-size:11px}.result-type{font-size:11px}.result p{font-size:11px}
        .matches-status{font-size:12px;line-height:1.45;margin:4px 0 10px;color:#475569}.matches-open{width:100%;justify-content:center;min-height:42px;font-size:13px}.matches-panel{margin-top:10px;border:1px solid #b7c9e1;border-radius:9px;overflow:hidden;background:#f5f8fc}.matches-panel[hidden]{display:none}.matches-panel-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;background:#092554;color:#fff}.matches-panel-head h3{margin:0;font-size:15px;line-height:1.35}.matches-dialog-summary{margin-top:3px;color:#d7e7ff;font-size:12px}.matches-close{min-width:72px;min-height:36px;justify-content:center;background:#fff;color:#173866}.matches-results{display:grid;gap:10px;max-height:320px;overflow:auto;padding:12px;overscroll-behavior:contain}.matches-results .result{margin:0;padding:13px}.matches-results .result-heading h4{font-size:14px}.matches-results .result p{font-size:12px;line-height:1.5}.match-rank{display:inline-flex;margin:0 7px 6px 0;padding:3px 7px;border-radius:5px;background:#e6eef9;color:#173866;font-size:11px;font-weight:750}
        ${root.PickerBookmarkRobot.css}
      </style>
      <div class="shell" data-state="ready">
        <div class="bot-status" hidden><span class="bot-progress" role="status" aria-live="polite"></span><button class="quick-pause" aria-label="Pause searches" title="Pause after the current search finishes">Pause</button><button class="quick-stop" aria-label="Stop searches">Stop</button></div>
        <div class="quick-searches" aria-label="Automation searches"><button class="quick-search" data-search="banner" title="Banner searches with city and ZIP" aria-label="Banner searches">B</button><button class="quick-search" data-search="bannerState" title="Banner + State search" aria-label="Banner + State search">BS</button><button class="quick-search" data-search="address" title="Address searches" aria-label="Address searches">A</button><button class="quick-search" data-search="phone" title="Phone search" aria-label="Phone search">P</button><button class="quick-search" data-search="store" title="Store number search" aria-label="Store number search">S</button><button class="quick-search" data-search="all" title="All Search" aria-label="All Search">All</button></div>
        <button class="bot" title="Open Picker Bookmark v1" aria-label="Open Picker Bookmark v1">
          ${root.PickerBookmarkRobot.svg}
        </button>
        <section class="panel" aria-label="Picker Bookmark v1">
          <div class="head"><img class="logo" src="data:image/png;base64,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" alt="Picker logo"><div><div class="title">Picker</div><div class="sub">Store verification assistant</div></div><span class="panel-state" data-status="ready">Ready</span><button class="btn close" data-icon="close" aria-label="Close panel"></button></div>
          <div class="scroll"><div class="source"><strong class="source-name">Reading source</strong><div class="meta source-meta"></div><div class="recovery-context" aria-label="Recovery mapping"><div class="map-title">Recovery mapping</div><div class="recovery-field"><span>Batch ID</span><b class="recovery-batch">Not captured yet</b></div><div class="recovery-field"><span>Match Filter</span><b class="recovery-filter">Not captured yet</b></div><div class="meta recovery-route"></div></div></div><div class="fields"></div><div class="notice" role="status">Ready.</div><div class="label">Verification controls</div><div class="progress"><div class="fill"></div></div><div class="meta progress-text"></div><div class="grid controls"><button class="btn primary run" data-icon="play">Run All Checks</button><button class="btn" data-search="banner">Banner</button><button class="btn" data-search="bannerState">Banner + State</button><button class="btn" data-search="address">Address</button><button class="btn" data-search="phone">Phone</button><button class="btn" data-search="store">Store</button><button class="btn retry" data-icon="refresh">Retry Incomplete</button><button class="btn pause" data-icon="pause">Pause</button><button class="btn cancel" data-icon="square">Cancel</button><button class="btn recover">Recover last GSRS screen</button></div><div class="label">Store research tools</div><div class="grid"><button class="btn google-search" data-icon="search">Google Search</button><button class="btn google-banner-state" data-icon="search">Google Banner + State</button><button class="btn google-banner-city" data-icon="search">Google Banner + City</button><button class="btn address-search" data-icon="search">Google Address Search</button><button class="btn map-search" data-icon="map">Map Address Search</button><button class="btn copy-store" data-icon="copy">Copy Store Data</button></div><section class="data-section captured-section"><div class="data-heading"><div><h2>Raw GSRS captures</h2><p>Collected rows by search · raw, not ranked</p></div><span class="data-count capture-count">0 rows</span></div><div class="capture-note">Captured source rows appear here as each query finishes. These are separate from the duplicate candidates below.</div><button class="btn capture-toggle" type="button" aria-expanded="true">Hide raw captures</button><div class="capture-content"><div class="captures" role="log" aria-live="polite"></div></div></section><section class="data-section duplicate-section"><div class="data-heading"><div><h2>Matches found (TDs)</h2><p>All ranked records from the completed searches</p></div><span class="data-count result-count">0 matches</span></div><p class="matches-status">Run checks to collect and rank matching TDs.</p><button class="btn matches-open" type="button" disabled>Waiting for all searches</button><section class="matches-panel" hidden aria-label="Ranked matches"><div class="matches-panel-head"><div><h3>Matches found (TDs)</h3><div class="matches-dialog-summary"></div></div><button class="btn matches-close" type="button" aria-label="Hide matches">Hide</button></div><div class="matches-results" role="list" aria-live="polite"></div></section></section></div>
          <div class="actions"><button class="btn danger kill" data-icon="power">Kill Bot</button></div>
        </section>
      </div>`;
    const ICONS = {
      close:'<path d="M18 6 6 18M6 6l12 12"/>',
      play:'<path d="m5 3 14 9-14 9V3z"/>',
      refresh:'<path d="M20 6v6h-6M4 18v-6h6"/><path d="M18.5 9A7 7 0 0 0 6.2 5.2L4 7m16 10-2.2 1.8A7 7 0 0 1 5.5 15"/>',
      pause:'<path d="M8 5v14M16 5v14"/>',
      square:'<rect width="14" height="14" x="5" y="5" rx="1"/>',
      search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
      map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6zM9 3v15M15 6v15"/>',
      copy:'<rect width="13" height="13" x="8" y="8" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
      power:'<path d="M12 2v10M18.4 6.6a8 8 0 1 1-12.8 0"/>'
    };
    const iconSvg = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||''}</svg>`;
    const decorateIcons = scope => scope.querySelectorAll('[data-icon]').forEach(button => { if(button.querySelector('svg'))return; const label=button.textContent.trim(); button.innerHTML=iconSvg(button.dataset.icon); if(label){const span=document.createElement('span');span.className='button-label';span.textContent=label;button.appendChild(span);} });
    const setButtonLabel = (button, label) => { const span=button.querySelector('.button-label'); if(span)span.textContent=label; else button.textContent=label; };
    decorateIcons(shadow);
    document.documentElement.appendChild(host);
    const $ = selector => shadow.querySelector(selector);
    const shell = $('.shell');
    const panel = $('.panel');
    const EMPTY_SOURCE = {}, EMPTY_RESULTS = [];
    let renderedSourceKey,renderedResults,renderedEmptyStatus,renderedCaptureKey='',availablePlan=[],renderFrame=null,pendingState,positioned=false,anchorKey='',activeSearchKey=null;
    let capturesCollapsed=false,captureAutoCollapsed=false,captureRunExpanded=false;
    let resultsDialogOpen=false,resultsDialogShownForRun=false,resultRunActive=false;
    let open = false;
    let state = store.get() || {};
    let drag = null;
    let suppressClick = false;
    let motionTimer = null;
    let previousStatus = null;
    let killing = false;
    let killed = false;
    let killTimer = null;
    let recoveryTask = null;
    const robot = $('#astrobot-svg');
    const motionStates = ['idle','blinking','waving','thinking','celebrating','dragging','landing','killing'];
    const restingMotion = () => ['running','waiting'].includes(state.status) ? 'thinking' : ['paused','error','incomplete'].includes(state.status) ? 'blinking' : 'idle';
    function animateRobot(name, duration = 0) {
      if (killing && name !== 'killing') return;
      window.clearTimeout(motionTimer);
      robot.classList.remove(...motionStates.map(value => `state-${value}`));
      robot.classList.add(`state-${name}`);
      robot.dataset.motion = name;
      if (duration) motionTimer = window.setTimeout(() => animateRobot(restingMotion()), duration);
    }
    lifecycle.add(() => window.clearTimeout(motionTimer));

    const address = () => [state.source?.address, state.source?.city, state.source?.state, state.source?.zip].filter(Boolean).join(', ');
    const cleanStoreCopy = values => values.map(value => String(value ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    const copy = async text => {
      try { await window.navigator.clipboard.writeText(String(text || '')); $('.notice').textContent = 'Copied to clipboard.'; }
      catch { $('.notice').textContent = 'Copy failed. Select the visible text and copy it manually.'; }
    };
    const position = () => {
      const rect = $('.bot').getBoundingClientRect();
      const nextAnchorKey=[rect.left,rect.top,rect.width,rect.height,window.innerWidth,window.innerHeight].join('|');
      if(nextAnchorKey!==anchorKey){
      anchorKey=nextAnchorKey;
      shell.style.setProperty('--toolbar-offset','0px');
      const toolbarRect = $('.quick-searches').getBoundingClientRect();
      const toolbarOffset = toolbarRect.left < 6 ? 6 - toolbarRect.left : toolbarRect.right > window.innerWidth - 6 ? window.innerWidth - 6 - toolbarRect.right : 0;
      shell.style.setProperty('--toolbar-offset',`${toolbarOffset}px`);
      shell.classList.toggle('status-right', rect.left < 310);
      }
      if (!open) return;
      const placement = Layout.computePanelPlacement(rect, { width: 430, height: Math.min(680, panel.scrollHeight || 680) }, { width: window.innerWidth, height: window.innerHeight });
      Object.assign(panel.style, { left: `${placement.left}px`, top: `${placement.top}px`, width: `${placement.width}px`, maxHeight: `${placement.maxHeight}px` });
    };
    function render(next) {
      state = next || {};
      shell.dataset.state = state.status || 'ready';
      const currentSearchKey=['running','waiting'].includes(state.status)&&state.activeQuery?`${state.searchGroup||''}:${state.activeQuery.id||state.activeQuery.queryId||state.activeQuery.label||''}`:null;
      if(currentSearchKey!==activeSearchKey){activeSearchKey=currentSearchKey;if(currentSearchKey&&open)closePanel();}
      if (!drag && state.status !== previousStatus) animateRobot(state.status === 'completed' ? 'celebrating' : restingMotion(), state.status === 'completed' ? 2400 : 0);
      previousStatus = state.status;
      const source = state.source || EMPTY_SOURCE;
      const sourceKey=JSON.stringify([state.profile,source.bannerName,source.storeNumber,source.address,source.city,source.state,source.zip,source.phone]);
      const sourceChanged=sourceKey!==renderedSourceKey;
      if(sourceChanged){capturesCollapsed=false;captureAutoCollapsed=false;captureRunExpanded=false;resultsDialogOpen=false;resultsDialogShownForRun=false;resultRunActive=false;}
      if(state.status==='running'&&!resultRunActive){resultsDialogOpen=false;resultsDialogShownForRun=false;resultRunActive=true;}
      if(state.resultsReady===true&&!resultsDialogShownForRun){resultsDialogOpen=(state.results||[]).length>0;resultsDialogShownForRun=true;resultRunActive=false;}
      if(['incomplete','cancelled','error','ready'].includes(state.status)&&state.resultsReady!==true)resultRunActive=false;
      $('.matches-panel').hidden=!resultsDialogOpen;
      if(state.status==='running'&&!captureRunExpanded){capturesCollapsed=false;captureAutoCollapsed=false;captureRunExpanded=true;}
      if(state.status==='completed'&&!captureAutoCollapsed){capturesCollapsed=true;captureAutoCollapsed=true;captureRunExpanded=false;}
      if(['ready','incomplete','error'].includes(state.status))captureRunExpanded=false;
      const captureContent=$('.capture-content'),captureToggle=$('.capture-toggle');
      captureContent.hidden=capturesCollapsed;
      captureToggle.textContent=capturesCollapsed?'Show raw captures':'Hide raw captures';
      captureToggle.setAttribute('aria-expanded',String(!capturesCollapsed));
      const statusLabels={ready:'Ready',running:'Running',waiting:'Waiting',paused:'Paused',completed:'Complete',incomplete:'Needs attention',error:'Manual screen required'};
      $('.panel-state').textContent=statusLabels[state.status]||'Ready';
      $('.panel-state').dataset.status=state.status||'ready';
      if(sourceChanged){
      renderedSourceKey=sourceKey;
      availablePlan=state.source?Engine.createSearchPlan(state.source):[];
      $('.source-name').textContent = source.bannerName || 'Manual screen required';
      $('.source-meta').textContent = [state.profile === 'retailSync' ? 'Retail' : 'Store', source.storeNumber && `Store #${source.storeNumber}${source.storeNumberInferred ? ' (from banner)' : ''}`, address()].filter(Boolean).join(' · ');
      const fields = $('.fields'); fields.textContent = '';
      [['bannerName','Banner'],['storeNumber','Store #'],['address','Address'],['city','City'],['state','State'],['zip','ZIP'],['phone','Phone']].forEach(([key,label]) => { const button=document.createElement('button'); button.className='field'; button.dataset.copy=key; button.disabled=!source[key]; button.innerHTML=`<span>${label}</span><b></b>`; button.querySelector('b').textContent=source[key]||'Not available'; fields.appendChild(button); });
      }
      const recoveryContext = state.recoveryContext || recovery?.context || {};
      const recoveryFilter = !recoveryContext.filterCaptured ? 'Not captured yet' : recoveryContext.noFilter ? 'No Filter Selected' : (recoveryContext.filterName || 'Not captured');
      $('.recovery-batch').textContent = recoveryContext.batchId || 'Not captured yet';
      $('.recovery-filter').textContent = recoveryFilter;
      $('.recovery-route').textContent = recoveryContext.targetUrl ? `Resume URL · ${recoveryContext.targetUrl}` : 'Resume URL appears after Picker captures this GSRS session.';
      const total = state.total || state.plan?.length || 0; const progress = state.progress || 0;
      const googleQuery = [source.bannerName, source.address, source.city, source.state, source.zip].filter(Boolean).join(' ');
      $('.fill').style.width = total ? `${Math.min(100, progress / total * 100)}%` : '0%';
      $('.progress-text').textContent = state.activeQuery ? `${progress}/${total} — ${state.activeQuery.label}` : `${progress}/${total} — ${state.status || 'ready'}`;
      const busy=['running','waiting','paused'].includes(state.status); $('.run').disabled=busy||!source.bannerName; $('.google-search').disabled=!googleQuery; $('.retry').disabled=busy||state.status!=='incomplete'; $('.pause').disabled=!busy; setButtonLabel($('.pause'),state.status==='paused'?'Continue':'Pause'); $('.cancel').disabled=!busy;
      $('.address-search').disabled=!address(); $('.map-search').disabled=!address(); $('.copy-store').disabled=!cleanStoreCopy([source.bannerName,source.storeNumber,source.address,source.city,source.state,source.zip,source.phone]);
      $('.recover').disabled=busy||!recovery?.recover||!recoveryContext.batchId||!recoveryContext.filterCaptured;
      const progressLabel = root.PickerBookmarkProgress.describeProgress(state);
      $('.bot-progress').textContent = progressLabel;
      $('.bot-status').hidden = open || state.status === 'ready';
      $('.quick-stop').hidden = !busy;
      $('.quick-stop').disabled = !busy;
      $('.quick-pause').hidden = !busy;
      $('.quick-pause').textContent = state.status === 'paused' ? 'Continue' : 'Pause';
      $('.quick-pause').disabled = !busy;
      $('.quick-pause').setAttribute('aria-label', state.status === 'paused' ? 'Continue searches' : 'Pause searches');
      $('.quick-pause').title = state.status === 'paused' ? 'Continue remaining searches' : 'Pause after the current search finishes';
      $('.google-banner-state').disabled = !source.bannerName || !source.state;
      $('.google-banner-city').disabled = !source.bannerName || !source.city;
      $('.notice').textContent=state.diagnostic || (state.status === 'ready' ? 'Ready.' : state.status === 'completed' ? 'Checks complete.' : state.status === 'paused' ? 'Paused. The current search may finish; Continue resumes the remaining checks.' : 'Checking current record.');

      const queryGroups = {banner:['banner-exact-zip','banner-city','banner-wildcard-zip'],bannerState:['banner-state'],address:['address-city','address-state','address-zip','address-door'],phone:['phone'],store:['store-banner']};
      shadow.querySelectorAll('[data-search]').forEach(button => { const group=button.dataset.search; button.disabled=busy || !availablePlan.some(query => group==='all' || queryGroups[group]?.includes(query.type)); if(group==='store'){const query=availablePlan.find(query=>query.type==='store-banner');button.title=query?'Store #'+query.fields.storeNumber+' + '+query.fields.banner:'Store search requires a store number and a usable banner';} });
      const bannerPlan=availablePlan.filter(query=>queryGroups.banner.includes(query.type));
      const bannerPattern=state.source?Engine.wildcardWords(source.bannerName,'banner'):'';
      const bannerReason=busy?'A search is still running. Wait, pause, or stop it.'
        : !source.bannerName?'Picker did not read a banner from the selected record.'
        : !bannerPattern?'Banner cleanup left no usable business-name words.'
        : !bannerPlan.length?'Banner search needs a city or valid ZIP. Use Banner + State if state is available.'
        : '';
      shadow.querySelectorAll('[data-search="banner"]').forEach(button=>{
        button.title=bannerReason || 'GSRS banner searches: '+bannerPlan.map(query=>query.fields.banner+' · '+(query.fields.city || query.fields.zip || '')).join('; ');
      });
      if(!busy && state.source && !bannerPlan.length){
        $('.notice').textContent=[state.diagnostic,'Banner unavailable: '+bannerReason].filter(Boolean).join(' ');
      }
      const manualRequired = !state.source && !!state.diagnostic;
      $('.notice').dataset.tone = manualRequired ? 'warning' : 'info';
      $('.notice').setAttribute('role', manualRequired ? 'alert' : 'status');
      const observations = Array.isArray(state.observations) ? state.observations : [];
      const capturedRowCount = observations.reduce((count, item) => count + (Array.isArray(item.rows) ? item.rows.length : 0), 0);
      const capturedSearchCount = observations.filter(item => item.status === 'complete').length;
      $('.capture-count').textContent = `${capturedRowCount} row${capturedRowCount === 1 ? '' : 's'}`;
      $('.capture-count').title = `${capturedSearchCount} search${capturedSearchCount === 1 ? '' : 'es'} completed`;
      const liveQuery = ['waiting','paused'].includes(state.status) ? state.activeQuery : null;
      const captureKey = JSON.stringify([state.status,liveQuery?.id,observations.map(item=>[item.queryId,item.status,item.rows||[],item.diagnostic])]);
      if(captureKey!==renderedCaptureKey){
        renderedCaptureKey=captureKey;
        const captures=$('.captures');captures.textContent='';
        const addCapture=(label,statusText,status,rows=[],diagnostic='')=>{
          const card=document.createElement('article');card.className='capture';card.dataset.status=status;
          const head=document.createElement('div');head.className='capture-head';
          const title=document.createElement('strong');title.textContent=label;
          const stateText=document.createElement('span');stateText.className='capture-state';stateText.textContent=statusText;
          head.append(title,stateText);card.appendChild(head);
          if(status!=='searching'){
            const meta=document.createElement('div');meta.className='capture-meta';
            meta.textContent=status==='complete'?(rows.length?rows.length+' raw GSRS row'+(rows.length===1?'':'s')+' captured':'Search complete · no rows returned')
              :(rows.length?'Partial capture · '+rows.length+' row'+(rows.length===1?'':'s')+' before this search stopped':'No result rows captured');
            card.appendChild(meta);
          }
          rows.forEach((row,index)=>{
            const item=document.createElement('div');item.className='capture-row';
            const name=document.createElement('strong');name.textContent=row.bannerName||row.storeName||('SL_ID '+(row.slId||'Unknown candidate'));
            const detail=document.createElement('span');
            detail.textContent=[row.slId&&('SL_ID '+row.slId),row.storeNumber&&('Store #'+row.storeNumber),[row.address,row.city,row.state,row.zip].filter(Boolean).join(', '),row.phone].filter(Boolean).join(' · ')||('Candidate '+(index+1));
            item.append(name,detail);card.appendChild(item);
          });
          if(diagnostic){const detail=document.createElement('div');detail.className='capture-diagnostic';detail.textContent=diagnostic;card.appendChild(detail);}
          captures.appendChild(card);
        };
        if(liveQuery)addCapture(liveQuery.label||liveQuery.id||'Current search',state.status==='paused'?'Paused · current search may finish':'Searching · waiting for GSRS results','searching');
        observations.forEach((item,index)=>{
          const rows=Array.isArray(item.rows)?item.rows:[];
          const complete=item.status==='complete';
          addCapture(item.query?.label||item.query?.id||('Search '+(index+1)),complete?'Captured':item.status==='cancelled'?'Stopped':'Incomplete',complete?'complete':'incomplete',rows,item.diagnostic||'');
        });
        if(!liveQuery&&!observations.length){
          const empty=document.createElement('div');empty.className='empty';empty.textContent='Captured rows for each search will appear here.';captures.appendChild(empty);
        }
        if(liveQuery||observations.length){
          const scrollArea=$('.scroll');
          scrollArea.scrollTop+=captures.getBoundingClientRect().top-scrollArea.getBoundingClientRect().top;
          captures.scrollTop=captures.scrollHeight;
        }
      }
      if(state.status==='completed'&&observations.length){
        $('.capture-note').textContent='All planned searches were captured. Comparison and ranking are complete below.';
      }else if(['running','waiting','paused'].includes(state.status)){
        $('.capture-note').textContent='The next search waits until the current result table settles. Captures stay unranked until the search plan finishes.';
      }else{
        $('.capture-note').textContent='Raw GSRS rows appear here by search. These captures are separate from the compared duplicate candidates below.';
      }
      const nextResults=state.results || EMPTY_RESULTS;
      $('.result-count').textContent = `${nextResults.length} match${nextResults.length === 1 ? '' : 'es'}`;
      $('.matches-open').disabled=state.resultsReady!==true||nextResults.length===0;
      $('.matches-open').textContent=state.resultsReady===true?(nextResults.length?`View ${nextResults.length} ranked match${nextResults.length===1?'':'es'}`:'No matches found'):'Waiting for all searches';
      $('.matches-status').textContent=state.resultsReady===true?(nextResults.length?'All completed search rows were combined and ranked.':'Searches are complete; no matching TDs were found.'):'The ranked list opens after every planned search has finished.';
      $('.matches-dialog-summary').textContent=state.resultsReady===true?`${nextResults.length} ranked match${nextResults.length===1?'':'es'} · showing every matching record in rank order.`:'Collecting all search results…';
      if(sourceChanged || renderedResults!==nextResults || (!nextResults.length && renderedEmptyStatus!==state.status)){
      renderedResults=nextResults;renderedEmptyStatus=state.status;
      const results=$('.matches-results'); results.textContent='';
      (state.results||[]).forEach((item,index)=>{ const candidate=item.candidate||item; const card=document.createElement('article'); card.className=`result ${item.directMatch?'direct':String(item.classification||'').startsWith('Exact')?'exact':''}`; card.setAttribute('role','listitem'); card.innerHTML=`<span class="match-rank">Rank ${index+1}</span><span class="result-type">MATCH FOUND · TD</span><div class="result-heading"><h4></h4><span class="record-status"></span></div><p class="kind"></p><p class="where"></p><p class="why"></p><p class="conflicts"></p><div class="result-actions"><button class="btn" data-icon="search" data-search-td="${index}">Search TD</button><button class="btn" data-icon="copy" data-result="td" data-index="${index}">TD Copy</button><button class="btn" data-icon="copy" data-result="full" data-index="${index}">Full Copy</button></div>`; const rawStatus=Engine.cleanText(candidate.storeStatus || candidate.copyFields?.find(field => /^(?:STORE_STATUS|SL_STORE_STATUS|RS_STORE_STATUS|STATUS)$/i.test(field.header))?.value); const pill=card.querySelector('.record-status'); const statusKey=rawStatus.toLowerCase().replace(/[^a-z]/g,''); const knownStatus={open:'Open',closed:'Closed',unverified:'Unverified',unverifyed:'Unverified',duplicate:'Duplicate'}; pill.textContent=knownStatus[statusKey] || rawStatus || 'Status unavailable'; pill.dataset.status=statusKey==='unverifyed'?'unverified':statusKey; pill.title=rawStatus ? `Record status: ${rawStatus}` : 'Record status was not provided'; card.querySelector('h4').textContent=candidate.bannerName||`SL_ID ${candidate.slId||'Unknown'}`; card.querySelector('.kind').textContent=item.classification||'Potential duplicate'; card.querySelector('.where').textContent=[candidate.address,candidate.city,candidate.state,candidate.zip].filter(Boolean).join(', '); const explanation=Engine.explainCandidate(state.source,item); card.querySelector('.why').textContent=explanation.summary; card.querySelector('.conflicts').textContent=explanation.conflicts.join('; '); const validTd=/^\d+$/.test(String(candidate.slId||'')); card.querySelector('[data-search-td]').disabled=busy||state.resultsReady!==true||!validTd; card.querySelector('[data-result="td"]').disabled=!Engine.formatTdCopy(candidate); card.querySelector('[data-result="full"]').disabled=!Engine.formatFullCopy(candidate); decorateIcons(card); results.appendChild(card); });
      if (!(state.results||[]).length) { const empty=document.createElement('div');empty.className='empty';empty.textContent=state.resultsReady?'No matching TDs were found in the completed searches.':['running','waiting','paused'].includes(state.status)?'The ranked list appears after every planned search finishes.':state.status==='incomplete'&&observations.length?'Some searches are incomplete. Retry them to collect and rank all available TDs.':'Run checks to see ranked matches.';results.appendChild(empty); }
      }
      $('.matches-results').querySelectorAll('[data-search-td]').forEach(button=>{
        const item=nextResults[Number(button.dataset.searchTd)];
        const candidate=item?.candidate||item||{};
        button.disabled=busy||state.resultsReady!==true||!/^\d+$/.test(String(candidate.slId||''));
      });
      if(open || !positioned){position();positioned=true;}
    }
    function safeRender(next){
      try{render(next);}catch(error){
        renderedSource=undefined;renderedResults=undefined;
        const notice=$('.notice');if(notice){notice.textContent='The panel could not update. Close and reopen Picker, then retry.';notice.dataset.tone='warning';}
      }
    }
    const unsubscribe=store.subscribe(next=>{
      pendingState=next;
      if(!positioned){safeRender(next);return;}
      if(renderFrame!=null)return;
      renderFrame=window.requestAnimationFrame(()=>{renderFrame=null;if(!killing)safeRender(pendingState);});
    });
    lifecycle.add(unsubscribe);
    lifecycle.add(()=>window.cancelAnimationFrame?.(renderFrame));
    function openPanel() { if(killing)return; open=true; $('.bot-status').hidden=true; panel.classList.add('open'); window.requestAnimationFrame(position); }
    function closePanel() { open=false; panel.classList.remove('open'); $('.bot-status').hidden=state.status==='ready'; position(); }
    function finishKill() {
      if (killed) return;
      killed = true;
      recoveryTask?.cancel?.();
      window.clearTimeout(killTimer);
      host.remove();
      onKilled();
    }
    function kill({ immediate = false } = {}) {
      if (killed) return;
      if (killing) { if (immediate) finishKill(); return; }
      killing = true;
      drag = null;
      closePanel();
      host.style.pointerEvents = 'none';
      $('.bot').disabled = true;
      animateRobot('killing');
      // Stop searches, observers, listeners and idle timers immediately; keep only the visual farewell.
      controller.destroy();
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (immediate || reducedMotion) finishKill();
      else killTimer = window.setTimeout(finishKill, 1700);
    }
    lifecycle.listen(document, 'pointerdown', event => {
      if (open && !event.composedPath().includes(host)) closePanel();
    }, {capture:true});
    lifecycle.listen(document, 'keydown', event => { if(event.key==='Escape'&&open)closePanel(); });
    lifecycle.listen(shadow, 'click', event => {
      const target=event.target.closest('button'); if(!target)return;
      if(target.classList.contains('bot')) { if(suppressClick){suppressClick=false;return;} animateRobot('waving',1200); return open?closePanel():openPanel(); }
      if(target.classList.contains('close')) return closePanel();
      if(target.classList.contains('matches-open')) { if(state.resultsReady===true&&(state.results||[]).length){resultsDialogOpen=true;$('.matches-panel').hidden=false;} return; }
      if(target.classList.contains('matches-close')) { resultsDialogOpen=false;$('.matches-panel').hidden=true;return; }
      if(target.dataset.searchTd!=null) {
        const item=(state.results||[])[Number(target.dataset.searchTd)];
        const candidate=item?.candidate||item;
        if(!candidate?.slId)return;
        controller.searchTd(candidate.slId).then(result=>{if(result?.status!=='complete'&&result?.status!=='busy')$('.notice').textContent=result?.diagnostic||'The TD search did not complete.';}).catch(error=>{ $('.notice').textContent=`TD search failed: ${error.message}`; });
        return;
      }
      if(target.classList.contains('capture-toggle')) { capturesCollapsed=!capturesCollapsed; shadow.querySelector('.capture-content').hidden=capturesCollapsed; target.textContent=capturesCollapsed?'Show raw captures':'Hide raw captures'; target.setAttribute('aria-expanded',String(!capturesCollapsed)); return; }
      if(target.classList.contains('quick-stop')) { controller.cancel(); return; }
      if(target.dataset.search || target.classList.contains('run') || target.classList.contains('retry')) { if(open)closePanel(); return controller.run(target.dataset.search || (target.classList.contains('retry') ? store.get()?.searchGroup || 'all' : 'all'),target.classList.contains('retry')).catch(error=>{ $('.notice').textContent=error.message; $('.bot').title=error.message; }); }
      if(target.classList.contains('pause') || target.classList.contains('quick-pause')) return store.get()?.status==='paused'?controller.resume():controller.pause();
      if(target.classList.contains('cancel')) return controller.cancel();
      if(target.classList.contains('kill')) return kill();
      if(target.classList.contains('recover')) {
        recoveryTask?.cancel?.();
        recoveryTask = recovery?.recover((message, error) => { $('.notice').textContent = message; $('.notice').dataset.error = error ? 'true' : 'false'; });
        return;
      }
      if(target.dataset.copy) return copy(state.source?.[target.dataset.copy]);
      if(target.classList.contains('google-banner-state') || target.classList.contains('google-banner-city')) {
        const source=state.source||{};
        const location=target.classList.contains('google-banner-state')?source.state:source.city;
        if(!source.bannerName || !location)return;
        const query=[source.bannerName,location].join(' ');
        if(!controller.openExternal(`https://www.google.com/search?q=${encodeURIComponent(query)}`)) $('.notice').textContent='Allow popups to open Google Search.';
        return;
      }
      if(target.classList.contains('google-search')) { const source=state.source||{}; const query=[source.bannerName,source.address,source.city,source.state,source.zip].filter(Boolean).join(' '); if (!query) return; if(!controller.openExternal(`https://www.google.com/search?q=${encodeURIComponent(query)}`)) $('.notice').textContent='Allow popups to open Google Search.'; return; }
      if(target.classList.contains('copy-store')) { const source=state.source||{}; return copy(cleanStoreCopy([source.bannerName,source.storeNumber,source.address,source.city,source.state,source.zip,source.phone])); }
      if(target.classList.contains('address-search')) { if(!controller.openExternal(`https://www.google.com/search?q=${encodeURIComponent(address())}`)) $('.notice').textContent='Allow popups to open the address search.'; return; }
      if(target.classList.contains('map-search')) { if(!controller.openExternal(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address())}`)) $('.notice').textContent='Allow popups to open Maps.'; return; }
      if(target.dataset.result){ const item=(state.results||[])[Number(target.dataset.index)]; const candidate=item?.candidate||item; return copy(target.dataset.result==='td'?Engine.formatTdCopy(candidate):Engine.formatFullCopy(candidate)); }
    });
    lifecycle.listen($('.bot'), 'pointerdown', event => {
      if (event.button !== 0) return;
      suppressClick=false;
      drag={x:event.clientX,y:event.clientY,lastX:event.clientX,right:parseFloat(host.style.right)||18,bottom:parseFloat(host.style.bottom)||18,moved:false};
      animateRobot('dragging');
      $('.bot').setPointerCapture?.(event.pointerId);
    });
    lifecycle.listen($('.bot'), 'pointermove', event => {
      if(!drag)return;
      const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
      if(!drag.moved && Math.hypot(dx,dy)<4)return;
      drag.moved=true;
      closePanel();
      robot.style.setProperty('--tilt-deg',`${Math.max(-28,Math.min(28,-(event.clientX-drag.lastX)*1.65))}deg`);
      drag.lastX=event.clientX;
      host.style.right=`${Math.max(6,Math.min(window.innerWidth-140,drag.right-dx))}px`;
      host.style.bottom=`${Math.max(6,Math.min(window.innerHeight-190,drag.bottom-dy))}px`;
      position();
    });
    function endDrag() {
      if(!drag)return;
      suppressClick=drag.moved;
      drag=null;
      robot.style.setProperty('--tilt-deg','0deg');
      animateRobot('landing',620);
    }
    lifecycle.listen($('.bot'), 'pointerup', endDrag);
    lifecycle.listen($('.bot'), 'pointercancel', endDrag);
    lifecycle.listen($('.bot'), 'lostpointercapture', endDrag);
    lifecycle.listen($('.bot'), 'pointerenter', () => { if(!drag && restingMotion()==='idle')animateRobot('waving',1200); });
    lifecycle.listen(window, 'pointermove', event => {
      if(drag)return;
      const rect=$('.bot').getBoundingClientRect();
      robot.style.setProperty('--gaze-x',`${Math.max(-3,Math.min(3,(event.clientX-rect.left-rect.width/2)/30))}px`);
      robot.style.setProperty('--gaze-y',`${Math.max(-2,Math.min(2,(event.clientY-rect.top-rect.height/2)/30))}px`);
    }, { passive:true });
    lifecycle.listen($('.bot'), 'pointerleave', () => { robot.style.setProperty('--gaze-x','0px'); robot.style.setProperty('--gaze-y','0px'); });
    if (state.source) animateRobot('waving',1400);
    else animateRobot(restingMotion());
    lifecycle.listen(window, 'resize', position, { passive:true });
    return { open: openPanel, destroy: kill };
  }
  root.PickerBookmarkBot = { mount };
})(typeof globalThis !== 'undefined' ? globalThis : this);
