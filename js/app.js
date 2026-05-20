// --- STORAGE ENGINE ---
const Store = {
    async saveStats(stats) {
        localStorage.setItem('math_game_stats', JSON.stringify(stats));
    },

    async getStats() {
        const cached = localStorage.getItem('math_game_stats');
        const defaultStats = { records: {} };
        try {
            return cached ? JSON.parse(cached) : defaultStats;
        } catch(e) {
            return defaultStats;
        }
    },

    async saveTheme(theme) {
        localStorage.setItem('math_theme_local', JSON.stringify(theme));
    },

    async getTheme() {
        const cached = localStorage.getItem('math_theme_local');
        try {
            return cached ? JSON.parse(cached) : { themeName: 'modern_dark' };
        } catch(e) {
            return { themeName: 'modern_dark' };
        }
    }
};

// --- APP LOGIC ---
const initApp = async () => {
    // UI Elements
    const screens = {
        category: document.getElementById('category-screen'),
        mode: document.getElementById('mode-screen'),
        game: document.getElementById('game-screen'),
        result: document.getElementById('result-screen')
    };

    const categoryCards = document.querySelectorAll('#category-screen .diff-card');
    const backBtn = document.querySelector('.back-btn');
    const exitBtn = document.querySelector('.exit-btn');
    const restartBtn = document.getElementById('restart-btn');
    const menuBtn = document.getElementById('menu-btn');
    const startGameBtn = document.getElementById('start-game-btn');
    
    // Mode Config Elements
    const diffOpts = document.querySelectorAll('.diff-opt');
    const customTimerInput = document.getElementById('custom-timer');
    const toggleTimedBtn = document.getElementById('toggle-timed');
    const modeOpts = document.querySelectorAll('.mode-opt');
    
    // Game Play Elements
    const questionText = document.getElementById('question-text');
    const choiceContainer = document.getElementById('choice-container');
    const textContainer = document.getElementById('text-container');
    const answerInput = document.getElementById('answer-input');
    
    const scoreElement = document.getElementById('score');
    const levelIndicator = document.getElementById('level-indicator');
    const timerProgress = document.getElementById('timer-progress');
    const timerWrapper = document.getElementById('timer-wrapper');
    const finalScoreElement = document.getElementById('final-score');
    const highScoreMsg = document.getElementById('high-score-msg');
    
    const statsBtn = document.getElementById('stats-btn');
    const statsModal = document.getElementById('stats-modal');
    const closeStats = document.getElementById('close-stats');
    const statsContent = document.getElementById('stats-content');
    const toggleCustomizer = document.getElementById('toggle-customizer');
    const closeCustomizer = document.getElementById('close-customizer');
    const customizerPanel = document.getElementById('customizer-panel');
    const themeLink = document.getElementById('theme-link');
    const presetBtns = document.querySelectorAll('.preset-btn');
    const configAppName = document.getElementById('config-app-name');
    const configAppSub = document.getElementById('config-app-sub');
    const displayAppName = document.querySelector('.logo-text h1');
    const displayAppSub = document.querySelector('.logo-text p');

    let gameState = {
        category: 'add',
        difficulty: 1,
        isTimed: true,
        maxTime: 10,
        inputMode: 'choice',
        score: 0,
        level: 1,
        streak: 0,
        timer: 10,
        currentAnswer: 0,
        timerInterval: null,
        isGameOver: false
    };

    // --- IDENTITY CONFIG ---
    const updateIdentity = (name, sub) => {
        if (name) displayAppName.innerText = name;
        if (sub) displayAppSub.innerText = sub;
    };

    configAppName.oninput = () => {
        updateIdentity(configAppName.value, null);
        saveFullConfig();
    };

    configAppSub.oninput = () => {
        updateIdentity(null, configAppSub.value);
        saveFullConfig();
    };

    const saveFullConfig = async () => {
        const theme = await Store.getTheme();
        theme.appName = configAppName.value;
        theme.appSub = configAppSub.value;
        Store.saveTheme(theme);
    };

    const switchScreen = (screenName) => {
        Object.values(screens).forEach(s => s && s.classList.remove('active'));
        if (screens[screenName]) screens[screenName].classList.add('active');
        if (screenName === 'game' && gameState.inputMode === 'text') {
            setTimeout(() => answerInput.focus(), 100);
        }
    };

    // Floating Score Animation
    const showFloatingPoint = (points, isPositive) => {
        const container = document.querySelector('.question-container');
        const el = document.createElement('div');
        el.className = `floating-point ${isPositive ? 'pos' : 'neg'}`;
        el.innerText = (isPositive ? '+' : '') + points;
        container.appendChild(el);
        setTimeout(() => el.remove(), 800);
    };

    // Category Selection
    categoryCards.forEach(card => {
        card.onclick = () => {
            gameState.category = card.dataset.category;
            switchScreen('mode');
        };
    });

    // Difficulty Selection
    diffOpts.forEach(opt => {
        opt.onclick = () => {
            diffOpts.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            gameState.difficulty = parseInt(opt.dataset.diff);
        };
    });

    // Mode Configuration
    toggleTimedBtn.onclick = () => {
        gameState.isTimed = !gameState.isTimed;
        toggleTimedBtn.innerText = gameState.isTimed ? 'Activado' : 'Desactivado';
        toggleTimedBtn.classList.toggle('active', gameState.isTimed);
        customTimerInput.disabled = !gameState.isTimed;
    };

    modeOpts.forEach(opt => {
        opt.onclick = () => {
            modeOpts.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            gameState.inputMode = opt.dataset.mode;
        };
    });

    startGameBtn.onclick = () => {
        gameState.maxTime = parseInt(customTimerInput.value) || 10;
        startGame();
    };

    const startGame = () => {
        gameState.score = 0;
        gameState.level = 1;
        gameState.streak = 0;
        gameState.isGameOver = false;
        timerWrapper.style.display = gameState.isTimed ? 'block' : 'none';
        choiceContainer.style.display = gameState.inputMode === 'choice' ? 'grid' : 'none';
        textContainer.style.display = gameState.inputMode === 'text' ? 'flex' : 'none';
        updateStats(); // Asegurar que los stats se limpien visualmente
        switchScreen('game');
        nextQuestion();
    };

    const nextQuestion = () => {
        if (gameState.isGameOver) return;
        updateStats(); // Actualizar antes de generar
        const { question, answer, options } = generateQuestion(gameState.category, gameState.difficulty, gameState.level);
        gameState.currentAnswer = answer;
        questionText.innerText = question;
        
        if (gameState.inputMode === 'choice') {
            choiceContainer.style.display = 'grid';
            textContainer.style.display = 'none';
            choiceContainer.innerHTML = '';
            options.forEach(opt => {
                const btn = document.createElement('button');
                btn.className = 'option-btn';
                btn.innerText = opt;
                btn.onclick = () => checkAnswer(opt, btn);
                choiceContainer.appendChild(btn);
            });
        } else {
            choiceContainer.style.display = 'none';
            textContainer.style.display = 'flex';
            answerInput.value = '';
            answerInput.focus();
        }

        if (gameState.isTimed) resetTimer();
        updateStats();
    };

    const generateQuestion = (category, diff, level) => {
        let a, b, question, answer;
        
        // --- Escala de dificultad mejorada (Novato a Insano) ---
        const baseRanges = [10, 50, 200, 1000, 5000, 20000];
        const multRanges = [10, 12, 20, 60, 150, 1000];
        const divRanges = [10, 12, 20, 60, 150, 1000];
        const powRanges = [5, 10, 15, 30, 60, 150];
        const sqrtRanges = [10, 30, 100, 250, 600, 2000];

        const range = baseRanges[diff - 1] + (level * (diff * 5));
        const getRandom = (r) => Math.floor(Math.random() * r) + 1;

        let activeCat = category;
        if (activeCat === 'mix') {
            const categories = ['add', 'sub', 'mult', 'div', 'pow', 'sqrt', 'perc', 'frac', 'seq', 'mcm'];
            activeCat = categories[Math.floor(Math.random() * categories.length)];
        }

        switch(activeCat) {
            case 'add':
                a = getRandom(range); b = getRandom(range);
                answer = a + b; question = `${a} + ${b}`;
                break;
            case 'sub':
                a = getRandom(range); b = getRandom(a);
                answer = a - b; question = `${a} - ${b}`;
                break;
            case 'mult':
                a = getRandom(multRanges[diff - 1] + Math.floor(level/2));
                b = getRandom(diff <= 2 ? 10 : 15 + Math.floor(level/4));
                answer = a * b; question = `${a} × ${b}`;
                break;
            case 'div':
                answer = getRandom(divRanges[diff - 1] + Math.floor(level/2));
                b = getRandom(diff <= 2 ? 10 : 15 + Math.floor(level/4));
                a = answer * b; question = `${a} ÷ ${b}`;
                break;
            case 'pow':
                a = getRandom(powRanges[diff - 1]); 
                b = diff >= 4 ? (Math.random() > 0.7 ? 3 : 2) : 2;
                answer = Math.pow(a, b); 
                question = b === 2 ? `${a}²` : `${a}³`;
                break;
            case 'sqrt':
                const root = getRandom(sqrtRanges[diff - 1] + (level * 2));
                a = root * root; answer = root;
                question = `√${a}`;
                break;
            case 'perc':
                // Porcentajes: X% de Y
                const percOptions = [10, 20, 25, 50, 75, 5, 15];
                const perc = percOptions[getRandom(Math.min(diff + 1, percOptions.length)) - 1];
                const base = getRandom(diff * 10) * 10 || 100;
                answer = (perc * base) / 100;
                question = `${perc}% de ${base}`;
                break;
            case 'frac':
                // Fracciones simples: a/b + c/b o simplificación
                const den = getRandom(diff + 2);
                const n1 = getRandom(den * diff);
                const n2 = getRandom(den * diff);
                answer = n1 + n2;
                question = `${n1}/${den} + ${n2}/${den} = ?/${den}`;
                break;
            case 'seq':
                // Sucesiones: a, a+d, a+2d...
                const start = getRandom(20);
                const step = getRandom(diff * 2);
                const seqType = diff >= 3 && Math.random() > 0.7 ? 'mult' : 'add';
                if (seqType === 'add') {
                    const vals = [start, start + step, start + 2 * step, start + 3 * step];
                    answer = start + 4 * step;
                    question = `${vals.join(', ')}, ?`;
                } else {
                    const mStep = getRandom(3) + 1;
                    const vals = [start, start * mStep, start * mStep * mStep];
                    answer = start * mStep * mStep * mStep;
                    question = `${vals.join(', ')}, ?`;
                }
                break;
            case 'mcm':
                // mcm o MCD de dos números
                const v1 = getRandom(diff * 4) + 2;
                const v2 = getRandom(diff * 4) + 2;
                const isMCM = Math.random() > 0.5;
                
                const gcd = (x, y) => (!y ? x : gcd(y, x % y));
                const lcm = (x, y) => (x * y) / gcd(x, y);

                if (isMCM) {
                    answer = lcm(v1, v2);
                    question = `mcm(${v1}, ${v2})`;
                } else {
                    answer = gcd(v1, v2);
                    question = `MCD(${v1}, ${v2})`;
                }
                break;
            case 'expert':
                const xVal = getRandom(10 + (diff * 8));
                const mVal = getRandom(diff * 3) + 1;
                const cVal = getRandom(30 + level);
                const resVal = (mVal * xVal) + cVal;
                question = `${mVal}x + ${cVal} = ${resVal}`;
                answer = xVal;
                break;
        }
        return { question, answer, options: generateOptions(answer) };
    };

    const generateOptions = (answer) => {
        const options = new Set([answer]);
        while(options.size < 4) {
            const range = Math.max(Math.abs(answer) * 0.2, 10);
            const offset = Math.floor(Math.random() * range * 2) - range;
            const fake = answer + Math.round(offset === 0 ? 1 : offset);
            if (!options.has(fake)) options.add(fake);
        }
        return Array.from(options).sort(() => Math.random() - 0.5);
    };

    const checkAnswer = (selected, btn) => {
        if (gameState.isGameOver) return;
        
        const isCorrect = parseInt(selected) === gameState.currentAnswer;

        if (isCorrect) {
            if (gameState.inputMode === 'choice') btn.classList.add('correct');
            
            gameState.streak++;
            const streakBonus = Math.floor(gameState.streak / 5) * 10;
            const points = gameState.isTimed 
                ? Math.floor((gameState.timer / gameState.maxTime) * 100 * gameState.difficulty) 
                : 50 * gameState.difficulty;
            
            const totalGain = Math.floor(points + streakBonus) || 10;
            gameState.score += totalGain;
            gameState.level++;
            
            showFloatingPoint(totalGain, true);
            setTimeout(nextQuestion, 400);
        } else {
            // Penalty instead of Game Over
            gameState.streak = 0;
            const penalty = 20 * gameState.difficulty;
            gameState.score = Math.max(0, gameState.score - penalty);
            showFloatingPoint(penalty, false);

            if (gameState.inputMode === 'choice') {
                btn.classList.add('wrong');
                const allBtns = choiceContainer.querySelectorAll('.option-btn');
                allBtns.forEach(b => {
                    if (parseInt(b.innerText) === gameState.currentAnswer) b.classList.add('correct');
                    b.style.pointerEvents = 'none';
                });
            } else {
                answerInput.classList.add('wrong-input');
                setTimeout(() => answerInput.classList.remove('wrong-input'), 500);
                answerInput.value = '';
            }
            
            setTimeout(nextQuestion, 800);
        }
    };

    // Fluid Text Input Handling
    answerInput.oninput = () => {
        const val = answerInput.value;
        if (val === gameState.currentAnswer.toString()) {
            checkAnswer(val);
        } else if (val.length >= gameState.currentAnswer.toString().length && val !== "" && !gameState.currentAnswer.toString().startsWith(val)) {
             // If wrong and same length, or clearly wrong (doesn't match start)
             checkAnswer(val);
        }
    };

    const resetTimer = () => {
        clearInterval(gameState.timerInterval);
        gameState.timer = gameState.maxTime;
        timerProgress.style.width = '100%';
        gameState.timerInterval = setInterval(() => {
            gameState.timer -= 0.1;
            timerProgress.style.width = `${(gameState.timer / gameState.maxTime) * 100}%`;
            if (gameState.timer <= 0) {
                clearInterval(gameState.timerInterval);
                endGame();
            }
        }, 100);
    };

    const updateStats = () => {
        if (scoreElement) scoreElement.innerHTML = `<i class="fas fa-star" style="color: #fbbf24; margin-right: 8px;"></i>Puntos: ${gameState.score}`;
        if (levelIndicator) levelIndicator.innerHTML = `<i class="fas fa-trophy" style="color: var(--accent); margin-right: 8px;"></i>Nivel: ${gameState.level}`;
    };

    const endGame = async () => {
        if (gameState.isGameOver) return;
        gameState.isGameOver = true;
        clearInterval(gameState.timerInterval);
        switchScreen('result');
        finalScoreElement.innerText = `Puntos: ${gameState.score}`;
        
        const stats = await Store.getStats();
        const categoryKey = `${gameState.category}_${gameState.difficulty}_${gameState.inputMode}_${gameState.isTimed ? 'timed' : 'free'}`;
        
        if (!stats.records[categoryKey] || gameState.score > stats.records[categoryKey]) {
            stats.records[categoryKey] = gameState.score;
            await Store.saveStats(stats);
            highScoreMsg.innerText = "¡NUEVO RÉCORD!";
            highScoreMsg.style.color = "var(--accent)";
        } else {
            highScoreMsg.innerText = `Mejor: ${stats.records[categoryKey]}`;
            highScoreMsg.style.color = "var(--text-muted)";
        }
    };

    // Navigation Back/Exit
    backBtn.onclick = () => switchScreen('category');
    exitBtn.onclick = () => {
        clearInterval(gameState.timerInterval);
        gameState.isGameOver = true;
        switchScreen('category');
    };
    restartBtn.onclick = () => startGame();
    menuBtn.onclick = () => switchScreen('category');

    // Stats & Customizer
    statsBtn.onclick = async () => {
        const stats = await Store.getStats();
        const records = stats.records || {};
        const cats = { add: 'Suma', sub: 'Resta', mult: 'Mult.', div: 'Div.', pow: 'Pot.', sqrt: 'Raíz', mix: 'Mezcla', expert: 'Ecuac.' };
        statsContent.innerHTML = Object.entries(cats).map(([key, name]) => `
            <div class="stat-group">
                <h4>${name}</h4>
                <div class="stat-item"><span>Máximo Score:</span> <span>${Math.max(...Object.keys(records).filter(k => k.startsWith(key)).map(k => records[k] || 0), 0)}</span></div>
            </div>
        `).join('');
        statsModal.classList.add('open');
    };
    closeStats.onclick = () => statsModal.classList.remove('open');
    toggleCustomizer.onclick = () => customizerPanel.classList.add('open');
    closeCustomizer.onclick = () => customizerPanel.classList.remove('open');

    const applyTheme = (theme) => {
        if (!theme || !theme.themeName) return;
        const themePath = `css/themes/${theme.themeName}/main.css`;
        const modularThemes = ['modern_dark', 'minimalist_white', 'industrial_gold', 'luxury_onyx', 'coffee', 'sports_psychology', 'arcane_academy', 'dragon_lair', 'pirate_cove', 'ancient_egypt', 'lava', 'glitch_void', 'neon_jungle', 'ice_kingdom', 'jojos', 'cyberpunk_red', 'abyssal_deep', 'galactic_horizon', 'synthwave', 'samurai', 'rapture', 'gothic', 'emerald_forest', 'cybercore', 'desert_mirage', 'fallout', 'celestial', 'shadow_realm', 'mars_colony', 'liminal_space', 'candy_land', 'viking_runes', 'doodle_sketch', 'toxic_slime'];
        const finalPath = modularThemes.includes(theme.themeName) ? themePath : `css/themes/${theme.themeName}.css`;
        themeLink.href = finalPath;
        document.body.className = `theme-${theme.themeName}`;
        presetBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.theme === theme.themeName));
    };

    presetBtns.forEach(btn => {
        btn.onclick = () => {
            const theme = { themeName: btn.dataset.theme };
            applyTheme(theme);
            Store.saveTheme(theme);
        };
    });

    applyTheme(await Store.getTheme());
};

initApp();
