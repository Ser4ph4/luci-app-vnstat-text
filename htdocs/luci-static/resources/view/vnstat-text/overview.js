'use strict';
'require view';
'require fs';
'require ui';
'require poll';

var COLORS = {
    rx: '#50fa7b',
    tx: '#8be9fd',
    purple: '#bd93f9',
    orange: '#ffb86c',
    pink: '#ff79c6',
    muted: 'var(--color-text-secondary, #8b949e)'
};

function toNumber(value) {
    var n = Number(value);
    return isFinite(n) && n >= 0 ? n : 0;
}

function formatSize(bytes) {
    bytes = toNumber(bytes);
    if (!bytes) return '0 B';

    var units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'];
    var i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    var val = bytes / Math.pow(1024, i);
    return val.toFixed(i === 0 ? 0 : (val < 10 ? 2 : 1)) + ' ' + units[i];
}

function formatDate(date) {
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

function getTraffic(entry) {
    entry = entry || {};
    return {
        rx: toNumber(entry.rx),
        tx: toNumber(entry.tx)
    };
}

function panelStyle(extra) {
    return [
        'background:linear-gradient(145deg,rgba(40,42,54,.94),rgba(30,32,42,.97))',
        'border:1px solid rgba(189,147,249,.16)',
        'border-radius:14px',
        'padding:16px 18px',
        'min-width:0',
        'box-shadow:0 6px 20px rgba(0,0,0,.15)',
        extra || ''
    ].join(';');
}

function sectionTitle(title, subtitle) {
    return E('div', { 'style': 'margin:0 0 14px' }, [
        E('h3', {
            'style': 'margin:0 0 3px;font-size:0.95rem;font-weight:700;color:var(--color-text)'
        }, title),
        subtitle ? E('div', {
            'style': 'font-size:0.75rem;color:' + COLORS.muted
        }, subtitle) : null
    ]);
}

function progressBar(rx, tx, height) {
    height = height || 8;
    var total = rx + tx;
    var rxPct = total ? (rx / total * 100) : 0;
    var txPct = total ? (tx / total * 100) : 0;

    return E('div', {
        'style': 'display:flex;height:' + height + 'px;overflow:hidden;border-radius:20px;background:rgba(255,255,255,.07);margin-top:10px',
        'title': _('Download') + ': ' + formatSize(rx) + '  |  ' + _('Upload') + ': ' + formatSize(tx)
    }, [
        E('div', { 'style': 'width:' + rxPct.toFixed(2) + '%;background:' + COLORS.rx + ';transition:width .3s ease' }),
        E('div', { 'style': 'width:' + txPct.toFixed(2) + '%;background:' + COLORS.tx + ';transition:width .3s ease' })
    ]);
}

function renderStatCard(title, rx, tx, accent, icon) {
    rx = toNumber(rx);
    tx = toNumber(tx);
    var total = rx + tx;
    var rxPct = total ? (rx / total * 100) : 0;
    var txPct = total ? (tx / total * 100) : 0;

    return E('section', {
        'style': panelStyle('position:relative;overflow:hidden;flex:1 1 200px')
    }, [
        E('div', {
            'style': 'position:absolute;top:0;left:0;width:3px;height:100%;background:' + accent
        }),
        E('div', {
            'style': 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px'
        }, [
            E('span', {
                'style': 'font-size:0.7rem;font-weight:800;letter-spacing:0.07em;text-transform:uppercase;color:' + COLORS.muted
            }, title),
            E('span', {
                'style': 'font-size:1.05rem;color:' + accent + ';opacity:0.9'
            }, icon)
        ]),
        E('div', {
            'style': 'font-size:clamp(1.25rem,2vw,1.7rem);font-weight:800;letter-spacing:-0.03em;line-height:1.15;color:var(--color-text)'
        }, formatSize(total)),
        E('div', {
            'style': 'display:flex;justify-content:space-between;gap:8px;margin-top:12px;font-size:0.78rem;flex-wrap:wrap'
        }, [
            E('span', { 'style': 'color:' + COLORS.rx }, '↓ ' + formatSize(rx)),
            E('span', { 'style': 'color:' + COLORS.tx }, '↑ ' + formatSize(tx))
        ]),
        E('div', {
            'style': 'display:flex;justify-content:space-between;gap:8px;margin-top:3px;font-size:0.68rem;color:' + COLORS.muted
        }, [
            E('span', {}, _('Baixar') + ' · ' + rxPct.toFixed(1) + '%'),
            E('span', {}, _('Upload') + ' · ' + txPct.toFixed(1) + '%')
        ]),
        progressBar(rx, tx)
    ]);
}

function renderDistribution(rx, tx) {
    var total = rx + tx;
    var rxPct = total ? (rx / total * 100) : 0;
    var txPct = total ? (tx / total * 100) : 0;

    if (!total)
        return E('p', { 'style': 'color:' + COLORS.muted + ';margin:0' },
            _('Sem tráfego acumulado para exibir.'));

    return E('div', {}, [
        E('div', {
            'style': 'width:min(170px,65%);aspect-ratio:1;margin:6px auto 16px;border-radius:50%;' +
                'background:conic-gradient(' + COLORS.rx + ' 0 ' + rxPct.toFixed(2) + '%, ' +
                COLORS.tx + ' ' + rxPct.toFixed(2) + '% 100%);' +
                'display:grid;place-items:center;' +
                'box-shadow:0 0 0 5px rgba(255,255,255,.03)'
        }, [
            E('div', {
                'style': 'width:70%;height:70%;border-radius:50%;background:#282a36;' +
                    'display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center'
            }, [
                E('strong', { 'style': 'font-size:1.05rem;color:#f8f8f2;line-height:1.15' }, formatSize(total)),
                E('span', { 'style': 'font-size:0.65rem;color:#aab0c0;margin-top:2px' }, _('Total'))
            ])
        ]),
        E('div', { 'style': 'display:grid;grid-template-columns:1fr 1fr;gap:10px' }, [
            E('div', {
                'style': 'padding:10px;border-radius:10px;background:rgba(80,250,123,.07);border:1px solid rgba(80,250,123,.12)'
            }, [
                E('div', { 'style': 'font-size:0.66rem;font-weight:700;color:' + COLORS.rx }, _('DOWNLOAD')),
                E('strong', { 'style': 'display:block;margin-top:3px;font-size:0.92rem' }, formatSize(rx)),
                E('span', { 'style': 'font-size:0.7rem;color:' + COLORS.muted }, rxPct.toFixed(1) + '%')
            ]),
            E('div', {
                'style': 'padding:10px;border-radius:10px;background:rgba(139,233,253,.07);border:1px solid rgba(139,233,253,.12)'
            }, [
                E('div', { 'style': 'font-size:0.66rem;font-weight:700;color:' + COLORS.tx }, _('UPLOAD')),
                E('strong', { 'style': 'display:block;margin-top:3px;font-size:0.92rem' }, formatSize(tx)),
                E('span', { 'style': 'font-size:0.7rem;color:' + COLORS.muted }, txPct.toFixed(1) + '%')
            ])
        ])
    ]);
}

function renderRecentDays(days) {
    var entries = Array.isArray(days) ? days.slice(-7).reverse() : [];

    if (!entries.length)
        return E('p', { 'style': 'color:' + COLORS.muted + ';margin:0' },
            _('Sem histórico diário disponível.'));

    var maxTotal = 0;
    entries.forEach(function (entry) {
        var t = getTraffic(entry);
        maxTotal = Math.max(maxTotal, t.rx + t.tx);
    });

    var list = E('div', { 'style': 'display:flex;flex-direction:column;gap:11px' });

    entries.forEach(function (entry) {
        var t = getTraffic(entry);
        var total = t.rx + t.tx;
        var rxWidth = maxTotal ? (t.rx / maxTotal * 100) : 0;
        var txWidth = maxTotal ? (t.tx / maxTotal * 100) : 0;

        list.appendChild(E('div', {}, [
            E('div', {
                'style': 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;font-size:0.8rem'
            }, [
                E('span', { 'style': 'color:' + COLORS.muted }, formatDate(entry.date)),
                E('strong', {}, formatSize(total))
            ]),
            E('div', {
                'style': 'height:8px;display:flex;border-radius:20px;overflow:hidden;background:rgba(255,255,255,.07)'
            }, [
                E('div', { 'style': 'width:' + rxWidth.toFixed(2) + '%;background:' + COLORS.rx }),
                E('div', { 'style': 'width:' + txWidth.toFixed(2) + '%;background:' + COLORS.tx })
            ]),
            E('div', {
                'style': 'display:flex;justify-content:space-between;margin-top:3px;font-size:0.68rem'
            }, [
                E('span', { 'style': 'color:' + COLORS.rx }, '↓ ' + formatSize(t.rx)),
                E('span', { 'style': 'color:' + COLORS.tx }, '↑ ' + formatSize(t.tx))
            ])
        ]));
    });

    return list;
}

function renderTopList(topData) {
    var entries = Array.isArray(topData) ? topData.slice(0, 5) : [];

    if (!entries.length)
        return E('p', { 'style': 'color:' + COLORS.muted + ';margin:0' },
            _('Ainda não há dias registrados no ranking.'));

    var maxTotal = 0;
    entries.forEach(function (e) {
        var t = getTraffic(e);
        maxTotal = Math.max(maxTotal, t.rx + t.tx);
    });

    var list = E('div', { 'style': 'display:flex;flex-direction:column;gap:8px' });

    entries.forEach(function (entry, index) {
        var traffic = getTraffic(entry);
        var total = traffic.rx + traffic.tx;
        var pct = maxTotal ? (total / maxTotal * 100) : 0;
        var rankColor = index === 0 ? COLORS.orange : (index === 1 ? COLORS.purple : COLORS.pink);

        list.appendChild(E('div', {
            'style': 'padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.05)'
        }, [
            // Linha principal
            E('div', {
                'style': 'display:flex;align-items:center;gap:10px'
            }, [
                // Badge do ranking
                E('div', {
                    'style': 'width:26px;height:26px;display:flex;align-items:center;justify-content:center;' +
                        'border-radius:7px;background:rgba(189,147,249,.13);color:' + rankColor +
                        ';font-size:0.75rem;font-weight:700;flex-shrink:0'
                }, '#' + (index + 1)),

                // Data + RX/TX
                E('div', { 'style': 'flex:1;min-width:0' }, [
                    E('div', {
                        'style': 'font-size:0.82rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'
                    }, formatDate(entry.date)),
                    E('div', {
                        'style': 'font-size:0.68rem;color:' + COLORS.muted + ';margin-top:1px;white-space:nowrap'
                    }, '↓ ' + formatSize(traffic.rx) + '  ·  ↑ ' + formatSize(traffic.tx))
                ]),

                // Total
                E('div', {
                    'style': 'font-size:0.84rem;font-weight:700;white-space:nowrap;flex-shrink:0'
                }, formatSize(total))
            ]),

            // Barra proporcional
            E('div', {
                'style': 'height:3px;border-radius:3px;background:rgba(255,255,255,.07);overflow:hidden;margin-top:8px'
            }, [
                E('div', {
                    'style': 'height:100%;width:' + pct.toFixed(1) + '%;' +
                        'background:linear-gradient(90deg,' + COLORS.rx + ',' + COLORS.tx + ')'
                })
            ])
        ]));
    });

    return list;
}

function renderInterface(iface, index) {
    var traffic = iface.traffic || {};
    var hours = Array.isArray(traffic.hour) ? traffic.hour : [];
    var days = Array.isArray(traffic.day) ? traffic.day : [];
    var months = Array.isArray(traffic.month) ? traffic.month : [];

    var currentHour = getTraffic(hours.length ? hours[hours.length - 1] : null);
    var currentDay = getTraffic(days.length ? days[days.length - 1] : null);
    var currentMonth = getTraffic(months.length ? months[months.length - 1] : null);
    var accumulated = getTraffic(traffic.total);

    return E('div', {
        'class': 'vnstat-iface',
        'id': 'vnstat-iface-' + index,
        'style': index === 0 ? 'display:block' : 'display:none'
    }, [
        E('div', {
            'style': 'display:flex;gap:12px;flex-wrap:wrap;margin:14px 0 18px'
        }, [
            renderStatCard(_('Esta hora'), currentHour.rx, currentHour.tx, COLORS.orange, '◷'),
            renderStatCard(_('Hoje'), currentDay.rx, currentDay.tx, COLORS.rx, '◉'),
            renderStatCard(_('Este mês'), currentMonth.rx, currentMonth.tx, COLORS.purple, '▦'),
            renderStatCard(_('Total acumulado'), accumulated.rx, accumulated.tx, COLORS.tx, '↗')
        ]),
        E('div', {
            'style': 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px'
        }, [
            E('section', { 'style': panelStyle() }, [
                sectionTitle(_('Distribuição acumulada'), _('Proporção entre download e upload')),
                renderDistribution(accumulated.rx, accumulated.tx)
            ]),
            E('section', { 'style': panelStyle() }, [
                sectionTitle(_('Últimos 7 dias'), _('Consumo diário · RX + TX')),
                renderRecentDays(days)
            ]),
            E('section', { 'style': panelStyle() }, [
                sectionTitle(_('Dias de maior tráfego'), _('Top 5 do histórico')),
                renderTopList(traffic.top)
            ])
        ])
    ]);
}

return view.extend({
    load: function () {
        return fs.exec_direct('/usr/bin/vnstat', ['--json']).catch(function (err) {
            ui.addNotification(null, E('p', {}, _('Erro ao executar vnStat: ') + (err.message || err)));
            return null;
        });
    },

    render: function (data) {
        var self = this;

        if (!data) {
            return E('div', { 'class': 'alert-message error' },
                _('Não foi possível obter os dados do vnStat. Verifique se o pacote está instalado e se o serviço está ativo.'));
        }

        var vnstatData;
        try {
            vnstatData = typeof data === 'string' ? JSON.parse(data) : data;
        } catch (e) {
            return E('div', { 'class': 'alert-message error' },
                _('A resposta do vnStat não contém um JSON válido.') + ' ' + (e.message || ''));
        }

        var interfaces = (Array.isArray(vnstatData.interfaces) ? vnstatData.interfaces : [])
            .filter(function (iface) {
                return iface && isHostInterface(iface.name);
            });

        var globalRx = 0, globalTx = 0;
        interfaces.forEach(function (iface) {
            var t = getTraffic(iface.traffic && iface.traffic.total);
            globalRx += t.rx;
            globalTx += t.tx;
        });

        var now = new Date();
        var updateStr = ('0' + now.getHours()).slice(-2) + ':' +
            ('0' + now.getMinutes()).slice(-2) + ':' +
            ('0' + now.getSeconds()).slice(-2);

        var container = E('div', { 'class': 'cbi-map' }, [
            E('style', {}, [
                '.vnstat-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 4px;padding:0;list-style:none}',
                '.vnstat-tabs li{margin:0;padding:0;list-style:none}',
                '.vnstat-tabs a{display:block;padding:8px 13px;border-radius:8px;text-decoration:none;',
                'background:rgba(127,127,127,.1);border:1px solid rgba(255,255,255,.08);font-weight:600;font-size:0.85rem}',
                '.vnstat-tabs li.active a{background:rgba(189,147,249,.18);border-color:#bd93f9;color:var(--color-text)}',
                '.vnstat-header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;',
                'padding:14px 16px;margin-bottom:12px;border-radius:12px;',
                'background:linear-gradient(115deg,rgba(68,71,90,.95),rgba(40,42,54,.97));',
                'border:1px solid rgba(189,147,249,.2)}'
            ].join(''))
        ]);

        // Header simples
        container.appendChild(E('div', { 'class': 'vnstat-header' }, [
            E('div', {}, [
                E('h2', {
                    'style': 'margin:0 0 2px;font-size:1.2rem;font-weight:800'
                }, _('Network Traffic')),
                E('div', {
                    'style': 'font-size:0.78rem;color:' + COLORS.muted
                }, _('vnStat · Atualizado às ') + updateStr)
            ]),
            E('button', {
                'class': 'btn cbi-button cbi-button-action',
                'style': 'border-radius:8px;font-weight:600',
                'click': function () { window.location.reload(); }
            }, '↻ ' + _('Atualizar'))
        ]));

        if (!interfaces.length) {
            container.appendChild(E('div', { 'class': 'alert-message warning' },
                _('Nenhuma interface elegível encontrada.')));
            return container;
        }

        // Total geral (só se tiver mais de 1 interface)
        if (interfaces.length > 1) {
            container.appendChild(E('div', {
                'style': panelStyle('margin-bottom:12px')
            }, [
                E('div', {
                    'style': 'display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap'
                }, [
                    E('div', {}, [
                        E('div', {
                            'style': 'font-size:0.7rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:' + COLORS.muted
                        }, _('Total de todas as interfaces')),
                        E('div', {
                            'style': 'font-size:1.4rem;font-weight:800;margin-top:3px'
                        }, formatSize(globalRx + globalTx))
                    ]),
                    E('div', {
                        'style': 'display:flex;gap:14px;font-size:0.84rem'
                    }, [
                        E('span', { 'style': 'color:' + COLORS.rx }, '↓ ' + formatSize(globalRx)),
                        E('span', { 'style': 'color:' + COLORS.tx }, '↑ ' + formatSize(globalTx))
                    ])
                ]),
                progressBar(globalRx, globalTx, 7)
            ]));
        }

        // Tabs das interfaces
        var tabMenu = E('ul', { 'class': 'vnstat-tabs', 'role': 'tablist' });
        var tabContents = E('div', {});

        interfaces.forEach(function (iface, index) {
            var tabId = 'vnstat-iface-' + index;

            var tabLink = E('a', {
                'href': '#' + tabId,
                'role': 'tab'
            }, iface.name);

            var tabItem = E('li', {
                'class': index === 0 ? 'active' : ''
            }, tabLink);

            tabLink.addEventListener('click', function (ev) {
                ev.preventDefault();

                Array.prototype.forEach.call(tabMenu.querySelectorAll('li'), function (item) {
                    item.classList.remove('active');
                });

                Array.prototype.forEach.call(tabContents.querySelectorAll('.vnstat-iface'), function (panel) {
                    panel.style.display = 'none';
                });

                tabItem.classList.add('active');
                var target = document.getElementById(tabId);
                if (target) target.style.display = 'block';
            });

            tabMenu.appendChild(tabItem);
            tabContents.appendChild(renderInterface(iface, index));
        });

        container.appendChild(tabMenu);
        container.appendChild(tabContents);

        // Auto-refresh leve (só atualiza o horário por enquanto, evita reload agressivo)
        poll.add(function () {
            return self.load().then(function () {
                // Mantém só o horário atualizado para não ficar piscando a página
            });
        }, 60);

        return container;
    },

    handleSaveApply: null,
    handleSave: null,
    handleReset: null
});