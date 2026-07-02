(() => {
  'use strict';

  const fileInput = document.getElementById('fileInput');
  const cameraInput = document.getElementById('cameraInput');
  const dropZone = document.getElementById('dropZone');

  const statusSection = document.getElementById('statusSection');

  const fileInfoSection = document.getElementById('fileInfoSection');
  const imagePreview = document.getElementById('imagePreview');
  const genericIcon = document.getElementById('genericIcon');
  const fileNameEl = document.getElementById('fileName');
  const fileSubtitleEl = document.getElementById('fileSubtitle');

  const mapSection = document.getElementById('mapSection');
  const mapFrame = document.getElementById('mapFrame');
  const coordsText = document.getElementById('coordsText');
  const openMapsLink = document.getElementById('openMapsLink');

  const noLocationSection = document.getElementById('noLocationSection');

  const metadataSection = document.getElementById('metadataSection');
  const metadataGrid = document.getElementById('metadataGrid');
  const toggleRawBtn = document.getElementById('toggleRawBtn');
  const rawMetadata = document.getElementById('rawMetadata');

  let currentObjectUrl = null;

  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
  });
  cameraInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
  });

  ['dragenter', 'dragover'].forEach((evt) =>
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.add('drag-over');
    })
  );
  ['dragleave', 'drop'].forEach((evt) =>
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
    })
  );
  dropZone.addEventListener('drop', (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  toggleRawBtn.addEventListener('click', () => {
    const showing = !rawMetadata.classList.contains('hidden');
    rawMetadata.classList.toggle('hidden', showing);
    toggleRawBtn.textContent = showing ? 'Show all raw tags' : 'Hide raw tags';
  });

  async function handleFile(file) {
    resetView();
    setStatus(`Reading ${file.name}…`);

    renderFileHeader(file);

    let tags = null;
    let gpsError = false;

    if (typeof exifr !== 'undefined') {
      try {
        tags = await exifr.parse(file, {
          tiff: true,
          exif: true,
          gps: true,
          iptc: true,
          xmp: true,
          translateValues: true,
          reviveValues: true,
          mergeOutput: true,
        });
      } catch (err) {
        gpsError = true;
        console.warn('exifr parse failed:', err);
      }
    }

    renderMetadata(file, tags);
    renderLocation(tags);

    if (!tags && gpsError) {
      setStatus('No embedded metadata could be read from this file type.');
    } else {
      clearStatus();
    }
  }

  function resetView() {
    if (currentObjectUrl) {
      URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = null;
    }
    fileInfoSection.classList.add('hidden');
    mapSection.classList.add('hidden');
    noLocationSection.classList.add('hidden');
    metadataSection.classList.add('hidden');
    rawMetadata.classList.add('hidden');
    toggleRawBtn.textContent = 'Show all raw tags';
    metadataGrid.innerHTML = '';
    clearStatus();
  }

  function setStatus(msg, isError) {
    statusSection.textContent = msg;
    statusSection.classList.remove('hidden');
    statusSection.classList.toggle('error', !!isError);
  }
  function clearStatus() {
    statusSection.textContent = '';
    statusSection.classList.add('hidden');
    statusSection.classList.remove('error');
  }

  function renderFileHeader(file) {
    fileInfoSection.classList.remove('hidden');
    fileNameEl.textContent = file.name || 'Untitled file';

    const isImage = file.type.startsWith('image/') || /\.(heic|heif)$/i.test(file.name);

    if (isImage) {
      currentObjectUrl = URL.createObjectURL(file);
      imagePreview.src = currentObjectUrl;
      imagePreview.classList.remove('hidden');
      genericIcon.classList.add('hidden');
      imagePreview.onerror = () => {
        imagePreview.classList.add('hidden');
        genericIcon.textContent = '🖼️';
        genericIcon.classList.remove('hidden');
      };
    } else {
      imagePreview.classList.add('hidden');
      genericIcon.textContent = iconForType(file.type, file.name);
      genericIcon.classList.remove('hidden');
    }

    fileSubtitleEl.textContent = `${formatBytes(file.size)} · ${file.type || 'unknown type'}`;
  }

  function iconForType(type, name) {
    if (/pdf$/i.test(type) || /\.pdf$/i.test(name)) return '📕';
    if (type.startsWith('video/')) return '🎬';
    if (type.startsWith('audio/')) return '🎵';
    if (type.startsWith('text/')) return '📝';
    return '📄';
  }

  function renderLocation(tags) {
    const lat = tags && typeof tags.latitude === 'number' ? tags.latitude : null;
    const lon = tags && typeof tags.longitude === 'number' ? tags.longitude : null;

    if (lat === null || lon === null || Number.isNaN(lat) || Number.isNaN(lon)) {
      noLocationSection.classList.remove('hidden');
      mapSection.classList.add('hidden');
      return;
    }

    mapSection.classList.remove('hidden');
    noLocationSection.classList.add('hidden');

    const coordStr = `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    const dmsStr = `${toDMS(lat, true)}  ${toDMS(lon, false)}`;
    const altText = typeof tags.GPSAltitude === 'number' ? ` · ${Math.round(tags.GPSAltitude)} m` : '';
    coordsText.textContent = `${coordStr}${altText}\n${dmsStr}`;
    coordsText.style.whiteSpace = 'pre-line';

    mapFrame.src = `https://www.google.com/maps?q=${lat},${lon}&z=15&output=embed`;
    openMapsLink.href = `https://www.google.com/maps?q=${lat},${lon}`;
  }

  function toDMS(deg, isLat) {
    const dir = isLat ? (deg >= 0 ? 'N' : 'S') : (deg >= 0 ? 'E' : 'W');
    const abs = Math.abs(deg);
    const d = Math.floor(abs);
    const minFloat = (abs - d) * 60;
    const m = Math.floor(minFloat);
    const s = ((minFloat - m) * 60).toFixed(1);
    return `${d}°${m}'${s}" ${dir}`;
  }

  function renderMetadata(file, tags) {
    const rows = [];

    rows.push(['File name', file.name || '—']);
    rows.push(['File size', formatBytes(file.size)]);
    rows.push(['File type', file.type || '—']);
    if (file.lastModified) rows.push(['Modified', formatDate(new Date(file.lastModified))]);

    if (tags) {
      const t = tags;
      const width = t.ExifImageWidth || t.PixelXDimension || t.ImageWidth;
      const height = t.ExifImageHeight || t.PixelYDimension || t.ImageHeight;
      if (width && height) rows.push(['Dimensions', `${width} × ${height} px`]);

      if (t.Make || t.Model) rows.push(['Camera', [t.Make, t.Model].filter(Boolean).join(' ')]);
      if (t.LensModel) rows.push(['Lens', t.LensModel]);
      if (t.DateTimeOriginal) rows.push(['Date taken', formatDate(t.DateTimeOriginal)]);
      else if (t.CreateDate) rows.push(['Date created', formatDate(t.CreateDate)]);
      if (t.ExposureTime) rows.push(['Shutter speed', formatShutter(t.ExposureTime)]);
      if (t.FNumber) rows.push(['Aperture', `ƒ/${t.FNumber}`]);
      if (t.ISO) rows.push(['ISO', String(t.ISO)]);
      if (t.FocalLength) rows.push(['Focal length', `${round1(t.FocalLength)} mm`]);
      if (t.FocalLengthIn35mmFormat) rows.push(['Focal length (35mm eq.)', `${t.FocalLengthIn35mmFormat} mm`]);
      if (t.Flash) rows.push(['Flash', String(t.Flash)]);
      if (t.WhiteBalance !== undefined) rows.push(['White balance', String(t.WhiteBalance)]);
      if (t.Orientation) rows.push(['Orientation', String(t.Orientation)]);
      if (t.Software) rows.push(['Software', t.Software]);
      if (t.GPSAltitude !== undefined) rows.push(['Altitude', `${Math.round(t.GPSAltitude)} m`]);
    }

    metadataGrid.innerHTML = rows
      .map(
        ([label, value]) =>
          `<div class="metadata-row"><span class="metadata-label">${escapeHtml(label)}</span><span class="metadata-value">${escapeHtml(value)}</span></div>`
      )
      .join('');

    metadataSection.classList.remove('hidden');

    if (tags && Object.keys(tags).length) {
      toggleRawBtn.classList.remove('hidden');
      rawMetadata.textContent = JSON.stringify(tags, jsonReplacer, 2);
    } else {
      toggleRawBtn.classList.add('hidden');
    }
  }

  function jsonReplacer(key, value) {
    if (value instanceof Uint8Array || value instanceof ArrayBuffer) return '[binary data]';
    return value;
  }

  function formatShutter(exposureTime) {
    if (exposureTime >= 1) return `${round1(exposureTime)} s`;
    return `1/${Math.round(1 / exposureTime)} s`;
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function formatBytes(bytes) {
    if (!bytes && bytes !== 0) return '—';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let n = bytes;
    while (n >= 1024 && i < units.length - 1) {
      n /= 1024;
      i++;
    }
    return `${n.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
  }

  function formatDate(date) {
    try {
      return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date);
    } catch (e) {
      return String(date);
    }
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
})();
