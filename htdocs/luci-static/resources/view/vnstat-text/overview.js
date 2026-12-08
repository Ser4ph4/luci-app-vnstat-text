'use strict';
'require view';
'require fs';
'require ui';
'require poll';

/*
 * vnStat overview - visual integrado ao Argon (claro/escuro/automático).
 * Usa as variáveis CSS do próprio tema (--primary, --surface-panel,
 * --border-color, --text-strong, --muted-text, --success, --info...),
 * com fallbacks para funcionar também em outros temas.
 */

var CSS = [
    '.vn-wrap{--vn-rx:var(--success,#18b981);--vn-tx:var(--info,#2693e6);--vn-panel:var(--surface-panel,var(--background-color,#fff));--vn-inset:var(--progress-bg,rgba(127,127,127,.12));--vn-border:var(--border-color,rgba(127,127,127,.2));--vn-text:var(--text-strong,inherit);--vn-muted:var(--muted-text,#778397);--vn-accent:var(--link-color,var(--primary,#5e72e4));width:100%;max-width:1480px;margin:0 auto;padding:4px 0 18px;color:var(--vn-text)}',
    '.vn-wrap *{box-sizing:border-box}',
    '.vn-panel{background:var(--vn-panel);border:1px solid var(--vn-border);border-radius:16px;padding:clamp(16px,2vw,22px);min-width:0;box-shadow:0 8px 24px rgba(20,32,55,.055)}',
    '.vn-header{position:relative;isolation:isolate;overflow:hidden;display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;margin:0 0 18px;padding:clamp(20px,3vw,30px);background:linear-gradient(115deg,var(--vn-panel) 0%,var(--vn-panel) 62%,rgba(94,114,228,.09) 100%);background:linear-gradient(115deg,var(--vn-panel) 0%,var(--vn-panel) 62%,color-mix(in srgb,var(--vn-accent) 9%,transparent) 100%)}',
    '.vn-header:after{content:"";position:absolute;z-index:-1;width:220px;height:220px;right:6%;top:-145px;border-radius:50%;background:radial-gradient(circle,rgba(94,114,228,.15),transparent 70%);background:radial-gradient(circle,color-mix(in srgb,var(--vn-accent) 15%,transparent),transparent 70%);pointer-events:none}',
    '.vn-hero-copy{min-width:220px}',
    '.vn-eyebrow{margin-bottom:7px;color:var(--vn-accent);font-size:.68rem;font-weight:800;letter-spacing:.13em;text-transform:uppercase}',
    '.vn-header h2{margin:0 0 5px!important;padding:0!important;background:none!important;border:0!important;box-shadow:none!important;font-size:clamp(1.35rem,2.4vw,1.85rem);font-weight:800;letter-spacing:-.035em;line-height:1.15;color:var(--vn-text)}',
    '.vn-sub{font-size:.8rem;color:var(--vn-muted)}',
    '.vn-stale{color:var(--warning,#fb6340);font-weight:700;margin-left:8px}',
    '.vn-header-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
    '.vn-refresh{display:inline-flex!important;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:8px 15px!important;border-radius:11px!important;font-weight:700!important;box-shadow:0 4px 12px rgba(94,114,228,.18);box-shadow:0 4px 12px color-mix(in srgb,var(--vn-accent) 18%,transparent);transition:transform .18s ease,box-shadow .18s ease}',
    '.vn-refresh:hover{transform:translateY(-1px);box-shadow:0 7px 16px rgba(94,114,228,.24);box-shadow:0 7px 16px color-mix(in srgb,var(--vn-accent) 24%,transparent)}',
    '.vn-refresh[disabled]{opacity:.65;cursor:progress;transform:none}',
    '.vn-refresh-icon{font-size:1.1rem;line-height:1}',
    '.vn-loading .vn-refresh-icon{animation:vn-spin 1s linear infinite}',
    '@keyframes vn-spin{to{transform:rotate(360deg)}}',
    '.vn-tabs{display:flex;flex-wrap:wrap;gap:5px;margin:0!important;padding:4px!important;list-style:none;background:var(--vn-inset);border:1px solid var(--vn-border);border-radius:13px;width:max-content;max-width:100%}',
    '.vn-tabs li{margin:0!important;padding:0!important;list-style:none}',
    '.vn-tabs a{display:block;padding:7px 14px;line-height:1.25;border-radius:9px;text-decoration:none;font-weight:700;font-size:.83rem;background:transparent;color:var(--vn-muted);transition:background .16s ease,color .16s ease,box-shadow .16s ease}',
    '.vn-tabs li.active a{background:var(--vn-panel);color:var(--vn-accent);box-shadow:0 2px 8px rgba(20,32,55,.09)}',
    '.vn-tabs a:hover{color:var(--vn-text)}',
    '.vn-tabs a:focus-visible,.vn-refresh:focus-visible{outline:3px solid var(--vn-accent);outline-offset:3px}',
    '.vn-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:13px;margin:0 0 15px}',
    '.vn-stat{position:relative;overflow:hidden;padding:18px 19px 17px;box-shadow:inset 0 3px 0 var(--vn-c,var(--vn-accent)),0 8px 24px rgba(20,32,55,.055);transition:transform .18s ease,box-shadow .18s ease}',
    '.vn-stat:after{content:"";position:absolute;right:-30px;top:-42px;width:110px;height:110px;border-radius:50%;background:var(--vn-c,var(--vn-accent));opacity:.055;pointer-events:none}',
    '.vn-stat > *{position:relative;z-index:1}',
    '.vn-stat-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:13px}',
    '.vn-label{font-size:.68rem;font-weight:800;letter-spacing:.085em;text-transform:uppercase;color:var(--vn-muted)}',
    '.vn-icon{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:var(--vn-inset);font-size:1.05rem;color:var(--vn-c,var(--vn-accent))}',
    '.vn-big{font-size:clamp(1.35rem,2vw,1.8rem);font-weight:800;letter-spacing:-.045em;line-height:1.1;color:var(--vn-text);font-variant-numeric:tabular-nums}',
    '.vn-split{display:flex;justify-content:space-between;gap:8px;margin-top:11px;font-size:.78rem;flex-wrap:wrap;font-variant-numeric:tabular-nums}',
    '.vn-c-rx{color:var(--vn-rx)}.vn-c-tx{color:var(--vn-tx)}',
    '.vn-bar{display:flex;height:7px;overflow:hidden;border-radius:99px;background:var(--vn-inset);margin-top:12px}',
    '.vn-bar.thin{height:4px;margin-top:9px}',
    '.vn-bar .vn-rx{background:var(--vn-rx)}.vn-bar .vn-tx{background:var(--vn-tx)}',
    '.vn-bar span{display:block;height:100%;transition:width .3s ease}',
    '.vn-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:14px}',
    '.vn-title{margin:0 0 4px!important;padding:0!important;font-size:1rem;font-weight:750;letter-spacing:-.015em;color:var(--vn-text)}',
    '.vn-head{margin-bottom:16px}',
    '.vn-muted{color:var(--vn-muted);margin:0;font-size:.85rem}',
    '.vn-donut{width:min(178px,65%);aspect-ratio:1;margin:8px auto 18px;border-radius:50%;display:grid;place-items:center;filter:drop-shadow(0 5px 10px rgba(20,32,55,.12))}',
    '.vn-donut-in{width:72%;height:72%;border-radius:50%;background:var(--vn-panel);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}',
    '.vn-donut-in strong{font-size:1.1rem;line-height:1.15;color:var(--vn-text);font-variant-numeric:tabular-nums}',
    '.vn-donut-in span{font-size:.67rem;color:var(--vn-muted);margin-top:4px}',
    '.vn-duo{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '.vn-box{padding:12px;border-radius:12px;background:var(--vn-inset);border:1px solid var(--vn-border);min-width:0}',
    '.vn-box .vn-label{display:block}',
    '.vn-box strong{display:block;margin-top:4px;font-size:.95rem;color:var(--vn-text);font-variant-numeric:tabular-nums}',
    '.vn-box span.vn-sub{display:block}',
    '.vn-list{display:flex;flex-direction:column;gap:12px}',
    '.vn-row-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:5px;font-size:.8rem;font-variant-numeric:tabular-nums}',
    '.vn-row-head strong{color:var(--vn-text)}',
    '.vn-row-foot{display:flex;justify-content:space-between;margin-top:4px;font-size:.68rem;font-variant-numeric:tabular-nums}',
    '.vn-rank{display:flex;align-items:center;gap:11px}',
    '.vn-rank-item{padding:11px 12px;border-radius:12px;background:var(--vn-inset);border:1px solid var(--vn-border)}',
    '.vn-rank-n{width:29px;height:29px;display:flex;align-items:center;justify-content:center;border-radius:9px;background:rgba(127,127,127,.13);font-size:.75rem;font-weight:800;flex-shrink:0;color:var(--vn-c,var(--vn-accent))}',
    '.vn-rank-main{flex:1;min-width:0}',
    '.vn-rank-main .d{font-size:.82rem;font-weight:700;color:var(--vn-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.vn-rank-main .t{font-size:.68rem;color:var(--vn-muted);margin-top:2px;white-space:nowrap}',
    '.vn-rank-total{font-size:.85rem;font-weight:750;white-space:nowrap;flex-shrink:0;color:var(--vn-text);font-variant-numeric:tabular-nums}',
    '.vn-total{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}',
    '.vn-total .vn-big{font-size:1.5rem;margin-top:4px}',
    '.vn-total .vn-split{margin-top:0;gap:14px}',
    '.vn-insights{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:13px}',
    '.vn-insights .vn-box strong{font-size:.92rem}',
    '.vn-chart{margin-top:18px;padding-top:15px;border-top:1px solid var(--vn-border)}',
    '.vn-bars{display:flex;align-items:flex-end;gap:3px;height:76px;margin-top:11px}',
    '.vn-col{flex:1;height:100%;display:flex;align-items:flex-end;min-width:0}',
    '.vn-colbar{width:100%;display:flex;flex-direction:column;min-height:2px;border-radius:4px 4px 1px 1px;overflow:hidden;background:var(--vn-inset)}',
    '.vn-colbar span{display:block;min-height:0}',
    '.vn-colbar .vn-rx{background:var(--vn-rx)}.vn-colbar .vn-tx{background:var(--vn-tx)}',
    '.vn-axis{display:flex;justify-content:space-between;margin-top:6px;font-size:.68rem;color:var(--vn-muted)}',
    '.vn-footer{display:flex;justify-content:space-between;align-items:center;gap:8px 16px;flex-wrap:wrap;margin-top:16px;padding:12px 4px 0;border-top:1px solid var(--vn-border);font-size:.75rem;color:var(--vn-muted)}',
    '.vn-footer strong{color:var(--vn-text)}',
    '.vn-footer > span:last-child{overflow-wrap:anywhere}',
    '.vn-foot-group{display:flex;align-items:center;gap:8px 20px;flex-wrap:wrap}',
    '.vn-foot-item{display:inline-flex;align-items:center;gap:7px}',
    '.vn-ico{display:inline-flex;color:var(--vn-accent)}.vn-ico svg{display:block}',
    '.vn-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    '@media (max-width:640px){.vn-header{align-items:flex-start}.vn-header-actions{width:100%}.vn-header-actions .vn-tabs{flex:1}.vn-grid{grid-template-columns:1fr}.vn-tabs li{flex:1}.vn-tabs a{text-align:center;padding:8px 10px}}',
    '@media (max-width:380px){.vn-insights{grid-template-columns:1fr}}',
    '@media (hover:hover){.vn-stat:hover{transform:translateY(-2px);box-shadow:inset 0 3px 0 var(--vn-c,var(--vn-accent)),0 12px 28px rgba(20,32,55,.09)}}',
    '@media (prefers-reduced-motion:reduce){.vn-wrap *, .vn-wrap *:before, .vn-wrap *:after{scroll-behavior:auto!important;transition:none!important;animation:none!important}}'
].join('');

function num(v) {
    var n = Number(v);
    return isFinite(n) && n >= 0 ? n : 0;
}

function fmtSize(bytes) {
    bytes = num(bytes);
    if (!bytes) return '0 B';

    var units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'];
    var i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    var val = bytes / Math.pow(1024, i);
    return val.toFixed(i === 0 ? 0 : (val < 10 ? 2 : 1)) + ' ' + units[i];
}

function fmtDate(date) {
    if (!date) return _('Data indisponível');

    var day = parseInt(date.day, 10);
    var month = parseInt(date.month, 10);
    var year = parseInt(date.year, 10);

    if (!day || !month || !year)
        return _('Data indisponível');

    return ('0' + day).slice(-2) + '/' + ('0' + month).slice(-2) + '/' + year;
}

/* Data em que o vnStat passou a monitorar a interface (campo "created" do --json). */
function createdInfo(iface) {
    var d = iface && iface.created && iface.created.date;
    var day = d ? parseInt(d.day, 10) : 0;
    var month = d ? parseInt(d.month, 10) : 0;
    var year = d ? parseInt(d.year, 10) : 0;

    if (!day || !month || !year)
        return null;

    var start = new Date(year, month - 1, day);
    var today = new Date();
    today.setHours(0, 0, 0, 0);

    return {
        date: d,
        start: start,
        days: Math.max(0, Math.round((today - start) / 86400000))
    };
}

function fmtSince(iface) {
    var c = createdInfo(iface);

    if (!c)
        return _('indisponível');

    var ago = c.days === 0 ? _('hoje') :
        (c.days === 1 ? _('há 1 dia') : _('há ') + c.days + ' ' + _('dias'));

    return fmtDate(c.date) + ' (' + ago + ')';
}

function pad2(n) {
    return ('0' + n).slice(-2);
}

function fmtClock(date) {
    return pad2(date.getHours()) + ':' + pad2(date.getMinutes());
}

/* Hora da última gravação no banco (campo "updated" do --json): os números do painel valem até esse momento. */
function dataText(iface) {
    var u = iface && iface.updated;
    var d = u && u.date;
    var t = u && u.time;
    var hh = t ? parseInt(t.hour, 10) : NaN;
    var mm = t ? parseInt(t.minute, 10) : NaN;

    if (isNaN(hh) || isNaN(mm))
        return '';

    var out = pad2(hh) + ':' + pad2(mm);
    var day = d ? parseInt(d.day, 10) : 0;
    var month = d ? parseInt(d.month, 10) : 0;
    var year = d ? parseInt(d.year, 10) : 0;
    var now = new Date();

    if (day && month && year &&
        !(year === now.getFullYear() && month === now.getMonth() + 1 && day === now.getDate()))
        out = pad2(day) + '/' + pad2(month) + ' ' + out;

    return '  ·  ' + _('dados até ') + out;
}

var ICONS = {
    db: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/></svg>',
    cal: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>'
};

function icon(name) {
    var el = E('span', { 'class': 'vn-ico', 'aria-hidden': 'true' });
    el.innerHTML = ICONS[name] || '';
    return el;
}

function sameDay(a, b) {
    return !!a && !!b &&
        parseInt(a.day, 10) === parseInt(b.day, 10) &&
        parseInt(a.month, 10) === parseInt(b.month, 10) &&
        parseInt(a.year, 10) === parseInt(b.year, 10);
}

function isHostInterface(name) {
    if (!name) return false;
    return !/^(lo|docker\d*|veth.*|br-[a-f0-9]+|cni.*|flannel.*|virbr\d*|lxcbr\d*|tap\d*|tun\d*|wg\d*|ipsec\d*|dummy\d*)$/i.test(name);
}

function traffic(entry) {
    entry = entry || {};
    return { rx: num(entry.rx), tx: num(entry.tx) };
}

function last(arr) {
    return Array.isArray(arr) && arr.length ? arr[arr.length - 1] : null;
}

function pct(v, total) {
    return total ? (v / total * 100) : 0;
}

/* Barra proporcional RX/TX. Se "max" for informado, a escala é relativa a ele. */
function bar(rx, tx, max, thin) {
    var base = max || (rx + tx);

    return E('div', {
        'class': 'vn-bar' + (thin ? ' thin' : ''),
        'title': _('Download') + ': ' + fmtSize(rx) + '  |  ' + _('Upload') + ': ' + fmtSize(tx)
    }, [
        E('span', { 'class': 'vn-rx', 'style': 'width:' + pct(rx, base).toFixed(2) + '%' }),
        E('span', { 'class': 'vn-tx', 'style': 'width:' + pct(tx, base).toFixed(2) + '%' })
    ]);
}

function title(text, subtitle) {
    return E('div', { 'class': 'vn-head' }, [
        E('h3', { 'class': 'vn-title' }, text),
        subtitle ? E('div', { 'class': 'vn-sub' }, subtitle) : null
    ]);
}

function statCard(label, t, accent, icon) {
    return E('section', { 'class': 'vn-panel vn-stat', 'style': '--vn-c:' + accent }, [
        E('div', { 'class': 'vn-stat-head' }, [
            E('span', { 'class': 'vn-label' }, label),
            E('span', { 'class': 'vn-icon' }, icon)
        ]),
        E('div', { 'class': 'vn-big' }, fmtSize(t.rx + t.tx)),
        E('div', { 'class': 'vn-split' }, [
            E('span', { 'class': 'vn-c-rx' }, '↓ ' + fmtSize(t.rx)),
            E('span', { 'class': 'vn-c-tx' }, '↑ ' + fmtSize(t.tx))
        ]),
        bar(t.rx, t.tx)
    ]);
}

function fmtRate(bytes5min) {
    var bps = num(bytes5min) * 8 / 300;

    if (bps >= 1e9) return (bps / 1e9).toFixed(2) + ' Gbps';
    if (bps >= 1e6) return (bps / 1e6).toFixed(bps >= 1e8 ? 0 : 1) + ' Mbps';
    return (bps / 1e3).toFixed(0) + ' kbps';
}

function fmtMonth(date) {
    if (!date) return '';
    return ('0' + parseInt(date.month, 10)).slice(-2) + '/' + date.year;
}

/* Projeção do consumo do mês corrente, a partir do ritmo até agora. */
function projectMonth(months, created) {
    var cur = last(months);
    var now = new Date();

    if (!cur || !cur.date)
        return null;

    if (parseInt(cur.date.year, 10) !== now.getFullYear() ||
        parseInt(cur.date.month, 10) !== now.getMonth() + 1)
        return null;

    var t = traffic(cur);
    /* se o monitoramento começou neste mês, conta o tempo só a partir dele */
    var startDay = 1;
    if (created && created.start.getFullYear() === now.getFullYear() &&
        created.start.getMonth() === now.getMonth())
        startDay = created.start.getDate();

    var elapsed = (now.getDate() - startDay) + (now.getHours() * 60 + now.getMinutes()) / 1440;

    if (elapsed < 0.25)
        return null;

    var daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return (t.rx + t.tx) / elapsed * daysInMonth;
}

function insightBox(label, value, sub, tip) {
    return E('div', tip ? { 'class': 'vn-box', 'title': tip } : { 'class': 'vn-box' }, [
        E('span', { 'class': 'vn-label' }, label),
        E('strong', {}, value),
        E('span', { 'class': 'vn-sub' }, sub || '\u00a0')
    ]);
}

function renderHourChart(hours) {
    var entries = Array.isArray(hours) ? hours.slice(-24) : [];

    if (!entries.length)
        return null;

    var max = 0;
    entries.forEach(function (e) {
        var t = traffic(e);
        max = Math.max(max, t.rx + t.tx);
    });

    var cols = entries.map(function (e) {
        var t = traffic(e);
        var h = e.time ? ('0' + parseInt(e.time.hour, 10)).slice(-2) + 'h' : '';

        return E('div', {
            'class': 'vn-col',
            'title': h + ' · ↓ ' + fmtSize(t.rx) + '  ↑ ' + fmtSize(t.tx)
        }, E('div', { 'class': 'vn-colbar', 'style': 'height:' + pct(t.rx + t.tx, max).toFixed(1) + '%' }, [
            E('span', { 'class': 'vn-tx', 'style': 'flex:' + t.tx + ' 1 0' }),
            E('span', { 'class': 'vn-rx', 'style': 'flex:' + t.rx + ' 1 0' })
        ]));
    });

    var first = entries[0].time ? ('0' + parseInt(entries[0].time.hour, 10)).slice(-2) + 'h' : '';

    return E('div', { 'class': 'vn-chart' }, [
        E('div', { 'class': 'vn-label' }, _('Últimas 24 horas')),
        E('div', { 'class': 'vn-bars' }, cols),
        E('div', { 'class': 'vn-axis' }, [E('span', {}, first), E('span', {}, _('agora'))])
    ]);
}

function renderInsights(tr, created) {
    var days = Array.isArray(tr.day) ? tr.day : [];
    var months = Array.isArray(tr.month) ? tr.month : [];
    var total = traffic(tr.total);

    /* 1. média diária (sem o dia corrente, que é parcial) + projeção do mês */
    var full = days.length > 1 ? days.slice(0, -1) : days;

    /* o primeiro dia do banco costuma ser parcial: fora da média quando há outros */
    if (full.length > 1 && created && sameDay(full[0].date, created.date))
        full = full.slice(1);

    var sum = 0;
    full.forEach(function (d) { var t = traffic(d); sum += t.rx + t.tx; });
    var avg = full.length ? sum / full.length : 0;
    var proj = projectMonth(months, created);

    var avgBox = insightBox(_('Média diária'), full.length ? fmtSize(avg) : '—',
        proj !== null ? _('Projeção do mês: ~') + fmtSize(proj) : (full.length + ' ' + _('dias de histórico')));

    /* 2. razão upload / download */
    var ratioBox = insightBox(_('Upload ÷ Download'),
        total.rx ? (total.tx / total.rx).toFixed(2) + '×' : '—',
        _('acumulado'));

    /* 3. mês atual (projetado) vs. mês anterior */
    var cur = traffic(last(months));
    var prevEntry = months.length > 1 ? months[months.length - 2] : null;
    var prev = traffic(prevEntry);
    var prevTotal = prev.rx + prev.tx;
    var curValue = proj !== null ? proj : (cur.rx + cur.tx);
    var monthBox;

    var prevPartial = !!(created && prevEntry && prevEntry.date &&
        parseInt(prevEntry.date.year, 10) === created.start.getFullYear() &&
        parseInt(prevEntry.date.month, 10) === created.start.getMonth() + 1 &&
        created.start.getDate() > 1);

    if (prevTotal && prevPartial) {
        monthBox = insightBox(_('Mês vs. anterior'), '—',
            fmtMonth(prevEntry.date) + ' ' + _('parcial'),
            _('Mês anterior incompleto: o monitoramento começou em ') + fmtDate(created.date));
    } else if (prevTotal) {
        var delta = (curValue - prevTotal) / prevTotal * 100;
        monthBox = insightBox(_('Mês vs. anterior'),
            (delta >= 0 ? '↑ ' : '↓ ') + Math.abs(delta).toFixed(0) + '%',
            (proj !== null ? _('projeção') : _('parcial')) + ' vs. ' + fmtMonth(prevEntry.date));
    } else {
        monthBox = insightBox(_('Mês vs. anterior'), '—', _('sem mês anterior'));
    }

    /* 4. pico de velocidade (5 min) + maior dia */
    var five = Array.isArray(tr.fiveminute) ? tr.fiveminute : [];
    var peakRx = 0, peakTx = 0;
    five.forEach(function (e) {
        var t = traffic(e);
        peakRx = Math.max(peakRx, t.rx);
        peakTx = Math.max(peakTx, t.tx);
    });

    var top = Array.isArray(tr.top) && tr.top.length ? tr.top[0] : null;
    var topT = traffic(top);

    var span = five.length * 5 < 60 ? (five.length * 5) + ' min' : Math.round(five.length * 5 / 60) + 'h';
    var peakBox = insightBox(_('Pico (') + span + ')',
        five.length ? '↓ ' + fmtRate(peakRx) + ' · ↑ ' + fmtRate(peakTx) : '—',
        top ? _('Maior dia: ') + fmtSize(topT.rx + topT.tx) + ' (' + fmtDate(top.date) + ')' : '',
        _('Maior velocidade média em 5 minutos nas últimas ') + span);

    return E('div', {}, [
        E('div', { 'class': 'vn-insights' }, [avgBox, ratioBox, monthBox, peakBox]),
        renderHourChart(tr.hour)
    ]);
}

function renderDistribution(tr, created) {
    var t = traffic(tr.total);
    var total = t.rx + t.tx;

    if (!total)
        return E('p', { 'class': 'vn-muted' }, _('Sem tráfego acumulado para exibir.'));

    var rxPct = pct(t.rx, total);
    var txPct = pct(t.tx, total);

    return E('div', {}, [
        E('div', {
            'class': 'vn-donut',
            'style': 'background:conic-gradient(var(--vn-rx) 0 ' + rxPct.toFixed(2) + '%,var(--vn-tx) ' + rxPct.toFixed(2) + '% 100%)'
        }, E('div', { 'class': 'vn-donut-in' }, [
            E('strong', {}, fmtSize(total)),
            E('span', {}, _('Total'))
        ])),
        E('div', { 'class': 'vn-duo' }, [
            E('div', { 'class': 'vn-box' }, [
                E('span', { 'class': 'vn-label vn-c-rx' }, _('DOWNLOAD')),
                E('strong', {}, fmtSize(t.rx)),
                E('span', { 'class': 'vn-sub' }, rxPct.toFixed(1) + '%')
            ]),
            E('div', { 'class': 'vn-box' }, [
                E('span', { 'class': 'vn-label vn-c-tx' }, _('UPLOAD')),
                E('strong', {}, fmtSize(t.tx)),
                E('span', { 'class': 'vn-sub' }, txPct.toFixed(1) + '%')
            ])
        ]),
        renderInsights(tr, created)
    ]);
}

function renderRecentDays(days) {
    var entries = Array.isArray(days) ? days.slice(-7).reverse() : [];

    if (!entries.length)
        return E('p', { 'class': 'vn-muted' }, _('Sem histórico diário disponível.'));

    var max = 0;
    entries.forEach(function (e) {
        var t = traffic(e);
        max = Math.max(max, t.rx + t.tx);
    });

    return E('div', { 'class': 'vn-list' }, entries.map(function (entry) {
        var t = traffic(entry);

        return E('div', {}, [
            E('div', { 'class': 'vn-row-head' }, [
                E('span', { 'class': 'vn-sub' }, fmtDate(entry.date)),
                E('strong', {}, fmtSize(t.rx + t.tx))
            ]),
            bar(t.rx, t.tx, max),
            E('div', { 'class': 'vn-row-foot' }, [
                E('span', { 'class': 'vn-c-rx' }, '↓ ' + fmtSize(t.rx)),
                E('span', { 'class': 'vn-c-tx' }, '↑ ' + fmtSize(t.tx))
            ])
        ]);
    }));
}

function renderTopList(top) {
    var entries = Array.isArray(top) ? top.slice(0, 5) : [];

    if (!entries.length)
        return E('p', { 'class': 'vn-muted' }, _('Ainda não há dias registrados no ranking.'));

    var max = 0;
    entries.forEach(function (e) {
        var t = traffic(e);
        max = Math.max(max, t.rx + t.tx);
    });

    var rankColors = ['var(--warning,#fb6340)', 'var(--vn-accent)', 'var(--vn-muted)'];

    return E('div', { 'class': 'vn-list', 'style': 'gap:8px' }, entries.map(function (entry, i) {
        var t = traffic(entry);
        var total = t.rx + t.tx;

        return E('div', { 'class': 'vn-rank-item', 'style': '--vn-c:' + (rankColors[i] || rankColors[2]) }, [
            E('div', { 'class': 'vn-rank' }, [
                E('div', { 'class': 'vn-rank-n' }, '#' + (i + 1)),
                E('div', { 'class': 'vn-rank-main' }, [
                    E('div', { 'class': 'd' }, fmtDate(entry.date)),
                    E('div', { 'class': 't' }, '↓ ' + fmtSize(t.rx) + '  ·  ↑ ' + fmtSize(t.tx))
                ]),
                E('div', { 'class': 'vn-rank-total' }, fmtSize(total))
            ]),
            bar(t.rx, t.tx, max, true)
        ]);
    }));
}

/* Descarta entradas nulas/inválidas das listas, para um item corrompido não derrubar o painel. */
function cleanTraffic(src) {
    var tr = {};

    src = src && typeof src === 'object' ? src : {};
    tr.total = src.total;

    ['day', 'month', 'hour', 'fiveminute', 'top'].forEach(function (k) {
        tr[k] = Array.isArray(src[k]) ?
            src[k].filter(function (e) { return e && typeof e === 'object'; }) : [];
    });

    return tr;
}

function renderInterface(iface, visible) {
    var tr = cleanTraffic(iface.traffic);

    return E('div', { 'class': 'vn-iface', 'style': visible ? '' : 'display:none' }, [
        E('div', { 'class': 'vn-cards' }, [
            statCard(_('Esta hora'), traffic(last(tr.hour)), 'var(--warning,#fb6340)', '◷'),
            statCard(_('Hoje'), traffic(last(tr.day)), 'var(--vn-rx)', '◉'),
            statCard(_('Este mês'), traffic(last(tr.month)), 'var(--vn-accent)', '▦'),
            statCard(_('Total acumulado'), traffic(tr.total), 'var(--vn-tx)', '↗')
        ]),
        E('div', { 'class': 'vn-grid' }, [
            E('section', { 'class': 'vn-panel' }, [
                title(_('Distribuição acumulada'), _('Proporção entre download e upload')),
                renderDistribution(tr, createdInfo(iface))
            ]),
            E('section', { 'class': 'vn-panel' }, [
                title(_('Últimos 7 dias'), _('Consumo diário · RX + TX')),
                renderRecentDays(tr.day)
            ]),
            E('section', { 'class': 'vn-panel' }, [
                title(_('Dias de maior tráfego'), _('Top 5 do histórico')),
                renderTopList(tr.top)
            ])
        ])
    ]);
}

return view.extend({
    activeTab: 0,
    failSince: null,

    dbPath: null,

    /* o DatabaseDir não muda entre atualizações: consulta o vnstat só uma vez */
    fetchDbPath: function () {
        var self = this;

        if (this.dbPath)
            return Promise.resolve(this.dbPath);

        return fs.exec_direct('/usr/bin/vnstat', ['--showconfig']).then(function (out) {
            var m = /^\s*DatabaseDir\s+"?([^"\r\n]+?)"?\s*$/m.exec(out || '');
            var dir = m ? m[1] : '/var/lib/vnstat';
            self.dbPath = dir.replace(/\/+$/, '') + '/vnstat.db';
            return self.dbPath;
        }).catch(function () {
            return '/var/lib/vnstat/vnstat.db';
        });
    },

    fetchDb: function () {
        function statDb(path) {
            return fs.stat(path).then(function (st) {
                return { path: path, size: num(st && st.size) };
            });
        }

        return this.fetchDbPath().then(statDb).catch(function () {
            return statDb('/var/lib/vnstat/vnstat.db');
        }).catch(function () {
            return null;
        });
    },

    fetchData: function () {
        return Promise.all([
            fs.exec_direct('/usr/bin/vnstat', ['--json'], 'json'),
            this.fetchDb()
        ]).then(function (res) {
            return { data: res[0], db: res[1] };
        }).catch(function (err) {
            return { error: (err && err.message) || String(err) };
        });
    },

    load: function () {
        return this.fetchData();
    },

    render: function (result) {
        var self = this;
        var root = E('div', { 'class': 'cbi-map vn-wrap' });

        this.draw(root, result);

        poll.add(function () {
            return self.fetchData().then(function (r) {
                if (r.error) {
                    self.markStale(root);
                } else {
                    self.failSince = null;
                    self.draw(root, r);
                }
            });
        }, 60);

        return root;
    },

    refresh: function (root) {
        var self = this;

        return this.fetchData().then(function (r) {
            if (r.error) {
                self.markStale(root);
                ui.addNotification(null, E('p', {}, _('Erro ao executar vnStat: ') + r.error));
            } else {
                self.failSince = null;
                self.draw(root, r);
            }
        });
    },

    /* a consulta falhou: mantém os dados antigos na tela, mas avisa desde quando não há resposta */
    markStale: function (root) {
        if (!this.failSince)
            this.failSince = new Date();

        var el = root.querySelector ? root.querySelector('.vn-stale') : null;

        if (el) {
            el.textContent = _('⚠ sem resposta desde ') + fmtClock(this.failSince);
            el.style.display = '';
        }
    },

    draw: function (root, result) {
        var self = this;

        while (root.firstChild)
            root.removeChild(root.firstChild);

        root.appendChild(E('style', {}, CSS));

        if (result.error || !result.data || typeof result.data !== 'object') {
            root.appendChild(E('div', { 'class': 'alert-message error' },
                _('Não foi possível obter os dados do vnStat. Verifique se o pacote está instalado e se o serviço está ativo.') +
                (result.error ? ' (' + result.error + ')' : '')));
            return;
        }

        var interfaces = (Array.isArray(result.data.interfaces) ? result.data.interfaces : []).filter(function (iface) {
            return iface && isHostInterface(iface.name);
        });

        var now = new Date();
        var updated = ('0' + now.getHours()).slice(-2) + ':' +
            ('0' + now.getMinutes()).slice(-2) + ':' +
            ('0' + now.getSeconds()).slice(-2);

        var tabs = E('ul', { 'class': 'vn-tabs', 'role': 'tablist' });
        var dataEl = E('span', {}, dataText(interfaces[this.activeTab] || interfaces[0]));

        root.appendChild(E('div', { 'class': 'vn-panel vn-header' }, [
            E('div', { 'class': 'vn-hero-copy' }, [
                E('div', { 'class': 'vn-eyebrow' }, _('Monitoramento de rede')),
                E('h2', {}, _('Tráfego de rede')),
                E('div', { 'class': 'vn-sub' }, [
                    _('vnStat · atualizado às ') + updated,
                    dataEl,
                    E('span', { 'class': 'vn-stale', 'style': 'display:none' })
                ])
            ]),
            E('div', { 'class': 'vn-header-actions' }, [
                interfaces.length ? tabs : null,
                E('button', {
                    'class': 'btn cbi-button cbi-button-action vn-refresh',
                    'aria-label': _('Atualizar dados agora'),
                    'click': function (ev) {
                        var btn = ev.currentTarget;
                        var done = function () {
                            btn.disabled = false;
                            btn.classList.remove('vn-loading');
                        };

                        btn.disabled = true;
                        btn.classList.add('vn-loading');
                        self.refresh(root).then(done, done);
                    }
                }, [
                    E('span', { 'class': 'vn-refresh-icon', 'aria-hidden': 'true' }, '↻'),
                    _('Atualizar')
                ])
            ])
        ]));

        if (!interfaces.length) {
            root.appendChild(E('div', { 'class': 'alert-message warning' },
                _('Nenhuma interface elegível encontrada.')));
            return;
        }

        if (this.activeTab >= interfaces.length)
            this.activeTab = 0;

        if (interfaces.length > 1) {
            var gRx = 0, gTx = 0;

            interfaces.forEach(function (iface) {
                var t = traffic(iface.traffic && iface.traffic.total);
                gRx += t.rx;
                gTx += t.tx;
            });

            root.appendChild(E('div', { 'class': 'vn-panel', 'style': 'margin-bottom:12px' }, [
                E('div', { 'class': 'vn-total' }, [
                    E('div', {}, [
                        E('div', { 'class': 'vn-label' }, _('Total de todas as interfaces')),
                        E('div', { 'class': 'vn-big' }, fmtSize(gRx + gTx))
                    ]),
                    E('div', { 'class': 'vn-split' }, [
                        E('span', { 'class': 'vn-c-rx' }, '↓ ' + fmtSize(gRx)),
                        E('span', { 'class': 'vn-c-tx' }, '↑ ' + fmtSize(gTx))
                    ])
                ]),
                bar(gRx, gTx)
            ]));
        }

        var sinceEl = E('strong', {}, fmtSince(interfaces[this.activeTab]));
        var panels = E('div', {});

        interfaces.forEach(function (iface, i) {
            var link = E('a', {
                'href': '#',
                'role': 'tab',
                'aria-selected': i === self.activeTab ? 'true' : 'false'
            }, iface.name);
            var item = E('li', { 'class': i === self.activeTab ? 'active' : '' }, link);
            var panel = renderInterface(iface, i === self.activeTab);

            link.addEventListener('click', function (ev) {
                ev.preventDefault();
                self.activeTab = i;
                sinceEl.textContent = fmtSince(iface);
                dataEl.textContent = dataText(iface);

                Array.prototype.forEach.call(tabs.children, function (li, idx) {
                    li.classList.toggle('active', idx === i);
                    li.firstChild.setAttribute('aria-selected', idx === i ? 'true' : 'false');
                });

                Array.prototype.forEach.call(panels.children, function (p, idx) {
                    p.style.display = idx === i ? '' : 'none';
                });
            });

            tabs.appendChild(item);
            panels.appendChild(panel);
        });

        root.appendChild(panels);

        root.appendChild(E('div', { 'class': 'vn-footer' }, [
            E('div', { 'class': 'vn-foot-group' }, [
                E('span', { 'class': 'vn-foot-item', 'title': _('Tamanho do banco do vnStat') }, [
                    icon('db'),
                    E('span', { 'class': 'vn-sr' }, _('Banco do vnStat: ')),
                    E('strong', {}, result.db ? fmtSize(result.db.size) : _('indisponível'))
                ]),
                E('span', { 'class': 'vn-foot-item', 'title': _('Monitorando desde') }, [
                    icon('cal'),
                    E('span', { 'class': 'vn-sr' }, _('Monitorando desde ')),
                    sinceEl
                ])
            ]),
            E('span', {}, result.db ? result.db.path : _('sem permissão de leitura no arquivo (ver ACL)'))
        ]));
    },

    handleSaveApply: null,
    handleSave: null,
    handleReset: null
});
