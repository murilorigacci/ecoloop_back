document.addEventListener('DOMContentLoaded', () => {
  const mapElement = document.getElementById('map');
  if (!mapElement) return;

  // Coordenadas centrais de Valinhos - SP
  const centroInicial = [-22.9708, -46.9958];
  const map = L.map('map').setView(centroInicial, 13);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  // Lê os ecopontos injetados no atributo HTML sem causar erro de sintaxe no EJS
  let ecopontos = [];
  try {
    ecopontos = JSON.parse(mapElement.dataset.ecopontos || '[]');
  } catch (err) {
    console.error('Erro ao ler dados dos ecopontos:', err);
  }

  ecopontos.forEach((ponto) => {
    const lat = parseFloat(ponto.latitude);
    const lng = parseFloat(ponto.longitude);

    if (!isNaN(lat) && !isNaN(lng)) {
      const popupHtml = `
        <div style="min-width: 200px;">
          <strong style="color:#14532d;font-size:1.05rem;">${ponto.nome_fantasia}</strong><br>
          <small>${ponto.logradouro}, ${ponto.numero || 'S/N'} - ${ponto.bairro || ''}</small><br>
          <p style="margin:6px 0;"><strong>Horário:</strong> ${ponto.horario_funcionamento || 'Consulte o local'}</p>
        </div>
      `;
      L.marker([lat, lng]).addTo(map).bindPopup(popupHtml);
    }
  });

  // Botão "Ver no mapa" em cada card
  document.querySelectorAll('.btn-focar-mapa').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lat = parseFloat(btn.dataset.lat);
      const lng = parseFloat(btn.dataset.lng);
      if (!isNaN(lat) && !isNaN(lng)) {
        map.setView([lat, lng], 16);
      }
    });
  });
});