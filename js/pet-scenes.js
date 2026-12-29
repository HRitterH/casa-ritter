/**
 * Escenas SVG Animadas Personalizadas — Casa Ritter
 * 1) 2 Perritos (Golden pequeño + Beige flaco y alto) con estados emocionales según % de paseos:
 *    < 50%: tristes | 50-74%: inquietos | 75-99%: jugando felices | 100%: durmiendo tranquilos con corazones flotando
 * 2) 6 Gatos del CATIO jugando:
 *    - 1 negro y gordo
 *    - 1 tricolor (blanco, amarillo, negro) muy peluda
 *    - 1 tricolor más pequeña y gordita
 *    - 3 naranjos flacos revoloteando por todos lados
 */
(function () {
  function getDogMood(walkPct) {
    const pct = Math.max(0, Math.min(100, Math.round(Number(walkPct) || 0)));
    if (pct < 50) return 'sad';
    if (pct < 75) return 'restless';
    if (pct < 100) return 'playing';
    return 'sleeping';
  }

  function renderDogsScene(walkPct, lang) {
    const mood = getDogMood(walkPct);
    const isEn = lang === 'en';
    const moodMeta = {
      sad: {
        cls: 'mood-sad',
        badge: isEn ? `😢 Sad (${walkPct}% walks) — Need walks!` : `😢 Tristes (${walkPct}% paseos) — ¡Necesitan pasear!`,
        bg: '#EEF1F5'
      },
      restless: {
        cls: 'mood-restless',
        badge: isEn ? `⚡ Restless (${walkPct}% walks) — Want more walks!` : `⚡ Inquietos (${walkPct}% paseos) — ¡Quieren salir!`,
        bg: '#FFF6E8'
      },
      playing: {
        cls: 'mood-playing',
        badge: isEn ? `🐾 Playing happily (${walkPct}% walks) — Almost 100%!` : `🐾 Jugando felices (${walkPct}% paseos) — ¡Casi al 100%!`,
        bg: '#ECF8F1'
      },
      sleeping: {
        cls: 'mood-sleeping',
        badge: isEn ? `💖 100% Happy — Sleeping peacefully!` : `💖 100% Felices — Durmiendo tranquilos`,
        bg: '#FDF3EE'
      }
    }[mood];

    // Escena durmiendo al 100% con corazones flotando
    if (mood === 'sleeping') {
      return `
        <div class="pet-scene-box ${moodMeta.cls}" style="background:${moodMeta.bg};">
          <div class="pet-scene-head">
            <span class="pet-mood-pill ${moodMeta.cls}">${moodMeta.badge}</span>
            <span class="pet-names-tag">Matte &amp; Kal-El</span>
          </div>
          <svg viewBox="0 0 360 155" class="pet-svg" role="img" aria-label="Dos perritos durmiendo felices con corazones">
            <!-- Suelo y alfombra acogedora -->
            <ellipse cx="180" cy="132" rx="145" ry="18" fill="#E8D8C3" />
            <ellipse cx="180" cy="130" rx="126" ry="13" fill="#F6EADF" />

            <!-- Corazones flotando -->
            <g class="heart-float h1"><path d="M120 52 c-4-6-12-4-12 2 c0 5 12 12 12 12 s12-7 12-12 c0-6-8-8-12-2z" fill="#E85D75"/></g>
            <g class="heart-float h2"><path d="M188 40 c-3-5-10-3-10 2 c0 4 10 10 10 10 s10-6 10-10 c0-5-7-7-10-2z" fill="#F28C52"/></g>
            <g class="heart-float h3"><path d="M248 54 c-3-5-9-3-9 2 c0 4 9 9 9 9 s9-5 9-9 c0-5-6-7-9-2z" fill="#E85D75"/></g>
            <text x="148" y="64" class="zzz-float z1" fill="#7D8C85" font-size="13" font-weight="800">z</text>
            <text x="160" y="50" class="zzz-float z2" fill="#7D8C85" font-size="16" font-weight="800">Z</text>
            <text x="270" y="66" class="zzz-float z1" fill="#7D8C85" font-size="12" font-weight="800">z</text>

            <!-- Perrito 1: Golden más pequeño durmiendo acurrucado (izquierda) -->
            <g class="dog-breathe">
              <ellipse cx="122" cy="116" rx="34" ry="18" fill="#E5A84B" />
              <path d="M88 118 Q74 114 82 104" stroke="#D49235" stroke-width="7" stroke-linecap="round" fill="none" />
              <!-- Cabeza Golden -->
              <circle cx="150" cy="109" r="16" fill="#F0B95E" />
              <ellipse cx="141" cy="112" rx="6" ry="11" fill="#C9882C" transform="rotate(14 141 112)" />
              <ellipse cx="161" cy="114" rx="7" ry="5" fill="#F8D79E" />
              <circle cx="165" cy="113" r="2.8" fill="#2A2421" />
              <!-- Ojo cerrado feliz -->
              <path d="M148 106 Q152 110 156 106" stroke="#2A2421" stroke-width="2" fill="none" stroke-linecap="round" />
              <ellipse cx="158" cy="123" rx="8" ry="4" fill="#E5A84B" />
            </g>

            <!-- Perrito 2: Beige más flaco y alto durmiendo estirado (derecha) -->
            <g class="dog-breathe-slow">
              <!-- Cuerpo delgado y largo -->
              <ellipse cx="236" cy="116" rx="46" ry="14" fill="#D8C2A2" />
              <!-- Patas largas estiradas -->
              <rect x="266" y="121" width="26" height="6" rx="3" fill="#C7AE8B" />
              <rect x="184" y="121" width="24" height="6" rx="3" fill="#C7AE8B" />
              <path d="M280 113 Q296 108 294 118" stroke="#C7AE8B" stroke-width="5" stroke-linecap="round" fill="none" />
              <!-- Cabeza beige estilizada -->
              <ellipse cx="198" cy="106" rx="15" ry="13" fill="#E3CFAF" />
              <ellipse cx="187" cy="109" rx="8" ry="5" fill="#EFE0C6" />
              <circle cx="181" cy="108" r="2.6" fill="#2A2421" />
              <!-- Oreja larga suave -->
              <ellipse cx="206" cy="108" rx="5" ry="11" fill="#BFA37E" transform="rotate(-15 206 108)" />
              <!-- Ojo cerrado tranquilo -->
              <path d="M192 103 Q196 107 200 103" stroke="#2A2421" stroke-width="2" fill="none" stroke-linecap="round" />
            </g>
          </svg>
        </div>
      `;
    }

    // Escenas de pie / jugando / inquietos / tristes
    const isSad = mood === 'sad';
    const isRestless = mood === 'restless';
    const dog1Cls = isSad ? 'dog-sad-sway' : (isRestless ? 'dog-restless-1' : 'dog-play-1');
    const dog2Cls = isSad ? 'dog-sad-sway' : (isRestless ? 'dog-restless-2' : 'dog-play-2');

    return `
      <div class="pet-scene-box ${moodMeta.cls}" style="background:${moodMeta.bg};">
        <div class="pet-scene-head">
          <span class="pet-mood-pill ${moodMeta.cls}">${moodMeta.badge}</span>
          <span class="pet-names-tag">Matte &amp; Kal-El</span>
        </div>
        <svg viewBox="0 0 360 155" class="pet-svg" role="img" aria-label="Dos perritos: Golden pequeño y Beige alto y flaco">
          <!-- Pasto / Suelo -->
          <ellipse cx="180" cy="138" rx="152" ry="13" fill="${isSad ? '#D5DCE2' : '#D4E9D9'}" />

          ${isSad ? `
            <!-- Nube de deseo de paseo -->
            <g class="thought-bob">
              <circle cx="176" cy="60" r="3" fill="#fff" stroke="#B6C2CC"/>
              <circle cx="182" cy="50" r="5" fill="#fff" stroke="#B6C2CC"/>
              <rect x="166" y="14" width="60" height="28" rx="14" fill="#fff" stroke="#B6C2CC"/>
              <text x="196" y="33" text-anchor="middle" font-size="14">🦮?</text>
            </g>
          ` : ''}

          ${isRestless ? `
            <!-- Rayitas de inquietud + ladrido -->
            <g class="spark-pulse" stroke="#D97736" stroke-width="2.2" stroke-linecap="round">
              <line x1="72" y1="54" x2="64" y2="46"/><line x1="84" y1="46" x2="82" y2="36"/>
              <line x1="278" y1="32" x2="286" y2="24"/><line x1="290" y1="44" x2="300" y2="40"/>
            </g>
            <text x="176" y="32" text-anchor="middle" font-size="11.5" font-weight="800" fill="#B85C1C" class="spark-pulse">Woof! 🦮</text>
          ` : ''}

          ${!isSad ? `
            <!-- Pelotita rebotando entre los dos perritos -->
            <circle cx="180" cy="122" r="8" fill="#E96D4B" class="ball-bounce" />
            <path d="M175 120 Q180 125 185 120" stroke="#FFF2D6" stroke-width="2" fill="none" class="ball-bounce" />
          ` : ''}

          <!-- PERRITO 1: Golden más pequeño (izquierda) -->
          <g class="${dog1Cls}">
            <!-- Cola peluda dorada -->
            <path d="${isSad ? 'M76 112 Q66 124 72 130' : 'M76 105 Q58 84 72 78'}" stroke="#D9983A" stroke-width="8" stroke-linecap="round" fill="none" class="${isSad ? '' : 'tail-wag'}" />
            <!-- Patitas cortas -->
            <rect x="86" y="116" width="8" height="20" rx="4" fill="#D49235" />
            <rect x="102" y="118" width="8" height="18" rx="4" fill="#E5A84B" />
            <rect x="122" y="116" width="8" height="20" rx="4" fill="#D49235" />
            <rect x="134" y="118" width="8" height="18" rx="4" fill="#E5A84B" />
            <!-- Cuerpo Golden compacto -->
            <ellipse cx="110" cy="108" rx="30" ry="17" fill="#E8AE52" />
            <ellipse cx="122" cy="112" rx="14" ry="10" fill="#F5CA7A" />
            <!-- Cabeza Golden -->
            <circle cx="138" cy="${isSad ? 94 : 86}" r="18" fill="#F0B95E" />
            <!-- Oreja caída Golden -->
            <ellipse cx="125" cy="${isSad ? 100 : 88}" rx="6.5" ry="12" fill="#C9882C" transform="rotate(${isSad ? 18 : 10} 125 90)" />
            <!-- Hocico -->
            <ellipse cx="151" cy="${isSad ? 99 : 90}" rx="8" ry="6" fill="#F9DBA2" />
            <circle cx="157" cy="${isSad ? 97 : 88}" r="3" fill="#2A2421" />
            <!-- Ojos y expresión -->
            <circle cx="143" cy="${isSad ? 91 : 82}" r="2.7" fill="#2A2421" />
            ${isSad
              ? `<path d="M138 86 L146 88" stroke="#6B4A1B" stroke-width="1.8" stroke-linecap="round"/>
                 <circle cx="144" cy="97" r="2.1" fill="#59A5E8" class="tear-drop"/>`
              : `<path d="M148 94 Q152 98 156 94" stroke="#C94A52" stroke-width="2.2" fill="none" stroke-linecap="round"/>`}
          </g>

          <!-- PERRITO 2: Beige más flaco y alto (derecha) -->
          <g class="${dog2Cls}">
            <!-- Cola delgada beige -->
            <path d="${isSad ? 'M292 98 Q304 114 298 124' : 'M292 92 Q314 66 300 60'}" stroke="#C2A784" stroke-width="5.5" stroke-linecap="round" fill="none" class="${isSad ? '' : 'tail-wag'}" />
            <!-- Patas largas y delgadas -->
            <rect x="234" y="98" width="6.5" height="38" rx="3.2" fill="#C7AE8B" />
            <rect x="245" y="100" width="6.5" height="36" rx="3.2" fill="#DBC6A6" />
            <rect x="274" y="98" width="6.5" height="38" rx="3.2" fill="#C7AE8B" />
            <rect x="284" y="100" width="6.5" height="36" rx="3.2" fill="#DBC6A6" />
            <!-- Cuerpo flaco estilizado -->
            <ellipse cx="262" cy="92" rx="32" ry="13" fill="#DBC6A6" />
            <!-- Cuello largo y estilizado -->
            <path d="M236 90 L226 66 L241 68 L249 88 Z" fill="#DBC6A6" />
            <!-- Cabeza beige -->
            <ellipse cx="226" cy="${isSad ? 68 : 58}" rx="16" ry="13" fill="#E4D1B4" />
            <!-- Hocico fino mirando hacia el Golden -->
            <ellipse cx="211" cy="${isSad ? 72 : 62}" rx="9" ry="5.5" fill="#EFE2CB" />
            <circle cx="203" cy="${isSad ? 71 : 60}" r="2.7" fill="#2A2421" />
            <!-- Orejas -->
            <path d="${isSad ? 'M234 62 Q248 74 242 84 Q233 78 232 66 Z' : 'M231 48 L242 36 L243 56 Z'}" fill="#BFA37E" />
            <!-- Ojos y expresión -->
            <circle cx="221" cy="${isSad ? 66 : 56}" r="2.6" fill="#2A2421" />
            ${isSad
              ? `<path d="M226 61 L218 63" stroke="#6F5B42" stroke-width="1.8" stroke-linecap="round"/>
                 <circle cx="220" cy="72" r="2.1" fill="#59A5E8" class="tear-drop"/>`
              : `<path d="M208 66 Q213 70 218 66" stroke="#C94A52" stroke-width="2" fill="none" stroke-linecap="round"/>`}
          </g>
        </svg>
      </div>
    `;
  }

  function renderCatsScene(lang) {
    const isEn = lang === 'en';
    return `
      <div class="pet-scene-box catio-scene-box">
        <div class="pet-scene-head">
          <span class="pet-mood-pill catio-pill">🏡 ${isEn ? 'CATIO Live — 6 Cats Playing' : 'CATIO en Vivo — 6 Gatos Jugando'}</span>
          <span class="pet-names-tag">${isEn ? '1 Black · 2 Calico · 3 Orange' : '1 Negro · 2 Tricolor · 3 Naranjos'}</span>
        </div>
        <svg viewBox="0 0 380 170" class="pet-svg" role="img" aria-label="6 gatos jugando en el CATIO">
          <!-- Fondo CATIO con malla suave y repisas de madera -->
          <rect x="8" y="8" width="364" height="154" rx="18" fill="#F2F7F3" stroke="#CFE0D5" stroke-width="1.5" />
          <g stroke="#DCE8DF" stroke-width="1" opacity="0.8">
            <line x1="60" y1="10" x2="60" y2="160"/><line x1="120" y1="10" x2="120" y2="160"/>
            <line x1="180" y1="10" x2="180" y2="160"/><line x1="240" y1="10" x2="240" y2="160"/>
            <line x1="300" y1="10" x2="300" y2="160"/>
            <line x1="10" y1="55" x2="370" y2="55"/><line x1="10" y1="108" x2="370" y2="108"/>
          </g>
          <!-- Repisas madera CATIO -->
          <rect x="24" y="64" width="96" height="8" rx="4" fill="#C99A6B" />
          <rect x="248" y="54" width="104" height="8" rx="4" fill="#C99A6B" />
          <!-- Piso CATIO -->
          <rect x="10" y="138" width="360" height="22" rx="10" fill="#DDEBE0" />

          <!-- GATO 1: Negro y gordo (descansando/jugando abajo izquierda) -->
          <g class="cat-fat-breathe">
            <!-- Cola gordita -->
            <path d="M40 132 Q22 122 30 110" stroke="#1E2328" stroke-width="7" stroke-linecap="round" fill="none" class="tail-wag-slow" />
            <!-- Cuerpo negro bien gordito -->
            <ellipse cx="66" cy="128" rx="28" ry="20" fill="#23282D" />
            <ellipse cx="68" cy="133" rx="18" ry="12" fill="#2E343B" />
            <!-- Cabeza redonda -->
            <circle cx="88" cy="112" r="14" fill="#23282D" />
            <polygon points="78,104 80,92 88,101" fill="#23282D" />
            <polygon points="90,101 98,92 100,104" fill="#23282D" />
            <!-- Ojos amarillos brillantes -->
            <circle cx="84" cy="111" r="2.6" fill="#F4D03F" /><circle cx="84" cy="111" r="1.2" fill="#111" />
            <circle cx="94" cy="111" r="2.6" fill="#F4D03F" /><circle cx="94" cy="111" r="1.2" fill="#111" />
            <polygon points="88,115 91,115 89.5,117" fill="#E88C98" />
          </g>

          <!-- GATO 2: Tricolor (blanco, amarillo y negro) MUY PELUDA (en repisa izquierda arriba) -->
          <g class="cat-fluffy-bob">
            <!-- Cola ultra esponjosa -->
            <path d="M46 52 Q26 30 44 24 Q58 22 54 44" fill="#FFFFFF" stroke="#E59838" stroke-width="4" />
            <!-- Cuerpo esponjoso (nube peluda) -->
            <circle cx="62" cy="52" r="13" fill="#FFFFFF" />
            <circle cx="76" cy="50" r="14" fill="#FFFFFF" />
            <circle cx="86" cy="54" r="11" fill="#FFFFFF" />
            <!-- Manchas amarillo/naranjo y negro -->
            <ellipse cx="64" cy="48" rx="8" ry="6" fill="#E89D3C" />
            <ellipse cx="78" cy="46" rx="7" ry="6" fill="#26292E" />
            <!-- Cabeza peluda con collar de pelo -->
            <circle cx="94" cy="42" r="12.5" fill="#FFFFFF" />
            <path d="M84 35 Q92 31 95 40 Z" fill="#E89D3C" />
            <path d="M96 32 Q106 34 103 43 Z" fill="#26292E" />
            <polygon points="84,34 86,24 92,32" fill="#E89D3C" />
            <polygon points="96,32 102,24 104,35" fill="#26292E" />
            <circle cx="91" cy="42" r="1.9" fill="#2A7A59" />
            <circle cx="99" cy="42" r="1.9" fill="#2A7A59" />
            <polygon points="94,45 96.5,45 95.2,47" fill="#E88C98" />
          </g>

          <!-- GATO 3: Tricolor más pequeña y gordita (abajo centro jugando con ovillo) -->
          <g class="cat-chubby-play">
            <circle cx="196" cy="141" r="6" fill="#D97736" class="ball-bounce" />
            <ellipse cx="164" cy="133" rx="18" ry="14" fill="#FFFFFF" />
            <ellipse cx="156" cy="128" rx="8" ry="6" fill="#26292E" />
            <ellipse cx="170" cy="132" rx="7" ry="6" fill="#F0AA44" />
            <!-- Cabeza pequeña redondita -->
            <circle cx="178" cy="122" r="10.5" fill="#FFFFFF" />
            <path d="M170 116 Q177 112 178 120 Z" fill="#26292E" />
            <path d="M180 114 Q188 117 185 123 Z" fill="#F0AA44" />
            <polygon points="170,115 172,107 177,113" fill="#26292E" />
            <polygon points="180,113 185,107 186,115" fill="#F0AA44" />
            <circle cx="175" cy="122" r="1.6" fill="#222" />
            <circle cx="182" cy="122" r="1.6" fill="#222" />
            <!-- Patita tocando ovillo -->
            <ellipse cx="186" cy="136" rx="5" ry="3.5" fill="#FFFFFF" />
          </g>

          <!-- GATO 4: Naranjo flaco #1 revoloteando arriba centro -->
          <g class="orange-zoom-1">
            <path d="M168 62 Q152 46 164 40" stroke="#E57F2A" stroke-width="4" stroke-linecap="round" fill="none" />
            <ellipse cx="186" cy="64" rx="18" ry="7.5" fill="#EE8D38" transform="rotate(-14 186 64)" />
            <line x1="180" y1="58" x2="182" y2="70" stroke="#C86416" stroke-width="2" />
            <line x1="189" y1="56" x2="191" y2="68" stroke="#C86416" stroke-width="2" />
            <circle cx="204" cy="54" r="9" fill="#F49B48" />
            <polygon points="198,47 200,38 205,45" fill="#E57F2A" />
            <polygon points="206,45 212,38 212,48" fill="#E57F2A" />
            <circle cx="202" cy="53" r="1.5" fill="#222" /><circle cx="208" cy="53" r="1.5" fill="#222" />
            <!-- Patas estiradas saltando -->
            <line x1="198" y1="64" x2="212" y2="72" stroke="#E57F2A" stroke-width="3.5" stroke-linecap="round" />
            <line x1="173" y1="68" x2="162" y2="78" stroke="#E57F2A" stroke-width="3.5" stroke-linecap="round" />
          </g>

          <!-- GATO 5: Naranjo flaco #2 revoloteando en repisa derecha -->
          <g class="orange-zoom-2">
            <path d="M320 42 Q338 28 330 18" stroke="#E57F2A" stroke-width="4" stroke-linecap="round" fill="none" />
            <ellipse cx="302" cy="44" rx="17" ry="7" fill="#F29540" />
            <line x1="296" y1="38" x2="296" y2="50" stroke="#C86416" stroke-width="2" />
            <line x1="305" y1="38" x2="305" y2="50" stroke="#C86416" stroke-width="2" />
            <circle cx="284" cy="36" r="8.5" fill="#F7A759" />
            <polygon points="278,30 278,22 284,28" fill="#E57F2A" />
            <polygon points="285,28 291,22 291,31" fill="#E57F2A" />
            <circle cx="281" cy="35" r="1.5" fill="#222" /><circle cx="287" cy="35" r="1.5" fill="#222" />
            <line x1="290" y1="48" x2="284" y2="56" stroke="#E57F2A" stroke-width="3.2" stroke-linecap="round" />
            <line x1="312" y1="48" x2="318" y2="56" stroke="#E57F2A" stroke-width="3.2" stroke-linecap="round" />
          </g>

          <!-- GATO 6: Naranjo flaco #3 corriendo y saltando abajo derecha -->
          <g class="orange-zoom-3">
            <path d="M294 126 Q314 114 306 102" stroke="#DC7622" stroke-width="4" stroke-linecap="round" fill="none" />
            <ellipse cx="276" cy="128" rx="18" ry="7.2" fill="#EC8A34" transform="rotate(8 276 128)" />
            <line x1="270" y1="122" x2="269" y2="134" stroke="#B9580E" stroke-width="2" />
            <line x1="280" y1="123" x2="279" y2="135" stroke="#B9580E" stroke-width="2" />
            <circle cx="258" cy="119" r="8.8" fill="#F49D4A" />
            <polygon points="251,113 251,105 257,111" fill="#DC7622" />
            <polygon points="259,111 264,105 265,114" fill="#DC7622" />
            <circle cx="255" cy="118" r="1.5" fill="#222" /><circle cx="261" cy="118" r="1.5" fill="#222" />
            <line x1="262" y1="132" x2="250" y2="142" stroke="#DC7622" stroke-width="3.3" stroke-linecap="round" />
            <line x1="286" y1="134" x2="298" y2="142" stroke="#DC7622" stroke-width="3.3" stroke-linecap="round" />
          </g>
        </svg>
      </div>
    `;
  }

  window.CASA_PETS = {
    getDogMood,
    renderDogsScene,
    renderCatsScene
  };
})();
