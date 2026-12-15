'use strict';
'require view';
'require fs';
'require ui';

/* ============================================================
   vnStat overview — painel Argon (claro/escuro)
   Versão para UMA interface monitorada.
   - "agora" vem do campo "updated" do vnStat (relógio do roteador)
   - cards Hora/Hoje/Mês só mostram dados do período corrente
   - sem abas, sem total multi-interface, sem bloco de pico
   ============================================================ */

var CSS = [
    '.vn-wrap{--vn-rx:var(--success,#18b981);--vn-tx:var(--info,#2693e6);--vn-panel:var(--surface-panel,var(--background-color,#fff));--vn-inset:var(--progress-bg,rgba(127,127,127,.12));--vn-border:var(--border-color,rgba(127,127,127,.2));--vn-text:var(--text-strong,inherit);--vn-muted:var(--muted-text,#778397);--vn-accent:var(--link-color,var(--primary,#5e72e4));--vn-accent-soft:color-mix(in srgb,var(--vn-accent) 10%,transparent);width:100%;margin:0 auto;padding:4px 0 18px;color:var(--vn-text)}',
    '.vn-wrap *{box-sizing:border-box}',
    '.vn-panel{background:var(--vn-panel);border:1px solid var(--vn-border);border-radius:14px;padding:clamp(16px,2vw,22px);min-width:0;box-shadow:0 2px 8px rgba(20,32,55,.06)}',

    /* ---------- header ---------- */
    '.vn-header{display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;margin:0 0 16px;padding:clamp(20px,3vw,30px);background:linear-gradient(115deg,var(--vn-panel) 55%,var(--vn-accent-soft));border-radius:16px}',
    '.vn-hero-copy{min-width:220px}',
    '.vn-eyebrow{display:inline-flex;align-items:center;gap:7px;margin-bottom:8px;color:var(--vn-accent);font-size:.68rem;font-weight:800;letter-spacing:.13em;text-transform:uppercase}',
    '.vn-eyebrow:before{content:"";width:22px;height:2px;border-radius:2px;background:var(--vn-accent)}',
    '.vn-header h2{margin:0 0 5px!important;padding:0!important;background:none!important;border:0!important;box-shadow:none!important;font-size:clamp(1.4rem,2.5vw,1.9rem);font-weight:800;letter-spacing:-.04em;line-height:1.12;color:var(--vn-text)}',
    '.vn-sub{font-size:.8rem;color:var(--vn-muted)}',
    '.vn-header-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}',

    /* ---------- botão refresh ---------- */
    '.vn-refresh{display:inline-flex!important;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:8px 15px!important;border-radius:11px!important;font-weight:700!important;transition:opacity .15s ease}',
    '.vn-refresh:hover{opacity:.9}',
    '.vn-refresh[disabled]{opacity:.6;cursor:progress}',
    '.vn-refresh-icon{font-size:1.1rem;line-height:1}',
    '.vn-loading .vn-refresh-icon{animation:vn-spin .8s linear infinite}',
    '@keyframes vn-spin{to{transform:rotate(360deg)}}',
    '.vn-refresh:focus-visible{outline:3px solid var(--vn-accent);outline-offset:3px}',

    /* ---------- cards de estatística ---------- */
    '.vn-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:13px;margin:0 0 15px}',
    '.vn-stat{padding:18px 19px 17px;border-top:3px solid var(--vn-c,var(--vn-accent))}',
    '.vn-stat-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:13px}',
    '.vn-label{font-size:.68rem;font-weight:800;letter-spacing:.085em;text-transform:uppercase;color:var(--vn-muted)}',
    '.vn-icon{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--vn-inset);font-size:1.05rem;color:var(--vn-c,var(--vn-accent))}',
    '.vn-big{font-size:clamp(1.35rem,2vw,1.8rem);font-weight:800;letter-spacing:-.045em;line-height:1.1;color:var(--vn-text);font-variant-numeric:tabular-nums}',
    '.vn-split{display:flex;justify-content:space-between;gap:8px;margin-top:11px;font-size:.78rem;flex-wrap:wrap;font-variant-numeric:tabular-nums}',
    '.vn-c-rx{color:var(--vn-rx)}.vn-c-tx{color:var(--vn-tx)}',
    '.vn-bar{display:flex;height:8px;overflow:hidden;border-radius:99px;background:var(--vn-inset);margin-top:12px;gap:2px}',
    '.vn-bar.thin{height:5px;margin-top:9px}',
    '.vn-bar span{display:block;height:100%;border-radius:99px}',
    '.vn-bar .vn-rx{background:var(--vn-rx)}.vn-bar .vn-tx{background:var(--vn-tx)}',

    /* ---------- grid / painéis ---------- */
    '.vn-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:14px}',
    '.vn-title{margin:0 0 4px!important;padding:0!important;font-size:1rem;font-weight:750;letter-spacing:-.015em;color:var(--vn-text)}',
    '.vn-head{margin-bottom:16px}',

    /* ---------- donut ---------- */
    '.vn-donut{width:min(184px,65%);aspect-ratio:1;margin:10px auto 18px;border-radius:50%;display:grid;place-items:center;box-shadow:0 3px 10px rgba(20,32,55,.12),inset 0 0 0 1px var(--vn-border)}',
    '.vn-donut-in{width:70%;height:70%;border-radius:50%;background:var(--vn-panel);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;box-shadow:inset 0 0 0 1px var(--vn-border)}',
    '.vn-donut-in strong{font-size:1.15rem;line-height:1.15;color:var(--vn-text);font-variant-numeric:tabular-nums}',
    '.vn-donut-in span{font-size:.67rem;color:var(--vn-muted);margin-top:4px}',
    '.vn-duo{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '.vn-box{padding:12px;border-radius:12px;background:var(--vn-inset);border:1px solid var(--vn-border);min-width:0}',
    '.vn-box .vn-label{display:block}',
    '.vn-box strong{display:block;margin-top:4px;font-size:.95rem;color:var(--vn-text);font-variant-numeric:tabular-nums}',
    '.vn-box span.vn-sub{display:block}',

    /* ---------- listas ---------- */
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
    '.vn-insights{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:13px}',
    '.vn-insights .vn-box:last-child:nth-child(odd){grid-column:1/-1}',

    /* ---------- gráfico de horas ---------- */
    '.vn-chart{margin-top:18px;padding-top:15px;border-top:1px solid var(--vn-border)}',
    '.vn-bars{display:flex;align-items:flex-end;gap:3px;height:76px;margin-top:11px}',
    '.vn-col{flex:1;height:100%;display:flex;align-items:flex-end;min-width:0}',
    '.vn-colbar{width:100%;display:flex;flex-direction:column;min-height:2px;border-radius:4px 4px 2px 2px;overflow:hidden;background:var(--vn-inset)}',
    '.vn-colbar span{display:block;min-height:0}',
    '.vn-colbar .vn-rx{background:var(--vn-rx)}.vn-colbar .vn-tx{background:var(--vn-tx)}',
    '.vn-axis{display:flex;justify-content:space-between;margin-top:6px;font-size:.68rem;color:var(--vn-muted)}',
    '.vn-legend{display:inline-flex;align-items:center;gap:5px;font-size:.68rem;color:var(--vn-muted)}',
    '.vn-legend i{width:9px;height:9px;border-radius:3px;display:inline-block}',

    /* ---------- footer ---------- */
    '.vn-footer{display:flex;justify-content:space-between;align-items:center;gap:0px 10px;flex-wrap:wrap;margin-top:10px;padding:12px 4px 0;border-top:1px solid var(--vn-border);font-size:.65rem;color:var(--vn-muted)}',
    '.vn-footer strong{color:var(--vn-text)}',
    '.vn-path{overflow-wrap:anywhere;background:var(--vn-inset);border:1px solid var(--vn-border);border-radius:6px;padding:1px 6px;font-size:.72rem}',
    '.vn-foot-group{display:flex;align-items:center;gap:0px 12px;flex-wrap:wrap}',
    '.vn-foot-item{display:inline-flex;align-items:center;gap:7px}',
    '.vn-ico{display:inline-flex;color:var(--vn-accent)}.vn-ico svg{display:block}',
    '.vn-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',

    /* ---------- responsivo ---------- */
    '@media (max-width:640px){.vn-header{align-items:flex-start}.vn-header-actions{width:100%}.vn-refresh{flex:1}.vn-grid{grid-template-columns:1fr}}',
    '@media (max-width:380px){.vn-insights{grid-template-columns:1fr}}',
    '@media (prefers-reduced-motion:reduce){.vn-wrap *{transition:none!important;animation:none!important}}'
].join('');

/* ---------- utilidades ---------- */

function num(v) {
    var n = Number(v);
    return isFinite(n) && n >= 0 ? n : 0;
}

function pad2(n) {
    return ('0' + n).slice(-2);
}

function fmtSize(bytes) {
    bytes = num(bytes);
    if (!bytes) return '0 B';

    var units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'];
    var i = 0, val = bytes;

    while (val >= 1024 && i < units.length - 1) {
        val /= 1024;
        i++;
    }

    var s = val.toFixed(i === 0 ? 0 : (val < 10 ? 2 : 1));

    /* ex.: 1023.97 KiB arredonda para "1024.0": promove para a próxima unidade */
    if (parseFloat(s) >= 1024 && i < units.length - 1) {
        s = (val / 1024).toFixed(2);
        i++;
    }

    return s + ' ' + units[i];
}

function fmtDate(date) {
    if (!date) return _('Data indisponível');

    var day = parseInt(date.day, 10);
    var month = parseInt(date.month, 10);
    var year = parseInt(date.year, 10);

    if (!day || !month || !year)
        return _('Data indisponível');

    return pad2(day) + '/' + pad2(month) + '/' + year;
}

function fmtMonth(date) {
    if (!date) return '';
    return pad2(parseInt(date.month, 10)) + '/' + date.year;
}

function fmtHour(entry) {
    return entry && entry.time ? pad2(parseInt(entry.time.hour, 10) || 0) + 'h' : '';
}

function sameDay(a, b) {
    return !!a && !!b &&
        parseInt(a.day, 10) === parseInt(b.day, 10) &&
        parseInt(a.month, 10) === parseInt(b.month, 10) &&
        parseInt(a.year, 10) === parseInt(b.year, 10);
}

function sameMonth(a, b) {
    return !!a && !!b &&
        parseInt(a.month, 10) === parseInt(b.month, 10) &&
        parseInt(a.year, 10) === parseInt(b.year, 10);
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

/* "Agora" segundo o relógio do roteador (campo "updated" do vnStat).
   Se não existir, cai para o relógio do navegador. */
function routerNow(iface) {
    var u = iface && iface.updated;
    var d = u && u.date;
    var t = u && u.time;
    var y = d ? parseInt(d.year, 10) : 0;
    var m = d ? parseInt(d.month, 10) : 0;
    var day = d ? parseInt(d.day, 10) : 0;

    if (y && m && day)
        return new Date(y, m - 1, day,
            t ? (parseInt(t.hour, 10) || 0) : 0,
            t ? (parseInt(t.minute, 10) || 0) : 0);

    return new Date();
}

/* Devolve o último registro só se ele pertencer ao período corrente
   (hora, dia ou mês do "updated"); senão {}, para não exibir dados antigos. */
function current(arr, iface, unit) {
    var e = last(arr);
    var u = iface && iface.updated;

    if (!e)
        return {};

    if (!u || !u.date)
        return e;

    var ok;

    if (unit === 'month')
        ok = sameMonth(e.date, u.date);
    else {
        ok = sameDay(e.date, u.date);

        if (ok && unit === 'hour')
            ok = !!(e.time && u.time &&
                parseInt(e.time.hour, 10) === parseInt(u.time.hour, 10));
    }

    return ok ? e : {};
}

/* Data em que o vnStat passou a monitorar a interface (campo "created"). */
function createdInfo(iface) {
    var d = iface && iface.created && iface.created.date;
    var day = d ? parseInt(d.day, 10) : 0;
    var month = d ? parseInt(d.month, 10) : 0;
    var year = d ? parseInt(d.year, 10) : 0;

    if (!day || !month || !year)
        return null;

    var start = new Date(year, month - 1, day);
    var today = routerNow(iface);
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
        (c.days === 1 ? _('há 1 dia') : _('há %d dias').format(c.days));

    return fmtDate(c.date) + ' (' + ago + ')';
}

/* Hora da última gravação no banco (campo "updated"). */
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

    return '  ·  ' + _('dados até %s').format(out);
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

/* ---------- componentes ---------- */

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

function statCard(label, t, accent, iconGlyph) {
    return E('section', { 'class': 'vn-panel vn-stat', 'style': '--vn-c:' + accent }, [
        E('div', { 'class': 'vn-stat-head' }, [
            E('span', { 'class': 'vn-label' }, label),
            E('span', { 'class': 'vn-icon' }, iconGlyph)
        ]),
        E('div', { 'class': 'vn-big' }, fmtSize(t.rx + t.tx)),
        E('div', { 'class': 'vn-split' }, [
            E('span', { 'class': 'vn-c-rx' }, '↓ ' + fmtSize(t.rx)),
            E('span', { 'class': 'vn-c-tx' }, '↑ ' + fmtSize(t.tx))
        ]),
        bar(t.rx, t.tx)
    ]);
}

function insightBox(label, value, sub, tip) {
    return E('div', tip ? { 'class': 'vn-box', 'title': tip } : { 'class': 'vn-box' }, [
        E('span', { 'class': 'vn-label' }, label),
        E('strong', {}, value),
        E('span', { 'class': 'vn-sub' }, sub || ' ')
    ]);
}

/* Projeção do consumo do mês corrente, a partir do ritmo até agora. */
function projectMonth(months, iface, created) {
    var curEntry = current(months, iface, 'month');

    if (!curEntry.date)
        return null;

    var now = routerNow(iface);
    var t = traffic(curEntry);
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

        return E('div', {
            'class': 'vn-col',
            'title': fmtHour(e) + ' · ↓ ' + fmtSize(t.rx) + '  ↑ ' + fmtSize(t.tx)
        }, E('div', { 'class': 'vn-colbar', 'style': 'height:' + pct(t.rx + t.tx, max).toFixed(1) + '%' }, [
            E('span', { 'class': 'vn-tx', 'style': 'flex:' + t.tx + ' 1 0' }),
            E('span', { 'class': 'vn-rx', 'style': 'flex:' + t.rx + ' 1 0' })
        ]));
    });

    return E('div', { 'class': 'vn-chart' }, [
        E('div', { 'class': 'vn-axis', 'style': 'margin-top:0;justify-content:flex-start;gap:10px' }, [
            E('span', { 'class': 'vn-label' }, _('Últimas %d h registradas').format(entries.length)),
            E('span', { 'class': 'vn-legend' }, [
                E('i', { 'style': 'background:var(--vn-rx)' }),
                _('download'),
                E('i', { 'style': 'background:var(--vn-tx);margin-left:6px' }),
                _('upload')
            ])
        ]),
        E('div', { 'class': 'vn-bars' }, cols),
        E('div', { 'class': 'vn-axis' }, [
            E('span', {}, fmtHour(entries[0])),
            E('span', {}, fmtHour(entries[entries.length - 1]))
        ])
    ]);
}

function renderInsights(tr, iface, created) {
    var days = tr.day;
    var months = tr.month;
    var total = traffic(tr.total);
    var u = iface && iface.updated;

    /* 1. média diária: tira o dia corrente (parcial) e o primeiro dia do banco (parcial) */
    var full = days.slice();
    var lastDay = last(full);

    if (full.length > 1 && lastDay && u && sameDay(lastDay.date, u.date))
        full.pop();

    if (full.length > 1 && created && sameDay(full[0].date, created.date))
        full.shift();

    var sum = 0;
    full.forEach(function (d) {
        var t = traffic(d);
        sum += t.rx + t.tx;
    });

    var avg = full.length ? sum / full.length : 0;
    var proj = projectMonth(months, iface, created);

    var avgBox = insightBox(_('Média diária'), full.length ? fmtSize(avg) : '—',
        proj !== null ? _('Projeção do mês: ~%s').format(fmtSize(proj)) :
            _('%d dias de histórico').format(full.length));

    /* 2. razão upload / download */
    var ratioBox = insightBox(_('Upload ÷ Download'),
        total.rx ? (total.tx / total.rx).toFixed(2) + '×' : '—',
        _('acumulado'));

    /* 3. mês atual (projetado) vs. mês anterior */
    var lastMonth = last(months);
    var curEntry = current(months, iface, 'month');
    var isCur = !!lastMonth && curEntry === lastMonth;
    var prevEntry = isCur ? (months.length > 1 ? months[months.length - 2] : null) : lastMonth;
    var prevTotal = traffic(prevEntry);
    prevTotal = prevTotal.rx + prevTotal.tx;

    var cur = traffic(curEntry);
    var curValue = proj !== null ? proj : (cur.rx + cur.tx);
    var monthBox;

    var prevPartial = !!(created && prevEntry && prevEntry.date &&
        parseInt(prevEntry.date.year, 10) === created.start.getFullYear() &&
        parseInt(prevEntry.date.month, 10) === created.start.getMonth() + 1 &&
        created.start.getDate() > 1);

    if (!isCur) {
        monthBox = insightBox(_('Mês vs. anterior'), '—', _('sem dados do mês atual'));
    } else if (prevTotal && prevPartial) {
        monthBox = insightBox(_('Mês vs. anterior'), '—',
            _('%s parcial').format(fmtMonth(prevEntry.date)),
            _('Mês anterior incompleto: o monitoramento começou em %s').format(fmtDate(created.date)));
    } else if (prevTotal) {
        var delta = (curValue - prevTotal) / prevTotal * 100;

        monthBox = insightBox(_('Mês vs. anterior'),
            (delta >= 0 ? '↑ ' : '↓ ') + Math.abs(delta).toFixed(0) + '%',
            (proj !== null ? _('projeção vs. %s') : _('parcial vs. %s')).format(fmtMonth(prevEntry.date)));
    } else {
        monthBox = insightBox(_('Mês vs. anterior'), '—', _('sem mês anterior'));
    }

    return E('div', {}, [
        E('div', { 'class': 'vn-insights' }, [avgBox, ratioBox, monthBox]),
        renderHourChart(tr.hour)
    ]);
}

function renderDistribution(tr, iface, created) {
    var t = traffic(tr.total);
    var total = t.rx + t.tx;

    if (!total)
        return E('p', { 'class': 'vn-sub' }, _('Sem tráfego acumulado para exibir.'));

    var rxPct = pct(t.rx, total);
    var txPct = pct(t.tx, total);

    return E('div', {}, [
        E('div', {
            'class': 'vn-donut',
            'role': 'img',
            'aria-label': _('Download %s · Upload %s').format(rxPct.toFixed(0) + '%', txPct.toFixed(0) + '%'),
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
        renderInsights(tr, iface, created)
    ]);
}

function renderRecentDays(days) {
    var entries = days.slice(-7).reverse();

    if (!entries.length)
        return E('p', { 'class': 'vn-sub' }, _('Sem histórico diário disponível.'));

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
    var entries = top.slice(0, 5);

    if (!entries.length)
        return E('p', { 'class': 'vn-sub' }, _('Ainda não há dias registrados no ranking.'));

    var max = 0;
    entries.forEach(function (e) {
        var t = traffic(e);
        max = Math.max(max, t.rx + t.tx);
    });

    var rankColors = ['var(--warning,#fb6340)', 'var(--vn-accent)', 'var(--vn-muted)'];

    return E('div', { 'class': 'vn-list', 'style': 'gap:8px' }, entries.map(function (entry, i) {
        var t = traffic(entry);

        return E('div', { 'class': 'vn-rank-item', 'style': '--vn-c:' + (rankColors[i] || rankColors[2]) }, [
            E('div', { 'class': 'vn-rank' }, [
                E('div', { 'class': 'vn-rank-n' }, '#' + (i + 1)),
                E('div', { 'class': 'vn-rank-main' }, [
                    E('div', { 'class': 'd' }, fmtDate(entry.date)),
                    E('div', { 'class': 't' }, '↓ ' + fmtSize(t.rx) + '  ·  ↑ ' + fmtSize(t.tx))
                ]),
                E('div', { 'class': 'vn-rank-total' }, fmtSize(t.rx + t.tx))
            ]),
            bar(t.rx, t.tx, max, true)
        ]);
    }));
}

/* Descarta entradas nulas/inválidas, para um item corrompido não derrubar o painel. */
function cleanTraffic(src) {
    var tr = {};

    src = src && typeof src === 'object' ? src : {};
    tr.total = src.total;

    ['day', 'month', 'hour', 'top'].forEach(function (k) {
        tr[k] = Array.isArray(src[k]) ?
            src[k].filter(function (e) { return e && typeof e === 'object'; }) : [];
    });

    return tr;
}

function renderInterface(iface) {
    var tr = cleanTraffic(iface.traffic);

    return E('div', { 'class': 'vn-iface' }, [
        E('div', { 'class': 'vn-cards' }, [
            statCard(_('Esta hora'), traffic(current(tr.hour, iface, 'hour')), 'var(--warning,#fb6340)', '◷'),
            statCard(_('Hoje'), traffic(current(tr.day, iface, 'day')), 'var(--vn-rx)', '◉'),
            statCard(_('Este mês'), traffic(current(tr.month, iface, 'month')), 'var(--vn-accent)', '▦'),
            statCard(_('Total acumulado'), traffic(tr.total), 'var(--vn-tx)', '↗')
        ]),
        E('div', { 'class': 'vn-grid' }, [
            E('section', { 'class': 'vn-panel' }, [
                title(_('Distribuição acumulada'), _('Proporção entre download e upload')),
                renderDistribution(tr, iface, createdInfo(iface))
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

/* ---------- view ---------- */

return view.extend({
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
        var root = E('div', { 'class': 'cbi-map vn-wrap' });
        var body = E('div', {});

        root.appendChild(E('style', {}, CSS));
        root.appendChild(body);

        this.draw(body, result);

        return root;
    },

    refresh: function (body) {
        var self = this;

        return this.fetchData().then(function (r) {
            if (r.error)
                ui.addNotification(null, E('p', {}, _('Erro ao executar vnStat: ') + r.error));
            else
                self.draw(body, r);
        });
    },

    draw: function (body, result) {
        var self = this;

        while (body.firstChild)
            body.removeChild(body.firstChild);

        if (result.error || !result.data || typeof result.data !== 'object') {
            body.appendChild(E('div', { 'class': 'alert-message error' },
                _('Não foi possível obter os dados do vnStat. Verifique se o pacote está instalado e se o serviço está ativo.') +
                (result.error ? ' (' + result.error + ')' : '')));
            return;
        }

        var interfaces = Array.isArray(result.data.interfaces) ? result.data.interfaces : [];
        var iface = interfaces[0];

        var now = new Date();
        var updated = pad2(now.getHours()) + ':' + pad2(now.getMinutes()) + ':' + pad2(now.getSeconds());

        body.appendChild(E('div', { 'class': 'vn-panel vn-header' }, [
            E('div', { 'class': 'vn-hero-copy' }, [
                E('div', { 'class': 'vn-eyebrow' }, _('Monitoramento de rede')),
                E('h2', {}, _('Tráfego de rede')),
                E('div', { 'class': 'vn-sub' },
                    'vnStat · ' + (iface && iface.name ? iface.name + ' · ' : '') +
                    _('atualizado às %s').format(updated) + dataText(iface))
            ]),
            E('div', { 'class': 'vn-header-actions' }, [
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
                        self.refresh(body).then(done, done);
                    }
                }, [
                    E('span', { 'class': 'vn-refresh-icon', 'aria-hidden': 'true' }, '↻'),
                    _('Atualizar')
                ])
            ])
        ]));

        if (!iface) {
            body.appendChild(E('div', { 'class': 'alert-message warning' },
                _('Nenhuma interface encontrada no vnStat.')));
            return;
        }

        body.appendChild(renderInterface(iface));

        body.appendChild(E('div', { 'class': 'vn-footer' }, [
            E('div', { 'class': 'vn-foot-group' }, [
                E('span', { 'class': 'vn-foot-item', 'title': _('Tamanho do banco do vnStat') }, [
                    icon('db'),
                    E('span', { 'class': 'vn-sr' }, _('Banco do vnStat: ')),
                    E('strong', {}, result.db ? fmtSize(result.db.size) : _('indisponível'))
                ]),
                E('span', { 'class': 'vn-foot-item', 'title': _('Monitorando desde') }, [
                    icon('cal'),
                    E('span', { 'class': 'vn-sr' }, _('Monitorando desde ')),
                    E('strong', {}, fmtSince(iface))
                ])
            ]),
            E('span', { 'class': 'vn-path' }, result.db ? result.db.path : _('sem permissão de leitura no arquivo (ver ACL)'))
        ]));
    },

    handleSaveApply: null,
    handleSave: null,
    handleReset: null
});
