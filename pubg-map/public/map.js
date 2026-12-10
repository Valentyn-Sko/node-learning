const select = document.getElementById('map-select');

const leafletMap = L.map('map', {
    crs: L.CRS.Simple,
    minZoom: -4,
    maxZoom: 2
});
let overlay = null;
let currentMap = null;

function showMap(m) {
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
    const { items, total } = await res.json();

    spawnLayer.clearLayers();

    for (const s of items) {
        const popup = document.createElement('div');
        popup.textContent = `${s.type} (x: ${s.x}, y: ${s.y}) ${s.note}`;

        L.circleMarker(toLatLng(s, m.sizeMeters), {
            radius: 6,
            color: TYPE_COLORS[s.type],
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

    showMap(maps[0]);

  leafletMap.on('click', (e) => {
    console.log(fromLatLng(e.latlng, currentMap.sizeMeters));
});
}

const TYPE_COLORS = {
  vehicle: '#e74c3c',
  boat: '#3498db',
  glider: '#f1c40f',
  'secret-room': '#9b59b6',
};

const spawnLayer = L.layerGroup().addTo(leafletMap);

init();