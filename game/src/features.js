import {RADIO_STATIONS} from './audio'

export class CozyFeaturesUI {
  constructor(hooks) {
    this.hooks=hooks
    this.activePanel=null
    this.drawer=document.getElementById('feature-drawer')
    this.drawerTitle=document.getElementById('drawer-title')
    this.drawerBody=document.getElementById('drawer-body')
    document.querySelectorAll('.dock-tab').forEach(button=>{
      button.onclick=()=>this.activePanel===button.dataset.panel?this.closePanel():this.openPanel(button.dataset.panel)
    })
    document.getElementById('drawer-close').onclick=()=>this.closePanel()
    window.addEventListener('keydown',e=>{if(e.key==='Escape'&&this.activePanel)this.closePanel()})
  }
  openPanel(panel) {
    if(this.hooks.trip().panel(panel))return
    document.getElementById('toast').classList.add('hidden')
    this.activePanel = panel;
    document.querySelectorAll('.dock-tab').forEach((b) => b.classList.toggle('active', b.dataset.panel === panel));
    this.drawer.classList.remove('hidden');
    this.renderPanel();
  }

  closePanel() {
    this.activePanel = null;
    document.querySelectorAll('.dock-tab').forEach((b) => b.classList.remove('active'));
    this.drawer.classList.add('hidden');
  }

  renderPanel(){if(this.activePanel==='mixer')this._renderMixer()}
  syncMixer() {
    if(this.activePanel!=='mixer')return
    const {masterEnabled,radioOn,stationIdx,channels}=this.hooks.audio
    const master=this.drawerBody.querySelector('#mix-master')
    const toggle=this.drawerBody.querySelector('#mix-toggle-radio')
    master.textContent=masterEnabled?'声音开':'声音关'
    master.setAttribute('aria-pressed',String(masterEnabled))
    const playing=masterEnabled&&radioOn
    toggle.textContent=playing?'暂停电台':'播放电台'
    toggle.setAttribute('aria-pressed',String(playing))
    const station=this.drawerBody.querySelector('#mix-station')
    if(station.textContent!==RADIO_STATIONS[stationIdx].name)station.textContent=RADIO_STATIONS[stationIdx].name
    this.drawerBody.querySelectorAll('[data-ch]').forEach(input=>{
      const key=input.dataset.ch
      const level=Math.round(channels[key].level*100)
      if(Number(input.value)!==level)input.value=level
      document.getElementById('val-'+key).textContent=level+'%'
    })
  }
  _renderMixer() {
    this.drawerTitle.textContent = '旅途声音 · 车载电台';
    const chMeta = [
      ['rain', '🌧️ 雨打车顶'],
      ['gravel', '🪨 车轮压过碎石'],
      ['coffee', '☕ 手冲咖啡声'],
      ['fire', '🔥 柴火噼啪'],
      ['ocean', '🌊 远处海浪'],
    ];

    this.drawerBody.innerHTML = `
      ${chMeta.map(([key, label]) => {
        return `
          <div class="mixer-row">
            <label for="channel-${key}">${label}</label>
            <input type="range" min="0" max="100" id="channel-${key}" data-ch="${key}" />
            <span style="text-align:right;font-size:11px;color:var(--text-muted)" id="val-${key}"></span>
          </div>
        `;
      }).join('')}
      <div style="margin-top:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px;border-radius:12px;background:rgba(242,184,102,0.1);border:1px solid rgba(242,184,102,0.3);">
        <div>
          <div style="font-weight:600;">📻 <span id="mix-station" aria-live="polite"></span></div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">拖动滑杆，调节车里的声音</div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button class="card-btn" id="mix-master" aria-label="旅途声音"></button>
          <button class="card-btn" id="mix-next-radio">切换磁带</button>
          <button class="card-btn" id="mix-toggle-radio"></button>
        </div>
      </div>
    `;
    this.syncMixer()

    this.drawerBody.querySelectorAll('[data-ch]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const key = inp.dataset.ch;
        const v = Number(inp.value);
        this.hooks.audio.setChannel(key, v / 100, false);
        if (key === 'rain') {
          this.hooks.setWeather(v > 25 ? 'rain' : 'clear');
        }
        if(v && !this.hooks.audio.masterEnabled)this.hooks.setSound(true)
        else this.syncMixer()
      });
    });

    document.getElementById('mix-master').onclick=()=>this.hooks.setSound(!this.hooks.audio.masterEnabled)
    document.getElementById('mix-next-radio').onclick=this.hooks.tuneRadio
    document.getElementById('mix-toggle-radio').addEventListener('click', () => {
      const {audio}=this.hooks
      audio.radioOn=!(audio.masterEnabled && audio.radioOn)
      if(audio.radioOn)this.hooks.setSound(true)
      else this.syncMixer()
    });
  }

}
