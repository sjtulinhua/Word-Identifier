/**
 * Main Application - 单词检查器主逻辑
 */

class WordChecker {
    constructor() {
        this.words = [];
        this.currentIndex = 0;
        this.maxReachedIndex = 0;  // 记录浏览过的最远位置
        this.knownWords = new Set();
        this.unknownWords = new Set();
        this.selectedSheets = [];
        this.mode = 'word-only';
        this.history = [];  // 操作历史记录

        this.init();
    }

    init() {
        this.cacheElements();
        this.bindEvents();
        this.checkCacheStatus();
        this.checkSavedProgress();
        this.loadSettings();
    }

    cacheElements() {
        // Screens
        this.screens = {
            start: document.getElementById('start-screen'),
            loading: document.getElementById('loading-screen'),
            check: document.getElementById('check-screen'),
            result: document.getElementById('result-screen')
        };

        // Start screen elements
        this.startBtn = document.getElementById('start-btn');
        this.resumePrompt = document.getElementById('resume-prompt');
        this.resumeBtn = document.getElementById('resume-btn');
        this.restartBtn = document.getElementById('restart-btn');
        this.modeButtons = document.querySelectorAll('.mode-btn');
        this.sheetCheckboxes = document.querySelectorAll('.sheet-option input');
        this.cacheText = document.getElementById('cache-text');
        this.refreshCacheBtn = document.getElementById('refresh-cache-btn');

        // Loading screen elements
        this.loadingProgress = document.getElementById('loading-progress');

        // Check screen elements
        this.currentIndexEl = document.getElementById('current-index');
        this.totalWordsEl = document.getElementById('total-words');
        this.progressFill = document.getElementById('progress-fill');
        this.knownCountEl = document.getElementById('known-count');
        this.unknownCountEl = document.getElementById('unknown-count');
        this.wordCard = document.getElementById('word-card');
        this.wordRank = document.getElementById('word-rank');
        this.wordText = document.getElementById('word-text');
        this.wordMeaning = document.getElementById('word-meaning');
        this.wordContext = document.getElementById('word-context');
        this.wordMetadata = document.getElementById('word-metadata');
        this.wordFrequency = document.getElementById('word-frequency');
        this.wordYears = document.getElementById('word-years');
        this.wordExpertNote = document.getElementById('word-expert-note');
        this.frequencyItem = document.getElementById('frequency-item');
        this.yearsItem = document.getElementById('years-item');
        this.expertNoteItem = document.getElementById('expert-note-item');
        this.knownBtn = document.getElementById('known-btn');
        this.unknownBtn = document.getElementById('unknown-btn');
        this.showBtn = document.getElementById('show-meaning-btn');  // 修复ID匹配
        this.prevBtn = document.getElementById('prev-btn');
        this.nextBtn = document.getElementById('next-btn');
        this.undoBtn = document.getElementById('undo-btn');

        // Result screen elements
        this.resultTotal = document.getElementById('result-total');
        this.resultKnown = document.getElementById('result-known');
        this.resultUnknown = document.getElementById('result-unknown');
        this.masteryRate = document.getElementById('mastery-rate');
        this.rateCircle = document.getElementById('rate-circle');
        this.unknownWordsCount = document.getElementById('unknown-words-count');
        this.unknownWordsList = document.getElementById('unknown-words-list');
        this.filterInput = document.getElementById('filter-input');
        this.exportBtn = document.getElementById('export-btn');
        this.reviewUnknownBtn = document.getElementById('review-unknown-btn');
        this.newCheckBtn = document.getElementById('new-check-btn');
    }

    bindEvents() {
        // Start screen
        this.startBtn.addEventListener('click', () => this.startCheck());
        this.resumeBtn?.addEventListener('click', () => this.resumeCheck());
        this.restartBtn?.addEventListener('click', () => this.startNewCheck());

        // Cache refresh
        this.refreshCacheBtn?.addEventListener('click', () => {
            if (confirm('确定要重新从Google Sheets加载单词表吗？这将清除当前缓存。')) {
                Storage.clearCache();
                this.checkCacheStatus();
                alert('缓存已清除！下次开始检查时将重新加载。');
            }
        });

        // Mode selection
        this.modeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                this.modeButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.mode = btn.dataset.mode;
                Storage.saveSettings({ mode: this.mode });
            });
        });

        // Check screen - action buttons
        this.knownBtn.addEventListener('click', () => this.markAsKnown());
        this.unknownBtn.addEventListener('click', () => this.markAsUnknown());
        this.showBtn.addEventListener('click', () => this.toggleMeaning());

        // Navigation buttons
        this.prevBtn.addEventListener('click', () => this.previousWord());
        this.nextBtn.addEventListener('click', () => this.nextWord());
        this.undoBtn.addEventListener('click', () => this.undo());

        // Keyboard shortcuts
        // 设计理念：默认所有单词都认识，Enter键切换认识/不认识状态
        // → 下一个，← 上一个，Enter 切换状态，空格 显示释义
        document.addEventListener('keydown', (e) => {
            if (this.screens.check.classList.contains('active')) {
                if (e.key === 'ArrowRight') {
                    // 右方向键：前进到下一个单词（不改变状态）
                    e.preventDefault();
                    this.nextWord();
                } else if (e.key === 'Enter') {
                    // 确认键：切换当前单词的认识/不认识状态
                    e.preventDefault();
                    this.toggleUnknown();
                } else if (e.key === 'ArrowLeft') {
                    // 左方向键：返回上一个单词
                    e.preventDefault();
                    this.previousWord();
                } else if (e.key === ' ') {
                    // 空格：显示/隐藏释义
                    e.preventDefault();
                    this.toggleMeaning();
                }
            }
        });

        // Result screen
        this.filterInput?.addEventListener('input', (e) => this.filterUnknownWords(e.target.value));
        this.exportBtn?.addEventListener('click', () => this.exportUnknownWords());
        this.reviewUnknownBtn?.addEventListener('click', () => this.reviewUnknown());
        this.newCheckBtn?.addEventListener('click', () => this.startNewCheck());
    }

    checkSavedProgress() {
        const progress = Storage.getProgress();
        if (progress && progress.currentIndex > 0) {
            this.resumePrompt.classList.remove('hidden');
        }
    }

    loadSettings() {
        const settings = Storage.getSettings();
        this.mode = settings.mode || 'word-only';

        this.modeButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === this.mode);
        });
    }

    showScreen(screenName) {
        Object.values(this.screens).forEach(screen => screen.classList.remove('active'));
        this.screens[screenName].classList.add('active');
    }

    getSelectedSheets() {
        const selected = [];
        this.sheetCheckboxes.forEach(checkbox => {
            if (checkbox.checked) {
                selected.push(checkbox.value);
            }
        });
        return selected;
    }

    checkCacheStatus() {
        const cacheInfo = Storage.getCacheInfo();

        if (cacheInfo) {
            this.cacheText.textContent = `已缓存 ${cacheInfo.wordCount} 个单词 (更新于 ${cacheInfo.date})`;
            this.refreshCacheBtn.classList.remove('hidden');
        } else {
            this.cacheText.textContent = '暂无缓存，首次使用需从网络加载';
            this.refreshCacheBtn.classList.add('hidden');
        }
    }

    async startCheck(forceRefresh = false) {
        this.selectedSheets = this.getSelectedSheets();

        if (this.selectedSheets.length === 0) {
            alert('请至少选择一个单词表！');
            return;
        }

        this.showScreen('loading');

        try {
            // 优先使用缓存
            if (!forceRefresh) {
                const cache = Storage.getWordsCache(this.selectedSheets);
                if (cache) {
                    console.log('使用缓存，单词数量:', cache.words.length);
                    this.words = cache.words;
                    this.loadingProgress.textContent = `从缓存加载 ${this.words.length} 个单词`;

                    setTimeout(() => {
                        this.currentIndex = 0;
                        this.maxReachedIndex = 0;
                        this.knownWords.clear();
                        this.unknownWords.clear();
                        this.history = [];
                        this.showCheckScreen();
                    }, 300);
                    return;
                }
            }

            // 从Google Sheets加载
            console.log('从Google Sheets加载单词...');
            this.words = await Sheets.loadMultipleSheets(
                this.selectedSheets,
                (progress) => {
                    console.log('进度:', progress);
                    this.loadingProgress.textContent = progress;
                }
            );

            console.log('加载完成，单词数量:', this.words.length);

            if (this.words.length === 0) {
                alert('未能加载任何单词，请检查单词表是否公开分享。');
                this.showScreen('start');
                return;
            }

            // 保存到缓存
            Storage.saveWordsCache(this.selectedSheets, this.words);
            console.log('已保存到缓存');
            this.checkCacheStatus();  // 更新缓存状态显示

            this.loadingProgress.textContent = `已加载 ${this.words.length} 个单词`;

            // 短暂延迟后进入检查界面
            console.log('准备跳转到检查界面...');
            setTimeout(() => {
                console.log('执行跳转...');
                this.currentIndex = 0;
                this.maxReachedIndex = 0;
                this.knownWords.clear();
                this.unknownWords.clear();
                this.history = [];
                this.showCheckScreen();
                console.log('跳转完成');
            }, 500);

        } catch (error) {
            console.error('Failed to load words:', error);
            alert('加载单词表失败，请检查网络连接和单词表权限。');
            this.showScreen('start');
        }
    }

    async resumeCheck() {
        const progress = Storage.getProgress();
        if (!progress) {
            this.startNewCheck();
            return;
        }

        this.selectedSheets = progress.selectedSheets;
        this.mode = progress.mode;

        this.showScreen('loading');

        try {
            this.words = await Sheets.loadMultipleSheets(
                this.selectedSheets,
                (msg) => { this.loadingProgress.textContent = msg; }
            );

            this.currentIndex = progress.currentIndex;
            this.knownWords = new Set(progress.knownWords);
            this.unknownWords = new Set(progress.unknownWords);

            setTimeout(() => {
                this.showCheckScreen();
            }, 300);

        } catch (error) {
            console.error('Failed to resume:', error);
            alert('恢复进度失败，将开始新的检查。');
            this.startNewCheck();
        }
    }

    startNewCheck() {
        Storage.clearProgress();
        this.currentIndex = 0;
        this.knownWords.clear();
        this.unknownWords.clear();
        this.resumePrompt.classList.add('hidden');
        this.showScreen('start');
    }

    showCheckScreen() {
        this.showScreen('check');
        this.totalWordsEl.textContent = this.words.length;
        this.updateProgress();
        this.updateNavigationButtons();  // 初始化导航按钮状态
        this.showCurrentWord();

        // 根据模式设置是否显示释义按钮
        if (this.mode === 'word-meaning') {
            this.showBtn.classList.add('hidden');
        } else {
            this.showBtn.classList.remove('hidden');
        }
    }

    showCurrentWord() {
        if (this.currentIndex >= this.words.length) {
            this.showResults();
            return;
        }

        const word = this.words[this.currentIndex];

        this.wordRank.textContent = `#${word.rank || this.currentIndex + 1}`;
        this.wordText.textContent = word.word;
        this.wordMeaning.textContent = word.meaning || '暂无释义';

        if (word.context) {
            this.wordContext.textContent = word.context;
            this.wordContext.classList.remove('hidden');
        } else {
            this.wordContext.classList.add('hidden');
        }

        // 根据模式决定是否显示释义
        if (this.mode === 'word-meaning') {
            this.wordMeaning.classList.remove('hidden');
        } else {
            this.wordMeaning.classList.add('hidden');
        }

        // 显示额外字段（如果存在）
        this.updateMetadata(word);

        // 添加动画效果
        this.wordCard.style.animation = 'none';
        this.wordCard.offsetHeight; // 触发重绘
        this.wordCard.style.animation = 'fadeIn 0.3s ease';

        // 更新最远到达位置（只在向前浏览时更新）
        if (this.currentIndex > this.maxReachedIndex) {
            this.maxReachedIndex = this.currentIndex;
        }

        // 更新单词卡片的视觉状态（是否被标记为不认识）
        this.updateWordCardState();

        // 更新进度显示（确保实时反映最远位置）
        this.updateProgress();
    }

    updateMetadata(word) {
        // 检查是否有任何额外字段
        let hasMetadata = false;

        // 词频
        if (word.frequency) {
            this.wordFrequency.textContent = word.frequency;
            this.frequencyItem.classList.remove('hidden');
            hasMetadata = true;
        } else {
            this.frequencyItem.classList.add('hidden');
        }

        // 出现年份
        if (word.years || word.yearsAppear) {
            this.wordYears.textContent = word.years || word.yearsAppear;
            this.yearsItem.classList.remove('hidden');
            hasMetadata = true;
        } else {
            this.yearsItem.classList.add('hidden');
        }

        // 专家建议
        if (word.expertNote || word.expert_note) {
            this.wordExpertNote.textContent = word.expertNote || word.expert_note;
            this.expertNoteItem.classList.remove('hidden');
            hasMetadata = true;
        } else {
            this.expertNoteItem.classList.add('hidden');
        }

        // 显示或隐藏整个元数据区域
        if (hasMetadata) {
            this.wordMetadata.classList.remove('hidden');
        } else {
            this.wordMetadata.classList.add('hidden');
        }
    }

    updateWordCardState() {
        // 检查当前单词是否被标记为不认识
        const currentWord = this.words[this.currentIndex];
        if (currentWord && this.unknownWords.has(currentWord.word)) {
            this.wordCard.classList.add('unknown-word');
        } else {
            this.wordCard.classList.remove('unknown-word');
        }
    }

    toggleMeaning() {
        this.wordMeaning.classList.toggle('hidden');
    }

    markAsKnown() {
        const word = this.words[this.currentIndex];
        if (word) {
            this.knownWords.add(word.word);
            this.unknownWords.delete(word.word);
            this.history.push({ index: this.currentIndex, action: 'known' });
        }
        this.goToNextWord();
    }

    markAsUnknown() {
        const word = this.words[this.currentIndex];
        if (word) {
            this.unknownWords.add(word.word);
            this.knownWords.delete(word.word);
            this.history.push({ index: this.currentIndex, action: 'unknown' });
        }
        // 停留在当前单词，不自动前进
        this.updateProgress();
        this.updateNavigationButtons();
        this.updateWordCardState();  // 更新单词卡片的视觉状态
        this.saveProgress();
    }

    toggleUnknown() {
        // Enter键切换当前单词的认识/不认识状态
        const word = this.words[this.currentIndex];
        if (!word) return;

        if (this.unknownWords.has(word.word)) {
            // 当前是不认识 -> 切换为认识（移除不认识标记）
            this.unknownWords.delete(word.word);
            this.history.push({ index: this.currentIndex, action: 'toggle-to-known' });
        } else {
            // 当前是认识（默认）-> 切换为不认识
            this.unknownWords.add(word.word);
            this.knownWords.delete(word.word);
            this.history.push({ index: this.currentIndex, action: 'toggle-to-unknown' });
        }

        // 停留在当前单词
        this.updateProgress();
        this.updateNavigationButtons();
        this.updateWordCardState();
        this.saveProgress();
    }

    goToNextWord() {
        // 自动前进到下一个单词（标记后的行为）
        this.currentIndex++;
        this.updateProgress();
        this.saveProgress();
        this.updateNavigationButtons();

        if (this.currentIndex >= this.words.length) {
            this.showResults();
        } else {
            this.showCurrentWord();
        }
    }

    previousWord() {
        if (this.currentIndex > 0) {
            this.currentIndex--;
            this.showCurrentWord();
            this.updateNavigationButtons();
        }
    }

    nextWord() {
        if (this.currentIndex < this.words.length - 1) {
            this.currentIndex++;
            this.showCurrentWord();
            this.updateNavigationButtons();
        } else if (this.currentIndex === this.words.length - 1) {
            // 最后一个单词，前进到结果页
            this.currentIndex++;
            this.showResults();
        }
    }

    undo() {
        if (this.history.length === 0) return;

        const lastAction = this.history.pop();
        const word = this.words[lastAction.index].word;

        // 移除标记
        this.knownWords.delete(word);
        this.unknownWords.delete(word);

        // 返回到该单词
        this.currentIndex = lastAction.index;
        this.showCurrentWord();
        this.updateProgress();
        this.updateNavigationButtons();
    }

    updateNavigationButtons() {
        // 更新导航按钮的禁用状态
        this.prevBtn.disabled = this.currentIndex === 0;
        this.nextBtn.disabled = this.currentIndex >= this.words.length;
        this.undoBtn.disabled = this.history.length === 0;
    }

    updateProgress() {
        // 进度基于最远到达的位置，而不是当前位置
        // 使用 +1 使其从 1 开始计数（用户友好）
        const maxReached = this.maxReachedIndex + 1;
        const progress = (maxReached / this.words.length) * 100;
        this.currentIndexEl.textContent = maxReached;
        this.progressFill.style.width = `${progress}%`;
        // 认识的单词 = 总数 - 不认识的单词（默认全部认识）
        const knownCount = this.words.length - this.unknownWords.size;
        this.knownCountEl.textContent = knownCount;
        this.unknownCountEl.textContent = this.unknownWords.size;
    }

    saveProgress() {
        Storage.saveProgress({
            currentIndex: this.currentIndex,
            knownWords: this.knownWords,
            unknownWords: this.unknownWords,
            selectedSheets: this.selectedSheets,
            mode: this.mode
        });
    }

    showResults() {
        Storage.clearProgress();
        this.showScreen('result');

        const total = this.words.length;
        const unknown = this.unknownWords.size;
        // 设计理念：默认所有单词都认识，只有标记为不认识的才是不认识
        // 认识的单词 = 总数 - 不认识的单词
        const known = total - unknown;
        const rate = total > 0 ? Math.round((known / total) * 100) : 0;

        this.resultTotal.textContent = total;
        this.resultKnown.textContent = known;
        this.resultUnknown.textContent = unknown;
        this.masteryRate.textContent = `${rate}%`;
        this.unknownWordsCount.textContent = unknown;

        // 动画显示掌握率圆环
        setTimeout(() => {
            const circumference = 2 * Math.PI * 45;
            const offset = circumference - (rate / 100) * circumference;
            this.rateCircle.style.strokeDashoffset = offset;
        }, 100);

        // 显示未掌握单词列表
        this.renderUnknownWordsList();

        // 保存结果
        Storage.saveResults({
            total,
            known,
            unknown,
            rate,
            unknownWords: this.getUnknownWordsDetails()
        });
    }

    getUnknownWordsDetails() {
        return this.words.filter(w => this.unknownWords.has(w.word));
    }

    renderUnknownWordsList(filter = '') {
        const unknownDetails = this.getUnknownWordsDetails();
        const filtered = filter
            ? unknownDetails.filter(w =>
                w.word.toLowerCase().includes(filter.toLowerCase()) ||
                w.meaning.includes(filter)
            )
            : unknownDetails;

        this.unknownWordsList.innerHTML = filtered.map(word => `
            <div class="word-item">
                <span class="word-item-word">${word.word}</span>
                <span class="word-item-meaning">${word.meaning}</span>
            </div>
        `).join('');

        if (filtered.length === 0) {
            this.unknownWordsList.innerHTML = `
                <div class="word-item" style="justify-content: center; color: var(--text-muted);">
                    ${filter ? '没有匹配的单词' : '太棒了！你已掌握所有单词！ 🎉'}
                </div>
            `;
        }
    }

    filterUnknownWords(query) {
        this.renderUnknownWordsList(query);
    }

    exportUnknownWords() {
        const unknownDetails = this.getUnknownWordsDetails();

        if (unknownDetails.length === 0) {
            alert('没有未掌握的单词可导出！');
            return;
        }

        // 创建 CSV 内容
        const headers = ['单词', '释义', '排名', '例句'];
        const rows = unknownDetails.map(w => [
            w.word,
            w.meaning,
            w.rank || '',
            w.context || ''
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        // 下载文件
        const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `未掌握单词_${new Date().toLocaleDateString('zh-CN')}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    reviewUnknown() {
        const unknownDetails = this.getUnknownWordsDetails();

        if (unknownDetails.length === 0) {
            alert('没有未掌握的单词需要复习！');
            return;
        }

        // 用未掌握的单词重新开始检查
        this.words = unknownDetails;
        this.currentIndex = 0;
        this.knownWords.clear();
        this.unknownWords.clear();
        this.showCheckScreen();
    }
}

// Add SVG gradient definition for the mastery rate circle
document.body.insertAdjacentHTML('beforeend', `
    <svg class="svg-defs" aria-hidden="true">
        <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#6366f1"/>
                <stop offset="100%" stop-color="#8b5cf6"/>
            </linearGradient>
        </defs>
    </svg>
`);

// Initialize the app
const app = new WordChecker();
