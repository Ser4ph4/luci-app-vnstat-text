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
    '.vn-wrap{',
    '--vn-rx:var(--success,#2dce89);',
    '--vn-tx:var(--info,#11cdef);',
    '--vn-panel:var(--surface-panel,#fff);',
    '--vn-inset:var(--progress-bg,rgba(127,127,127,.18));',
    '--vn-border:var(--border-color,rgba(127,127,127,.25));',
    '--vn-text:var(--text-strong,inherit);',
    '--vn-muted:var(--muted-text,#8898aa);',
    '--vn-accent:var(--link-color,var(--primary,#5e72e4));',
    '}',
    '.vn-panel{background:var(--vn-panel);border:1px solid var(--vn-border);border-radius:.5rem;',
    'padding:16px 18px;min-width:0;box-shadow:0 2px 12px rgba(0,0,0,.08)}',
    '.vn-header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:8px;padding:10px 16px}',
    '.vn-header h2{margin:0 0 2px!important;padding:0!important;font-size:1.2rem;font-weight:700;color:var(--vn-text)}',
    '.vn-sub{font-size:.78rem;color:var(--vn-muted)}',
    '.vn-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px!important;padding:0!important;list-style:none}',
    '.vn-tabs li{margin:0!important;padding:0!important;list-style:none}',
    '.vn-tabs a{display:block;padding:5px 12px;line-height:1.3;border-radius:99px;text-decoration:none;font-weight:600;font-size:.85rem;',
    'background:var(--vn-panel);border:1px solid var(--vn-border);color:var(--vn-text)}',
    '.vn-tabs li.active a{background:var(--primary,#5e72e4);border-color:var(--primary,#5e72e4);color:var(--accent-text,#fff)}',
    '.vn-cards{display:flex;gap:12px;flex-wrap:wrap;margin:0 0 12px}',
    '.vn-stat{flex:1 1 200px;border-left:3px solid var(--vn-c,var(--vn-accent))}',
    '.vn-stat-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}',
    '.vn-label{font-size:.7rem;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--vn-muted)}',
    '.vn-icon{font-size:1.05rem;color:var(--vn-c,var(--vn-accent))}',
    '.vn-big{font-size:clamp(1.25rem,2vw,1.7rem);font-weight:800;letter-spacing:-.03em;line-height:1.15;color:var(--vn-text)}',
    '.vn-split{display:flex;justify-content:space-between;gap:8px;margin-top:10px;font-size:.8rem;flex-wrap:wrap}',
    '.vn-c-rx{color:var(--vn-rx)}.vn-c-tx{color:var(--vn-tx)}',
    '.vn-bar{display:flex;height:8px;overflow:hidden;border-radius:99px;background:var(--vn-inset);margin-top:10px}',
    '.vn-bar.thin{height:4px;margin-top:8px}',
    '.vn-bar .vn-rx{background:var(--vn-rx)}.vn-bar .vn-tx{background:var(--vn-tx)}',
    '.vn-bar span{display:block;height:100%;transition:width .3s ease}',
    '.vn-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px}',
    '.vn-title{margin:0 0 3px!important;padding:0!important;font-size:.95rem;font-weight:700;color:var(--vn-text)}',
    '.vn-head{margin-bottom:12px}',
    '.vn-muted{color:var(--vn-muted);margin:0}',
    '.vn-donut{width:min(170px,65%);aspect-ratio:1;margin:6px auto 16px;border-radius:50%;display:grid;place-items:center}',
    '.vn-donut-in{width:70%;height:70%;border-radius:50%;background:var(--vn-panel);display:flex;flex-direction:column;',
    'align-items:center;justify-content:center;text-align:center}',
    '.vn-donut-in strong{font-size:1.05rem;line-height:1.15;color:var(--vn-text)}',
    '.vn-donut-in span{font-size:.65rem;color:var(--vn-muted);margin-top:2px}',
    '.vn-duo{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '.vn-box{padding:10px;border-radius:8px;background:var(--vn-inset);border:1px solid var(--vn-border)}',
    '.vn-box .vn-label{display:block}',
    '.vn-box strong{display:block;margin-top:3px;font-size:.92rem;color:var(--vn-text)}',
    '.vn-box span.vn-sub{display:block}',
    '.vn-list{display:flex;flex-direction:column;gap:11px}',
    '.vn-row-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;font-size:.8rem}',
    '.vn-row-head strong{color:var(--vn-text)}',
    '.vn-row-foot{display:flex;justify-content:space-between;margin-top:3px;font-size:.68rem}',
    '.vn-rank{display:flex;align-items:center;gap:10px}',
    '.vn-rank-item{padding:10px 12px;border-radius:8px;background:var(--vn-inset);border:1px solid var(--vn-border)}',
    '.vn-rank-n{width:26px;height:26px;display:flex;align-items:center;justify-content:center;border-radius:7px;',
    'background:rgba(127,127,127,.15);font-size:.75rem;font-weight:700;flex-shrink:0;color:var(--vn-c,var(--vn-accent))}',
    '.vn-rank-main{flex:1;min-width:0}',
    '.vn-rank-main .d{font-size:.82rem;font-weight:600;color:var(--vn-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.vn-rank-main .t{font-size:.68rem;color:var(--vn-muted);margin-top:1px;white-space:nowrap}',
    '.vn-rank-total{font-size:.84rem;font-weight:700;white-space:nowrap;flex-shrink:0;color:var(--vn-text)}',
    '.vn-total{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}',
    '.vn-total .vn-big{font-size:1.4rem;margin-top:3px}',
    '.vn-total .vn-split{margin-top:0;gap:14px}',
    '.vn-insights{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}',
    '.vn-insights .vn-box strong{font-size:.9rem}',
    '.vn-chart{margin-top:14px}',
    '.vn-bars{display:flex;align-items:flex-end;gap:2px;height:64px;margin-top:8px}',
    '.vn-col{flex:1;height:100%;display:flex;align-items:flex-end;min-width:0}',
    '.vn-colbar{width:100%;display:flex;flex-direction:column;min-height:2px;border-radius:2px 2px 0 0;overflow:hidden;background:var(--vn-inset)}',
    '.vn-colbar span{display:block;min-height:0}',
    '.vn-colbar .vn-rx{background:var(--vn-rx)}.vn-colbar .vn-tx{background:var(--vn-tx)}',
    '.vn-axis{display:flex;justify-content:space-between;margin-top:4px;font-size:.68rem;color:var(--vn-muted)}',
    '.vn-footer{display:flex;justify-content:space-between;align-items:center;gap:8px 16px;flex-wrap:wrap;',
    'margin-top:12px;padding:8px 4px 0;border-top:1px solid var(--vn-border);font-size:.78rem;color:var(--vn-muted)}',
    '.vn-footer strong{color:var(--vn-text)}'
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
function projectMonth(months) {
    var cur = last(months);
    var now = new Date();

    if (!cur || !cur.date)
        return null;

    if (parseInt(cur.date.year, 10) !== now.getFullYear() ||
        parseInt(cur.date.month, 10) !== now.getMonth() + 1)
        return null;

    var t = traffic(cur);
    var elapsed = (now.getDate() - 1) + (now.getHours() * 60 + now.getMinutes()) / 1440;

    if (elapsed < 0.25)
        return null;

    var daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return (t.rx + t.tx) / elapsed * daysInMonth;
}

function insightBox(label, value, sub) {
    return E('div', { 'class': 'vn-box' }, [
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

function renderInsights(tr) {
    var days = Array.isArray(tr.day) ? tr.day : [];
    var months = Array.isArray(tr.month) ? tr.month : [];
    var total = traffic(tr.total);

    /* 1. média diária (sem o dia corrente, que é parcial) + projeção do mês */
    var full = days.length > 1 ? days.slice(0, -1) : days;
    var sum = 0;
    full.forEach(function (d) { var t = traffic(d); sum += t.rx + t.tx; });
    var avg = full.length ? sum / full.length : 0;
    var proj = projectMonth(months);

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

    if (prevTotal) {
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

    var peakBox = insightBox(_('Pico (5 min)'),
        five.length ? '↓ ' + fmtRate(peakRx) + ' · ↑ ' + fmtRate(peakTx) : '—',
        top ? _('Maior dia: ') + fmtSize(topT.rx + topT.tx) + ' (' + fmtDate(top.date) + ')' : '');

    return E('div', {}, [
        E('div', { 'class': 'vn-insights' }, [avgBox, ratioBox, monthBox, peakBox]),
        renderHourChart(tr.hour)
    ]);
}

function renderDistribution(tr) {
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
        renderInsights(tr)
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

function renderInterface(iface, visible) {
    var tr = iface.traffic || {};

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
                renderDistribution(tr)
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

    fetchDb: function () {
        var fallback = '/var/lib/vnstat/vnstat.db';

        function statDb(path) {
            return fs.stat(path).then(function (st) {
                return { path: path, size: num(st && st.size) };
            });
        }

        return fs.exec_direct('/usr/bin/vnstat', ['--showconfig']).then(function (out) {
            var m = /^\s*DatabaseDir\s+"?([^"\r\n]+?)"?\s*$/m.exec(out || '');
            var dir = m ? m[1] : '/var/lib/vnstat';
            return statDb(dir.replace(/\/+$/, '') + '/vnstat.db');
        }).catch(function () {
            return statDb(fallback);
        }).catch(function () {
            return null;
        });
    },

    fetchData: function () {
        var self = this;

        return fs.exec_direct('/usr/bin/vnstat', ['--json'], 'json').then(function (data) {
            return self.fetchDb().then(function (db) {
                return { data: data, db: db };
            });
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
                if (!r.error)
                    self.draw(root, r);
            });
        }, 60);

        return root;
    },

    refresh: function (root) {
        var self = this;

        return this.fetchData().then(function (r) {
            if (r.error)
                ui.addNotification(null, E('p', {}, _('Erro ao executar vnStat: ') + r.error));
            else
                self.draw(root, r);
        });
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

        root.appendChild(E('div', { 'class': 'vn-panel vn-header' }, [
            E('div', {}, [
                E('h2', {}, _('Network Traffic')),
                E('div', { 'class': 'vn-sub' }, _('vnStat · Atualizado às ') + updated)
            ]),
            E('button', {
                'class': 'btn cbi-button cbi-button-action',
                'click': function () { self.refresh(root); }
            }, '↻ ' + _('Atualizar'))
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

        var tabs = E('ul', { 'class': 'vn-tabs', 'role': 'tablist' });
        var panels = E('div', {});

        interfaces.forEach(function (iface, i) {
            var link = E('a', { 'href': '#', 'role': 'tab' }, iface.name);
            var item = E('li', { 'class': i === self.activeTab ? 'active' : '' }, link);
            var panel = renderInterface(iface, i === self.activeTab);

            link.addEventListener('click', function (ev) {
                ev.preventDefault();
                self.activeTab = i;

                Array.prototype.forEach.call(tabs.children, function (li, idx) {
                    li.classList.toggle('active', idx === i);
                });

                Array.prototype.forEach.call(panels.children, function (p, idx) {
                    p.style.display = idx === i ? '' : 'none';
                });
            });

            tabs.appendChild(item);
            panels.appendChild(panel);
        });

        root.appendChild(tabs);
        root.appendChild(panels);

        root.appendChild(E('div', { 'class': 'vn-footer' }, [
            E('span', {}, [
                _('Banco de dados vnStat: '),
                result.db ? E('strong', {}, fmtSize(result.db.size)) : E('strong', {}, _('indisponível'))
            ]),
            E('span', {}, result.db ? result.db.path : _('sem permissão de leitura no arquivo (ver ACL)'))
        ]));
    },

    handleSaveApply: null,
    handleSave: null,
    handleReset: null
});
