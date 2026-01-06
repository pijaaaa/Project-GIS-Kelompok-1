// =========================
// IMPORT
// =========================
import './style.css';
import 'ol/ol.css';

import Map from 'ol/Map';
import View from 'ol/View';

import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';

import OSM from 'ol/source/OSM';
import VectorSource from 'ol/source/Vector';

import GeoJSON from 'ol/format/GeoJSON';
import { fromLonLat } from 'ol/proj';

import { Icon, Style, Stroke, Fill } from 'ol/style';
import Overlay from 'ol/Overlay';

// =========================
// LAYER POLYGON KELURAHAN
// =========================
const polygonLayer = new VectorLayer({
  source: new VectorSource({
    url: '/data/Kelurahan_Pekanbaru.geojson',
    format: new GeoJSON()
  }),
  style: new Style({
    stroke: new Stroke({
      color: '#15803d',
      width: 1.5
    }),
    fill: new Fill({
      color: 'rgba(22,163,74,0.25)'
    })
  })
});

// =========================
// STYLE TITIK SAMPAH (FILTER)
// =========================
const emptyStyle = new Style({});

const sampahStyle = (feature) => {
  const jenis = feature.get('Jenis_Sampah')?.toLowerCase();

  const organik = document.getElementById('organik')?.checked ?? true;
  const plastik = document.getElementById('plastik')?.checked ?? true;
  const campuran = document.getElementById('campuran')?.checked ?? true;

  const visible =
    (jenis === 'organik' && organik) ||
    (jenis === 'plastik' && plastik) ||
    (jenis === 'campuran' && campuran);

  if (!visible) return emptyStyle;

  return new Style({
    image: new Icon({
      src: '/icon/bin.png',
      anchor: [0.5, 1],
      scale: 0.08
    })
  });
};

// =========================
// LAYER TITIK SAMPAH
// =========================
const sampahLayer = new VectorLayer({
  source: new VectorSource({
    url: '/data/sampah.json',
    format: new GeoJSON()
  }),
  style: sampahStyle
});

// =========================
// POPUP
// =========================
const overlay = new Overlay({
  element: document.getElementById('popup'),
  autoPan: { animation: { duration: 250 } }
});

// =========================
// MAP INIT
// =========================
const map = new Map({
  target: 'map',
  layers: [
    new TileLayer({ source: new OSM() }),
    polygonLayer,
    sampahLayer
  ],
  overlays: [overlay],
  view: new View({
    center: fromLonLat([101.45, 0.51]),
    zoom: 12
  })
});

// =========================
// POPUP CLICK
// =========================
const popupContent = document.getElementById('popup-content');
const popupCloser = document.getElementById('popup-closer');

popupCloser.onclick = () => {
  overlay.setPosition(undefined);
  return false;
};

map.on('singleclick', (evt) => {
  const feature = map.forEachFeatureAtPixel(evt.pixel, f => f);
  if (!feature) return overlay.setPosition(undefined);

  if (feature.get('Jenis_Sampah')) {
    popupContent.innerHTML = `
      <strong>Jenis Sampah:</strong> ${feature.get('Jenis_Sampah')}<br>
      <strong>Lat:</strong> ${feature.get('Latitude_DD')}<br>
      <strong>Lon:</strong> ${feature.get('Longitude_DD')}
    `;
  } else {
    popupContent.innerHTML = `
      <strong>Kelurahan:</strong> ${feature.get('Kelurahan')}<br>
      <strong>Kecamatan:</strong> ${feature.get('Kecamatan')}<br>
      <strong>Luas:</strong> ${(feature.get('Luas') / 1_000_000).toFixed(2)} km²
    `;
  }

  overlay.setPosition(evt.coordinate);
});

// =========================
// HIGHLIGHT POLYGON (AMAN)
// =========================
const highlightLayer = new VectorLayer({
  source: new VectorSource(),
  style: new Style({
    stroke: new Stroke({
      color: '#ffffff',
      width: 3
    })
  })
});
highlightLayer.setMap(map);

let highlighted;

map.on('pointermove', (evt) => {
  if (evt.dragging) return;

  const feature = map.forEachFeatureAtPixel(evt.pixel, f => f);

  if (feature !== highlighted) {
    highlightLayer.getSource().clear();
    if (feature && feature.get('Kelurahan')) {
      highlightLayer.getSource().addFeature(feature.clone());
    }
    highlighted = feature;
  }

  const info = document.getElementById('info');
  if (feature?.get('Kelurahan')) {
    info.innerHTML = `
      <strong>${feature.get('Kelurahan')}</strong><br>
      ${feature.get('Kecamatan')}
    `;
  } else {
    info.innerHTML =
      'Arahkan kursor ke peta untuk melihat detail informasi lokasi dan data sampah';
  }
});

// =========================
// TOGGLE LAYER
// =========================
document.getElementById('polygon')
  ?.addEventListener('change', e => polygonLayer.setVisible(e.target.checked));

document.getElementById('point')
  ?.addEventListener('change', e => sampahLayer.setVisible(e.target.checked));

// =========================
// FILTER CHECKBOX
// =========================
['organik', 'plastik', 'campuran'].forEach(id => {
  document.getElementById(id)
    ?.addEventListener('change', () => sampahLayer.changed());
});

// =========================
// LOADING
// =========================
map.once('rendercomplete', () => {
  document.getElementById('loading-screen')?.classList.add('hidden');
});
