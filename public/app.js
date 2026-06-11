let estrellaSeleccionada = 0;

// AUTOCOMPLETADO
function iniciarAutocompletado() {
  const inputOrigen = document.getElementById('origen');
  const inputDestino = document.getElementById('destino');

  const opciones = {
    componentRestrictions: { country: 'es' },
    types: ['geocode', 'establishment']
  };

  new google.maps.places.Autocomplete(inputOrigen, opciones);
  new google.maps.places.Autocomplete(inputDestino, opciones);
}

window.onload = function() {
  iniciarAutocompletado();
};

// NAVEGACIÓN ENTRE PANTALLAS
function irA(pantalla) {
  if (pantalla === 'pantalla-2') {
    const claxon = new Audio('https://www.soundjay.com/transportation/sounds/car-horn-6.mp3');
    claxon.play();
  }

  document.querySelectorAll('.pantalla').forEach(p => p.classList.remove('activa'));
  document.getElementById(pantalla).classList.add('activa');
}

// ESTRELLAS
function irA(pantalla) {
  if (pantalla === 'pantalla-2') {
    const claxon = new Audio('/claxon.mp3');
    claxon.play();
  }

  document.querySelectorAll('.pantalla').forEach(p => p.classList.remove('activa'));
  document.getElementById(pantalla).classList.add('activa');

  if (pantalla === 'pantalla-4') {
    cargarValoraciones();
  }
}

// CALCULAR PRECIO
async function calcularPrecio() {
  const origen = document.getElementById('origen').value;
  const destino = document.getElementById('destino').value;

  if (!origen || !destino) {
    alert('Pon origen y destino primero');
    return;
  }

  const resultado = document.getElementById('resultado-precio');
  resultado.style.display = 'block';
  document.getElementById('btn-terminar').style.display = 'block';
  resultado.innerHTML = 'Calculando...';

  try {
    const res = await fetch(`/precio?origen=${encodeURIComponent(origen)}&destino=${encodeURIComponent(destino)}`);
    const data = await res.json();
    resultado.innerHTML = `
      <p>📍 <strong>${data.origen}</strong> → <strong>${data.destino}</strong></p>
      <p>📏 Distancia: ${data.distancia}</p>
      <p>⏱️ Tiempo estimado: ${data.duracion}</p>
      <p>💶 Precio estimado en taxi: <strong>${data.precio}€</strong></p>
      <p style="color:#f7c948; margin-top:8px">🚗 Con Javi: <strong>GRATIS</strong> (Piensa en darle una propina al conductor...)</p>
    `;

    const mapaDiv = document.getElementById('mapa');
    mapaDiv.style.display = 'block';
    document.getElementById('detalles-conductor').style.display = 'block';

    const map = new google.maps.Map(mapaDiv, {
      zoom: 12,
      styles: [
        { elementType: 'geometry', stylers: [{ color: '#1a1a1a' }] },
        { elementType: 'labels.text.fill', stylers: [{ color: '#f7c948' }] },
        { elementType: 'labels.text.stroke', stylers: [{ color: '#1a1a1a' }] },
        { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2a2a2a' }] },
        { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#333' }] },
        { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0f0f0f' }] }
      ]
    });

    const directionsService = new google.maps.DirectionsService();
    const directionsRenderer = new google.maps.DirectionsRenderer({
      map,
      polylineOptions: {
        strokeColor: '#f7c948',
        strokeWeight: 4
      }
    });

    directionsService.route({
      origin: origen,
      destination: destino,
      travelMode: google.maps.TravelMode.DRIVING
    }, (result, status) => {
      if (status === 'OK') {
        directionsRenderer.setDirections(result);
      }
    });

  } catch (e) {
    resultado.innerHTML = 'Error calculando el precio. Inténtalo de nuevo.';
  }
}

// ENVIAR VALORACION
async function enviarValoracion() {
  const nombre = document.getElementById('nombre').value;
  const comentario = document.getElementById('comentario').value;

  if (!nombre || estrellaSeleccionada === 0) {
    alert('Pon tu nombre y selecciona las estrellas');
    return;
  }

  await fetch('/valoracion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nombre, estrellas: estrellaSeleccionada, comentario })
  });

  // Resetear formulario
  document.getElementById('nombre').value = '';
  document.getElementById('comentario').value = '';
  estrellaSeleccionada = 0;
  seleccionarEstrella(0);

  alert('¡Gracias por valorar a Javi! 🚗');
  irA('pantalla-1');
}

// CARGAR VALORACIONES
async function cargarValoraciones() {
  const lista = document.getElementById('lista-resenas');
  lista.innerHTML = '<p style="color:#666; text-align:center">Cargando reseñas...</p>';

  const res = await fetch('/valoraciones');
  const data = await res.json();

  if (data.length === 0) {
    lista.innerHTML = '<p style="color:#666; text-align:center">Aún no hay reseñas. ¡Sé el primero!</p>';
    return;
  }

  lista.innerHTML = data.map(v => `
    <div class="resena-card">
      <div class="nombre">${v.nombre}</div>
      <div class="estrellas">${'⭐'.repeat(v.estrellas)}</div>
      <div class="comentario">${v.comentario || 'Sin comentario'}</div>
    </div>
  `).join('');
}