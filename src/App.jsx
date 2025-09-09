import { useRef, useState, useEffect } from 'react'
import './App.css'
import { STOPS } from './stops' // lista de paradas

function App() {
  const audioRef = useRef(null)

  const playAudio = (src) => {
    if (!audioRef.current) return
    audioRef.current.src = src
    audioRef.current.play().catch(() => {
      alert("Archivo de audio no encontrado aún. Añádelo en /audios.")
    })
  }

  const scrollToMap = () => {
    document.getElementById('map')?.scrollIntoView({ behavior: 'smooth' });
  };
  
  // === Estado y utilidades TTS (Text-to-Speech) ===
  const [tts, setTts] = useState({ speaking: false, paused: false, stopSlug: null });
  
  // Convierte detalleHtml en texto plano
  const htmlToText = (html) => {
    const tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    return (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
  };
  
  // Selecciona una voz española si está disponible
  const pickEsVoice = () => {
    const voices = window.speechSynthesis?.getVoices?.() || [];
    return (
      voices.find(v => v.lang?.toLowerCase() === 'es-es') ||
      voices.find(v => v.lang?.toLowerCase().startsWith('es')) ||
      voices[0] || null
    );
  };
  
  // Leer / pausar / reanudar el texto de una parada
  const speakStop = (stop) => {
    const synth = window.speechSynthesis;
    if (!synth) {
      alert('Tu navegador no soporta lectura de texto (SpeechSynthesis).');
      return;
    }
  
    // Si ya estoy en esta parada y está hablando: toggle pausa/reanudar
    if (tts.stopSlug === stop.slug && synth.speaking) {
      if (synth.paused) {
        synth.resume();
        setTts(prev => ({ ...prev, paused: false }));
      } else {
        synth.pause();
        setTts(prev => ({ ...prev, paused: true }));
      }
      return;
    }
  
    // Cancelar cualquier lectura en curso y empezar esta
    synth.cancel();
  
    const text = stop.detalleHtml
      ? htmlToText(stop.detalleHtml)
      : (stop.detalle || stop.descripcion || stop.nombre);
  
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'es-ES';
    const voice = pickEsVoice();
    if (voice) utter.voice = voice;
    utter.rate = 1;
    utter.pitch = 1;
    utter.volume = 1;
  
    utter.onend = () => setTts({ speaking: false, paused: false, stopSlug: null });
    utter.onerror = () => setTts({ speaking: false, paused: false, stopSlug: null });
  
    setTts({ speaking: true, paused: false, stopSlug: stop.slug });
    synth.speak(utter);
  };
  
  // Detener completamente la lectura
  const stopTTS = () => {
    const synth = window.speechSynthesis;
    if (synth) synth.cancel();
    setTts({ speaking: false, paused: false, stopSlug: null });
  };
  
  // Cargar voces (algunos navegadores las exponen asíncronamente)
  useEffect(() => {
    if (!window.speechSynthesis) return;
    // Fuerza inicialización de voces
    window.speechSynthesis.getVoices();
    const onVoices = () => {};
    window.speechSynthesis.addEventListener?.('voiceschanged', onVoices);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', onVoices);
  }, []);
  
// === Deep link por hash (#parada/slug) ===
const hashToSlug = () => {
  const m = window.location.hash.match(/^#parada\/(.+)$/)
  return m ? decodeURIComponent(m[1]) : null
}
const setHashForStop = (slug) => {
  window.history.pushState(null, '', `#parada/${encodeURIComponent(slug)}`)
}
const clearHash = () => {
  const url = window.location.pathname + window.location.search
  window.history.replaceState(null, '', url)
}

  // === Detalle de parada (modal) ===
  const [detalleStop, setDetalleStop] = useState(null)
  const openDetalle = (stop) => {
    setDetalleStop(stop)
    // añade hash compartible: #parada/slug
    window.history.pushState(null, '', `#parada/${encodeURIComponent(stop.slug)}`)
  }
  
  const closeDetalle = () => {
    setDetalleStop(null)
    // limpia el hash sin recargar
    const url = window.location.pathname + window.location.search
    window.history.replaceState(null, '', url)
  }
  

  // Cerrar con ESC y bloquear scroll de fondo
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && closeDetalle()
    document.addEventListener('keydown', onKey)
    if (detalleStop) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [detalleStop])

  // Abrir/cerrar detalle según el hash (#parada/slug)
useEffect(() => {
  const applyFromHash = () => {
    const m = window.location.hash.match(/^#parada\/(.+)$/)
    const slug = m ? decodeURIComponent(m[1]) : null
    if (slug) {
      const st = STOPS.find(s => s.slug === slug)
      setDetalleStop(st || null)
    } else {
      setDetalleStop(null)
    }
  }

  applyFromHash()                         // abrir si ya vienen con hash
  window.addEventListener('hashchange', applyFromHash)
  return () => window.removeEventListener('hashchange', applyFromHash)
}, [])


  return (
    <div className="sagnier">
      {/* 🎬 Hero inicial */}
      <div className="hero">
        <button className="start-button" onClick={scrollToMap}>
          Inicia tu ruta aquí
        </button>
        <div className="hero-text">
          <h1>Barcelona</h1>
          <h1>Bus Turístico</h1>
          <h1>Sagnier</h1>
        </div>
      </div>

     {/* 📝 Bloque 1: Biografía (foto centrada + texto justificado) */}
<section className="bio-section">
  <h2>Biografía</h2>

  {/* Foto presidiendo, centrada */}
  <img src="/sagnier.jpg" alt="Enric Sagnier" className="bio-photo bio-photo--center" />

  {/* Texto formateado, justificado */}
  <div className="bio-rich bio-rich--justified">
    <p className="lead">
      El arte existe por la creatividad de los artistas, por su capacidad de innovación. Ellos combinan materiales ya conocidos,
      “pero de otra manera”. En cambio, los artesanos pulen y mejoran dentro de su tradición. Se ha examinado mucho el modernismo
      desde la perspectiva del artista y muy poco desde la del artesano. Cuando el modernismo es, entre otras cosas, “el canto del
      cisne de muchos oficios en vías de desaparecer a causa de la fabricación en serie: albañiles, herreros, estucadores,
      vidrieros…”. Estos artesanos no se consideraban artistas: no inventaban, continuaban. Es así como enfocó su trabajo el
      arquitecto <strong>Enric Sagnier Villavecchia</strong>.
    </p>

    <p>
      <strong>Enric Sagnier i Villavecchia (Barcelona, 1858–1931)</strong> fue uno de los arquitectos más prolíficos e influyentes
      de la ciudad. Procedente de una familia acomodada, estudió en el internado <span className="u">Coll de Valldèmia</span> y en
      1875 ingresó en la <span className="u">Escuela de Arquitectura de Barcelona</span>, obteniendo el título en 1882 mientras
      colaboraba en <span className="u">Montserrat</span>.
    </p>

    <p>
      Muy joven destacó con dos grandes encargos: el <strong>Palacio de Justicia (1886–1911)</strong> y la
      <strong> Nueva Aduana (1895–1902)</strong>. En paralelo, impulsó la vida cultural como cofundador y presidente del
      <span className="u"> Cercle Artístic de Sant Lluc</span>. Su obra más emblemática fue el <strong>Templo del Tibidabo</strong>,
      iniciado en 1902 y concluido por su hijo en 1961.
    </p>

    <p>
      A lo largo de su carrera, recibió numerosos <strong>premios municipales de arquitectura</strong>, entre ellos por el
      <span className="u"> Casal del Ahorro</span> (sede de la Caja de Pensiones), lo que le valió la <strong>Medalla de Oro</strong>
      del Ayuntamiento. Fue arquitecto de <span className="u">Montserrat</span> y de la <span className="u">Catedral de Barcelona</span>,
      miembro de la <span className="u">Acadèmia de Belles Arts de Sant Jordi</span> y partícipe en instituciones como
      <strong> La Ciudad Jardín</strong>.
    </p>

    <p>
      En el plano público, fue <strong>diputado provincial</strong> y vocal de la Junta de Museos. En 1923 el papa Pío XI le otorgó
      el título de <strong>marqués de Sagnier</strong>. También formó parte del jurado que seleccionó el
      <span className="u"> Palacio Nacional de Montjuïc</span> para la Exposición Internacional de 1929.
    </p>

    <p>
      Falleció en Barcelona el <strong>2 de septiembre de 1931</strong>, dejando un legado arquitectónico y cultural fundamental
      para la ciudad.
    </p>
  </div>
</section>


      {/* 🗺️ Mapa (Google My Maps embebido) */}
      <section className="map-section" id="map">
        <h2>Mapa de sus obras</h2>
        <div className="map-embed map-no-header">
          <iframe
            src="https://www.google.com/maps/d/embed?mid=1PFfWgMYMQpQqQu8E5LpF1YJ5HzI5GQo&ehbc=2E312F"
            loading="lazy"
            allowFullScreen
            aria-label="Ruta Sagnier en Google My Maps"
            style={{ border: 0 }}
          />
        </div>
      </section>

      {/* 🚏 Las 8 paradas (tarjetas clicables) */}
      {/* 🚏 Bloque 4 – Las 8 paradas (dinámico con STOPS) */}
<section className="stops-section">
  <h2>Las 8 paradas del itinerario</h2>
  <div className="stops-grid" aria-live="polite">
    {STOPS.map((s, idx) => (
      <article
        className="stop-card"
        id={s.slug}
        key={s.id}
        onClick={() => openDetalle(s)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && openDetalle(s)}
      >
        <span className="stop-badge">#{idx + 1} · Parada</span>
        <h3>{s.nombre}</h3>
        <img src={s.imagen} alt={s.nombre} className="stop-photo" loading="lazy" />
        <p>{s.descripcion}</p>

        {/* 🔊 Botón de lectura (TTS). e.stopPropagation() evita abrir/cerrar el modal */}
        <button
          onClick={(e) => { e.stopPropagation(); speakStop(s) }}
        >
          {tts.stopSlug === s.slug
            ? (tts.paused ? '▶️ Reanudar lectura' : '⏸️ Pausar lectura')
            : '🔊 Leer texto'}
        </button>
      </article>
    ))}
  </div>
</section>


      {/* 🪟 Modal de detalle */}
      {detalleStop && (
        <div className="modal-backdrop" onClick={closeDetalle} aria-hidden="true">
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="modal-close" onClick={closeDetalle} aria-label="Cerrar">×</button>

            <img src={detalleStop.imagen} alt={detalleStop.nombre} className="modal-photo" />
            <h3 id="modal-title" className="modal-title">{detalleStop.nombre}</h3>

            <div className="modal-content">
              {detalleStop.detalleHtml ? (
                <div dangerouslySetInnerHTML={{ __html: detalleStop.detalleHtml }} />
              ) : (
                <p>{detalleStop.detalle || detalleStop.descripcion}</p>
              )}
            </div>

            <div className="modal-actions">
  <button onClick={() => speakStop(detalleStop)}>
    {tts.stopSlug === detalleStop.slug
      ? (tts.paused ? '▶️ Reanudar lectura' : '⏸️ Pausar lectura')
      : '🔊 Leer texto'}
  </button>

  <button onClick={stopTTS}>⛔ Detener</button>

  <a
    className="modal-link"
    href={`#${detalleStop.slug}`}
    onClick={closeDetalle}
  >
    Ir a la tarjeta
  </a>
</div>


          </div>
        </div>
      )}

      {/* 🔊 Reproductor de audio oculto */}
      <audio ref={audioRef} className="sr-only" />
    </div>
  )
}

export default App
