/**
 * Google Sheets module - 从公开的 Google Sheets 加载数据
 */

const Sheets = {
    // 预配置的 Sheet IDs
    SHEET_IDS: {
        sheet1: '1FRX00fFTlYs5WGQWs_JfBg7P89MlP6wq-AnfR_HO1fQ',
        sheet2: '1T7M_jLbbqnw2au_OnBJLL65QzO2KFOeaWO5cg9LUjog',
        sheet3: '1kt8Yu-fFxmPobz1FH0Z_OnSIFInRaPvvUjVEK-tGMTg'
    },

    /**
     * 从 Google Sheets 获取 CSV 数据
     * @param {string} sheetId - Sheet ID
     * @param {string} gid - 工作表 GID (可选)
     */
    async fetchSheetData(sheetId, gid = '0') {
        // 使用 Google Visualization API 的 CSV 导出，对公开分享的 Sheet 更可靠
        const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&gid=${gid}`;

        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const csvText = await response.text();
            return this.parseCSV(csvText);
        } catch (error) {
            console.error(`Failed to fetch sheet ${sheetId}:`, error);
            throw error;
        }
    },

    /**
     * 解析 CSV 文本
     * @param {string} csvText - CSV 文本内容
     */
    parseCSV(csvText) {
        const lines = csvText.split('\n');
        const words = [];

        // 跳过表头
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            const columns = this.parseCSVLine(line);

            // 根据列结构: Rank, Word, Frequency, Meaning, Context, Expert Note, Years
            if (columns.length >= 4) {
                const word = {
                    rank: parseInt(columns[0]) || i,
                    word: columns[1]?.trim() || '',
                    frequency: parseInt(columns[2]) || 0,
                    meaning: columns[3]?.trim() || '',
                    context: columns[4]?.trim() || '',
                    expertNote: columns[5]?.trim() || '',
                    years: columns[6]?.trim() || ''
                };

                if (word.word) {
                    words.push(word);
                }
            }
        }

        return words;
    },

    /**
     * 解析单行 CSV，处理引号和逗号
     * @param {string} line - CSV 行
     */
    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];

            if (char === '"') {
                if (inQuotes && line[i + 1] === '"') {
                    current += '"';
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (char === ',' && !inQuotes) {
                result.push(current);
                current = '';
            } else {
                current += char;
            }
        }

        result.push(current);
        return result;
    },

    /**
     * 从多个 Sheet 加载并合并数据
     * @param {string[]} sheetIds - Sheet ID 数组
     * @param {Function} progressCallback - 进度回调
     */
    async loadMultipleSheets(sheetIds, progressCallback) {
        const allWords = [];
        const gids = {
            '1T7M_jLbbqnw2au_OnBJLL65QzO2KFOeaWO5cg9LUjog': '1821401088',
            '1kt8Yu-fFxmPobz1FH0Z_OnSIFInRaPvvUjVEK-tGMTg': '0',
            '1FRX00fFTlYs5WGQWs_JfBg7P89MlP6wq-AnfR_HO1fQ': '0'
        };

        for (let i = 0; i < sheetIds.length; i++) {
            const sheetId = sheetIds[i];
            const gid = gids[sheetId] || '0';

            if (progressCallback) {
                progressCallback(`正在加载单词表 ${i + 1}/${sheetIds.length}...`);
            }

            try {
                const words = await this.fetchSheetData(sheetId, gid);
                allWords.push(...words);
            } catch (error) {
                console.error(`Failed to load sheet ${sheetId}:`, error);
            }
        }

        // 去重（基于单词）
        const uniqueWords = this.deduplicateWords(allWords);

        return uniqueWords;
    },

    /**
     * 去除重复单词
     * @param {Array} words - 单词数组
     */
    deduplicateWords(words) {
        const seen = new Set();
        return words.filter(word => {
            const key = word.word.toLowerCase();
            if (seen.has(key)) {
                return false;
            }
            seen.add(key);
            return true;
        });
    }
};
