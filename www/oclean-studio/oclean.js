// Local dashboard for the Polish Oclean X Pro Elite integration.
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch =>
  ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[ch]);
const glyphs = {
  "tooth-outline":"M12 5c-3-2-5.7-2.3-7.2-.2-2 2.7-.2 6.4 1 8.8.7 1.7.8 6 2.5 6 1 0 1.5-2.4 2-4.2.4-1.6 1-2.3 1.7-2.3s1.3.7 1.7 2.3c.5 1.8 1 4.2 2 4.2 1.7 0 1.8-4.3 2.5-6 1.2-2.4 3-6.1 1-8.8-1.6-2.1-4.1-1.8-7.2.2Zm0 0 2.1 1.4",
  "battery-outline":"M4 7h14v10H4z M21 10v4 M7 10v4 M10 10v4",
  "view-dashboard-outline":"M3.5 4h7v7h-7z M14 4h6.5v4.5H14z M14 12h6.5v8H14z M3.5 15h7v5h-7z",
  "toothbrush-electric":"M11 11V4h4v2h-4m0 2h4 M9 11h5v8.5a2.5 2.5 0 0 1-5 0z M11.5 14v1",
  "pulse":"M2 12h5l3-7 4 14 3-7h5",
  "star-four-points-outline":"m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z",
  "timer-check-outline":"M10 2h4 M12 5a8 8 0 1 0 8 8 M19 5l2 2 M9 13l2 2 7-7",
  "bluetooth":"M7 7l10 10-5 4V3l5 4L7 17",
  "refresh":"M19.5 8a8 8 0 1 0 .2 8 M20 3v5.5h-5.5",
  "toggle-switch":"M7 6h10a6 6 0 0 1 0 12H7A6 6 0 0 1 7 6z M17 9a3 3 0 1 0 .01 6A3 3 0 0 0 17 9z",
  "toggle-switch-off-outline":"M7 6h10a6 6 0 0 1 0 12H7A6 6 0 0 1 7 6z M7 9a3 3 0 1 0 .01 6A3 3 0 0 0 7 9z",
  "playlist-edit":"M3 6h13 M3 11h9 M3 16h5 M12 20l1-4 6-6 3 3-6 6z",
  "toothbrush":"M4 19 15 8l2 2L6 21z M15 8l3-5 M17 9l3-5 M19 10l3-5",
  "clock-sync-outline":"M20 10a8 8 0 1 0-1 7 M20.5 5v5h-5 M12 7v5l3 2",
  "devices":"M2 4h14v11H2z M6 19h6 M9 15v4 M17 9h5v11h-5z",
  "close":"m6 6 12 12 M6 18 18 6"
};
const icon = name => `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${glyphs[name] || ""}"/></svg>`;
const valid = v => v !== null && v !== undefined && v !== "" && !["unknown","unavailable"].includes(v);
const numeric = v => valid(v) && Number.isFinite(Number(v)) ? Number(v) : null;
const show = (v, unit = "") => valid(v) ? esc(v) + unit : "—";
const seconds = v => numeric(v) === null ? "—" : `${Math.floor(v / 60)}:${String(Math.round(v % 60)).padStart(2, "0")}`;
const root = new URL(".", import.meta.url);
const tabs = [["today","Dzisiaj","view-dashboard-outline"],["brush","Szczoteczka","toothbrush-electric"],["readings","Odczyty","pulse"]];
const names = {"daily_washes":"Mycia dzisiaj","duration_ratio":"Dzienny cel","last_brush_time":"Ostatnie uruchomienie",
  "poll_now":"Pobierz dane","sync_time":"Synchronizuj zegar","reset_brush_head":"Zarejestruj wymianę",
  "area_remind":"Zmiana strefy","over_pressure":"Ostrzeżenie o nacisku","brush_head_max_days":"Okres użytkowania",
  "brush_scheme":"Program ustawiony przez HA","head_remaining":"Do wymiany","brush_head_usage":"Mycia końcówką"};
const copy = await fetch(new URL("programy.json",root)).then(r=>r.ok?r.json():{}).catch(()=>({}));
const titleFor = v => Object.hasOwn(copy,v) ? copy[v] : v;

class OcleanStudio extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:"open"});
    this.shadowRoot.innerHTML = `<link rel="stylesheet" href="${new URL("styl.css?v=2",root)}"><main></main>`;
    this.main = this.shadowRoot.querySelector("main");
    this.tab = "today";
    this.map = {};
    this.entries = [];
    this.shadowRoot.addEventListener("click", e => this.click(e));
    this.shadowRoot.addEventListener("change", e => this.change(e));
    this.shadowRoot.addEventListener("submit", e => this.saveProgram(e));
    this.shadowRoot.addEventListener("keydown", e => {
      if (!this.editor) return;
      if(e.key==="Escape" && !this.busy) {e.preventDefault();this.main.querySelector('[data-do="close"]')?.click();return;}
      if(e.key!=="Tab") return;
      const items=this.main.querySelectorAll(".sheet :is(input,select,button):not(:disabled)");
      const edge=items[e.shiftKey?0:items.length-1];
      if(this.shadowRoot.activeElement===edge) {e.preventDefault();items[e.shiftKey?items.length-1:0]?.focus();}
    });
  }
  getCardSize() { return 12; }
  setConfig(c) { this.config = c; this.signature = null; if(this.h) this.discover(); }
  set hass(h) {
    const fresh = !this.h || this.h.connection !== h.connection;
    this.h = h;
    if (fresh && this.config) this.discover();
    else if (this.config && this.device) this.render();
  }
  async discover() {
    const ticket = this.ticket = Symbol();
    this.device = null; this.notice = ""; this.map = {}; this.entries = []; this.signature = null;
    this.main.innerHTML = '<div class="waiting">Wyszukiwanie szczoteczki…</div>';
    try {
      const registry = await this.h.callWS({type:"config/entity_registry/list"});
      if(ticket !== this.ticket) return;
      const rows = registry.filter(r => r.platform === "oclean_ble" && r.device_id && !r.disabled_by);
      const devices = [...new Set(rows.map(r=>r.device_id))];
      const elite = rows.filter(r=>r.translation_key==="model_id" && this.h.states[r.entity_id]?.state==="OCLEANY3PD");
      const id = this.config.device_id || (elite.length===1 && elite[0].device_id) || (devices.length===1 && devices[0]);
      if(!id || !devices.includes(id)) throw Error(devices.length>1 ? "W konfiguracji karty podaj device_id swojej szczoteczki." : "Nie znaleziono urządzenia Oclean. Sprawdź, czy integracja jest załadowana.");
      this.device = id; this.entries = rows.filter(r=>r.device_id===id);
      for(const r of this.entries) this.map[r.translation_key || r.unique_id.split("_").slice(1).join("_")] = r.entity_id;
      this.render(true);
    } catch(e) {
      if(ticket===this.ticket) this.main.innerHTML = `<div class="waiting">${esc(e.message || e)} <button data-do="retry">Spróbuj ponownie</button></div>`;
    }
  }
  state(k) { return this.h.states[this.map[k]]; }
  val(k) { return this.state(k)?.state; }
  date(v, withTime=true) {
    if(!valid(v)) return "—";
    const d = new Date(typeof v === "number" ? v*1000 : v);
    if(!Number.isFinite(d.valueOf())) return "—";
    return d.toLocaleString("pl-PL",{timeZone:this.h.config?.time_zone, day:"numeric",month:"short",...(withTime?{hour:"2-digit",minute:"2-digit"}:{})});
  }
  display(k) {
    const s=this.state(k); if(!s || s.state==="unavailable") return "Niedostępne";
    if(!valid(s.state)) return "Brak danych";
    if(k==="brush_scheme" || k==="last_scheme") return titleFor(s.state);
    return this.h.formatEntityState?.(s) || (s.state + (s.attributes.unit_of_measurement ? " " + s.attributes.unit_of_measurement : ""));
  }
  openEntity(k) {
    const id = this.map[k];
    if(id) this.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:id},bubbles:true,composed:true}));
  }
  render(force=false) {
    if(!this.device) return;
    // Keep open forms, scroll position and keyboard focus on unrelated HA updates.
    const sig = this.entries.map(r=>this.h.states[r.entity_id]?.last_updated || "").join("|");
    if(!force && (this.editor || sig===this.signature)) return;
    this.signature = sig;
    const focus = this.shadowRoot.activeElement?.dataset;
    const nav = tabs.map(([key,label,ic])=>`<button data-tab="${key}" aria-pressed="${key===this.tab}" class="${key===this.tab?"active":""}">${icon(ic)}${label}</button>`).join("");
    this.main.innerHTML = `<div class="frame"><header><div class="identity"><span class="mark">${icon("tooth-outline")}</span><span>Oclean <i>/</i> <b>X Pro Elite</b></span></div>
      <button class="battery" data-info="battery">${icon("battery-outline")} ${show(this.val("battery"),"%")}</button></header>
      <nav aria-label="Widok pulpitu">${nav}</nav><p class="notice" role="status" ${this.notice?"":"hidden"}>${esc(this.notice)}</p>
      ${this.tab==="today"?this.today():this.tab==="brush"?this.brush():this.readings()}</div>`;
    if(focus) {
      for (const key of ["tab","info","do","switch"]) if(focus[key]) {
        this.main.querySelector(`[data-${key}="${CSS.escape(focus[key])}"]`)?.focus({preventScroll:true}); break;
      }
    }
  }
  today() {
    const summary=this.state("daily_washes"), a=summary?.attributes || {}, w=a.last_wash || {};
    const pct=numeric(this.val("duration_ratio")), score=numeric(w.last_brush_score);
    const program=this.state("brush_scheme")?.attributes.programs?.[w.last_brush_pnum]?.name;
    const heroDate=this.date(w.last_brush_time);
    const completion=numeric(w.last_brush_duration)!==null && w.last_brush_duration_scheduled>0 ? Math.round(100*w.last_brush_duration/w.last_brush_duration_scheduled) : null;
    const min=a.minimum_seconds;
    return `<article class="hero"><div class="hero-text"><div class="eyebrow"><span></span> Ostatnie zaliczone mycie</div>
      <div class="hero-value">${seconds(w.last_brush_duration)} <small>min:s</small></div>
      <div class="hero-date">${heroDate==="—"?"Oczekiwanie na sesję":esc(heroDate)}</div></div></article>
      <div class="metrics">
        ${this.metric("Ocena",score,"","star-four-points-outline")}
        ${this.metric("Pokrycie",w.last_brush_coverage,"%","tooth-outline")}
        ${this.metric("Wykonanie",completion,"%","timer-check-outline")}
      </div><div class="columns"><section class="box"><h2>Rytm dnia</h2>
      <div class="pair"><button data-info="daily_washes"><strong>${show(this.val("daily_washes"))}</strong><small>Zaliczone mycia</small></button>
      <button data-info="daily_washes"><strong>${seconds(a.seconds)}</strong><small>Łączny czas myć</small></button></div>
      <button class="progress-title" data-info="duration_ratio"><span>Cel dzienny · 4 min</span><b>${show(pct,"%")}</b></button>
      <div class="track"><span style="width:${Math.min(100,Math.max(0,pct??0))}%"></span></div>
      <p class="note">Krótkie próby · ${show(a.short_runs)}　 Bez pomiaru · ${show(a.unmeasured_runs)}${valid(min)?`<br>Mycie zaliczane od ${show(min)} s.`:""}</p>
      </section><section class="box"><h2>Przebieg mycia</h2>
      ${this.line("Program",program?titleFor(program):valid(w.last_brush_pnum)?`Program ${w.last_brush_pnum}`:"—")}
      ${this.line("Czas zaplanowany",seconds(w.last_brush_duration_scheduled))}
      ${this.line("Ostatnie uruchomienie",this.date(a.last_run),"last_brush_time")}
      </section></div>${this.historyCard()}${this.zones(w.last_brush_areas)}
      <div class="foot"><span>${icon("bluetooth")} ${esc(this.display("sync_result"))}</span>${this.action("poll_now","refresh","Odśwież")}</div>`;
  }
  historyCard() {
    const state = this.state("wash_total");
    if (!state || !valid(state.state)) return '<section class="box"><h2>Historia myć</h2><p class="note">Oczekiwanie na licznik historii z integracji.</p></section>';
    const a = state.attributes;
    const days = Object.entries(a.days || {});
    const max = Math.max(1, ...days.map(([,count]) => Number(count)));
    const weekday = new Intl.DateTimeFormat("pl-PL", {weekday:"short", timeZone:"UTC"});
    const bars = days.map(([date,count]) => {
      const day = weekday.format(new Date(date + "T12:00:00Z"));
      return `<div aria-label="${esc(date)} · ${esc(count)}"><b>${show(count)}</b><i style="height:${Math.round(32*Number(count)/max)}px"></i><small>${esc(day)}</small></div>`;
    }).join("");
    return `<section class="box"><div class="section-head"><h2>Historia myć</h2><span>Ostatnie 7 dni</span></div>
      <div class="wash-week">${bars}</div>
      ${this.line("Mycia · 7 dni", `${a.count_7d} · dni z myciem: ${a.active_7d}/7`)}
      ${this.line("Mycia · 30 dni", `${a.count_30d} · dni z myciem: ${a.active_30d}/30`)}
      ${this.line("Łącznie w historii HA", state.state, "wash_total")}
      <p class="note">Zliczane od ${show(a.minimum_seconds)} s. Dzień bez zapisanego mycia ma wartość 0.</p></section>`;
  }
  metric(label,v,unit,ic) {
    return `<div class="metric"><div>${icon(ic)} ${label}</div><strong>${show(v)}<small>${valid(v)?unit:""}</small></strong></div>`;
  }
  line(label,value,k) {
    const tag=k?"button":"div";
    return `<${tag} class="line" ${k?`data-info="${esc(k)}"`:""}><span>${esc(label)}</span><b>${esc(value)}</b></${tag}>`;
  }
  zones(z) {
    const cell=(k)=>{const v=numeric(z?.[k]);return v!==null && v!==255 ? v : null;};
    const available=Object.keys(z||{}).map(cell).filter(v=>v!==null);
    const max=Math.max(1,...available);
    const archHalf=(arch,side,surface)=>{
      const v=cell(arch+"_"+side+"_"+surface);
      const outer=surface==="out";
      const path=outer?"M 22 69 Q 34 18 86 17":"M 38 70 Q 46 36 86 34";
      const transform=`translate(${side==="right"?180:0},${arch==="lower"?166:0}) scale(${side==="right"?-1:1},${arch==="lower"?-1:1})`;
      return `<g transform="${transform}" fill="none" stroke-width="10" stroke-linecap="round"><path d="${path}" stroke="var(--edge)"/><path d="${path}" stroke="var(--berry)" opacity="${v===null?0:.15+.85*v/max}"/></g>`;
    };
    const archFigure=`<svg class="arch" viewBox="0 0 180 166" aria-hidden="true">${["upper","lower"].flatMap(a=>["left","right"].flatMap(s=>["out","in"].map(v=>archHalf(a,s,v)))).join("")}<text x="19" y="86">L</text><text x="154" y="86">P</text></svg>`;
    const zone=(k)=>{const v=cell(k);return `<td><b>${show(v)}</b><span class="zone-track"><i style="width:${100*(v??0)/max}%"></i></span></td>`;};
    return `<section class="box zones"><div class="section-head"><h2>Mapa stref</h2><span>Ostatnie mycie</span></div>
      ${!available.length?'<p class="note">Szczoteczka nie przekazała stref dla tego mycia.</p>':`<div class="zones-inner">${archFigure}<table><thead><tr><th>Powierzchnia zębów</th><th>Lewa</th><th>Prawa</th></tr></thead><tbody>${
      [["Góra · zewnętrzna","upper","out"],["Góra · wewnętrzna","upper","in"],["Dół · wewnętrzna","lower","in"],["Dół · zewnętrzna","lower","out"]].map(([label,arch,side])=>`<tr><th>${label}</th>${zone(arch+"_left_"+side)}${zone(arch+"_right_"+side)}</tr>`).join("")
      }</tbody></table></div><p class="note">Intensywność koloru i długość paska pokazują wielkość odczytu względem pozostałych stref w tym myciu.</p>`}</section>`;
  }
  action(k,ic,label) {
    const s=this.state(k);
    return `<button class="action" data-do="${k}" ${!s || s.state==="unavailable" || this.busy?"disabled":""}>${icon(ic)}${esc(label)}</button>`;
  }
  brush() {
    const s=this.state("brush_scheme"), options=s?.attributes.options||[];
    const ready=s && s.state!=="unavailable" && options.length && !this.busy;
    const programSelect=`<label>Program szczotkowania<select data-program ${ready?"":"disabled"}><option value="" disabled ${options.includes(s?.state)?"":"selected"}>Wybierz program</option>${options.map(v=>`<option value="${esc(v)}" ${v===s.state?"selected":""}>${esc(titleFor(v))}</option>`).join("")}</select></label>`;
    const toggle=k=>{const v=this.val(k);return `<button class="line switch" data-switch="${k}" ${!["on","off"].includes(v)||this.busy?"disabled":""}><span>${names[k]}</span><b>${v==="on"?"Włączone":v==="off"?"Wyłączone":"Brak stanu"} ${icon(v==="on"?"toggle-switch":"toggle-switch-off-outline")}</b></button>`;};
    return `<div class="page-title"><h1>Szczoteczka</h1><p>Programy, końcówka i ustawienia urządzenia</p></div>
      <div class="columns"><section class="box"><h2>Szczotkowanie</h2>${programSelect}${toggle("area_remind")}${toggle("over_pressure")}
      <button class="action" data-do="library">${icon("playlist-edit")} Własne programy</button></section>
      <section class="box"><h2>Końcówka</h2>${this.line("Do wymiany",this.display("head_remaining"),"head_remaining")}
      ${this.line("Mycia tą końcówką",this.display("brush_head_usage"),"brush_head_usage")}${this.line("Od wymiany",this.display("brush_head_days"),"brush_head_days")}
      ${this.line("Okres użytkowania",this.display("brush_head_max_days"),"brush_head_max_days")}
      ${this.action("reset_brush_head","toothbrush","Zarejestruj wymianę")}</section></div>
      <section class="box"><h2>Bluetooth i synchronizacja</h2>${this.line("Ostatni odbiór danych",this.date(this.val("last_poll")),"last_poll")}
      ${this.line("Częstotliwość odczytu ›",this.display("poll_schedule"),"poll_schedule")}
      ${this.line("Ostatnia próba",this.date(this.state("sync_result")?.attributes.last_attempt))}
      ${this.line("Wynik",this.display("sync_result"),"sync_result")}
      ${this.state("sync_result")?.attributes.attempts !== undefined ? this.line("Próby / błędy od uruchomienia", `${this.state("sync_result").attributes.attempts} / ${this.state("sync_result").attributes.failed}`, "sync_result") : ""}
      <div class="actions">${this.action("poll_now","refresh","Pobierz dane")}${this.action("sync_time","clock-sync-outline","Synchronizuj zegar")}</div></section>
      <a class="device-link" href="/config/devices/device/${encodeURIComponent(this.device)}">${icon("devices")} Urządzenie i powiązane automatyzacje ›</a>
      ${this.editor?this.library():""}`;
  }
  readings() {
    const groups = [["Sesja i historia",["last_brush_time","last_brush_duration","last_brush_score","completion","duration_ratio","daily_washes","cleaned_zones","last_brush_coverage","last_scheme"]],
      ["Nacisk i ruch",["last_brush_pressure","last_brush_pressure_code","last_brush_pressure_ratio","last_brush_gesture_code","last_brush_power_array","brush_mode"]],
      ["Szczoteczka",["battery","rssi","last_poll","sync_result","head_remaining","brush_head_days","brush_head_usage","model_id","hw_revision","sw_version","mac_address"]]];
    const listed=new Set(groups.flatMap(([,keys])=>keys));
    groups.push(["Odczyty stref",Object.keys(this.map).filter(k=>k.startsWith("zone_"))]);
    const row=k=>{const e=this.entries.find(r=>r.entity_id===this.map[k]); return e?this.line(e.name||e.original_name||names[k]||k,this.display(k),k):"";};
    const extra=Object.keys(this.map).filter(k=>!listed.has(k)&&!k.startsWith("zone_")&&this.map[k].startsWith("sensor."));
    if(extra.length) groups.push(["Pozostałe czujniki",extra]);
    return `<div class="page-title"><h1>Odczyty</h1><p>Dotknij pomiaru, aby otworzyć szczegóły w HA.</p></div><div class="columns">${groups.map(([name,keys])=>`<section class="box"><h2>${name}</h2>${keys.map(row).join("")}</section>`).join("")}</div>`;
  }
  library() {
    const programs=this.state("brush_scheme")?.attributes.programs || {};
    const d=this.editor;
    return `<div class="shade"><section class="sheet" role="dialog" aria-modal="true" aria-label="Własne programy"><div class="section-head"><h2>Własne programy</h2><button type="button" data-do="close" aria-label="Zamknij">${icon("close")}</button></div>
      <form><label>Biblioteka<select data-load><option value="">Nowy program</option>${Object.entries(programs).filter(([,p])=>p.kind==="custom").map(([id,p])=>`<option value="${esc(id)}" ${id===d.id?"selected":""}>${esc(p.name)}</option>`).join("")}</select></label>
      <label>Nazwa<input name="programName" required maxlength="100" value="${esc(d.name)}"></label><div class="steps"><span>Etap</span><span>Poziom 1–41</span><span>Czas 1–255 s</span>${d.steps.map(([gear,time],i)=>`<b>${i+1}</b><input name="gear" aria-label="Poziom, etap ${i+1}" type="number" min="1" max="41" required value="${esc(gear)}"><input name="duration" aria-label="Sekundy, etap ${i+1}" type="number" min="1" max="255" required value="${esc(time)}">`).join("")}</div>
      <div class="actions"><button type="button" data-do="add" ${d.steps.length>=8?"disabled":""}>+ Etap</button><button type="button" data-do="minus" ${d.steps.length<=1?"disabled":""}>Usuń ostatni etap</button></div>
      <p class="note">Po zapisaniu wybierz program w polu „Program szczotkowania”, aby wysłać go do szczoteczki.</p>
      <div class="actions"><button class="primary" type="submit" ${this.busy?"disabled":""}>Zapisz w HA</button>${d.id?'<button type="button" data-do="delete">Usuń program</button>':""}</div><p role="status">${esc(this.notice)}</p></form></section></div>`;
  }
  capture() {
    const f=this.main.querySelector("form");
    if(!f) return;
    this.editor.name=f.elements.programName.value;
    const durations=f.querySelectorAll('[name="duration"]');
    this.editor.steps=Array.from(f.querySelectorAll('[name="gear"]'),(v,i)=>[v.value,durations[i].value]);
  }
  async call(domain,service,data,onSuccess) {
    if(this.busy) return;
    this.busy=true; this.notice="Wysyłanie…"; this.render(true);
    try { await this.h.callService(domain,service,data); this.notice="Polecenie wykonane."; onSuccess?.(); }
    catch(e) { this.notice=e.message || String(e); }
    finally {this.busy=false; this.render(true);}
  }
  saveProgram(e) {
    e.preventDefault(); this.capture();
    const d=this.editor, name=d.name.trim();
    if(!name) {this.notice="Podaj nazwę programu."; this.render(true); return;}
    const catalog=this.state("brush_scheme")?.attributes.programs || {};
    if(Object.entries(catalog).some(([id,p])=>id!==d.id && (p.name===name || titleFor(p.name)===name))) {
      this.notice="Ta nazwa programu jest już zajęta."; this.render(true); return;
    }
    this.call("oclean_ble","save_custom_program",{name,steps:d.steps.map(([g,t])=>({gear:Number(g),duration:Number(t)})),...(d.id?{pnum:Number(d.id)}:{})},()=>{this.editor=null;});
  }
  change(e) {
    const el=e.target;
    if(el.matches("[data-program]") && el.value) this.call("select","select_option",{entity_id:this.map.brush_scheme,option:el.value});
    if(el.matches("[data-load]")) {
      const p=this.state("brush_scheme")?.attributes.programs?.[el.value];
      this.editor=p?{id:el.value,name:p.name,steps:p.steps.map(step=>[...step])}:{id:"",name:"",steps:[[2,30]]};
      this.notice=""; this.render(true);
    }
  }
  click(e) {
    const b=e.target.closest("button"); if(!b || b.disabled || this.busy) return;
    if(b.dataset.tab) {this.tab=b.dataset.tab; this.editor=null; this.notice=""; this.render(true); return;}
    if(b.dataset.info) {this.openEntity(b.dataset.info); return;}
    const k=b.dataset.switch;
    if(k) {this.call("switch",this.val(k)==="on"?"turn_off":"turn_on",{entity_id:this.map[k]}); return;}
    const act=b.dataset.do;
    if(!act) return;
    if(act==="retry") {this.discover();return;}
    if(act==="library") {this.editor={id:"",name:"",steps:[[2,30]]}; this.notice=""; this.render(true); this.main.querySelector("[data-load]")?.focus();return;}
    if(act==="close") {this.editor=null;this.notice="";this.render(true);this.main.querySelector('[data-do="library"]')?.focus();return;}
    if(act==="add"||act==="minus") {this.capture(); if(act==="add") this.editor.steps.push([2,30]); else this.editor.steps.pop(); this.render(true);return;}
    if(act==="delete") {if(confirm("Usunąć ten program z biblioteki Home Assistanta?")) this.call("oclean_ble","delete_custom_program",{pnum:Number(this.editor.id)},()=>{this.editor=null;});return;}
    if(act==="reset_brush_head" && !confirm("Czy końcówka została wymieniona? Szczoteczka wyzeruje jej licznik.")) return;
    if(["reset_brush_head","poll_now","sync_time"].includes(act)) this.call("button","press",{entity_id:this.map[act]});
  }
}
if(!customElements.get("oclean-studio")) customElements.define("oclean-studio",OcleanStudio);
