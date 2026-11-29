import { juliaParameter, paletteIndex, PALETTE_FOREGROUND } from "./julia.mjs";

const WIDTH = 320;
const HEIGHT = 180;
const MAX_ITERATIONS = 48;
const FRAME_INTERVAL = 1000 / 15;
const VIEW_SCALE = Math.min(WIDTH, HEIGHT) * 0.5 * 1.25;

// Vitesse d'évolution de c : la fractale se déforme lentement, au rythme de l'horloge
// et jamais au rythme de la musique.
const TIME_SCALE = 0.8;
// Pas de temps maximal pris en compte entre deux images : évite tout saut de c
// après une pause, un onglet masqué ou un ralentissement.
const MAX_DELTA_SECONDS = 0.5;
// Fréquence des bandes de couleur : basse pour éviter des rayures fines et contrastées.
const BAND_FREQUENCY = 1.68;
// Variation maximale d'une composante RGB d'un pixel entre deux images (sur 255).
// À 15 images/s, un passage du plus sombre au plus clair prend au moins 3,5 s :
// aucun flash ni clignotement rapide n'est possible, quoi que fasse la fractale.
const MAX_COLOR_STEP = 7;

const toRgb = (hex) => {
    const v = Number.parseInt(hex.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};
const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

// Palette triée du plus sombre au plus clair : deux niveaux voisins ont toujours
// des luminosités proches, ce qui évite les sauts sombre/clair entre bandes.
const GENTLE_PALETTE = PALETTE_FOREGROUND.map(toRgb).sort((a, b) => luminance(a) - luminance(b));
const INTERIOR = toRgb("#051f39"); // fond Lava-GB, uni et immobile

/**
 * Intensité d'un point extérieur, calculée uniquement à partir de la géométrie.
 * Aucun terme temporel ni audio : les couleurs ne défilent jamais d'elles-mêmes.
 * @param {number} iterations Itérations avant échappement.
 * @param {number} magnitudeSquared Module au carré à l'échappement.
 * @returns {number} Intensité comprise entre 0 et 1.
 */
export function gentleIntensity(iterations, magnitudeSquared) {
    const smooth = iterations + 1 - Math.log(Math.log(magnitudeSquared) * 0.5) / Math.LN2;
    return 0.5 + 0.5 * Math.sin(smooth * BAND_FREQUENCY);
}

/**
 * Rapproche l'image affichée de l'image cible, avec un pas borné par composante.
 * @param {Uint8ClampedArray} displayed Pixels affichés (modifiés sur place).
 * @param {Uint8ClampedArray} target Pixels cibles.
 * @param {number} maxStep Variation maximale par composante et par image.
 * @returns {void}
 */
export function easeTowards(displayed, target, maxStep = MAX_COLOR_STEP) {
    for (let i = 0; i < displayed.length; i += 1) {
        const delta = target[i] - displayed[i];
        if (delta > maxStep) displayed[i] += maxStep;
        else if (delta < -maxStep) displayed[i] -= maxStep;
        else displayed[i] = target[i];
    }
}

/**
 * Calcule l'image cible de la fractale pour un instant donné.
 * @param {Uint8ClampedArray} data Tampon RGBA de WIDTH × HEIGHT pixels.
 * @param {number} timeSeconds Temps d'animation (horloge, pas la musique).
 * @param {(x: number, y: number) => number} [indexFor] Sélection du niveau de palette.
 * @returns {void}
 */
export function renderJuliaTarget(data, timeSeconds, indexFor = paletteIndex) {
    const { real: cr, imaginary: ci } = juliaParameter(timeSeconds);

    for (let y = 0; y < HEIGHT; y += 1) {
        const zi0 = (y - HEIGHT / 2) / VIEW_SCALE;
        for (let x = 0; x < WIDTH; x += 1) {
            let zr = (x - WIDTH / 2) / VIEW_SCALE;
            let zi = zi0;
            let it = 0;
            let m = 0;
            for (; it < MAX_ITERATIONS; it += 1) {
                const nr = zr * zr - zi * zi + cr;
                zi = 2 * zr * zi + ci;
                zr = nr;
                m = zr * zr + zi * zi;
                if (m > 4) break;
            }

            const rgb = it < MAX_ITERATIONS
                ? GENTLE_PALETTE[indexFor(gentleIntensity(it, m), x, y)]
                : INTERIOR;
            const o = (y * WIDTH + x) * 4;
            data[o] = rgb[0];
            data[o + 1] = rgb[1];
            data[o + 2] = rgb[2];
            data[o + 3] = 255;
        }
    }
}

function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "00:00";
    const s = Math.floor(seconds);
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function setupPlayer(root) {
    const audio = root.querySelector("[data-player-audio]");
    const canvas = root.querySelector("[data-player-canvas]");
    const overlay = root.querySelector("[data-player-overlay]");
    const seek = root.querySelector("[data-player-seek]");
    const volume = root.querySelector("[data-player-volume]");
    const status = root.querySelector("[data-player-status]");
    const timeLabel = root.querySelector("[data-player-time]");
    const playBtn = root.querySelector('[data-player-action="play"]');
    const muteBtn = root.querySelector('[data-player-action="mute"]');
    const tracks = [...root.querySelectorAll("[data-track]")];
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(WIDTH, HEIGHT);
    const target = new Uint8ClampedArray(image.data.length);

    let current = -1;
    let frame = null;
    let lastFrame = 0;
    let animationTime = 0;
    let previous = null;
    let seeking = false;

    /* ---------- Rendu de la fractale ---------- */
    // La fractale n'écoute pas le son : elle avance quand la musique joue et
    // s'arrête quand elle est en pause, rien de plus. Seul c évolue.
    function render() {
        renderJuliaTarget(target, animationTime * TIME_SCALE);
        easeTowards(image.data, target);
        ctx.putImageData(image, 0, 0);
    }

    function loop(now) {
        frame = null;
        if (audio.paused || document.hidden) return;
        if (now - lastFrame >= FRAME_INTERVAL) {
            const dt = previous === null ? 0 : Math.min(MAX_DELTA_SECONDS, (now - previous) / 1000);
            previous = now;
            animationTime += dt;
            render();
            lastFrame = now;
        }
        frame = requestAnimationFrame(loop);
    }

    function startLoop() {
        if (reduceMotion || frame !== null) return;
        previous = null;
        frame = requestAnimationFrame(loop);
    }

    function stopLoop() {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
    }

    /* ---------- Audio ---------- */
    function selectTrack(index) {
        current = (index + tracks.length) % tracks.length;
        tracks.forEach((t, i) => t.setAttribute("aria-current", String(i === current)));
        audio.src = tracks[current].dataset.src;
        seek.value = 0;
        seek.disabled = false;
    }

    function play() {
        if (current < 0) selectTrack(0);
        status.textContent = "Mise en mémoire tampon…";
        audio.play().catch(() => {
            status.textContent = "Lecture impossible (connexion ?)";
        });
    }

    function playTrack(index) {
        selectTrack(index);
        play();
    }

    function stop() {
        audio.pause();
        if (current >= 0) audio.currentTime = 0;
        status.textContent = "Arrêté";
        overlay.hidden = false;
    }

    root.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-player-action], [data-track]");
        if (!btn) return;
        if (btn.dataset.track !== undefined) {
            playTrack(Number(btn.dataset.track));
            return;
        }
        switch (btn.dataset.playerAction) {
            case "play": audio.paused ? play() : audio.pause(); break;
            case "stop": stop(); break;
            case "prev": playTrack(current < 0 ? tracks.length - 1 : current - 1); break;
            case "next": playTrack(current + 1); break;
            case "mute":
                audio.muted = !audio.muted;
                muteBtn.setAttribute("aria-pressed", String(audio.muted));
                muteBtn.firstElementChild.textContent = audio.muted ? "🔇" : "🔊";
                break;
        }
    });

    audio.addEventListener("play", () => {
        playBtn.setAttribute("aria-label", "Pause");
        playBtn.firstElementChild.textContent = "❚❚";
        overlay.hidden = true;
        root.classList.add("is-playing");
    });
    audio.addEventListener("playing", () => {
        const t = tracks[current];
        status.textContent = `Lecture : ${t.dataset.title}`;
        startLoop();
    });
    audio.addEventListener("pause", () => {
        playBtn.setAttribute("aria-label", "Lecture");
        playBtn.firstElementChild.textContent = "►";
        root.classList.remove("is-playing");
        if (audio.currentTime > 0 && !audio.ended) status.textContent = "En pause";
        stopLoop();
    });
    audio.addEventListener("ended", () => playTrack(current + 1));
    audio.addEventListener("error", () => {
        if (current >= 0) status.textContent = "Fichier introuvable";
    });
    audio.addEventListener("timeupdate", () => {
        timeLabel.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
        if (!seeking && audio.duration) seek.value = Math.round((audio.currentTime / audio.duration) * 1000);
    });

    seek.addEventListener("input", () => { seeking = true; });
    seek.addEventListener("change", () => {
        if (audio.duration) audio.currentTime = (seek.value / 1000) * audio.duration;
        seeking = false;
    });
    volume.addEventListener("input", () => { audio.volume = volume.value / 100; });
    audio.volume = volume.value / 100;

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && !audio.paused) startLoop();
    });

    // Première image affichée directement (pas de fondu depuis le noir).
    renderJuliaTarget(image.data, 0);
    ctx.putImageData(image, 0, 0);
}

if (typeof document !== "undefined") {
    document.querySelectorAll("[data-player]").forEach(setupPlayer);
}