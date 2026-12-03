import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, Marker, CircleMarker, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useAuth } from '../../contexts/AuthContext';
import { POLIGONOS, ESCUELA, LIMITES_ZONA, clasificarUbicacion } from '../../utils/zonaCentro';
import { coordenadasValidas, primeraLineaDomicilio as primeraLinea } from '../../utils/googleMaps';
import styles from './DireccionMapa.module.css';

// Mismos colores que el mapa de Google My Maps donde se dibujó la zona
const ESTILO_POLIGONO = {
  zona: { color: '#42b37c', weight: 3, fillColor: '#7CB342', fillOpacity: 0.25 },
  tolerancia: { color: '#d9a800', weight: 3, fillColor: '#FBC02D', fillOpacity: 0.3 }
};

const POLIGONOS_GEOJSON = { type: 'FeatureCollection', features: POLIGONOS };

// divIcon en vez del marcador por defecto: Leaflet no resuelve bien sus imágenes con webpack
const ICONO_PIN = L.divIcon({
  className: '',
  html: `<div class="${styles.pin}"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11]
});

const ETIQUETA_ZONA = {
  zona: { texto: 'En zona', clase: styles.etiquetaZona },
  tolerancia: { texto: 'Tolerancia', clase: styles.etiquetaTolerancia },
  fuera: { texto: 'Fuera de zona', clase: styles.etiquetaFuera }
};

const VEREDICTO = {
  zona: (_c, precargado) => ({
    clase: styles.veredictoZona,
    texto: precargado
      ? 'Dentro de la zona.'
      : 'Dentro de la zona. "¿Está en zona de tolerancia?" se completó con No.'
  }),
  tolerancia: (c, precargado) => ({
    clase: styles.veredictoTolerancia,
    texto: precargado
      ? `En área de tolerancia (${c.nombre}).`
      : `En área de tolerancia (${c.nombre}). "¿Está en zona de tolerancia?" se completó con Sí: la inscripción queda condicional.`
  }),
  fuera: () => ({
    clase: styles.veredictoFuera,
    texto: 'Fuera de la zona y de las áreas de tolerancia. Verifique la dirección; la autorización especial la define un administrador.'
  })
};

const MAX_CONSULTA = 120;

const CentrarEn = ({ punto }) => {
  const map = useMap();
  useEffect(() => {
    if (punto?.centrar) map.flyTo([punto.lat, punto.lng], Math.max(map.getZoom(), 16), { duration: 0.6 });
    // Solo al buscar o elegir una dirección, no al arrastrar el pin
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [punto?.centrar]);
  return null;
};

const ClickParaUbicar = ({ onClick }) => {
  useMapEvents({ click: (e) => onClick(e.latlng.lat, e.latlng.lng) });
  return null;
};

// Seis decimales son ~10 cm: de sobra para un portal y no guarda ruido de punto flotante
const redondear = (n) => Math.round(n * 1e6) / 1e6;

const coordenadasDe = (lat, lng, origen) => ({ lat: redondear(lat), lng: redondear(lng), origen });

const DireccionMapa = ({ onUbicacion, domicilio, domicilioLat, domicilioLng }) => {
  const { getApiHeaders } = useAuth();
  const [consulta, setConsulta] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [mensaje, setMensaje] = useState(null); // { texto, error }
  const [resultados, setResultados] = useState([]);
  const [seleccionadoId, setSeleccionadoId] = useState(null);
  const [punto, setPunto] = useState(null); // { lat, lng, centrar, aproximado, manual }
  const [abierto, setAbierto] = useState(false);
  const [direccionElegida, setDireccionElegida] = useState(null);
  const pedidoActual = useRef(0);
  const precargaHecha = useRef(false);

  // `seleccionar` puede ejecutarse tras un await: usar siempre el callback más reciente
  // evita pisar con datos viejos lo que la persona escribió mientras tanto
  const onUbicacionRef = useRef(onUbicacion);
  onUbicacionRef.current = onUbicacion;

  const clasificacion = useMemo(() => (punto ? clasificarUbicacion(punto.lat, punto.lng) : null), [punto]);

  // `soloMostrar`: ubica el pin sin escribir en el formulario (precarga de un domicilio ya guardado)
  const seleccionar = (resultado, { soloMostrar = false } = {}) => {
    setSeleccionadoId(resultado.id);
    setDireccionElegida(resultado.direccion);
    setPunto((anterior) => ({
      lat: resultado.lat,
      lng: resultado.lng,
      centrar: (anterior?.centrar || 0) + 1,
      aproximado: resultado.aproximado,
      manual: false,
      precargado: soloMostrar
    }));
    if (soloMostrar) return;
    onUbicacionRef.current({
      direccion: resultado.direccion,
      clasificacion: clasificarUbicacion(resultado.lat, resultado.lng),
      coordenadas: coordenadasDe(resultado.lat, resultado.lng, resultado.aproximado ? 'aproximada' : 'busqueda')
    });
  };

  // Pin arrastrado o clic en el mapa: no cambia el texto del domicilio, solo la zona
  const ubicarAMano = (lat, lng) => {
    setSeleccionadoId(null);
    setDireccionElegida(null);
    setPunto((anterior) => ({ lat, lng, centrar: anterior?.centrar || 0, aproximado: false, manual: true, precargado: false }));
    onUbicacionRef.current({
      direccion: null,
      clasificacion: clasificarUbicacion(lat, lng),
      coordenadas: coordenadasDe(lat, lng, 'manual')
    });
  };

  const buscar = async ({ texto = consulta, precarga = false } = {}) => {
    const q = texto.trim();
    if (q.length < 4) {
      setMensaje({ texto: 'Ingrese calle y número, dos calles que hagan esquina, o calle entre dos calles', error: true });
      return;
    }

    const pedido = ++pedidoActual.current;
    setBuscando(true);
    setMensaje(null);
    setResultados([]);

    try {
      const response = await fetch(`/api/geocode/buscar?q=${encodeURIComponent(q)}`, { headers: getApiHeaders() });
      const data = await response.json().catch(() => ({}));
      if (pedido !== pedidoActual.current) return;

      if (!response.ok || !data.success) {
        setMensaje({ texto: data.message || 'No se pudo consultar el servicio de direcciones', error: true });
        return;
      }
      if (data.resultados.length === 0) {
        setMensaje({ texto: 'No se encontró esa dirección. Revise el nombre o marque el punto en el mapa.', error: false });
        return;
      }

      setResultados(data.resultados);
      // Con un único resultado exacto no hace falta elegir
      if (data.resultados.length === 1 && !data.resultados[0].aproximado) seleccionar(data.resultados[0], { soloMostrar: precarga });
    } catch (error) {
      if (pedido !== pedidoActual.current) return;
      setMensaje({ texto: 'No se pudo consultar el servicio de direcciones. Puede marcar el punto en el mapa.', error: true });
    } finally {
      if (pedido === pedidoActual.current) setBuscando(false);
    }
  };

  // Al abrir por primera vez, si el formulario ya tiene domicilio (registro guardado), se
  // carga en el buscador y se ubica. Se hace al abrir y no al montar: así no hay consultas
  // al servicio si nadie abre el panel, y el formulario ya terminó de cargar.
  const alternar = () => {
    if (!abierto && !precargaHecha.current) {
      precargaHecha.current = true;
      const texto = primeraLinea(domicilio).slice(0, MAX_CONSULTA);
      if (coordenadasValidas(domicilioLat, domicilioLng)) {
        // Ya hay un punto guardado: se muestra tal cual, sin volver a consultar el servicio
        if (!consulta.trim() && texto) setConsulta(texto);
        setPunto({ lat: Number(domicilioLat), lng: Number(domicilioLng), centrar: 1, aproximado: false, manual: false, precargado: true, guardado: true });
      } else if (!consulta.trim() && texto.length >= 4) {
        setConsulta(texto);
        buscar({ texto, precarga: true });
      }
    }
    setAbierto((valor) => !valor);
  };

  const veredicto = clasificacion ? VEREDICTO[clasificacion.tipo](clasificacion, punto.precargado) : null;
  const etiquetaResumen = clasificacion ? ETIQUETA_ZONA[clasificacion.tipo] : null;
  const resumen = punto
    ? direccionElegida || 'Ubicación marcada a mano'
    : 'Completa el domicilio y la zona de tolerancia automáticamente';

  return (
    <div className={styles.contenedor}>
      <button
        type="button"
        className={styles.cabecera}
        aria-expanded={abierto}
        aria-controls="panelDireccionMapa"
        onClick={alternar}
      >
        <span className={styles.cabeceraTexto}>
          <span className={styles.titulo}>Buscar dirección en el mapa</span>
          <span className={styles.resumen}>{resumen}</span>
        </span>
        <span className={styles.cabeceraDerecha}>
          {etiquetaResumen && <span className={etiquetaResumen.clase}>{etiquetaResumen.texto}</span>}
          <span aria-hidden="true">{abierto ? '▼' : '►'}</span>
        </span>
      </button>

      {abierto && (
        <div id="panelDireccionMapa" className={styles.panel}>
          <p className={styles.ayuda}>
            Escriba calle y número (ej. «Gral Flores 4500»), dos calles (ej. «Instrucciones esq. Aparicio Saravia»)
            o calle entre dos calles (ej. «Lutecia 3837 entre Bérgamo y Tesino»). Apartamento y referencias van en el campo Domicilio. También puede hacer clic en el mapa para marcar el punto.
          </p>

          <div className={styles.busqueda}>
            <input
              aria-label="Dirección a buscar"
              className={styles.input}
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              onKeyDown={(e) => {
                // Evita que Enter envíe el formulario completo
                if (e.key === 'Enter') {
                  e.preventDefault();
                  buscar();
                }
              }}
              placeholder="Calle y número, calle esq. calle, o calle entre calle y calle"
              autoComplete="off"
              maxLength={120}
            />
            <button type="button" className={styles.boton} onClick={() => buscar()} disabled={buscando}>
              {buscando ? 'Buscando…' : 'Buscar'}
            </button>
          </div>

          {mensaje && (
            <p role="status" className={mensaje.error ? styles.estadoError : styles.estado}>
              {mensaje.texto}
            </p>
          )}

          {resultados.length > 0 && (
            <ul className={styles.lista}>
              {resultados.map((r) => {
                const clasif = clasificarUbicacion(r.lat, r.lng);
                const etiqueta = ETIQUETA_ZONA[clasif.tipo];
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      className={r.id === seleccionadoId ? styles.resultadoActivo : styles.resultado}
                      onClick={() => seleccionar(r)}
                    >
                      <span>{r.direccion}</span>
                      <span className={styles.etiquetas}>
                        {r.aproximado && (
                          <span
                            className={styles.etiquetaAprox}
                            title="El servicio no tiene ese número exacto: la ubicación es aproximada"
                          >
                            aproximado
                          </span>
                        )}
                        <span className={etiqueta.clase}>{etiqueta.texto}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className={styles.mapa}>
            <MapContainer
              bounds={LIMITES_ZONA}
              boundsOptions={{ padding: [10, 10] }}
              zoomSnap={0.25}
              scrollWheelZoom={false}
              style={{ height: '100%', width: '100%', borderRadius: 6 }}
            >
              <TileLayer
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>'
                maxZoom={19}
              />
              <GeoJSON data={POLIGONOS_GEOJSON} style={(f) => ESTILO_POLIGONO[f.properties.tipo]} interactive={false} />
              <CircleMarker
                center={[ESCUELA.lat, ESCUELA.lng]}
                radius={7}
                pathOptions={{ color: '#1d4ed8', fillColor: '#60a5fa', fillOpacity: 1, weight: 2 }}
                interactive={false}
              >
                <Tooltip permanent direction="top" offset={[0, -6]}>
                  {ESCUELA.nombre}
                </Tooltip>
              </CircleMarker>
              <ClickParaUbicar onClick={ubicarAMano} />
              <CentrarEn punto={punto} />
              {punto && (
                <Marker
                  position={[punto.lat, punto.lng]}
                  icon={ICONO_PIN}
                  draggable
                  eventHandlers={{
                    dragend: (e) => {
                      const { lat, lng } = e.target.getLatLng();
                      ubicarAMano(lat, lng);
                    }
                  }}
                />
              )}
            </MapContainer>
          </div>

          <div className={styles.leyenda}>
            <span>
              <span className={styles.muestra} style={{ backgroundColor: ESTILO_POLIGONO.zona.fillColor }} />
              Zona
            </span>
            <span>
              <span className={styles.muestra} style={{ backgroundColor: ESTILO_POLIGONO.tolerancia.fillColor }} />
              Áreas de tolerancia
            </span>
            <span>El pin se puede arrastrar para ajustar la ubicación</span>
          </div>

          {veredicto && (
            <div className={veredicto.clase} role="status">
              {veredicto.texto}
              {punto.aproximado && (
                <div>Ubicación aproximada: el servicio no tiene ese número exacto. Verifique el pin.</div>
              )}
              {punto.manual && <div>Ubicación marcada a mano en el mapa; el texto del domicilio no se modificó.</div>}
              {punto.guardado && (
                <div>Ubicación guardada con esta inscripción. Haga clic en el mapa o arrastre el pin para cambiarla.</div>
              )}
              {punto.precargado && !punto.guardado && (
                <div>Ubicación calculada desde el domicilio del formulario; no se modificó ningún dato. Para aplicarla, haga clic en el resultado.</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DireccionMapa;
