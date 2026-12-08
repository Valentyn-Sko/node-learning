const bounds = [
    [0, 0],
    [1000, 1000]
];

const map = L.map('map', {
    crs: L.CRS.Simple,
    minZoom: -2,
    maxZoom: 2
});

L.imageOverlay('/images/game-map.jpg', bounds).addTo(map);

map.fitBounds(bounds);