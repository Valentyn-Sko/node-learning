const select = document.getElementById('map-select');

const noteInput = document.getElementById('spawn-note');
const typeSelect = document.getElementById('spawn-type');
const statusEl = document.getElementById('status');

const addMode = document.getElementById('add-mode');
const rulerMode = document.getElementById('ruler-mode');

const leafletMap = L.map('map', {
    crs: L.CRS.Simple,
    minZoom: -4,
    maxZoom: 2
});
let overlay = null;
let currentMap = null;
let rulerStart = null;

const TYPE_COLORS = {
    vehicle: '#e74c3c',
    boat: '#3498db',
    glider: '#f1c40f',
    'secret-room': '#9b59b6',
};

const spawnLayer = L.layerGroup().addTo(leafletMap);
const rulerLayer = L.layerGroup().addTo(leafletMap);

function showMap(m) {
    rulerLayer.clearLayers();
    rulerStart = null;
    const bounds = [
        [0, 0],
        [m.sizeMeters, m.sizeMeters]
    ];
    if (overlay) overlay.remove();
    overlay = L.imageOverlay(m.image, bounds).addTo(leafletMap);
    leafletMap.fitBounds(bounds);
    currentMap = m;

    loadSpawns(m).catch(console.error);
}

async function loadSpawns(m) {
    const res = await fetch(`/api/maps/${m.id}/spawns?limit=200`);
    if (!res.ok) {
        console.error('Не удалось загрузить спавны', res.status);
        return;
    }
    const {
        items,
        total
    } = await res.json();
    if (currentMap !== m) return;

    spawnLayer.clearLayers();

    for (const s of items) {
        const popup = document.createElement('div');
        popup.textContent = `${s.type} (x: ${s.x}, y: ${s.y}) ${s.note}`;

        const deleteButton = document.createElement('button');
        deleteButton.textContent = 'Удалить';
        deleteButton.addEventListener('click', async () => {
            if (!confirm('Удалить этот спавн?')) return;
            deleteSpawn(s, m);
        });

        popup.appendChild(document.createElement('br'));
        popup.appendChild(deleteButton);

        L.circleMarker(toLatLng(s, m.sizeMeters), {
                radius: 6,
                color: TYPE_COLORS[s.type],
                bubblingMouseEvents: false,
            })
            .bindPopup(popup)
            .addTo(spawnLayer);
    }

    if (total > items.length) {
        console.warn(`Показано ${items.length} из ${total}`);
    }
}

function toLatLng(spawn, sizeMeters) {
    return [sizeMeters - spawn.y, spawn.x]; // [lat, lng]
}

async function deleteSpawn(s, m) {
    ///api/maps/:mapId/spawns/:id
    const response = await fetch(`/api/maps/${m.id}/spawns/${s.id}`, {
        method: 'DELETE',
    });

    if (!response.ok) {
        alert('Не удалось удалить спавн');
        return;
    }

    await loadSpawns(m);
}

function fromLatLng(latlng, sizeMeters) {
    return {
        x: latlng.lng,
        y: sizeMeters - latlng.lat
    };
}

async function init() {
    const res = await fetch('/api/maps');
    const {
        maps
    } = await res.json();

    for (const m of maps) {
        select.add(new Option(m.name, m.id));
    }

    select.addEventListener('change', () => {
        const m = maps.find((x) => x.id === select.value);
        if (m) showMap(m);
    });

    addMode.addEventListener('change', () => {
        if (addMode.checked) {
            rulerMode.checked = false;
        }
    });

    rulerMode.addEventListener('change', () => {
        if (rulerMode.checked) {
            addMode.checked = false;
        }
    });

    showMap(maps[0]);

    leafletMap.on('click', async (e) => {
        if (addMode.checked) {
            const {
                x,
                y
            } = fromLatLng(e.latlng, currentMap.sizeMeters);
            const body = {
                type: typeSelect.value,
                x: Math.round(x),
                y: Math.round(y),
                note: noteInput.value,
            };

            try {
                const res = await fetch(`/api/maps/${currentMap.id}/spawns`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(body),
                });
                if (res.ok) {
                    noteInput.value = '';
                    statusEl.textContent = 'Добавлено';
                    loadSpawns(currentMap).catch(console.error);
                } else {
                    const {
                        error
                    } = await res.json();
                    statusEl.textContent = error;
                }
            } catch {
                statusEl.textContent = 'Сервер недоступен';
            }
        } else if (rulerMode.checked) {

            if (rulerStart === null) {
                rulerLayer.clearLayers();
                rulerStart = e.latlng;
                L.circleMarker(e.latlng, {
                        radius: 3,
                        color: '#18aa13',
                        bubblingMouseEvents: false
                    })
                    .addTo(rulerLayer);
            } else {

                L.circleMarker(e.latlng, {
                        radius: 3,
                        color: '#18aa13',
                        bubblingMouseEvents: false
                    })
                    .addTo(rulerLayer);

                const meters = Math.hypot(rulerStart.lng - e.latlng.lng, rulerStart.lat - e.latlng.lat);

                L.polyline([rulerStart, e.latlng]).bindTooltip(`${Math.round(meters)} м`, {
                    permanent: true
                }).addTo(rulerLayer);

                rulerStart = null;
            }



        }
    });
}


init();