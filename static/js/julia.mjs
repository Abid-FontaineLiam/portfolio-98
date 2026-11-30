const BAYER_8X8 = new Uint8Array([
    0, 48, 12, 60, 3, 51, 15, 63,
    32, 16, 44, 28, 35, 19, 47, 31,
    8, 56, 4, 52, 11, 59, 7, 55,
    40, 24, 36, 20, 43, 27, 39, 23,
    2, 50, 14, 62, 1, 49, 13, 61,
    34, 18, 46, 30, 33, 17, 45, 29,
    10, 58, 6, 54, 9, 57, 5, 53,
    42, 26, 38, 22, 41, 25, 37, 21,
]);

export const PALETTE_FOREGROUND = Object.freeze(["#09091a", "#442a8c", "#a8bf4c "]);
const PALETTE_RGB = new Uint8Array(PALETTE_FOREGROUND.flatMap(hexToRgb));
const FRAME_INTERVAL = 1000 / 8;
const PARAMETER_RADIUS = 0.6885;
const POINTER_FACTOR = 0.35;
const MAX_ITERATIONS = 48;
const EXPONENT = 2;

/**
 * Calcule l'échappement et le module final avec l'exposant configuré.
 * @param {number} startReal Partie réelle de la position initiale z.
 * @param {number} startImaginary Partie imaginaire de la position initiale z.
 * @param {number} parameterReal Partie réelle du paramètre c.
 * @param {number} parameterImaginary Partie imaginaire du paramètre c.
 * @param {number} maxIterations Limite d'itérations.
 * @returns {{iterations: number, magnitudeSquared: number}} Résultat de l'itération.
 */
function iterateJuliaPoint(
    startReal,
    startImaginary,
    parameterReal,
    parameterImaginary,
    maxIterations,
) {
    let real = startReal;
    let imaginary = startImaginary;

    for (let iteration = 0; iteration < maxIterations; iteration += 1) {
        let powerReal = real;
        let powerImaginary = imaginary;
        for (let power = 1; power < EXPONENT; power += 1) {
            const nextPowerReal = powerReal * real - powerImaginary * imaginary;
            const nextPowerImaginary = powerReal * imaginary + powerImaginary * real;
            powerReal = nextPowerReal;
            powerImaginary = nextPowerImaginary;
        }

        const nextReal = powerReal + parameterReal;
        const nextImaginary = powerImaginary + parameterImaginary;

        real = nextReal;
        imaginary = nextImaginary;

        const magnitudeSquared = real * real + imaginary * imaginary;
        if (magnitudeSquared > 4) {
            return { iterations: iteration + 1, magnitudeSquared };
        }
    }

    return {
        iterations: maxIterations,
        magnitudeSquared: real * real + imaginary * imaginary,
    };
}

/**
 * Calcule les itérations d'échappement pour z^EXPONENT + c.
 * @param {number} startReal Partie réelle de la position initiale z.
 * @param {number} startImaginary Partie imaginaire de la position initiale z.
 * @param {number} parameterReal Partie réelle du paramètre c.
 * @param {number} parameterImaginary Partie imaginaire du paramètre c.
 * @param {number} maxIterations Limite d'itérations.
 * @returns {number} Itérations avant échappement, ou la limite si le point reste borné.
 */
export function juliaEscapeIterations(
    startReal,
    startImaginary,
    parameterReal,
    parameterImaginary,
    maxIterations = MAX_ITERATIONS,
) {
    return iterateJuliaPoint(
        startReal,
        startImaginary,
        parameterReal,
        parameterImaginary,
        maxIterations,
    ).iterations;
}

/**
 * Calcule le paramètre animé c et y mélange la position normalisée du pointeur.
 * @param {number} timeSeconds Temps écoulé depuis le début de l'animation.
 * @param {number} pointerReal Position horizontale du pointeur comprise entre -1 et 1.
 * @param {number} pointerImaginary Position verticale du pointeur comprise entre -1 et 1.
 * @returns {{real: number, imaginary: number}} Paramètre complexe c.
 */
export function juliaParameter(timeSeconds, pointerReal = 0, pointerImaginary = 0) {
    const boundedPointerReal = Math.max(-1, Math.min(1, pointerReal));
    const boundedPointerImaginary = Math.max(-1, Math.min(1, pointerImaginary));

    return {
        real: PARAMETER_RADIUS * Math.cos(timeSeconds * 0.45) +
            boundedPointerReal * POINTER_FACTOR,
        imaginary: PARAMETER_RADIUS * Math.sin(timeSeconds * 0.37) +
            boundedPointerImaginary * POINTER_FACTOR,
    };
}

/**
 * Retourne le seuil normalisé de la matrice Bayer 8×8.
 * @param {number} x Coordonnée horizontale du pixel.
 * @param {number} y Coordonnée verticale du pixel.
 * @returns {number} Seuil compris entre 0 et 1.
 */
export function bayerThreshold(x, y) {
    return (BAYER_8X8[(y & 7) * 8 + (x & 7)] + 0.5) / 64;
}

/**
 * Sélectionne une couleur Lava-GB selon l'intensité et le seuil Bayer.
 * @param {number} intensity Intensité normalisée du pixel.
 * @param {number} x Coordonnée horizontale du pixel.
 * @param {number} y Coordonnée verticale du pixel.
 * @returns {number} Index de couleur compris entre 0 et 2.
 */
export function paletteIndex(intensity, x, y) {
    const scaledIntensity = Math.max(0, Math.min(1, intensity)) * 3;
    return Math.min(2, Math.floor(scaledIntensity + bayerThreshold(x, y)));
}

/**
 * Convertit une couleur hexadécimale en composantes RGB.
 * @param {string} hex Couleur au format #rrggbb.
 * @returns {number[]} Composantes rouge, verte et bleue.
 */
function hexToRgb(hex) {
    const value = Number.parseInt(hex.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/**
 * Prépare le canvas, le rendu animé, le pointeur et les commandes de mouvement.
 * @param {HTMLCanvasElement} canvas Surface de rendu de la fractale.
 * @returns {void}
 */
function startJuliaAnimation(canvas) {
    const width = 320;
    const height = 180;
    const zoom = 2;
    const minDimension = Math.min(width, height) * 0.5 * zoom;
    const motionToggle = document.querySelector("[data-motion-toggle]");

    if (!motionToggle) {
        throw new Error("Le contrôle de mouvement du fond Julia est absent.");
    }

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
        throw new Error("Impossible d'initialiser le canvas de la fractale Julia.");
    }

    const pixels = context.createImageData(width, height);
    const realCoordinates = Float64Array.from(
        { length: width },
        (_, x) => (x - width * 0.5) / minDimension,
    );
    const imaginaryCoordinates = Float64Array.from(
        { length: height },
        (_, y) => (y - height * 0.5) / minDimension,
    );
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animationFrame = null;
    let animationStart = null;
    let lastRender = -FRAME_INTERVAL;
    let isRunning = false;
    let hasPointer = false;
    let pointerReal = 0;
    let pointerImaginary = 0;

    /**
     * Recalcule l'image et applique les couleurs Lava-GB avec le tramage Bayer.
     * @param {number} timeSeconds Temps écoulé depuis le début de l'animation.
     * @returns {void}
     */
    function renderFrame(timeSeconds) {
        const parameter = juliaParameter(
            timeSeconds,
            hasPointer ? pointerReal : 0,
            hasPointer ? pointerImaginary : 0,
        );
        pixels.data.fill(0);

        for (let y = 0; y < height; y += 1) {
            const startImaginary = imaginaryCoordinates[y];

            for (let x = 0; x < width; x += 1) {
                const startReal = realCoordinates[x];
                const { iterations, magnitudeSquared } = iterateJuliaPoint(
                    startReal,
                    startImaginary,
                    parameter.real,
                    parameter.imaginary,
                    MAX_ITERATIONS,
                );
                if (iterations === MAX_ITERATIONS) {
                    continue;
                }

                const smoothIterations = iterations + 1 -
                    Math.log(Math.log(magnitudeSquared) * 0.5) / Math.log(EXPONENT);

                const intensity = 0.5 + 0.5 * Math.sin(smoothIterations * 0.8 - timeSeconds * 1.5);
                const colorOffset = paletteIndex(intensity, x, y) * 3;
                const pixel = (y * width + x) * 4;
                pixels.data[pixel] = PALETTE_RGB[colorOffset];
                pixels.data[pixel + 1] = PALETTE_RGB[colorOffset + 1];
                pixels.data[pixel + 2] = PALETTE_RGB[colorOffset + 2];
                pixels.data[pixel + 3] = 255;
            }
        }

        context.putImageData(pixels, 0, 0);
    }

    /**
     * Convertit les coordonnées du pointeur en paramètres complexes bornés.
     * @param {PointerEvent} event Événement de déplacement du pointeur.
     * @returns {void}
     */
    function updatePointer(event) {
        const bounds = canvas.getBoundingClientRect();
        if (bounds.width === 0 || bounds.height === 0) {
            return;
        }

        pointerReal = Math.max(
            -1,
            Math.min(1, ((event.clientX - bounds.left) / bounds.width) * 2 - 1),
        );
        pointerImaginary = Math.max(
            -1,
            Math.min(1, ((event.clientY - bounds.top) / bounds.height) * 2 - 1),
        );
        hasPointer = true;
    }

    /**
     * Retire l'influence du pointeur lorsque celui-ci quitte le canvas.
     * @returns {void}
     */
    function clearPointer() {
        hasPointer = false;
        pointerReal = 0;
        pointerImaginary = 0;
    }

    /**
     * Planifie les rendus à fréquence limitée et fait évoluer le paramètre c.
     * @param {number} timestamp Horodatage du navigateur en millisecondes.
     * @returns {void}
     */
    function animate(timestamp) {
        animationFrame = null;
        if (!isRunning) {
            return;
        }
        if (document.hidden) {
            return;
        }

        if (animationStart === null) {
            animationStart = timestamp;
        }

        const elapsed = timestamp - animationStart;
        if (elapsed - lastRender >= FRAME_INTERVAL) {
            renderFrame(elapsed / 1000);
            lastRender = elapsed;
        }

        animationFrame = window.requestAnimationFrame(animate);
    }

    /**
     * Suspend ou reprend la boucle selon la visibilité de l'onglet.
     * @returns {void}
     */
    function handleVisibilityChange() {
        if (document.hidden) {
            if (animationFrame !== null) {
                window.cancelAnimationFrame(animationFrame);
                animationFrame = null;
            }
            return;
        }

        if (isRunning && animationFrame === null) {
            animationFrame = window.requestAnimationFrame(animate);
        }
    }

    /**
     * Démarre le cycle animé sans empiler plusieurs boucles.
     * @returns {void}
     */
    function resumeAnimation() {
        if (isRunning) {
            return;
        }

        isRunning = true;
        animationStart = null;
        lastRender = -FRAME_INTERVAL;
        motionToggle.setAttribute("aria-pressed", "false");
        motionToggle.textContent = "Mettre en pause";
        if (!document.hidden) {
            animationFrame = window.requestAnimationFrame(animate);
        }
    }

    /**
     * Arrête le cycle animé et annule le prochain rendu planifié.
     * @returns {void}
     */
    function pauseAnimation() {
        isRunning = false;
        if (animationFrame !== null) {
            window.cancelAnimationFrame(animationFrame);
            animationFrame = null;
        }

        motionToggle.setAttribute("aria-pressed", "true");
        motionToggle.textContent = "Reprendre l'animation";
    }

    renderFrame(0);

    if (motionPreference.matches) {
        motionToggle.hidden = true;
        return;
    }

    canvas.addEventListener("pointermove", updatePointer);
    canvas.addEventListener("pointerleave", clearPointer);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    motionToggle.addEventListener("click", () => {
        if (isRunning) {
            pauseAnimation();
        } else {
            resumeAnimation();
        }
    });

    resumeAnimation();
}

if (typeof document !== "undefined") {
    document
        .querySelectorAll("[data-julia-background]")
        .forEach(startJuliaAnimation);
}
