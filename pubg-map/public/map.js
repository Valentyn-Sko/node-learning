const select = document.getElementById('map-select');

const leafletMap = L.map('map', { crs: L.CRS.Simple, minZoom: -4, maxZoom: 2 });
let overlay = null;

function showMap(m) {
  const bounds = [[0, 0], [m.sizeMeters, m.sizeMeters]];
  if (overlay) overlay.remove();
  overlay = L.imageOverlay(m.image, bounds).addTo(leafletMap);
  leafletMap.fitBounds(bounds);
}

async function init() {
  const res = await fetch('/api/maps');
  const { maps } = await res.json();

  for (const m of maps) {
    select.add(new Option(m.name, m.id));
  }

  select.addEventListener('change', () => {
    const m = maps.find((x) => x.id === select.value);
    if (m) showMap(m);
  });

  showMap(maps[0]);
}

init();