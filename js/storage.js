/**
 * Storage module - 处理本地存储，保存检查进度
 */

const Storage = {
    KEYS: {
        PROGRESS: 'word_checker_progress',
        RESULTS: 'word_checker_results',
        SETTINGS: 'word_checker_settings',
        CACHE: 'word_checker_cache'
    },

    /**
     * 保存检查进度
     */
    saveProgress(data) {
        const progress = {
            currentIndex: data.currentIndex,
            knownWords: Array.from(data.knownWords),
            unknownWords: Array.from(data.unknownWords),
            selectedSheets: data.selectedSheets,
            mode: data.mode,
            timestamp: Date.now()
        };
        localStorage.setItem(this.KEYS.PROGRESS, JSON.stringify(progress));
    },

    /**
     * 获取保存的进度
     */
    getProgress() {
        const saved = localStorage.getItem(this.KEYS.PROGRESS);
        if (!saved) return null;

        try {
            const progress = JSON.parse(saved);
            // 检查是否过期（7天）
            if (Date.now() - progress.timestamp > 7 * 24 * 60 * 60 * 1000) {
                this.clearProgress();
                return null;
            }
            return progress;
        } catch (e) {
            this.clearProgress();
            return null;
        }
    },

    /**
     * 清除进度
     */
    clearProgress() {
        localStorage.removeItem(this.KEYS.PROGRESS);
    },

    /**
     * 保存最终结果
     */
    saveResults(results) {
        const data = {
            ...results,
            timestamp: Date.now()
        };
        localStorage.setItem(this.KEYS.RESULTS, JSON.stringify(data));
    },

    /**
     * 获取历史结果
     */
    getResults() {
        const saved = localStorage.getItem(this.KEYS.RESULTS);
        return saved ? JSON.parse(saved) : null;
    },

    /**
     * 保存设置
     */
    saveSettings(settings) {
        localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify(settings));
    },

    /**
     * 获取设置
     */
    getSettings() {
        const saved = localStorage.getItem(this.KEYS.SETTINGS);
        return saved ? JSON.parse(saved) : { mode: 'word-only' };
    },

    /**
     * 保存单词表缓存
     */
    saveWordsCache(sheets, words) {
        const cache = {
            sheets: sheets,
            words: words,
            timestamp: Date.now()
        };
        localStorage.setItem(this.KEYS.CACHE, JSON.stringify(cache));
    },

    /**
     * 获取单词表缓存
     */
    getWordsCache(sheets) {
        const saved = localStorage.getItem(this.KEYS.CACHE);
        if (!saved) return null;

        try {
            const cache = JSON.parse(saved);

            // 检查是否是相同的sheet组合
            if (JSON.stringify(cache.sheets.sort()) !== JSON.stringify(sheets.sort())) {
                return null;
            }

            return cache;
        } catch (e) {
            return null;
        }
    },

    /**
     * 清除缓存
     */
    clearCache() {
        localStorage.removeItem(this.KEYS.CACHE);
    },

    /**
     * 获取缓存信息（用于显示）
     */
    getCacheInfo() {
        const saved = localStorage.getItem(this.KEYS.CACHE);
        if (!saved) return null;

        try {
            const cache = JSON.parse(saved);
            return {
                wordCount: cache.words.length,
                timestamp: cache.timestamp,
                date: new Date(cache.timestamp).toLocaleDateString('zh-CN')
            };
        } catch (e) {
            return null;
        }
    }
};
