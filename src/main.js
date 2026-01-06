// IMPORT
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
//  LAYER POLYGON RIAU
// =========================

const riau = new VectorLayer({
  source: new VectorSource({
    format: new GeoJSON(),
    url: 'data/Kelurahan_Pekanbaru.geojson'
  }),
  style: new Style({
    stroke: new Stroke({
      color: '#333',
      width: 1
    }),
    fill: new Fill({
      color: 'rgba(255, 51, 51, 0.4)'
    })
  })
});

// =========================
//   LAYER TITIK BANJIR
// =========================

const banjir = new VectorLayer({
  source: new VectorSource({
    format: new GeoJSON(),
    url: 'data/banjir.json'
  }),
  style: new Style({
    image: new Icon({
      src: 'icon/flood.png',
      anchor: [0.5, 1],
      anchorXUnits: 'fraction',
      anchorYUnits: 'fraction',
      scale: 1
    })
  })
});

// =========================
//   LAYER TITIK SAMPAH
// =========================

const sampahStyle = function(feature) {
  const jenis = feature.get('Jenis_Sampah');
  const organikChecked = document.getElementById('organik')?.checked ?? true;
  const plastikChecked = document.getElementById('plastik')?.checked ?? true;
  const campuranChecked = document.getElementById('campuran')?.checked ?? true;

  if ((jenis === 'organik' && organikChecked) ||
      (jenis === 'plastik' && plastikChecked) ||
      (jenis === 'campuran' && campuranChecked)) {
    return new Style({
      image: new Icon({
        src: 'icon/bin.png',
        anchor: [0.5, 1],
        anchorXUnits: 'fraction',
        anchorYUnits: 'fraction',
        scale: 0.08
      })
    });
  }
  return null;
};

const sampah = new VectorLayer({
  source: new VectorSource({
    format: new GeoJSON(),
    url: 'data/sampah.json'
  }),
  style: sampahStyle
});

// =========================
//   POPUP OVERLAY
// =========================

const overlay = new Overlay({
  element: document.getElementById('popup'),
  autoPan: {
    animation: {
      duration: 250,
    },
  },
});

// =========================
//        MAP
// =========================

const map = new Map({
  target: 'map',
  layers: [
    new TileLayer({
      source: new OSM()
    }),
    riau,
    sampah
  ],
  overlays: [overlay],
  view: new View({
    center: fromLonLat([101.438309, 0.510440]),
    zoom: 7
  })
});

// =========================
//      EVENT POPUP
// =========================

const popupContent = document.getElementById('popup-content');
const popupCloser = document.getElementById('popup-closer');

if (popupCloser) {
  popupCloser.onclick = function () {
    overlay.setPosition(undefined);
    popupCloser.blur();
    return false;
  };
}

map.on('singleclick', function (evt) {
  const feature = map.forEachFeatureAtPixel(evt.pixel, f => f);

  if (!feature) {
    overlay.setPosition(undefined);
    return;
  }

  const coordinate = evt.coordinate;

  popupContent.innerHTML = `
    <h3>${feature.get('Nama_Pemetaan') ?? feature.get('DESA') ?? 'Titik Sampah'}</h3>
  
    <p>Jenis Sampah: ${feature.get('Jenis_Sampah') ?? '-'}</p>
  `;

  overlay.setPosition(coordinate);
});

// =========================
//     HIGHLIGHT FOCUS
// =========================

const highlightLayer = new VectorLayer({
  source: new VectorSource(),
  style: new Style({
    stroke: new Stroke({
      color: 'rgba(255, 255, 255, 0.8)',
      width: 3
    })
  })
});

highlightLayer.setMap(map);

let highlighted = null;

map.on('pointermove', function (evt) {
  if (evt.dragging) {
    overlay.setPosition(undefined);
    return;
  }

  const feature = map.forEachFeatureAtPixel(evt.pixel, f => f);

  if (feature !== highlighted) {
    if (highlighted) {
      highlightLayer.getSource().removeFeature(highlighted);
    }
    if (feature) {
      highlightLayer.getSource().addFeature(feature);
    }
    highlighted = feature;
  }

  const info = document.getElementById('info');
  info.innerHTML = feature ? feature.get('DESA') ?? '&nbsp;' : '&nbsp;';
});

// =========================
//   KONTROL LAYER TOGGLE
// =========================

const polygonCheckbox = document.getElementById('polygon');
if (polygonCheckbox) {
  polygonCheckbox.addEventListener('change', function () {
    riau.setVisible(this.checked);
  });
}

const pointCheckbox = document.getElementById('point');
if (pointCheckbox) {
  pointCheckbox.addEventListener('change', function () {
    sampah.setVisible(this.checked);
    const legendSampah = document.getElementById('legend-sampah');
    if (legendSampah) {
      legendSampah.style.display = this.checked ? 'block' : 'none';
    }
  });
}

// Filter jenis sampah
const organikCheckbox = document.getElementById('organik');
const plastikCheckbox = document.getElementById('plastik');
const campuranCheckbox = document.getElementById('campuran');

if (organikCheckbox) {
  organikCheckbox.addEventListener('change', () => sampah.changed());
}
if (plastikCheckbox) {
  plastikCheckbox.addEventListener('change', () => sampah.changed());
}
if (campuranCheckbox) {
  campuranCheckbox.addEventListener('change', () => sampah.changed());
}

// =========================
//   HIDE LOADING SCREEN
// =========================

map.once('rendercomplete', function() {
  const loading = document.getElementById('loading-screen');
  if (loading) {
    loading.style.display = 'none';
  }
});

