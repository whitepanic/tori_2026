const init = () => {
    const KEY = 'sim4_settings';
    // v4を初めて開いた時だけ、v3の保存内容を引き継ぐ
    const V3_KEY = 'sim3_settings';
    const TAX_RATE = 0.20315;
    const EXPENSE_COLOR = '#c62828';
    // グラフで60歳以降の1年に割り当てる幅 (60歳までを1とする)
    const SENIOR_YEAR_WIDTH = 0.3;
    const AGE_LABEL_WIDTH = 29;
    // メイングラフの描き方。'phase'は平面の2段 (時期の色分け)、'stage'は立体の2段、'pillar'は丸い柱、'line'は元の線グラフ
    const CHART_STYLE = 'phase';
    // 詳細設定の内訳。割合の初期値の残りは現金
    const DETAIL_ASSETS = {
        toushin: { label: '投信', ratio: 60, yield: null },
        pig: { label: '🐷株', ratio: 22, yield: 8 },
        panda: { label: '🐼株', ratio: 11, yield: null },
        bond: { label: '債券', ratio: 0, yield: 3 }
    };
    const DETAIL_KEYS = Object.keys(DETAIL_ASSETS);
    const DETAIL_MAX = 99;
    const EXTRA_MAX_ROWS = 6;
    const EXTRA_AMOUNT_MAX = 9999;
    const EXTRA_NAME_LENGTH = 6;
    // 追加の資産の初期値。保存された一覧があれば (空でも) そちらを使う
    const DEFAULT_EXTRAS = [
        { name: '韓国', amount: 1500, yield: 0 },
        { name: 'IBM株', amount: 500, yield: 7 }
    ];
    // 名前が空の追加の資産は「追加{n}」と表示する
    const getExtraName = (extra, index) => extra.name || `追加${index + 1}`;
    const DEFAULT_BIRTHDATE = '1982-07-28';
    const DEFAULT_ASSETS = [1.2, 1.5, 2.0];
    // 資産(億円)の小数の桁数。2にすると1.25億円のように入れられる (入力欄の幅は style.css の --top-input-width)
    const ASSET_DECIMALS = 2;
    const LIMITS = {
        asset: { min: 1, max: 2, init: 1.5 },
        period: { min: 80, max: 99, init: 80 },
        final: { min: 0.3, max: 2, init: 0.3 }, // 億円
        yield: { min: 5, max: 20, init: 7 },
        inflation: { min: 0, max: 9, init: 2 },
        pension: { min: 20, max: 99, init: 20 },
        nisa: { min: 3600, max: 9999, init: 3600 },
        principal: { min: 0, max: 99999, init: 5000 }, // NISA外元本額(万円)
        // 不動産と負債は純資産の表示だけに使い、計算には入れない (万円)
        realty: { min: 0, max: 9999, init: 6000 },
        debt: { min: 0, max: 9999, init: 2900 },
        // 不動産の年間の値下がり率(%)と負債の毎月の減少額(万円)。計算開始年がオンのとき、純資産の表示にだけ使う
        realtyDown: { min: 0, max: 9, init: 2 },
        debtDown: { min: 0, max: 99, init: 10 },
        loan: { min: 1, max: 99, init: 15 }, // 万円/月
        // 支出: 指定の年齢 (その年の12月) まで毎月の額を固定し、その後は計算した取り崩し額に戻す。年齢の下限は今の年齢
        spend: { min: 30, max: 60, init: 50 }, // 万円/月 (今の価値)
        spendAge: { min: 0, max: 60, init: 48 }
    };
    const FIELDS = Object.keys(LIMITS);
    const COMMON_FIELDS = ['period', 'final', 'pension', 'nisa', 'principal', 'realty', 'debt', 'realtyDown', 'debtDown', 'loan', 'inflation', 'spend', 'spendAge'];
    // 住宅ローンの最終返済月
    const LOAN_END = { year: 2052, month: 2 };
    // 二人以上世帯の貯蓄現在高の平均(万円)。総務省 家計調査(貯蓄・負債編)2025年平均を基に、
    // 2024→2025年の全世帯の伸び(2059/1984, 年約3.8%)が続くと仮定して全年代に当てはめた予想
    const SAVINGS_AVERAGE = {
        2026: { all: 2137, u40: 1032, a40: 1433, a50: 1822, a60: 2950, a70: 2564 },
        2027: { all: 2218, u40: 1071, a40: 1487, a50: 1891, a60: 3062, a70: 2661 },
        2028: { all: 2301, u40: 1111, a40: 1544, a50: 1963, a60: 3178, a70: 2762 },
        2029: { all: 2388, u40: 1153, a40: 1602, a50: 2037, a60: 3298, a70: 2866 },
        2030: { all: 2479, u40: 1197, a40: 1663, a50: 2114, a60: 3423, a70: 2975 },
        2031: { all: 2572, u40: 1242, a40: 1725, a50: 2194, a60: 3552, a70: 3087 },
        2032: { all: 2670, u40: 1289, a40: 1791, a50: 2277, a60: 3686, a70: 3204 },
        2033: { all: 2771, u40: 1338, a40: 1858, a50: 2363, a60: 3826, a70: 3325 },
        2034: { all: 2875, u40: 1388, a40: 1929, a50: 2452, a60: 3970, a70: 3451 },
        2035: { all: 2984, u40: 1441, a40: 2001, a50: 2545, a60: 4120, a70: 3581 },
        2036: { all: 3097, u40: 1495, a40: 2077, a50: 2641, a60: 4276, a70: 3717 },
        2037: { all: 3214, u40: 1552, a40: 2156, a50: 2741, a60: 4438, a70: 3857 },
        2038: { all: 3335, u40: 1610, a40: 2237, a50: 2845, a60: 4605, a70: 4003 },
        2039: { all: 3461, u40: 1671, a40: 2322, a50: 2952, a60: 4779, a70: 4154 },
        2040: { all: 3592, u40: 1734, a40: 2409, a50: 3064, a60: 4960, a70: 4311 },
        2041: { all: 3728, u40: 1800, a40: 2501, a50: 3180, a60: 5148, a70: 4474 },
        2042: { all: 3869, u40: 1868, a40: 2595, a50: 3300, a60: 5342, a70: 4643 },
    };
    // 金融資産の「この額以上の世帯の割合(%)」の目安。〜5000万円は総務省 全国家計構造調査2024年(総世帯)、
    // 1億円以上は野村総合研究所の2023年推計(純金融資産1億円以上が全世帯の約3%、5億円以上が約0.2%)を
    // 1年分伸ばした値。4000万円より上は点の間を両対数で直線(パレート分布)につなぐ。上位%はあくまで目安
    const WEALTH_POINTS = [[0, 100], [150, 74.3], [300, 65.2], [450, 57.0], [600, 50.6], [750, 45.2], [900, 41.1], [1200, 33.5], [1500, 28.7], [2000, 22.5], [3000, 14.1], [4000, 9.5], [5000, 6.9], [10378, 3.0], [51890, 0.21]];
    const WEALTH_BASE_YEAR = 2024;
    const WEALTH_PARETO_FROM = 4000;
    // 平均の表と同じ年約3.8%で、分布全体の金額が伸びると仮定する
    const WEALTH_GROWTH = 2059 / 1984;
    // 年代の分布は、全国家計構造調査2024年の年代平均÷総世帯平均(1527.2万円)の比率で金額を伸縮して近似する
    const SAVINGS_AGE_GROUPS = [
        { key: 'u40', max: 39, label: '40歳未満世帯', ratio: 751.0 / 1527.2 },
        { key: 'a40', max: 49, label: '40代世帯', ratio: 1137.0 / 1527.2 },
        { key: 'a50', max: 59, label: '50代世帯', ratio: 1636.7 / 1527.2 },
        { key: 'a60', max: 69, label: '60代世帯', ratio: 2336.5 / 1527.2 },
        { key: 'a70', max: Infinity, label: '70歳以上世帯', ratio: 2006.1 / 1527.2 }
    ];
    const PATTERN_FIELDS = FIELDS.filter((key) => !COMMON_FIELDS.includes(key));
    // afterの収入が終わった翌月から始まる
    const INCOMES = {
        fire1: { label: '🐷メイン', icon: '🐷', after: null, defaults: { on: true, age: 48, income: 60 } },
        fire2: { label: '🐷バイト', icon: '🐷', after: 'fire1', defaults: { on: true, age: 55, income: 10 } },
        panda1: { label: '🐼メイン', icon: '🐼', after: null, defaults: { on: true, age: 49, income: 30 } },
        panda2: { label: '🐼バイト', icon: '🐼', after: 'panda1', defaults: { on: true, age: 55, income: 10 } }
    };
    const INCOME_KEYS = Object.keys(INCOMES);
    const START_DEFAULT = { on: true, age: 45 };
    const INCOME_RANGE = { min: 1, max: 99 };
    const INCOME_COLOR = '#0f766e';
    const PENSION_COLOR = '#6b3fa0';
    const LOAN_COLOR = '#8d5524';
    const EXPENSE_LISTS = {
        expenses: { label: '特別支出', hasAge: true, maxAmount: 9999, defaults: [{ age: 48, name: '車', amount: 800 }] },
        regulars: { label: '定期特別支出', hasAge: false, maxAmount: 999, defaults: [{ name: '車維持費', amount: 60 }] }
    };
    const EXPENSE_KEYS = Object.keys(EXPENSE_LISTS);
    const AGE_MAX = 99;
    const EXPENSE_MAX_ROWS = 6;
    const EXPENSE_NAME_LENGTH = 10;

    const $ = (id) => document.getElementById(id);
    const tabButtons = [...$('tabs').children];
    const settingsPanel = $('settings-panel');
    const logPanel = $('log-panel');
    const panels = [
        { panel: settingsPanel, button: $('toggle-settings-btn') },
        { panel: logPanel, button: $('toggle-log-btn') }
    ];

    let withdrawalChart = null;

    const getAge = (birthdate) => {
        const birthDate = new Date(birthdate);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
        return age;
    };

    const isValidBirthdate = (value) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
        const age = getAge(value);
        return age >= 0 && age < LIMITS.period.min;
    };

    const normalize = (key, value, fallback = LIMITS[key].init) => {
        const num = parseFloat(value);
        if (!Number.isFinite(num)) return fallback;
        let rounded = num;
        if (['loan', 'principal', 'realty', 'debt', 'debtDown', 'realtyDown', 'spend', 'spendAge'].includes(key)) rounded = Math.round(num);
        if (key === 'final') rounded = Math.round(num * 10) / 10;
        if (key === 'period') rounded = Math.trunc(num);
        if (key === 'asset') rounded = Math.round(num * 10 ** ASSET_DECIMALS) / 10 ** ASSET_DECIMALS;
        if (key === 'yield') rounded = Math.round(num);
        if (key === 'inflation') rounded = Math.round(num);
        return Math.min(LIMITS[key].max, Math.max(LIMITS[key].min, rounded));
    };

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const getBirthYear = (birthdate) => Number(birthdate.slice(0, 4));

    // 期限はその年の12月までなので、今年迎える年齢より前は指定できない
    const getAgeRange = (common, minAge = new Date().getFullYear() - getBirthYear(common.birthdate)) => ({
        min: minAge,
        max: common.period
    });
    // 収入の年齢は目標年齢を超えてもよい (最後まで続く)
    const getIncomeAgeRange = (common, key) => ({ min: getAgeRange(common, common[INCOMES[key].after]?.age).min, max: AGE_MAX });

    // 計算開始年は来年の誕生日の年齢から (今の年齢は実績の側に入る)
    const getStartAgeRange = (common) => ({ min: getAge(common.birthdate) + 1, max: common.period - 1 });

    const normalizeExpense = (key, source, common) => {
        const amount = parseFloat(source?.amount);
        const expense = {
            name: String(source?.name ?? '').slice(0, EXPENSE_NAME_LENGTH),
            amount: Number.isFinite(amount) ? clamp(amount, 1, EXPENSE_LISTS[key].maxAmount) : null
        };
        if (!EXPENSE_LISTS[key].hasAge) return expense;

        const { min, max } = getAgeRange(common);
        const age = parseFloat(source?.age);
        return { age: Number.isFinite(age) ? clamp(Math.trunc(age), min, max) : null, ...expense };
    };

    const normalizeIncomes = (common) => {
        INCOME_KEYS.forEach((key) => {
            const { after, defaults } = INCOMES[key];
            const source = common[key] || defaults;
            const { min, max } = getIncomeAgeRange(common, key);
            const age = parseFloat(source.age);
            const income = parseFloat(source.income);
            common[key] = {
                on: source.on === true && (!after || common[after].on),
                age: clamp(Number.isFinite(age) ? Math.trunc(age) : defaults.age, min, max),
                income: clamp(Number.isFinite(income) ? income : defaults.income, INCOME_RANGE.min, INCOME_RANGE.max)
            };
        });
    };

    const toDetailNumber = (value, fallback) => {
        const num = parseFloat(value);
        return Number.isFinite(num) ? clamp(Math.round(num), 0, DETAIL_MAX) : fallback;
    };

    const normalizeDetail = (pattern) => {
        const source = pattern.detail || {};
        const detail = { on: source.on === true };
        DETAIL_KEYS.forEach((key) => {
            const { ratio, yield: initYield } = DETAIL_ASSETS[key];
            detail[key] = {
                ratio: toDetailNumber(source[key]?.ratio, ratio),
                yield: toDetailNumber(source[key]?.yield, initYield)
            };
        });
        // 追加の資産は、資産額(万円)と年利を持つ。最大6件
        detail.extras = (Array.isArray(source.extras) ? source.extras : DEFAULT_EXTRAS).slice(0, EXTRA_MAX_ROWS).map((extra) => {
            const amount = parseFloat(extra?.amount);
            return {
                name: String(extra?.name ?? '').trim().slice(0, EXTRA_NAME_LENGTH),
                amount: Number.isFinite(amount) ? clamp(Math.round(amount), 0, EXTRA_AMOUNT_MAX) : 0,
                yield: toDetailNumber(extra?.yield, 0)
            };
        });
        // 合計が100%を超える壊れた保存値は初期値に戻す
        if (DETAIL_KEYS.reduce((sum, key) => sum + detail[key].ratio, 0) > 100) {
            DETAIL_KEYS.forEach((key) => { detail[key].ratio = DETAIL_ASSETS[key].ratio; });
        }
        pattern.detail = detail;
    };

    const normalizeStart = (pattern, common) => {
        const source = pattern.start || START_DEFAULT;
        const { min, max } = getStartAgeRange(common);
        const age = parseFloat(source.age);
        pattern.start = {
            on: source.on === true,
            age: clamp(Number.isFinite(age) ? Math.trunc(age) : START_DEFAULT.age, min, max)
        };
    };

    // 目標年齢と生年月日は年齢の範囲を決めるため、共通設定が変わると全ボタンの開始年にも影響する
    const normalizeState = (target) => {
        const { common, patterns } = target;
        EXPENSE_KEYS.forEach((key) => {
            common[key] = (Array.isArray(common[key]) ? common[key] : EXPENSE_LISTS[key].defaults)
                .slice(0, EXPENSE_MAX_ROWS)
                .map((expense) => normalizeExpense(key, expense, common));
        });
        normalizeIncomes(common);
        LIMITS.spendAge.min = getAge(common.birthdate);
        common.spendAge = clamp(common.spendAge ?? LIMITS.spendAge.init, LIMITS.spendAge.min, LIMITS.spendAge.max);
        patterns.forEach((pattern) => {
            normalizeStart(pattern, common);
            normalizeDetail(pattern);
        });
        return target;
    };

    const loadState = () => {
        let saved = null;
        try {
            saved = JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(V3_KEY));
        } catch (e) {}
        const savedPatterns = Array.isArray(saved?.patterns) ? saved.patterns : [];
        const active = [0, 1, 2].includes(saved?.active) ? saved.active : 1;
        // 共通設定がない旧データは、最後に選んでいたボタンの値を引き継ぐ
        const savedCommon = saved?.common || { ...savedPatterns[active], birthdate: saved?.birthdate };

        const common = {
            birthdate: isValidBirthdate(savedCommon.birthdate) ? savedCommon.birthdate : DEFAULT_BIRTHDATE,
            expenses: savedCommon.expenses,
            regulars: savedCommon.regulars,
            expensesOn: savedCommon.expensesOn !== false,
            regularsOn: savedCommon.regularsOn === true,
            loanOn: savedCommon.loanOn !== false,
            spendOn: savedCommon.spendOn === true
        };
        // 最終残高は、万円(v3)や千万円で保存された旧データを億円に直す
        const savedFinal = savedCommon.final >= 1000 ? savedCommon.final / 10000 : savedCommon.final > LIMITS.final.max ? savedCommon.final / 10 : savedCommon.final;
        // 物価が共通設定になる前の旧データは、最後に選んでいたボタンの値を引き継ぐ
        const savedInflation = savedCommon.inflation ?? savedPatterns[active]?.inflation;
        const savedValues = { ...savedCommon, final: savedFinal, inflation: savedInflation };
        COMMON_FIELDS.forEach((key) => { common[key] = normalize(key, savedValues[key]); });
        // 収入が共通設定になる前の旧データは、最後に選んでいたボタンの値を引き継ぐ
        INCOME_KEYS.forEach((key) => { common[key] = savedCommon[key] ?? savedPatterns[active]?.[key]; });

        const patterns = DEFAULT_ASSETS.map((asset, i) => {
            const source = savedPatterns[i] || {};
            const pattern = { start: source.start, detail: source.detail };
            PATTERN_FIELDS.forEach((key) => {
                pattern[key] = normalize(key, source[key], key === 'asset' ? asset : undefined);
            });
            return pattern;
        });
        return normalizeState({ active, common, patterns, start45: saved?.start45 === true, spend48: saved?.spend48 === true });
    };

    const state = loadState();
    // シミュレーションは45歳から始める (一度だけ全ボタンの計算開始年を45歳・オンにする。後から設定で変えられる)
    if (!state.start45) {
        state.patterns.forEach((pattern) => { pattern.start = { on: true, age: 45 }; });
        normalizeState(state);
        state.start45 = true;
        try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    }
    // 支出を一度だけ「48歳まで毎月50万円」でオンにする (後から設定で変えられる)
    if (!state.spend48) {
        Object.assign(state.common, { spendOn: true, spend: 50, spendAge: 48 });
        normalizeState(state);
        state.spend48 = true;
        try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    }
    // 保存済みの定期特別支出が以前の初期値のままなら、新しい初期値に置き換える
    if (JSON.stringify(state.common.regulars.map(({ name, amount }) => [name, amount])) === '[["里帰り等",60],["旅行等",120]]') {
        state.common.regulars = EXPENSE_LISTS.regulars.defaults.map((item) => ({ ...item }));
        try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    }
    const { common } = state;
    const current = () => state.patterns[state.active];
    const ownerOf = (key) => key in common ? common : current();

    const saveState = () => {
        try {
            localStorage.setItem(KEY, JSON.stringify(state));
        } catch (e) {}
    };
    if (localStorage.getItem(KEY) === null) saveState();

    // 詳細ONの内訳 (万円は切り捨て表示用の割合のみ。金額は計算側で資産から求める)
    const getCashRatio = (detail) => 100 - DETAIL_KEYS.reduce((sum, key) => sum + detail[key].ratio, 0);
    // 詳細ONの追加の資産は、資産に足した合計で計算する
    const getAllocation = (p) => {
        const baseMan = Math.round(p.asset * 10000);
        const extrasMan = p.detail.on ? p.detail.extras.reduce((sum, { amount }) => sum + amount, 0) : 0;
        return { baseMan, extrasMan, totalMan: baseMan + extrasMan };
    };
    const getBlendedRate = (detail, { baseMan, totalMan }) => {
        const earned = DETAIL_KEYS.reduce((sum, key) => sum + baseMan * detail[key].ratio / 100 * detail[key].yield, 0)
            + detail.extras.reduce((sum, { amount, yield: rate }) => sum + amount * rate, 0);
        return Number((earned / totalMan).toFixed(2));
    };
    // 計算用の内訳。yieldがnullの内訳は、利回りボタンの年利で増やす
    const getBuckets = (p, { baseMan, totalMan }) => {
        if (!p.detail.on) {
            const nisaMan = Math.min(common.nisa, totalMan);
            return [{ man: nisaMan, yield: null, taxable: false }, { man: totalMan - nisaMan, yield: null, taxable: true }];
        }
        const { detail } = p;
        const toushinMan = baseMan * detail.toushin.ratio / 100;
        const nisaMan = Math.min(common.nisa, toushinMan);
        return [
            { man: nisaMan, yield: detail.toushin.yield, taxable: false },
            { man: toushinMan - nisaMan, yield: detail.toushin.yield, taxable: true },
            ...['pig', 'panda', 'bond'].map((key) => ({ man: baseMan * detail[key].ratio / 100, yield: detail[key].yield, taxable: true })),
            { man: baseMan * getCashRatio(detail) / 100, yield: 0, taxable: false },
            ...detail.extras.map(({ amount, yield: rate }) => ({ man: amount, yield: rate, taxable: true }))
        ];
    };
    // 課税されるのは、NISA枠を超えた投信と株・債券、追加の資産。現金とNISA枠内の投信は非課税
    const getTaxableRatio = (p, { baseMan, extrasMan, totalMan }) => {
        if (!p.detail.on) return Math.max(0, 1 - common.nisa / totalMan);
        const toushinMan = baseMan * p.detail.toushin.ratio / 100;
        const stocksMan = baseMan * (p.detail.panda.ratio + p.detail.pig.ratio + p.detail.bond.ratio) / 100;
        return (toushinMan - Math.min(common.nisa, toushinMan) + stocksMan + extrasMan) / totalMan;
    };

    // 経過月数に応じた物価の倍率
    const getPriceLevel = (inflation, month) => Math.pow(1 + inflation / 100, month / 12);

    const isActive = ({ from, to }, month) => month >= from && month < to;

    // 課税口座の残高のうち利益の割合 (元本が残高以上なら0)
    const getGainRatio = (taxableMan, principalMan) => taxableMan > 0 ? clamp(1 - principalMan / taxableMan, 0, 1) : 0;

    // 年利÷12で毎月複利にすると実質の年利が上振れするので、12回複利でちょうど年利になる月利を使う
    const getMonthlyRate = (annualRate) => Math.pow(1 + annualRate / 100, 1 / 12) - 1;

    // 1年ごとの残高 (万円)。livingは税引後・今の価値の生活費
    // flowsを渡すと、1年ごとの収入・運用益・支出も記録する
    // 資産は内訳(plan.buckets)ごとに自分の年利で増やし、出し入れは残高の割合で按分する。
    // そのため課税対象の割合は毎月変わる (詳細OFFは全内訳が同じ年利なので一定)。
    // 年利の高い内訳だけが育ち続けないよう、1年ごとに最初の割合へ戻す (リバランス分の税金は見ない)
    const simulateBalances = (plan, annualRate, living, flows) => {
        const buckets = plan.buckets.map(({ man, yield: rate, taxable }) => ({
            man, taxable, r: getMonthlyRate(rate ?? annualRate)
        }));
        const total = () => buckets.reduce((sum, { man }) => sum + man, 0);
        const startTotal = total();
        const weights = buckets.map(({ man }) => startTotal > 0 ? man / startTotal : 0);
        const taxableTotal = () => buckets.reduce((sum, { man, taxable }) => sum + (taxable ? man : 0), 0);
        // 残高がなくなった後の出し入れは、先頭の内訳にまとめる
        const move = (amount) => {
            const sum = total();
            if (sum <= 0) {
                buckets[0].man -= amount;
                return;
            }
            buckets.forEach((bucket) => { bucket.man -= amount * Math.max(0, bucket.man) / sum; });
        };
        // 課税口座の元本。税金は課税口座の利益の割合にだけかかる
        let principal = Math.min(plan.principalMan, taxableTotal());
        const balances = [total()];
        let flow = { income: 0, pension: 0, part: 0, returns: 0, spending: 0, housing: 0 };

        for (let month = 0; month < plan.periodMonths; month++) {
            const priceLevel = getPriceLevel(plan.inflation, month);
            const income = plan.incomes.reduce((sum, item) => sum + (isActive(item, month) ? item.amount * (item.indexed ? priceLevel : 1) : 0), 0);
            // ローンの返済額は物価が上がっても変わらない
            const payment = month < plan.loan.months ? plan.loan.amount : 0;
            // 支出を固定する期間は、その額 (定期特別支出の月割りを含む) を使う
            const spending = (plan.spend && month < plan.spend.months ? plan.spend.living : living) * priceLevel;
            const shortage = spending + payment - income;
            flow.income += income;
            // 収入のうちの年金。グラフで仕事と色を分けるのに使う
            plan.incomes.forEach((item) => { if (item.name === '年金' && isActive(item, month)) flow.pension += item.amount * (item.indexed ? priceLevel : 1); });
            // 収入のうちのバイト。グラフで仕事と色を分けるのに使う
            plan.incomes.forEach((item) => { if (item.name.endsWith('バイト') && isActive(item, month)) flow.part += item.amount * (item.indexed ? priceLevel : 1); });
            flow.spending += spending + payment;
            flow.housing += payment;
            buckets.forEach((bucket) => {
                flow.returns += bucket.man * bucket.r;
                bucket.man *= 1 + bucket.r;
            });
            const sum = total();
            const taxableRatio = sum > 0 ? clamp(taxableTotal() / sum, 0, 1) : 0;
            const gainRatio = getGainRatio(taxableTotal(), principal);
            // 取り崩す課税分の利益にだけ税金がかかり、元本は売った割合だけ減る。収入が余る月は差額を元本として足す
            const withdrawal = shortage > 0 ? shortage / (1 - taxableRatio * TAX_RATE * gainRatio) : shortage;
            principal -= withdrawal * taxableRatio * (shortage > 0 ? 1 - gainRatio : 1);
            move(withdrawal);
            plan.expenses.forEach(({ at, amount }) => {
                if (month + 1 !== at) return;
                const now = total();
                const ratio = now > 0 ? clamp(taxableTotal() / now, 0, 1) : 0;
                principal -= amount * ratio * (1 - getGainRatio(taxableTotal(), principal));
                move(amount);
                flow.spending += amount;
            });
            principal = Math.max(0, principal);
            if ((month + 1) % 12 !== 0) continue;
            const yearTotal = total();
            if (yearTotal > 0) buckets.forEach((bucket, i) => { bucket.man = yearTotal * weights[i]; });
            balances.push(yearTotal);
            flows?.push(flow);
            flow = { income: 0, pension: 0, part: 0, returns: 0, spending: 0, housing: 0 };
        }
        return balances;
    };

    // 目標年齢の残高が最終残高と一致する生活費を二分探索で求める
    const calculateMonthlyLiving = (plan, annualRate) => {
        let low = 0;
        let high = plan.assetMan;
        for (let i = 0; i < 60; i++) {
            const middle = (low + high) / 2;
            if (simulateBalances(plan, annualRate, middle).at(-1) >= plan.finalAmount) low = middle;
            else high = middle;
        }
        return low;
    };

    // 開始年がOFFなら今月、ONならその年齢になる誕生月から始める
    const getStartMonth = (pattern) => {
        if (!pattern.start.on) return 0;
        const now = new Date();
        const [birthYear, birthMonth] = common.birthdate.split('-').map(Number);
        return Math.max(0, (birthYear + pattern.start.age - now.getFullYear()) * 12 + birthMonth - 1 - now.getMonth());
    };
    const isBeforeStart = (pattern, age) => pattern.start.on && age !== null && age < pattern.start.age;

    // 開始月から、指定年齢になる年の12月末までの月数
    const getMonthsUntil = (age, startMonth, periodMonths) => {
        const now = new Date();
        const months = (getBirthYear(common.birthdate) + age - now.getFullYear()) * 12 + 12 - now.getMonth();
        return clamp(months - startMonth, 0, periodMonths);
    };

    const getMonthsUntilLoanEnd = (startMonth, periodMonths) => {
        const now = new Date();
        const months = (LOAN_END.year - now.getFullYear()) * 12 + LOAN_END.month - now.getMonth() - startMonth;
        return clamp(months, 0, periodMonths);
    };

    // 収入は開始月から、バイトは収入終了の翌月から、それぞれ指定年齢になる年の12月まで
    const getIncomes = (startMonth, periodMonths) => {
        const ends = {};
        return INCOME_KEYS.filter((key) => common[key].on).map((key) => {
            const { label, icon, after } = INCOMES[key];
            const { age, income } = common[key];
            ends[key] = getMonthsUntil(age, startMonth, periodMonths);
            return { name: label, icon, from: ends[after] ?? 0, to: ends[key], amount: income, age };
        }).filter((item) => item.to > item.from);
    };

    const formatStartMonth = (startMonth) => {
        const now = new Date();
        const date = new Date(now.getFullYear(), now.getMonth() + startMonth, 1);
        return `${date.getFullYear()}年${date.getMonth() + 1}月`;
    };

    const formatRate = (rate) => Number(rate.toFixed(2)) + '%';
    // 0.1万円未満は切り捨てて表示する
    const formatMan = (man) => `${(Math.floor(man * 10) / 10).toFixed(1)}万円`;
    const formatAsset = (asset) => Number(asset.toFixed(2)) + '億円';

    // man以上の世帯の割合。年と年代の分は金額を割り戻して、基準年・全世帯の分布に当てはめる
    const getTopShare = (man, year, ratio) => {
        const x = man / WEALTH_GROWTH ** (year - WEALTH_BASE_YEAR) / ratio;
        // 最後の点より上は、最後の区間の傾きをそのまま延ばす
        const found = WEALTH_POINTS.findIndex(([edge]) => x < edge);
        const i = found === -1 ? WEALTH_POINTS.length - 1 : found;
        const [from, fromShare] = WEALTH_POINTS[i - 1];
        const [to, toShare] = WEALTH_POINTS[i];
        const share = from >= WEALTH_PARETO_FROM
            ? fromShare * (x / from) ** (Math.log(toShare / fromShare) / Math.log(to / from))
            : fromShare - (fromShare - toShare) * (x - from) / (to - from);
        return share / 100;
    };
    const formatTopShare = (share) => share < 0.001 ? '上位 0.1%未満' : `上位 ${(share * 100).toFixed(1)}%`;

    // 時給〜年額の行は端末の幅によらず1行に収めたいので、はみ出す間は文字を0.5pxずつ小さくする
    const fitEarn = () => {
        const earn = $('earn');
        earn.style.fontSize = '';
        let size = parseFloat(getComputedStyle(earn).fontSize);
        while (earn.scrollWidth > earn.clientWidth && size > 8) {
            size -= 0.5;
            earn.style.fontSize = `${size}px`;
        }
    };
    window.addEventListener('resize', fitEarn);

    const renderRank = (p, totalAssetMan) => {
        const year = p.start.on ? getBirthYear(common.birthdate) + p.start.age : new Date().getFullYear();
        const age = p.start.on ? p.start.age : getAge(common.birthdate);
        const tableYear = clamp(year, 2026, 2042);
        const averages = SAVINGS_AVERAGE[tableYear];
        const group = SAVINGS_AGE_GROUPS.find(({ max }) => age <= max);
        [{ key: 'all', label: '全世帯', ratio: 1 }, group].forEach(({ key, label, ratio }, i) => {
            const row = $('rank').children[i];
            row.querySelector('.rank-name').textContent = label;
            row.querySelector('small').textContent = `（平均: ${averages[key].toLocaleString()}万円）`;
            row.querySelector('b').textContent = formatTopShare(getTopShare(totalAssetMan, tableYear, ratio));
        });
    };

    const generateLog = (plan, { rate, living, gross, net }, regulars, baseAge, startMonth, detail) => {
        if (net < 1) return '生活費が0万円のため、計算ログはありません。';
        const { assetMan, baseMan, periodMonths, finalAmount, inflation, taxRate, taxableRatio } = plan;
        const { nisa: nisaMan, principal: principalMan, pension: pensionAmt, period: targetAge } = common;
        const taxableMan = assetMan * taxableRatio;
        const gainRatio = getGainRatio(taxableMan, principalMan);
        const detailLines = detail.on ? '\n' + [...DETAIL_KEYS.map((key) => `・${DETAIL_ASSETS[key].label}: ${detail[key].ratio}% (${Math.floor(baseMan * detail[key].ratio / 100).toLocaleString()}万円)、年利${detail[key].yield}%`),
            `・現金: ${getCashRatio(detail)}% (${Math.floor(baseMan * getCashRatio(detail) / 100).toLocaleString()}万円)、年利なし`,
            ...detail.extras.map((extra, i) => `・${getExtraName(extra, i)}: ${extra.amount.toLocaleString()}万円 (資産に加算)、年利${extra.yield}%`)].join('\n') : '';
        const pension = plan.incomes.find(({ name }) => name === '年金');
        const incomeLines = plan.incomes.filter((item) => item !== pension)
            .map(({ name, from, to, amount, age }) => `\n・${name}: ${amount}万円/月 (${age}歳になる年の12月まで、${to - from}ヶ月)`).join('');
        const expenseLines = plan.expenses
            .map(({ name, at, amount, age }) => `\n・特別支出: ${name} ${amount.toLocaleString()}万円 (${age}歳になる年の12月、${at}ヶ月目)`).join('');

        const startLine = startMonth === null ? '' : `\n・開始: ${baseAge}歳 (${formatStartMonth(startMonth)}から)。資産と生活費はこの時点の金額`;
        const regularLines = regulars
            .map(({ name, amount }) => `\n・定期特別支出: ${name.trim() || '定期特別支出'} ${amount.toLocaleString()}万円/年`).join('');

        const { loan } = plan;
        const loanLine = loan.months ? `\n・住宅ローン: ${loan.amount}万円/月 (${LOAN_END.year}年${LOAN_END.month}月まで、${loan.months}ヶ月。物価が上がっても同じ額)` : '';

        return `【毎月生活費(${formatRate(rate)}) 計算詳細】
・資産: ${assetMan.toLocaleString()}万円${assetMan !== baseMan ? ` (資産 ${baseMan.toLocaleString()}万円 + 追加 ${(assetMan - baseMan).toLocaleString()}万円)` : ''}
・NISA設定額: ${nisaMan.toLocaleString()}万円
・NISA外元本額: ${principalMan.toLocaleString()}万円

[ 条件 ]
・目標期間: ${periodMonths}ヶ月 (${baseAge}歳 → ${targetAge}歳)${startLine}
・最終残高: ${finalAmount.toLocaleString()}万円
・年利: ${rate}% (月利: ${(getMonthlyRate(rate) * 100).toFixed(3)}%)${detail.on ? ' = 開始時点の内訳の割合×年利の合計。内訳ごとに自分の年利で増え、1年ごとに最初の割合へリバランスする' : ''}${detailLines}
・物価上昇率: ${inflation}% (生活費・定期特別支出・年金が毎年上がる)
・年金収入: ${pensionAmt}万円/月 (${startMonth === null ? '今' : '開始時点'}の価値。受給開始時の額は${(pensionAmt * getPriceLevel(inflation, pension.from)).toFixed(1)}万円、受給 ${pension.to - pension.from}ヶ月)${incomeLines}${expenseLines}${regularLines}${loanLine}${plan.spend ? `\n・支出の固定: ${plan.spend.age}歳まで (${plan.spend.months}ヶ月) は毎月${plan.spend.amount}万円 (今の価値、定期特別支出は別)。結果はその後の額` : ''}
・年金と🐷🐼の収入は手取り額として扱い、税金を引かない

[ 税率 ]
・${detail.on ? '開始時点の' : ''}課税対象の割合: ${(taxableRatio * 100).toFixed(2)}% (${detail.on ? '投信のNISA枠を超える分と株・債券と追加。現金は非課税' : '資産のうちNISA枠を超える分'}) = ${Math.round(taxableMan).toLocaleString()}万円
・税金は課税対象の利益分だけ: 取り崩す課税対象 × 利益の割合 × 20.315%
・開始時点の利益の割合: 1 - 元本${Math.round(Math.min(principalMan, taxableMan)).toLocaleString()}万円 ÷ ${Math.round(taxableMan).toLocaleString()}万円 = ${(gainRatio * 100).toFixed(2)}%
・開始時点の実質税率: ${(taxableRatio * 100).toFixed(2)}% × ${(gainRatio * 100).toFixed(2)}% × 20.315% = ${(taxRate * 100).toFixed(2)}%
・元本は取り崩すたびに売った割合だけ減り、余った収入は元本に足すので、利益の割合は毎月変わる${detail.on ? '\n・取り崩しと余った収入は内訳の残高の割合で按分する。年の途中は年利の高い内訳が増えるので課税対象の割合も毎月変わり、1年ごとのリバランスで最初の割合に戻る (リバランスで売る分の税金は計算しない)' : ''}

[ 計算方法 ]
・毎月の取り崩し額 = (生活費 + 定期特別支出の月割り + 返済中の住宅ローン - 年金と🐷🐼の収入) ÷ (1 - その月の実質税率)
・収入が支出を上回る月は、差額を資産に加える
・${targetAge}歳の残高が最終残高になる生活費を逆算

[ 結果 (${startMonth === null ? '今' : '開始時点'}の価値) ]
・毎月使える合計: ${living.toFixed(2)}万円 - 定期特別支出の月割り: ${(living - net).toFixed(2)}万円
・税引後 生活費: ${formatMan(net)}
・税引前 (開始時点の実質税率で、収入がない月に生活費として取り崩す額): ${formatMan(gross)}
・${targetAge}歳時点で実際に使う額: ${formatMan(net * getPriceLevel(inflation, periodMonths - 1))}`;
    };

    // 横軸は開始・60歳・目標年齢を優先し、近すぎる10歳刻みは省く
    const getAxisAges = (baseAge, targetAge, toX) => {
        const gap = (toX(targetAge) - baseAge) * 0.12;
        const ages = [baseAge, targetAge];
        for (let age = 60; age < targetAge; age += 10) {
            if (ages.every((a) => Math.abs(toX(a) - toX(age)) >= gap)) ages.push(age);
        }
        return ages;
    };

    // 各年末の実績。横の位置はその日の満年齢 (予測と同じ整数の年齢)
    const HISTORY_COLOR = '#bf4a05';
    // 実績はこの年齢以降だけを出し、グラフの横軸もここから始める
    const HISTORY_FROM_AGE = 43;
    // 最初の点の詳細に並べる前の年の実績は、この年齢まで
    const HISTORY_DETAIL_FROM_AGE = 38;

    // 過去の実績 (各年末の合計、円)。確定した値なので固定で持つ
    const FIXED_HISTORY = [
        ['2020-12-31', 13587466],
        ['2021-12-31', 21118179],
        ['2022-12-31', 26011293],
        ['2023-12-31', 47587150],
        ['2024-12-31', 73381613],
        ['2025-12-31', 100049801],
        ['2026-12-31', 119978413]
    ];
    // 資産推移の月次CSV (Shift_JIS) を読み込んだ端末では、その各年末の合計を固定の値より優先する (この端末にだけ保存)
    const HISTORY_KEY = 'sim_history';
    const loadHistoryRows = () => {
        try {
            const rows = JSON.parse(localStorage.getItem(HISTORY_KEY));
            return Array.isArray(rows) ? rows.filter((row) => Array.isArray(row) && /^\d{4}-\d{2}-\d{2}$/.test(row[0]) && Number.isFinite(row[1])) : [];
        } catch (e) {
            return [];
        }
    };
    const savedHistory = () => loadHistoryRows().length > 0;
    let historyRows = savedHistory() ? loadHistoryRows() : FIXED_HISTORY;
    const splitCsvLine = (line) => {
        const cells = [];
        let cell = '';
        let quoted = false;
        for (let i = 0; i < line.length; i++) {
            const c = line[i];
            if (quoted) {
                if (c === '"' && line[i + 1] === '"') { cell += '"'; i++; }
                else if (c === '"') quoted = false;
                else cell += c;
            } else if (c === '"') quoted = true;
            else if (c === ',') { cells.push(cell); cell = ''; }
            else cell += c;
        }
        cells.push(cell);
        return cells;
    };
    // 1列目が日付、2列目が合計(円)。年ごとに12月の最後の行を年末の値とする (12月の行がない年は使わない)
    const parseHistoryCsv = (text) => {
        const byYear = {};
        text.split(/\r?\n/).forEach((line) => {
            const [dateCell, totalCell] = splitCsvLine(line.trim());
            const m = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec((dateCell || '').trim());
            const yen = Number(String(totalCell || '').replace(/[,円\s]/g, ''));
            if (!m || !Number.isFinite(yen) || Number(m[2]) !== 12) return;
            const date = `${m[1]}-12-${m[3].padStart(2, '0')}`;
            if (!byYear[m[1]] || byYear[m[1]][0] < date) byYear[m[1]] = [date, Math.round(yen)];
        });
        return Object.values(byYear).sort((a, b) => a[0].localeCompare(b[0]));
    };
    const renderHistoryStatus = () => {
        const years = historyRows.map(([d]) => d.slice(0, 4));
        $('history-status').textContent = years.length ? `${years[0]}〜${years.at(-1)}年末${savedHistory() ? '' : ' (固定)'}` : 'なし';
        // 消すと固定の値に戻る
        $('history-clear').hidden = !savedHistory();
    };
    const setupHistory = (onChange) => {
        renderHistoryStatus();
        $('history-file').addEventListener('change', async (e) => {
            const file = e.target.files[0];
            e.target.value = '';
            if (!file) return;
            const buffer = await file.arrayBuffer();
            let rows = parseHistoryCsv(new TextDecoder('shift_jis').decode(buffer));
            if (!rows.length) rows = parseHistoryCsv(new TextDecoder('utf-8').decode(buffer));
            if (!rows.length) {
                $('history-status').textContent = '読み込めませんでした';
                return;
            }
            historyRows = rows;
            try { localStorage.setItem(HISTORY_KEY, JSON.stringify(rows)); } catch (err) {}
            renderHistoryStatus();
            onChange();
        });
        $('history-clear').addEventListener('click', () => {
            localStorage.removeItem(HISTORY_KEY);
            historyRows = FIXED_HISTORY;
            renderHistoryStatus();
            onChange();
        });
    };
    const ageOnDate = (date) => {
        const [by, bm, bd] = common.birthdate.split('-').map(Number);
        const [dy, dm, dd] = date.split('-').map(Number);
        return dy - by - (dm < bm || (dm === bm && dd < bd) ? 1 : 0);
    };
    const getHistory = (baseAge) => historyRows
        .map(([date, yen]) => ({ date, x: ageOnDate(date), y: yen / 100000000 }))
        .filter(({ x, y }) => Number.isFinite(x) && Number.isFinite(y) && x >= HISTORY_FROM_AGE && x <= baseAge)
        .sort((a, b) => a.x - b.x);

    // 縦軸の数字と余白を除いた幅
    const getPlotWidth = () => $('chart-withdrawal').clientWidth - 60;
    const estimateTextWidth = (text) => [...text].reduce((sum, char) => sum + (char.charCodeAt(0) < 256 ? 8 : 13), 0);

    // 点線の年齢を横軸の下に置く。隣と重なる場合は1段下げ、2段目も空いていなければ省く
    const placeEventAges = (events, axisAges, toRatio) => {
        const plotWidth = getPlotWidth();
        const taken = [axisAges.map((age) => toRatio(age) * plotWidth), []];
        const placed = [];
        events.forEach(({ x, age, color }) => {
            if (axisAges.includes(age) || placed.some((item) => item.age === age)) return;
            const left = toRatio(x) * plotWidth;
            const row = taken.findIndex((positions) => positions.every((other) => Math.abs(other - left) >= AGE_LABEL_WIDTH));
            if (row < 0) return;
            taken[row].push(left);
            placed.push({ x, age, color, row });
        });
        return placed;
    };

    // 小数誤差で切り上がらないよう、先に0.01万円単位へ丸める
    const ceilMan = (man) => Math.ceil(Math.round(man * 100) / 100);

    const yearFlowLines = (flow) => {
        // グラフの下の段と同じく、1年分を12で割った月平均を先に出す
        const man = (value) => `${ceilMan(value).toLocaleString('ja-JP')}万円`;
        const both = (value) => `月${man(value / 12)} (年${man(value)})`;
        const lines = [
            `収入: ${both(flow.income + flow.returns)}`,
            `<span class="up">(不労所得: +月${man(flow.returns / 12)})</span>`,
            `支出: ${both(flow.spending)}`,
            ...(flow.housing ? [`<span>(うち住宅ローン: 月${man(flow.housing / 12)})</span>`] : [])
        ];
        return `<div class="year-flow">${lines.map((line) => `<div>${line}</div>`).join('')}</div>`;
    };

    const yearDiffLine = (data, i) => {
        if (i === 0) return '';
        const diff = Math.round((data[i] - data[i - 1]) * 1000000) / 100;
        const [sign, tone] = diff > 0 ? ['+ ', 'up'] : diff < 0 ? ['- ', 'down'] : ['', ''];
        const amount = ceilMan(Math.abs(diff)).toLocaleString('ja-JP');
        // 実績と同じく上昇率も出す (前年が0なら出さない)
        const pct = data[i - 1] > 0 ? ` / ${sign}${Math.abs((data[i] / data[i - 1] - 1) * 100).toFixed(1)}%` : '';
        return `<div class="year-diff ${tone}">(前年比 ${sign}${amount}万円${pct})</div>`;
    };

    const getChartEvents = ({ baseAge, targetAge, pensionAmt, incomes, expenses, loan }) => {
        const showPension = baseAge <= 60 && targetAge >= 60;

        const events = incomes.map(({ icon, to, amount, age }) => ({
            age: Math.min(age, targetAge),
            x: baseAge + to / 12,
            text: `~${icon}${amount}万円`,
            color: INCOME_COLOR
        }));
        if (showPension) events.push({ age: 60, x: 60, text: `年金${pensionAmt}万円~`, color: PENSION_COLOR });
        expenses.forEach(({ name, at, amount, age }) => events.push({
            age,
            x: baseAge + at / 12,
            text: `❗${name} ${amount.toLocaleString()}万円`,
            color: EXPENSE_COLOR
        }));
        // 返済が目標年齢より先まで続く場合は、完済を表示しない
        if (loan.months > 0 && loan.months < (targetAge - baseAge) * 12) events.push({
            age: LOAN_END.year - getBirthYear(common.birthdate),
            x: baseAge + loan.months / 12,
            text: '🏚️完',
            color: LOAN_COLOR
        });
        events.sort((a, b) => a.x - b.x);
        return events;
    };

    // 年ごとの吹き出しの中身。seriesIndexは0が予測、1が実績
    const getChartTip = ({ data, flows, baseAge, history }) => {
        // 前年比は開始年齢の前年の実績があるときだけ出す
        const lastActual = history.length && history.at(-1).x === baseAge - 1 ? history.at(-1) : null;
        const firstDiffLine = () => {
            if (!lastActual) return '';
            const diff = Math.round((data[0] - lastActual.y) * 1000000) / 100;
            const pct = (data[0] / lastActual.y - 1) * 100;
            const [sign, tone] = diff > 0 ? ['+ ', 'up'] : diff < 0 ? ['- ', 'down'] : ['', ''];
            return `<div class="year-diff ${tone}">(前年比 ${sign}${ceilMan(Math.abs(diff)).toLocaleString('ja-JP')}万円 / ${sign}${Math.abs(pct).toFixed(1)}%)</div>`;
        };
        return ({ seriesIndex, dataPointIndex }) => {
            // つなぎの点は予測の最初の点として出す
            if (seriesIndex === 1 && dataPointIndex >= history.length) {
                seriesIndex = 0;
                dataPointIndex = 0;
            }
            if (seriesIndex === 1) {
                const { date, y } = history[dataPointIndex];
                const month = Number(date.slice(5, 7));
                // その日の満年齢 (生年月日から)
                const [by, bm, bd] = common.birthdate.split('-').map(Number);
                const [dy, dm, dd] = date.split('-').map(Number);
                const age = dy - by - (dm < bm || (dm === bm && dd < bd) ? 1 : 0);
                // 前年比 (1つ前の実績との差と上昇率)。前年の実績がない点は出さない
                const allHistory = historyRows;
                const diffOf = (d) => {
                    const i = allHistory.findIndex(([x]) => x === d);
                    if (i <= 0 || !allHistory[i - 1][1]) return '';
                    const prev = allHistory[i - 1][1];
                    const cur = allHistory[i][1];
                    const diff = (cur - prev) / 10000;
                    const pct = (cur / prev - 1) * 100;
                    const [sign, tone] = diff > 0 ? ['+ ', 'up'] : diff < 0 ? ['- ', 'down'] : ['', ''];
                    return ` <span class="year-diff ${tone}">(前年比 ${sign}${ceilMan(Math.abs(diff)).toLocaleString('ja-JP')}万円 / ${sign}${Math.abs(pct).toFixed(1)}%)</span>`;
                };
                // 最初の点 (43歳) には、グラフに出さない前の年の実績も新しい順に並べる
                const ageOf = (d) => { const [ey, em, ed] = d.split('-').map(Number); return ey - by - (em < bm || (em === bm && ed < bd) ? 1 : 0); };
                const earlier = dataPointIndex === 0 ? historyRows
                    .filter(([d]) => d < date && ageOf(d) >= HISTORY_DETAIL_FROM_AGE)
                    .sort((a, b) => b[0].localeCompare(a[0]))
                    .map(([d, yen]) => `<div>${ageOf(d)}歳　${(yen / 100000000).toFixed(2)}億円${diffOf(d)}</div>`).join('') : '';
                return `<div class="chart-tip">${age}歳　${y.toFixed(2)}億円${diffOf(date)}${earlier ? `<div class="year-flow year-past">${earlier}</div>` : ''}</div>`;
            }
            return `<div class="chart-tip">${baseAge + dataPointIndex}歳　${data[dataPointIndex].toFixed(2)}億円${dataPointIndex ? yearDiffLine(data, dataPointIndex) : firstDiffLine()}${dataPointIndex ? yearFlowLines(flows[dataPointIndex - 1]) : ''}</div>`;
        };
    };

    const renderChart = (data, flows, baseAge, targetAge, pensionAmt, incomes, expenses, loan, history) => {
        const values = [...data, ...history.map(({ y }) => y)];
        const yMax = Math.ceil(Math.max(...values) * 10 - 0.001) / 10;
        // 推移が見えるよう、縦軸は0ではなく最低残高の少し下から始める
        const yMin = Math.max(0, Math.floor(Math.min(...values) * 10 - 1) / 10);
        // 実績があれば、その最初の年齢から横軸を始める (目盛りが整数の年齢に乗るよう整数にそろえる)
        const minX = history.length ? Math.min(baseAge, HISTORY_FROM_AGE) : baseAge;
        // 出来事が集まる60歳までを広く見せるため、60歳以降は1年の幅を狭める
        const compressed = baseAge < 60 && targetAge > 60;
        const toX = (age) => compressed && age > 60 ? 60 + (age - 60) * SENIOR_YEAR_WIDTH : age;
        const toAge = (x) => compressed && x > 60 ? 60 + (x - 60) / SENIOR_YEAR_WIDTH : x;
        const maxX = toX(targetAge);
        const axisAges = getAxisAges(baseAge, targetAge, toX);
        if (minX < baseAge) axisAges.push(minX);
        const events = getChartEvents({ baseAge, targetAge, pensionAmt, incomes, expenses, loan });
        const balanceAt = (x) => {
            const i = Math.min(Math.floor(x - baseAge), data.length - 2);
            return data[i] + (data[i + 1] - data[i]) * (x - baseAge - i);
        };

        const ageLabels = placeEventAges(events, axisAges, (age) => (toX(age) - minX) / (maxX - minX));
        const historyPoints = history.map(({ x, y }) => ({ x: Math.max(x, minX), y }));
        // 実績の最後の点から、予測の最初の点まで必ず線をつなぐ
        if (history.length) historyPoints.push({ x: toX(baseAge), y: data[0] });

        const options = {
            series: [
                // 種類をそろえないとApexChartsが混合グラフとして扱い、点の上でしかツールチップを出さない
                { name: '資産残高', data: data.map((y, i) => ({ x: toX(baseAge + i), y })) },
                { name: '実績', data: historyPoints }
            ],
            xaxis: {
                type: 'numeric',
                min: minX,
                max: maxX,
                // 0.1刻みにすると、60歳の前後どちらも整数の年齢が目盛りに乗る
                tickAmount: Math.round((maxX - minX) * (compressed ? 10 : 1)),
                labels: {
                    rotate: 0,
                    hideOverlappingLabels: false,
                    formatter: (val) => {
                        const age = axisAges.find((item) => Math.abs(item - toAge(val)) < 0.01);
                        return age === undefined ? '' : `${age}歳`;
                    },
                    style: { colors: '#566173', fontSize: '12px' }
                },
                axisTicks: { show: false },
                axisBorder: { show: false },
                crosshairs: { stroke: { color: '#566173' } },
                tooltip: { enabled: false }
            },
            yaxis: {
                min: yMin,
                max: yMax,
                tickAmount: Math.round((yMax - yMin) * 10),
                labels: {
                    minWidth: 22,
                    // 目盛線は1,000万円ごと。数字は表示幅が1億円を超えるときは5,000万円ごとに絞る
                    formatter: (val) => {
                        if (Math.round(val * 10) % (yMax - yMin > 1 ? 5 : 1) !== 0) return '';
                        return val ? val.toFixed(1) : '0';
                    },
                    style: { colors: '#566173', fontSize: '12px' }
                }
            },
            annotations: {
                yaxis: Array.from({ length: Math.floor(yMax * 2) - Math.ceil(yMin * 2) + 1 }, (_, i) => ({
                    y: (i + Math.ceil(yMin * 2)) / 2,
                    borderColor: '#aab4c2',
                    strokeDashArray: 0
                })),
                // 年齢が近くてもラベルが重ならないよう、1件ごとに段をずらす
                xaxis: [...events.map(({ x, text, color }, i) => {
                    const left = (toX(x) - minX) / (maxX - minX) * getPlotWidth();
                    const alignEnd = left + estimateTextWidth(text) > getPlotWidth();
                    return {
                        x: toX(x),
                        borderColor: color,
                        strokeDashArray: 4,
                        label: {
                            text,
                            orientation: 'horizontal',
                            position: 'bottom',
                            textAnchor: alignEnd ? 'end' : 'start',
                            offsetX: alignEnd ? -6 : 6,
                            offsetY: -8 - (events.length - 1 - i) * 24,
                            borderWidth: 0,
                            style: { color, background: 'transparent', fontSize: '13px', fontWeight: 700 }
                        }
                    };
                }), ...ageLabels.map(({ x, age, color, row }) => ({
                    x: toX(x),
                    borderColor: 'transparent',
                    label: {
                        text: `${age}歳`,
                        orientation: 'horizontal',
                        position: 'bottom',
                        textAnchor: 'middle',
                        offsetY: 24 + row * 14,
                        borderWidth: 0,
                        style: { color, background: 'transparent', fontSize: '12px', fontWeight: 700 }
                    }
                }))],
                points: [...events.map(({ x, color }) => ({
                    x: toX(x),
                    y: balanceAt(x),
                    marker: { size: 5, fillColor: color, strokeColor: color }
                })), ...historyPoints.slice(0, history.length).map(({ x, y }) => ({
                    x, y,
                    marker: { size: 5, fillColor: HISTORY_COLOR, strokeColor: HISTORY_COLOR }
                })), ...[[toX(baseAge), data[0]], [maxX, data.at(-1)]].map(([x, y]) => ({
                    x, y,
                    marker: { size: 5, fillColor: '#1f5fbf', strokeColor: '#1f5fbf' }
                })), ...(history.length ? [{
                    x: historyPoints[0].x,
                    y: historyPoints[0].y,
                    marker: { size: 0 },
                    label: { text: '', borderWidth: 0, textAnchor: 'start', offsetX: 2, offsetY: -4, style: { color: HISTORY_COLOR, background: 'transparent', fontSize: '12px', fontWeight: 700 } }
                }] : [])]
            },
            tooltip: {
                shared: false,
                intersect: false,
                custom: getChartTip({ data, flows, baseAge, history })
            }
        };

        if (withdrawalChart) {
            withdrawalChart.updateOptions(options, true, false);
            return;
        }
        withdrawalChart = new ApexCharts($('chart-withdrawal'), {
            ...options,
            chart: {
                type: 'area',
                height: '100%',
                fontFamily: 'inherit',
                toolbar: { show: false },
                animations: { enabled: false },
                zoom: { enabled: false }
            },
            colors: ['#1f5fbf', HISTORY_COLOR],
            dataLabels: { enabled: false },
            legend: { show: false },
            stroke: { curve: 'straight', width: [2.5, 2] },
            fill: { type: 'solid', opacity: [0.12, 0] },
            grid: { borderColor: '#dde2e9', padding: { left: 8, right: 14, top: 0, bottom: 14 } }
        });
        withdrawalChart.render();
    };

    // 自前で描くグラフ ('phase'と'stage'と'pillar')。丸い柱は1本が1年で、柱の上の端がその年の金額
    const PILLAR_TONES = {
        past: ['#e07a3a', '#f8b48a', '#d4560c', '#7d2f02'],
        rise: ['#3f7ddb', '#a9c8f7', '#1f5fbf', '#0f3674'],
        fall: ['#86a9da', '#d6e5fa', '#6293d2', '#426a9c'],
        earned: ['#2c958c', '#8fd3cb', '#0f766e', '#07433f'],
        pension: ['#8a63ba', '#c9b3e3', '#6b3fa0', '#3c2160'],
        part: ['#5a92de', '#b5d0f7', '#3f7fd6', '#1f4f96'],
        returns: ['#7ba3e3', '#d3e2fb', '#5b8cd9', '#3f69ab'],
        spent: ['#dd5a5a', '#f5b1b1', '#c62828', '#761313']
    };
    const isFlat = CHART_STYLE === 'phase';
    const isStage = CHART_STYLE === 'stage' || isFlat;
    const FLAT_COLORS = { work: '#12806f', part: '#3f7fd6', pension: '#8a63c9', none: '#6f7d92', past: '#e58a4e', returns: '#6fa3ea', spent: '#dd5138', housing: '#f0b429' };
    // 時期の背景はごく薄く塗り、名前だけ濃い色で書く
    const PHASE_OPACITY = 0.14;
    const PHASE_TEXT_COLORS = { work: INCOME_COLOR, part: '#1f5fbf', pension: PENSION_COLOR, none: '#566173' };
    const PHASE_LABELS = { work: '仕事', part: 'バイト', pension: '年金', none: '仕事なし' };
    // 上の段を塗り分ける時期。メインの収入がある間は仕事、60歳からは年金、それ以外でバイトがあればバイト
    const getPhases = ({ baseAge, targetAge, incomes }) => {
        const spans = incomes.map(({ name, from, to }) => ({ main: name.endsWith('メイン'), from: baseAge + from / 12, to: baseAge + to / 12 }));
        const edges = [...new Set([baseAge, 60, targetAge, ...spans.flatMap(({ from, to }) => [from, to])])]
            .filter((x) => x >= baseAge && x <= targetAge).sort((a, b) => a - b);
        const kindAt = (x) => {
            const active = spans.filter(({ from, to }) => x > from && x < to);
            if (active.some(({ main }) => main)) return 'work';
            if (x > 60) return 'pension';
            return active.length ? 'part' : 'none';
        };
        const merge = (list) => list.reduce((out, { kind, from, to }) => {
            if (out.length && out.at(-1).kind === kind) out.at(-1).to = to;
            else out.push({ kind, from, to });
            return out;
        }, []);
        const phases = merge(edges.slice(1).map((to, i) => ({ kind: kindAt((edges[i] + to) / 2), from: edges[i], to })));
        // 年末と誕生日のずれでできる1年以内のすき間は、前の時期に含める
        return merge(phases.map((phase, i) => phase.kind === 'none' && phase.to - phase.from <= 1.001 && phases.length > 1
            ? { ...phase, kind: (phases[i - 1] ?? phases[i + 1]).kind } : phase));
    };
    // 固定した吹き出しに出す絵。ブタとパンダを別々に、メインの年齢までは仕事、そのあとバイトの年齢まではバイト、どちらもなければのんびり
    const TIP_GIF_SIZE = 72;
    const TIP_GIFS = [
        { who: 'buta', alt: 'ブタ', main: 'fire1', part: 'fire2' },
        { who: 'panda', alt: 'パンダ', main: 'panda1', part: 'panda2' }
    ];
    const getTipGifKind = ({ main, part }, age) => {
        const isWorking = (key) => common[key].on && age <= common[key].age;
        return isWorking(main) ? 'work' : isWorking(part) ? 'part' : 'rest';
    };
    const PILLAR_DEPTH = 8;
    let pillarArgs = null;
    let pillarPick = null;
    // クリックで固定した吹き出し。固定中はマウスを動かしても変えない
    let pillarPinned = false;

    const drawPillars = () => {
        const box = $('chart-withdrawal');
        const W = box.clientWidth;
        const H = box.clientHeight;
        if (!pillarArgs || W < 120 || H < 120) return;
        const [data, flows, baseAge, targetAge, pensionAmt, incomes, expenses, loan, history] = pillarArgs;
        const r = (n) => Math.round(n * 10) / 10;
        const polygon = (points, attrs) => `<polygon points="${points.map(([a, b]) => `${r(a)},${r(b)}`).join(' ')}" ${attrs}/>`;
        const text = (x, y, content, { color = '#566173', size = 12, weight = 400, anchor = 'middle', halo = true } = {}) =>
            `<text x="${r(x)}" y="${r(y)}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}"${halo ? ' stroke="#f5f6f8" stroke-width="3" stroke-linejoin="round" paint-order="stroke"' : ''}>${escapeHtml(content)}</text>`;

        // 縦軸は線グラフと同じく、0ではなく最低残高の少し下から始める
        const values = [...data, ...history.map(({ y }) => y)];
        const yMin = Math.max(0, Math.floor(Math.min(...values) * 10 - 1) / 10);
        const yMax = Math.max(yMin + 0.1, Math.ceil(Math.max(...values) * 10 - 0.001) / 10);

        // 横軸は実績の最初の年齢から。60歳以降は1年の幅を狭める
        const minAge = history.length ? Math.min(baseAge, history[0].x) : baseAge;
        const compressed = baseAge < 60 && targetAge > 60;
        const cellOf = (age) => compressed && age >= 60 ? SENIOR_YEAR_WIDTH : 1;
        const centers = [];
        let units = 0;
        for (let age = minAge; age <= targetAge; age++) {
            centers.push(units + cellOf(age) / 2);
            units += cellOf(age);
        }
        const left = 28;
        const right = W - (isFlat ? 6 : PILLAR_DEPTH + 4);
        const pitch = (right - left) / units;
        const toX = (age) => {
            const i = clamp(Math.floor(age - minAge), 0, centers.length - 1);
            const next = centers[i + 1] ?? centers[i];
            return left + (centers[i] + (next - centers[i]) * (age - minAge - i)) * pitch;
        };
        const widthOf = (age) => {
            const cell = cellOf(age) * pitch;
            return cell - clamp(cell * 0.14, 0.7, 4);
        };

        // 同じ月に終わる同額の収入は1つの札にまとめる
        const tags = [];
        getChartEvents({ baseAge, targetAge, pensionAmt, incomes, expenses, loan }).forEach((event) => {
            const same = tags.find((tag) => tag.x === event.x && tag.color === INCOME_COLOR && event.color === INCOME_COLOR && tag.text.slice(3) === event.text.slice(3));
            if (same) same.text = `~${same.text.slice(1, 3)}${event.text.slice(1)}`;
            else tags.push({ ...event });
        });
        // 札は柱の上に置き、重ならないよう左ほど高い段にする。右にはみ出す札は内側へ寄せる
        tags.forEach((tag) => {
            tag.px = toX(tag.x);
            tag.width = estimateTextWidth(tag.text);
            tag.left = isFlat && tag.px + 6 + tag.width > W
                ? Math.max(left, tag.px - 6 - tag.width)
                : Math.max(left, Math.min(tag.px + (isFlat ? 6 : 5), W - tag.width - 2));
            tag.row = 0;
        });
        for (let i = tags.length - 2; i >= 0; i--) {
            tags.slice(i + 1).forEach((next) => {
                if (Math.min(next.left, next.px) < tags[i].left + tags[i].width + 4) tags[i].row = Math.max(tags[i].row, next.row + 1);
            });
        }
        // 平面では線グラフと同じく、上の段の中に1件ごとに段をずらして出す。件数が多いときだけ、重ならない札を同じ段にまとめる
        const tagSpace = H * 0.3;
        if (isFlat && tags.length * 16 <= tagSpace) tags.forEach((tag, i) => { tag.row = tags.length - 1 - i; });
        const rows = tags.length ? Math.max(...tags.map(({ row }) => row)) + 1 : 0;
        const rowHeight = rows ? clamp((isFlat ? tagSpace : H * 0.32) / rows, 11, isFlat ? 22 : 17) : 0;
        const tagSize = Math.min(13, Math.max(10, rowHeight - 2));

        // 年齢の目盛り。近すぎる年齢は2段目に下げ、そこも空いていなければ省く
        const ticks = [];
        const addTick = (x, age, color, weight) => {
            if (ticks.some((tick) => tick.age === age)) return;
            const px = clamp(toX(x), 14, W - 15);
            const row = [0, 1].find((n) => ticks.every((tick) => tick.row !== n || Math.abs(tick.px - px) >= AGE_LABEL_WIDTH));
            if (row !== undefined) ticks.push({ px, age, color, weight, row });
        };
        [minAge, targetAge, baseAge].forEach((age) => addTick(age, age));
        for (let age = 60; age < targetAge; age += 10) {
            if (age > baseAge && Math.abs(toX(targetAge) - toX(age)) >= (right - left) * 0.12) addTick(age, age);
        }
        tags.forEach(({ x, age, color }) => addTick(x, age, color, 700));

        // 残高が最初から下がるときは、左上の「実績」の文字の分だけ空ける
        const top = isFlat ? 12 : rows * rowHeight + 10;
        const tickHeight = ticks.some(({ row }) => row) ? 38 : 24;
        // 平面の2段は、年齢を上の段のすぐ下に出し、いちばん下には奇数の年齢だけを出す
        const floor = H - (isFlat ? 24 : tickHeight);
        // 2段のときは、下に1年の出入りの段を置く
        const flowHeight = isStage ? clamp(H * 0.34, 84, 300) : 0;
        const bottom = floor - flowHeight - (isFlat ? tickHeight - 4 : 0);
        const toY = (value) => bottom - (value - yMin) / (yMax - yMin) * (bottom - top);
        const balanceAt = (x) => {
            const i = clamp(Math.floor(x - baseAge), 0, data.length - 2);
            return data[i] + (data[i + 1] - data[i]) * (x - baseAge - i);
        };

        // 札が残高の線に重なるときは、点線の左側が空いていればそちらに出す
        if (isFlat) {
            const curve = [];
            for (let age = baseAge; age <= targetAge; age += 0.1) curve.push([toX(age), toY(balanceAt(age))]);
            tags.forEach((tag) => {
                const y = bottom - 32 - tag.row * rowHeight;
                const isOnCurve = (from) => curve.some(([a, b]) => a > from - 3 && a < from + tag.width + 3 && b > y - tagSize - 3 && b < y + 8);
                const other = tag.px - 6 - tag.width;
                const isFree = other >= left && tags.every((next) => next === tag || next.row !== tag.row || next.left > tag.px || next.left + next.width < other - 4);
                if (isFree && isOnCurve(tag.left) && !isOnCurve(other)) Object.assign(tag, { left: other, isEnd: true });
            });
        }

        let svg = `<defs>${Object.entries(PILLAR_TONES).map(([key, [edge, light, main, dark]]) =>
            `<linearGradient id="pillar-${key}"><stop offset="0" stop-color="${edge}"/><stop offset=".3" stop-color="${light}"/><stop offset=".55" stop-color="${main}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`).join('')}</defs>`;

        // 目盛線は1,000万円ごと、数字は5,000万円ごと (範囲が1億円以下なら1,000万円ごと)。詰まるときは間引く
        const perOku = (bottom - top) / (yMax - yMin);
        const labelStep = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].find((step) => step >= (yMax - yMin > 1 ? 0.5 : 0.1) && step * perOku >= 16) ?? 1000;
        const isStep = (value, step) => Math.abs(value / step - Math.round(value / step)) < 1e-6;
        const count = Math.round((yMax - yMin) * 10);
        if (count <= 400) for (let i = 0; i <= count; i++) {
            const value = Math.round((yMin + i / 10) * 10) / 10;
            const strong = isStep(value, labelStep);
            if (!strong && perOku < 50) continue;
            svg += `<line x1="${left}" x2="${W}" y1="${r(toY(value))}" y2="${r(toY(value))}" stroke="${strong ? '#aab4c2' : '#dde2e9'}"/>`;
            if (strong) svg += text(left - 6, toY(value) + 4, value ? value.toFixed(1) : '0', { anchor: 'end' });
        }
        // 0から始まっていないことが分かるよう、根元の金額も出す
        if (!isStep(yMin, labelStep) && (Math.ceil(yMin / labelStep) * labelStep - yMin) * perOku >= 14) svg += text(left - 6, bottom + 4, yMin.toFixed(1), { anchor: 'end' });

        // 柱が立つ台
        const d = PILLAR_DEPTH;
        if (isFlat) svg += `<line x1="${left}" x2="${W}" y1="${r(bottom)}" y2="${r(bottom)}" stroke="#aab4c2"/>`;
        else svg += polygon([[left - 3, bottom], [right + 2, bottom], [right + 2 + d, bottom - d], [left - 3 + d, bottom - d]], 'fill="#dfe4ec"')
            + polygon([[right + 2, bottom], [right + 2 + d, bottom - d], [right + 2 + d, bottom - d + 4], [right + 2, bottom + 4]], 'fill="#aab4c2"')
            + `<rect x="${left - 3}" y="${r(bottom)}" width="${r(right - left + 5)}" height="4" fill="#c3cad5"/>`;

        const peak = data.indexOf(Math.max(...data));
        const overlap = history.some(({ x }) => x === baseAge);
        const pillars = [
            ...history.map(({ x, y }, i) => ({ series: 1, index: i, age: x, value: y, tone: 'past' })),
            ...data.map((value, i) => ({ series: 0, index: i, age: baseAge + i, value, tone: i <= peak ? 'rise' : 'fall' }))
        ].map((pillar) => {
            // 今の年齢から始めるときは実績と予測が同じ年齢に並ぶので、半分ずつの幅にする
            const shared = overlap && pillar.age === baseAge;
            const width = widthOf(pillar.age) / (shared ? 2 : 1);
            return { ...pillar, width, px: toX(pillar.age) + (shared ? width / 2 * (pillar.series ? -1 : 1) : 0), py: toY(pillar.value) };
        });
        const base = bottom - 3;
        pillars.forEach(({ px, width }) => {
            if (!isStage) svg += polygon([[px - width / 2, base], [px + width / 2, base], [px + width / 2 + 5, base - 5], [px - width / 2 + 5, base - 5]], 'fill="#1a2230" fill-opacity=".14"');
        });
        // 実績と予測の間が空くときは、点線でつなぐ
        const lastPast = history.length ? pillars[history.length - 1] : null;
        const firstNext = pillars[history.length];
        if (lastPast && firstNext.age - lastPast.age > 1) {
            svg += `<line x1="${r(lastPast.px)}" y1="${r(lastPast.py)}" x2="${r(firstNext.px)}" y2="${r(firstNext.py)}" stroke="${HISTORY_COLOR}" stroke-width="1.5" stroke-dasharray="4"/>`;
        }
        // 根元fromから先端toまでの丸い柱。上にも下にも伸ばせる
        const pole = (px, from, to, width, tone, rounded = true) => {
            const up = to < from ? 1 : -1;
            const round = rounded ? clamp(Math.abs(from - to), 0, width / 2) : 0;
            return `<path d="M${r(px - width / 2)} ${r(from)}V${r(to + round * up)}Q${r(px - width / 2)} ${r(to)} ${r(px)} ${r(to)}T${r(px + width / 2)} ${r(to + round * up)}V${r(from)}Z" fill="url(#pillar-${tone})"/>`;
        };
        if (!isStage) pillars.forEach(({ px, py, width, tone }) => { svg += pole(px, base, py, width, tone); });
        else {
            const past = pillars.slice(0, history.length).map(({ age, py }) => [toX(age), py]);
            const next = pillars.slice(history.length).map(({ age, py }) => [toX(age), py]);
            const gap = past.length > 0 && firstNext.age - lastPast.age > 1;
            if (past.length && !gap) past.push(next[0]);
            const under = (points, color) => points.length < 2 ? '' : polygon([[points[0][0], bottom], ...points, [points.at(-1)[0], bottom]], `fill="${color}" fill-opacity="${PHASE_OPACITY}"`);
            if (isFlat) {
                svg += under(past, FLAT_COLORS.past);
                const names = [];
                getPhases({ baseAge, targetAge, incomes }).forEach(({ kind, from, to }, i) => {
                    const ages = [from, ...data.map((_, n) => baseAge + n).filter((age) => age > from && age < to), to];
                    const points = ages.map((age) => [toX(age), toY(balanceAt(age))]);
                    svg += under(points, FLAT_COLORS[kind]);
                    if (i) svg += `<line x1="${r(points[0][0])}" x2="${r(points[0][0])}" y1="${r(points[0][1])}" y2="${r(bottom)}" stroke="#f5f6f8" stroke-width="2"/>`;
                    // 時期の名前は、文字が入る高さと幅がある所にだけ出す
                    const roomy = points.filter(([, y]) => y <= bottom - 28).map(([x]) => x);
                    const label = PHASE_LABELS[kind];
                    if (roomy.length > 1 && roomy.at(-1) - roomy[0] >= label.length * 17 + 4) names.push(text((roomy[0] + roomy.at(-1)) / 2, bottom - 8, label, { color: PHASE_TEXT_COLORS[kind], size: 17, weight: 700 }));
                });
                tags.forEach(({ px, color }) => { svg += `<line x1="${r(px)}" x2="${r(px)}" y1="${top}" y2="${r(bottom)}" stroke="${color}" stroke-dasharray="4"/>`; });
                const curve = (points, color) => points.length < 2 ? '' : `<polyline points="${points.map(([a, b]) => `${r(a)},${r(b)}`).join(' ')}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
                svg += curve(past, HISTORY_COLOR) + curve(next, '#1f5fbf');
                [...past.slice(0, history.length).map((point) => [...point, HISTORY_COLOR]), [...next[0], '#1f5fbf'], [...next.at(-1), '#1f5fbf']]
                    .forEach(([a, b, color]) => { svg += `<circle cx="${r(a)}" cy="${r(b)}" r="4.5" fill="${color}" stroke="#fff" stroke-width="1.5"/>`; });
                svg += names.join('');
            } else {
            const fill = (points, tone) => points.length < 2 ? '' : polygon([[points[0][0], bottom], ...points, [points.at(-1)[0], bottom]], `fill="url(#stage-${tone})"`);
            const line = (points, color, width, shift = 0) => `<polyline points="${points.map(([a, b]) => `${r(a - shift / 2)},${r(b - shift)}`).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
            // 暗い線、明るい線、光の線を重ねて、丸い管に見せる
            const tube = (points, dark, main, light) => points.length ? line(points, dark, 6.5) + line(points, main, 4.6, 0.7) + line(points, light, 1.5, 1.6) : '';
            svg += `<defs><linearGradient id="stage-next" x2="0" y2="1"><stop offset="0" stop-color="#2f74d8"/><stop offset="1" stop-color="#a9c8f7"/></linearGradient><linearGradient id="stage-past" x2="0" y2="1"><stop offset="0" stop-color="#d65f17"/><stop offset="1" stop-color="#f6c3a0"/></linearGradient></defs>`
                + fill(past, 'past') + fill(next, 'next')
                + tube(next, '#123f86', '#1f5fbf', '#a9c8f7') + tube(past, '#7d2f02', '#d4560c', '#ffc7a3');
            const ends = [...past.slice(0, history.length).map((point) => [...point, HISTORY_COLOR]), [...next[0], '#1f5fbf'], [...next.at(-1), '#1f5fbf']];
            ends.forEach(([a, b, color]) => { svg += `<circle cx="${r(a)}" cy="${r(b)}" r="5" fill="${color}" stroke="#fff" stroke-width="1.5"/>`; });
            }

            // 下の段: 1歳ごとの出入りの月平均 (1年分÷12)。0を境に、上が入るお金、下が出るお金。実績の年は内訳がないので空ける
            const flowTop = floor - flowHeight + 32;
            const legendY = flowTop - 11;
            const monthly = flows.map((flow) => Object.fromEntries(Object.entries(flow).map(([key, value]) => [key, value / 12])));
            const maxIn = Math.max(1, ...monthly.map(({ income, returns }) => income + returns));
            const maxOut = Math.max(1, ...monthly.map(({ spending }) => spending));
            const perMan = (floor - 4 - flowTop) / (maxIn + maxOut);
            const zero = flowTop + maxIn * perMan;
            const legend = isFlat
                ? [[FLAT_COLORS.work, '仕事'], [FLAT_COLORS.part, 'バイト'], [FLAT_COLORS.pension, '年金'], [FLAT_COLORS.returns, '不労所得'], [FLAT_COLORS.spent, '支出'], ...(monthly.some(({ housing }) => housing) ? [[FLAT_COLORS.housing, '住宅ローン']] : [])]
                : [['#0f766e', '仕事'], ['#3f7fd6', 'バイト'], [PENSION_COLOR, '年金'], ['#5b8cd9', '不労所得'], ['#c62828', '支出']];
            let legendX = 4;
            legend.forEach(([color, label]) => {
                svg += (isFlat ? `<rect x="${legendX - 4}" y="${r(legendY - 8)}" width="9" height="9" rx="2" fill="${color}"/>` : `<circle cx="${legendX}" cy="${r(legendY - 4)}" r="4" fill="${color}"/>`) + text(legendX + 8, legendY, label, { size: 11, anchor: 'start' });
                legendX += label.length * 11 + (W < 420 ? 18 : 22);
            });
            const flowStep = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000].find((step) => step * perMan >= 15) ?? 1000000;
            const flowLabel = (value) => value >= 10000 ? `${value / 10000}億` : value.toLocaleString('ja-JP');
            for (let value = flowStep; value <= Math.max(maxIn, maxOut); value += flowStep) {
                [[1, maxIn], [-1, maxOut]].forEach(([sign, limit]) => {
                    if (value > limit) return;
                    const y = zero - sign * value * perMan;
                    svg += `<line x1="${left}" x2="${W}" y1="${r(y)}" y2="${r(y)}" stroke="#dde2e9"/>` + text(left - 2, y + 4, flowLabel(value), { size: 10, anchor: 'end' });
                });
            }
            // 平面では角を少し丸めた四角、立体では丸い柱
            const bar = (px, from, to, width, tone, rounded) => isFlat
                ? `<rect x="${r(px - width / 2)}" y="${r(Math.min(from, to))}" width="${r(width)}" height="${r(Math.abs(from - to))}" rx="${r(Math.min(2, width / 3))}" fill="${FLAT_COLORS[tone === 'earned' ? 'work' : tone]}"/>`
                : pole(px, from, to, width, tone, rounded);
            monthly.forEach(({ income, pension, part = 0, returns, spending, housing }, i) => {
                const age = baseAge + i + 1;
                const px = toX(age);
                const width = widthOf(age);
                const middle = zero - returns * perMan;
                svg += bar(px, zero, middle, width, 'returns', income * perMan < 1);
                // 下から不労所得、仕事、バイト、年金の順に積む
                const worked = (income - pension - part) * perMan;
                const parted = part * perMan;
                const pensioned = pension * perMan;
                if (worked >= 1) svg += bar(px, middle - 1, middle - worked, width, 'earned', parted < 1 && pensioned < 1);
                const partTop = middle - Math.max(0, worked) - (parted >= 1 ? parted : 0);
                if (parted >= 1) svg += bar(px, middle - Math.max(0, worked) - 1, partTop, width, 'part', pensioned < 1);
                if (pensioned >= 1) svg += bar(px, partTop - 1, partTop - pensioned, width, 'pension');
                // 平面では毎月同じ額の住宅ローンを支出の一番上に、黄色で分けて描く
                const housed = isFlat ? housing * perMan : 0;
                svg += bar(px, zero + housed, zero + spending * perMan, width, 'spent');
                if (housed > 0) svg += bar(px, zero, zero + housed, width, 'housing');
            });
            svg += `<rect x="${left - 3}" y="${r(zero - 1.5)}" width="${r(W - left + 3)}" height="3" rx="1.5" fill="${isFlat ? '#7b8798' : '#aab4c2'}"/>`;
            if (isFlat) {
                // 下の段の年齢は57歳までは奇数だけ、そのあとは60歳から10歳ごと。狭いときは間引く
                const step = [2, 4, 6, 8, 10].find((n) => n * pitch >= 22) ?? 20;
                const last = Math.min(57, targetAge - (targetAge % 2 ? 0 : 1));
                for (let age = last; age >= baseAge; age -= step) svg += text(toX(age), floor + 16, step * pitch >= 32 ? `${age}歳` : age);
                const unit = pitch * 10 * SENIOR_YEAR_WIDTH >= 30 ? '歳' : '';
                const half = unit ? 13 : 7;
                let edge = last >= baseAge ? toX(last) + (step * pitch >= 32 ? 13 : 7) : -Infinity;
                for (let age = 60; age <= targetAge; age += 10) {
                    const px = Math.min(toX(age), W - half);
                    if (age < baseAge || px - half < edge + 2) continue;
                    svg += text(px, floor + 16, `${age}${unit}`);
                    edge = px + half;
                }
            }
        }
        tags.forEach(({ text: label, color, px, left: labelLeft, isEnd, row, x }) => {
            if (isFlat) {
                svg += text(isEnd ? px - 6 : labelLeft, bottom - 32 - row * rowHeight, label, { color, size: tagSize, weight: 700, anchor: isEnd ? 'end' : 'start' })
                    + `<circle cx="${r(px)}" cy="${r(toY(balanceAt(x)))}" r="4.5" fill="${color}" stroke="#fff" stroke-width="1.5"/>`;
                return;
            }
            const y = top - 10 - row * rowHeight - 2;
            const shifted = labelLeft < px + 5;
            const py = toY(balanceAt(x));
            svg += `<line x1="${r(px)}" x2="${r(px)}" y1="${r(y + (shifted ? 4 : 2 - tagSize))}" y2="${r(py)}" stroke="${color}" stroke-width="1.5"/>`
                + text(labelLeft, y, label, { color, size: tagSize, weight: 700, anchor: 'start' })
                + `<circle cx="${r(px)}" cy="${r(py)}" r="4.5" fill="${color}" stroke="#fff" stroke-width="1.5"/>`;
        });
        ticks.forEach(({ px, age, color, weight, row }) => { svg += text(px, (isFlat ? bottom - 2 : floor) + 19 + row * 14, `${age}歳`, { color, weight }); });

        box.innerHTML = `<div class="pillars"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="年齢ごとの資産残高"><g>${svg}</g><g></g></svg><div class="pillar-tip" role="tooltip" hidden></div></div>`;
        const mark = box.querySelector('svg').lastElementChild;
        const tip = box.querySelector('.pillar-tip');
        const getTip = getChartTip({ data, flows, baseAge, history });
        const hide = () => {
            pillarPick = null;
            pillarPinned = false;
            mark.innerHTML = '';
            tip.hidden = true;
        };
        const show = (pillar) => {
            const { px, py, series, index } = pillar;
            pillarPick = { series, index };
            mark.innerHTML = `<line x1="${r(px)}" x2="${r(px)}" y1="${r(py)}" y2="${r(floor)}" stroke="#1a2230" stroke-width="1.5"/><circle cx="${r(px)}" cy="${r(py)}" r="5.5" fill="#fff" stroke="#1a2230" stroke-width="3"/>`;
            tip.innerHTML = getTip({ seriesIndex: series, dataPointIndex: index });
            tip.hidden = false;
            tip.style.borderColor = pillarPinned ? '#1a2230' : '';
            if (pillarPinned) {
                // 2つ並べても、文字の幅 (左右の余白24pxを除いた分) を超えない大きさにする
                const size = clamp(Math.floor((tip.clientWidth - 24 - 6) / 2), 24, TIP_GIF_SIZE);
                tip.firstElementChild.insertAdjacentHTML('beforeend', `<div class="tip-gifs">${TIP_GIFS.map((gif) =>
                    `<img src="gif/${getTipGifKind(gif, pillar.age)}_${gif.who}.gif?v=20270102-2" alt="${gif.alt}" style="width:${size}px;height:${size}px">`).join('')}</div>`);
            }
            // 柱の上の端が隠れないよう、上に空きがあれば上、なければ下に出す
            const above = py - tip.offsetHeight - 12;
            tip.style.left = `${clamp(px - tip.offsetWidth / 2, 0, Math.max(0, W - tip.offsetWidth))}px`;
            // 画面の下に切れるときは、見えている範囲まで上げる
            const visible = window.innerHeight - box.getBoundingClientRect().top - tip.offsetHeight - 4;
            tip.style.top = `${above >= 0 ? above : Math.min(py + 14, H - tip.offsetHeight, visible >= 0 ? visible : Infinity)}px`;
        };
        const pick = (e) => {
            const x = e.clientX - box.getBoundingClientRect().left;
            show(pillars.reduce((a, b) => Math.abs(b.px - x) < Math.abs(a.px - x) ? b : a));
        };
        const area = box.firstElementChild;
        // マウスはクリックで固定、もう一度クリックで解除。タッチは同じ年をもう一度押すと消す
        let byMouse = true;
        let sameTap = false;
        area.addEventListener('pointerdown', (e) => {
            byMouse = e.pointerType === 'mouse';
            if (byMouse) return;
            const before = pillarPick;
            pick(e);
            sameTap = before !== null && before.series === pillarPick.series && before.index === pillarPick.index;
        });
        area.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'mouse' && pillarPinned) return;
            pick(e);
        });
        area.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !pillarPinned) hide(); });
        area.addEventListener('click', (e) => {
            if (byMouse ? pillarPinned : sameTap) return hide();
            pillarPinned = true;
            pick(e);
        });
        // 設定を変えて描き直したときも、選んでいた年を出したままにする
        const kept = pillarPick && pillars.find(({ series, index }) => series === pillarPick.series && index === pillarPick.index);
        if (kept) show(kept);
        else pillarPinned = false;
    };

    const renderPillars = (...args) => {
        // 高さだけが変わったとき (個別資産運用の帯が出たときなど) も描き直す
        if (!pillarArgs) {
            // 中身が空のうちは高さが0になり描けないので、古いstyle.cssが残っていても枠いっぱいにする
            $('chart-withdrawal').style.height = '100%';
            document.querySelector('.app').classList.toggle('tall', isStage);
            new ResizeObserver(drawPillars).observe($('chart-withdrawal'));
        }
        pillarArgs = args;
        drawPillars();
    };

    // 個別資産運用の割合を、全体を100%とした1本のバーで示す
    const ALLOC_COLORS = { toushin: 'var(--blue)', pig: 'var(--orange)', panda: 'var(--green)', bond: '#0f8b8d', cash: '#aab4c2' };
    // 追加の資産は、行の順に決まった色を使う (最大6件)
    const ALLOC_EXTRA_COLORS = ['#6b3fa0', '#c2185b', '#8d5524', '#b8860b', '#455a64', '#00838f'];
    const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    // 追加の資産は100%の外側に、資産に対する金額の割合の長さで足す (詳細ONのときだけ計算に入るので、その時だけ表示)
    // クリックで固定した内訳。固定中はマウスオーバーで内容を変えない
    let allocPinned = null;
    const renderAlloc = (p) => {
        const { detail } = p;
        const { baseMan } = getAllocation(p);
        const formatManFloor = (value) => `${Math.floor(value).toLocaleString()}万円`;
        const items = [
            ...DETAIL_KEYS.map((key) => ({ key, label: DETAIL_ASSETS[key].label, ratio: detail[key].ratio, rate: detail[key].yield ?? p.yield })),
            { key: 'cash', label: '現金', ratio: getCashRatio(detail), rate: 0 }
        ].filter(({ ratio }) => ratio > 0).map((item) => ({ ...item, man: baseMan * item.ratio / 100, text: `${item.label} ${item.ratio}%` }));
        const extras = detail.on ? detail.extras.map((extra, i) => {
            const label = getExtraName(extra, i);
            return { extra: true, color: ALLOC_EXTRA_COLORS[i % ALLOC_EXTRA_COLORS.length], label, ratio: baseMan > 0 ? extra.amount / baseMan * 100 : 0, rate: extra.yield, man: extra.amount, text: `${label} ${formatManFloor(extra.amount)}` };
        }).filter(({ man }) => man > 0) : [];
        const all = [...items, ...extras];
        const total = all.reduce((sum, { ratio }) => sum + ratio, 0) || 100;
        // 個別資産運用がオンのときだけ表示する
        $('alloc').hidden = !detail.on;
        const swatch = ({ key, extra, color }) => extra ? `class="alloc-extra" style="--c:${color}"` : `style="background:${ALLOC_COLORS[key]}"`;
        $('alloc-tip').hidden = true;
        allocPinned = null;
        $('alloc-bar').innerHTML = all.map((item) => `<i ${item.extra ? 'class="alloc-extra" ' : ''}style="flex-basis:${item.ratio / total * 100}%;${item.extra ? `--c:${item.color}` : `background:${ALLOC_COLORS[item.key]}`}" data-tip="${escapeHtml(`${item.label} ${formatManFloor(item.man)}`)}" data-rate="${item.rate}"></i>`).join('');
        $('alloc-legend').innerHTML = all.map((item) => `<span><i ${swatch(item)}></i>${escapeHtml(item.text)}</span>`).join('');
    };
    // バーに乗せると、その内訳の資産額と年利を出す
    const showAllocTip = (target) => {
        const tip = $('alloc-tip');
        tip.textContent = `${target.dataset.tip} `;
        const rate = document.createElement('span');
        rate.className = 'alloc-tip-rate';
        rate.textContent = `(年利${target.dataset.rate}%)`;
        tip.append(rate);
        tip.hidden = false;
        const box = target.closest('.alloc').getBoundingClientRect();
        const seg = target.getBoundingClientRect();
        const half = tip.offsetWidth / 2;
        tip.style.left = `${clamp(seg.left + seg.width / 2 - box.left, half, Math.max(half, box.width - half))}px`;
    };
    $('alloc-bar').addEventListener('pointerover', ({ target }) => {
        if (allocPinned || !target.dataset?.tip) return;
        showAllocTip(target);
    });
    // クリックすると表示を残し、他の場所をクリックすると消す
    $('alloc-bar').addEventListener('click', ({ target }) => {
        if (!target.dataset?.tip) return;
        allocPinned = target;
        showAllocTip(target);
    });
    $('alloc-bar').addEventListener('pointerleave', () => { if (!allocPinned) $('alloc-tip').hidden = true; });
    document.addEventListener('pointerdown', (e) => {
        if (!allocPinned || e.target.closest('#alloc-bar')) return;
        allocPinned = null;
        $('alloc-tip').hidden = true;
    });

    const renderStart = (startMonth) => {
        const { start } = current();
        const input = $('start-age');
        $('start').classList.toggle('off', !start.on);
        $('start-on').checked = start.on;
        // 開始年の横に1行で出すため、短い表記にする
        const startDate = new Date(new Date().getFullYear(), new Date().getMonth() + startMonth, 1);
        $('start-range').textContent = start.on ? `${startDate.getFullYear()}/${startDate.getMonth() + 1}から` : '';
        input.disabled = !start.on;
        if (input !== document.activeElement) input.value = start.age;
    };

    const renderIncomes = (startMonth) => {
        const p = current();
        const endYear = (key) => getBirthYear(common.birthdate) + common[key].age;
        INCOME_KEYS.forEach((key) => {
            const { after } = INCOMES[key];
            const locked = after !== null && !common[after].on;
            $(key).classList.toggle('off', !common[key].on);
            $(key).classList.toggle('locked', locked);
            $(key).classList.toggle('excluded', common[key].on && isBeforeStart(p, common[key].age));
            $(`${key}-on`).checked = common[key].on;
            $(`${key}-on`).disabled = locked;
            ['age', 'income'].forEach((name) => {
                const input = $(`${key}-${name}`);
                input.disabled = !common[key].on;
                // 入力途中の値を書き換えない
                if (input !== document.activeElement) input.value = common[key][name];
            });
        });
        INCOME_KEYS.forEach((key) => {
            const { after } = INCOMES[key];
            let text = `${endYear(key)}年12月まで`;
            if ($(key).classList.contains('excluded')) {
                text = '開始年より前のため対象外';
            } else if (after && endYear(key) <= endYear(after)) {
                text = `${INCOMES[after].label}と同じ年齢のため期間なし`;
            } else if (after) {
                const from = isBeforeStart(p, common[after].age) ? formatStartMonth(startMonth) : `${endYear(after) + 1}年1月`;
                text = `${from}〜${endYear(key)}年12月`;
            }
            $(`${key}-range`).textContent = text;
            // 1行表示のため期間は文字では出さず、長押し・ホバーで見られるようにする
            $(key).title = text;
        });
    };

    const createExpenseRow = (key, index) => {
        const { label, hasAge, maxAmount } = EXPENSE_LISTS[key];
        const row = document.createElement('div');
        row.className = 'expense-row';
        row.innerHTML = `
            ${hasAge ? '<label class="field-value"><input type="text" inputmode="numeric" maxlength="2" data-name="age" aria-label="年齢">歳</label>' : ''}
            <label class="field-value expense-name"><input type="text" maxlength="${EXPENSE_NAME_LENGTH}" data-name="name" aria-label="内容" placeholder="内容"></label>
            <label class="field-value"><input type="text" inputmode="numeric" maxlength="${String(maxAmount).length}" data-name="amount" aria-label="金額">万円</label>
            <button type="button" class="round-btn remove-btn" aria-label="${label}を削除">−</button>`;
        row.dataset.index = index;
        return row;
    };

    const renderExpenses = () => {
        EXPENSE_KEYS.forEach((key) => {
            const list = common[key];
            const container = $(`${key}-rows`);
            if (container.children.length !== list.length) {
                container.replaceChildren(...list.map((_, i) => createExpenseRow(key, i)));
            }
            container.querySelectorAll('input').forEach((input) => {
                if (input === document.activeElement) return;
                input.value = list[input.closest('.expense-row').dataset.index][input.dataset.name] ?? '';
            });
            [...container.children].forEach((row, i) => {
                row.classList.toggle('excluded', key === 'expenses' && isBeforeStart(current(), list[i].age));
            });
            $(`${key}-add`).disabled = list.length >= EXPENSE_MAX_ROWS;
        });

        const total = common.regulars.reduce((sum, { amount }) => sum + (amount ?? 0), 0);
        $('regulars-total').textContent = `合計 ${total.toLocaleString()}万円/年`;
        // チェックを外した支出は計算に含めず、入力もできなくする
        [['expenses', 'expensesOn'], ['regulars', 'regularsOn']].forEach(([key, flag]) => {
            const off = !common[flag];
            $(`${key}-on`).checked = !off;
            $(key).classList.toggle('excluded', off);
            $(`${key}-rows`).querySelectorAll('input, button').forEach((element) => { element.disabled = off; });
            if (off) $(`${key}-add`).disabled = true;
        });

        $('loan-on').checked = common.loanOn;
        $('loan-input').disabled = !common.loanOn;
    };

    const render = () => {
        const p = current();
        const allocation = getAllocation(p);
        const totalAssetMan = allocation.totalMan;
        const baseAge = p.start.on ? p.start.age : getAge(common.birthdate);
        const startMonth = getStartMonth(p);
        const periodYears = Math.max(1, common.period - baseAge);
        const periodMonths = periodYears * 12;
        const monthsPre60 = Math.max(0, (60 - baseAge) * 12);

        const incomes = getIncomes(startMonth, periodMonths);
        const expenses = (common.expensesOn ? common.expenses : []).filter(({ age, amount }) => age !== null && amount !== null && !isBeforeStart(p, age)).map((expense) => ({
            ...expense,
            name: expense.name.trim() || '特別支出',
            at: getMonthsUntil(expense.age, startMonth, periodMonths)
        }));
        const regulars = common.regularsOn ? common.regulars.filter(({ amount }) => amount !== null) : [];
        const regularTotal = regulars.reduce((sum, { amount }) => sum + amount, 0);
        const loanEnd = getMonthsUntilLoanEnd(startMonth, periodMonths);
        const spendMonths = common.spendOn ? getMonthsUntil(common.spendAge, startMonth, periodMonths) : 0;
        const taxableRatio = getTaxableRatio(p, allocation);
        const plan = {
            loan: { amount: common.loan, months: common.loanOn ? loanEnd : 0 },
            assetMan: totalAssetMan,
            baseMan: allocation.baseMan,
            periodMonths,
            finalAmount: common.final * 10000,
            inflation: common.inflation,
            taxableRatio,
            buckets: getBuckets(p, allocation),
            principalMan: common.principal,
            // 表示の税引前の額は、開始時点の利益の割合で求める
            taxRate: taxableRatio * TAX_RATE * getGainRatio(totalAssetMan * taxableRatio, common.principal),
            incomes: [...incomes, { name: '年金', from: monthsPre60, to: periodMonths, amount: common.pension, indexed: true }],
            expenses,
            spend: spendMonths > 0 ? { months: spendMonths, amount: common.spend, age: common.spendAge, living: common.spend + regularTotal / 12 } : null
        };

        // 詳細ONの年利は表示用の加重平均。計算は内訳ごとの年利で行う
        const rate = p.detail.on ? getBlendedRate(p.detail, allocation) : p.yield;
        const living = calculateMonthlyLiving(plan, rate);
        const net = Math.max(0, living - regularTotal / 12);
        const selected = { rate, living, net, gross: net / (1 - plan.taxRate) };

        tabButtons.forEach((button, i) => {
            button.textContent = formatAsset(state.patterns[i].asset);
            button.setAttribute('aria-pressed', i === state.active);
        });

        $('head-asset-amount').textContent = `${(totalAssetMan / 10000).toFixed(2)}億円`;
        const formatOku = (man) => Math.abs(man) >= 10000 ? `${(man / 10000).toFixed(1)}億` : `${Math.round(man).toLocaleString()}万`;
        // 計算開始年がオンなら、開始までの不動産の値下がりと負債の返済を純資産に反映する
        const worthMonths = p.start.on ? startMonth : 0;
        const realtyMan = common.realty * Math.pow(1 - common.realtyDown / 100, worthMonths / 12);
        const debtMan = Math.max(0, common.debt - common.debtDown * worthMonths);
        const worthMan = totalAssetMan + realtyMan - debtMan;
        // 純資産は小数点以下2桁まで出す
        $('head-worth').textContent = `${Math.abs(worthMan) >= 10000 ? `${(worthMan / 10000).toFixed(2)}億` : formatOku(worthMan)}円`;
        $('head-worth-detail').textContent = `(不動産${formatOku(realtyMan)}・負債−${formatOku(debtMan)})`;
        $('head-rate').textContent = formatRate(selected.rate);
        // 詳細ONの年利は内訳ごとに違うので、見出しには年利を出さない
        $('head-rate-part').hidden = p.detail.on;
        $('head-run-part').hidden = !p.detail.on;
        $('head-inflation').textContent = formatRate(common.inflation);
        $('head-net').textContent = `毎月${formatMan(selected.net)}`;
        $('head-gross').textContent = `(${formatMan(selected.gross)})`;
        // 支出を固定しているときは、上の額が固定期間の後の額であることを示す
        $('head-spend').hidden = !plan.spend;
        if (plan.spend) $('head-spend').textContent = `※${plan.spend.age + 1}歳から（${plan.spend.age}歳までは支出${plan.spend.amount}万円）`;
        $('spend-on').checked = common.spendOn;
        $('spend').classList.toggle('off', !common.spendOn);
        ['spend-input', 'spend-slider', 'spendAge-input'].forEach((id) => { $(id).disabled = !common.spendOn; });
        // 資産が1年で生む額。日給は月の額を勤務20日で、時給は20日×8時間で割る (10円単位)
        const yearMan = totalAssetMan * selected.rate / 100;
        const dayMan = yearMan / 12 / 20;
        $('earn-hour').textContent = `${(Math.round(yearMan / 12 / 160 * 10000 / 10) * 10).toLocaleString()}円`;
        $('earn-day').textContent = `${dayMan.toFixed(1)}万円`;
        $('earn-month').textContent = `${Math.round(yearMan / 12).toLocaleString()}万円`;
        $('earn-year').textContent = `${Math.round(yearMan).toLocaleString()}万円`;
        fitEarn();
        renderRank(p, totalAssetMan);
        $('settings-asset').textContent = formatAsset(p.asset);
        $('period-unit-span').textContent = `歳 (残${periodYears}年)`;
        $('log-content').textContent = generateLog(plan, selected, regulars, baseAge, p.start.on ? startMonth : null, p.detail);

        const flows = [];
        const balances = simulateBalances(plan, selected.rate, selected.living, flows).map((balance) => balance / 10000);
        $('head-warning').hidden = selected.net >= 1 && balances.every((balance) => balance >= 0);
        const data = balances.map((balance) => Math.max(0, balance));
        (CHART_STYLE === 'line' ? renderChart : renderPillars)(data, flows, baseAge, baseAge + periodYears, common.pension, incomes, expenses, plan.loan, getHistory(baseAge));
        renderDetail(p);
        renderAlloc(p);
        renderStart(startMonth);
        renderIncomes(startMonth);
        renderExpenses();
    };

    const createExtraRow = (index) => {
        const row = document.createElement('div');
        row.className = 'detail-row detail-extra';
        row.dataset.index = index;
        const name = `追加${index + 1}`;
        row.innerHTML = `
            <button type="button" class="round-btn" data-remove aria-label="${name}を削除">−</button>
            <input type="text" class="extra-name" maxlength="${EXTRA_NAME_LENGTH}" data-extra="name" aria-label="${name}の名前">
            <label class="extra-amount"><input type="text" inputmode="numeric" maxlength="4" data-extra="amount" aria-label="${name}の資産額">万円</label>
            <div class="stepper" data-extra-yield><button type="button" data-step="-1" aria-label="${name}の年利を1下げる">−</button><input type="text" inputmode="numeric" maxlength="2" data-extra="yield" aria-label="${name}の年利"><span>%</span><button type="button" data-step="1" aria-label="${name}の年利を1上げる">＋</button></div>`;
        return row;
    };

    const renderExtras = (detail) => {
        const container = $('detail-extras');
        if (container.children.length !== detail.extras.length) {
            container.replaceChildren(...detail.extras.map((_, i) => createExtraRow(i)));
        }
        container.querySelectorAll('input').forEach((input) => {
            if (input === document.activeElement) return;
            const index = Number(input.closest('.detail-extra').dataset.index);
            input.value = input.dataset.extra === 'name' ? getExtraName(detail.extras[index], index) : detail.extras[index][input.dataset.extra];
        });
        $('detail-extra-add').disabled = detail.extras.length >= EXTRA_MAX_ROWS;
    };

    const renderDetail = (p) => {
        const { detail } = p;
        const assetMan = getAllocation(p).baseMan;
        const man = (ratio) => `${Math.floor(assetMan * ratio / 100).toLocaleString()}万円`;
        $('detail-on').checked = detail.on;
        $('detail-extra-add').hidden = !detail.on;
        $('detail-rows').hidden = !detail.on;
        // 個別資産運用がONの間は内訳ごとの年利を使うので、メインの年利の行を隠す (値は残る)
        $('yield-field').hidden = detail.on;
        DETAIL_KEYS.forEach((key) => {
            const row = $('detail-rows').querySelector(`[data-key="${key}"]`);
            row.querySelectorAll('input').forEach((input) => {
                if (input !== document.activeElement) input.value = detail[key][input.dataset.field];
            });
            row.querySelector('.detail-amount').textContent = man(detail[key].ratio);
            // 合計が100%に達したら、割合の「+」は押せない
            row.querySelector('[data-field="ratio"] [data-step="1"]').disabled = getCashRatio(detail) <= 0 || detail[key].ratio >= DETAIL_MAX;
        });
        renderExtras(detail);
        $('detail-cash-ratio').textContent = getCashRatio(detail);
        $('detail-cash-amount').textContent = man(getCashRatio(detail));
    };

    const fillInputs = () => {
        FIELDS.forEach((key) => {
            const value = ownerOf(key)[key];
            $(`${key}-input`).value = value;
            if ($(`${key}-slider`)) $(`${key}-slider`).value = value;
        });
        $('birthdate-input').value = common.birthdate;
    };

    const update = (key, value) => {
        ownerOf(key)[key] = value;
        normalizeState(state);
        saveState();
        render();
    };

    // 支出の年齢は、今の年齢から60歳までを選ぶ
    $('spendAge-input').innerHTML = Array.from({ length: LIMITS.spendAge.max - LIMITS.spendAge.min + 1 }, (_, i) => LIMITS.spendAge.min + i)
        .map((age) => `<option value="${age}">${age}</option>`).join('');
    $('asset-input').maxLength = ASSET_DECIMALS + 2;
    $('asset-slider').step = String(10 ** -ASSET_DECIMALS);

    FIELDS.forEach((key) => {
        const numInput = $(`${key}-input`);
        const rangeInput = $(`${key}-slider`);

        numInput.addEventListener('input', () => {
            const value = parseFloat(numInput.value);
            // 入力途中の範囲外の値は保存しない
            if (!Number.isFinite(value) || value !== normalize(key, value)) return;
            if (rangeInput) rangeInput.value = value;
            update(key, value);
        });
        numInput.addEventListener('change', () => {
            const value = normalize(key, numInput.value, ownerOf(key)[key]);
            numInput.value = value;
            if (rangeInput) rangeInput.value = value;
            update(key, value);
        });
        if (rangeInput) {
            rangeInput.addEventListener('input', () => {
                const value = normalize(key, rangeInput.value);
                numInput.value = value;
                update(key, value);
            });
        }
    });

    const getOptionRange = (key, name) => {
        if (name === 'income') return INCOME_RANGE;
        return key === 'start' ? getStartAgeRange(common) : getIncomeAgeRange(common, key);
    };

    ['start', ...INCOME_KEYS].forEach((key) => {
        $(`${key}-on`).addEventListener('change', (e) => {
            update(key, { ...ownerOf(key)[key], on: e.target.checked });
        });

        (key === 'start' ? ['age'] : ['age', 'income']).forEach((name) => {
            const input = $(`${key}-${name}`);

            input.addEventListener('input', () => {
                const value = parseFloat(input.value);
                const { min, max } = getOptionRange(key, name);
                if (!(value >= min && value <= max) || (name === 'age' && !Number.isInteger(value))) return;
                update(key, { ...ownerOf(key)[key], [name]: value });
            });
            input.addEventListener('change', () => {
                const value = parseFloat(input.value);
                if (Number.isFinite(value)) update(key, { ...ownerOf(key)[key], [name]: value });
                input.value = ownerOf(key)[key][name];
            });
        });
    });

    EXPENSE_KEYS.forEach((key) => {
        const rows = $(`${key}-rows`);
        const getIndex = (element) => Number(element.closest('.expense-row').dataset.index);
        const updateRow = (input, value) => {
            const index = getIndex(input);
            update(key, common[key].map((expense, i) => i === index ? { ...expense, [input.dataset.name]: value } : expense));
            return common[key][index][input.dataset.name];
        };

        $(`${key}-add`).addEventListener('click', () => {
            document.activeElement.blur();
            update(key, [...common[key], {}]);
        });
        rows.addEventListener('input', ({ target }) => {
            if (target.dataset.name === 'name') {
                updateRow(target, target.value);
                return;
            }
            const value = parseFloat(target.value);
            const { min, max } = target.dataset.name === 'age' ? getAgeRange(common) : { min: 1, max: EXPENSE_LISTS[key].maxAmount };
            if (value >= min && value <= max) updateRow(target, value);
        });
        rows.addEventListener('change', ({ target }) => {
            target.value = updateRow(target, target.value) ?? '';
        });
        rows.addEventListener('click', ({ target }) => {
            if (!target.matches('.round-btn')) return;
            document.activeElement.blur();
            const index = getIndex(target);
            update(key, common[key].filter((_, i) => i !== index));
        });
    });

    const updateDetail = (change) => {
        change(current().detail);
        normalizeState(state);
        saveState();
        render();
    };

    $('detail-on').addEventListener('change', (e) => updateDetail((detail) => {
        detail.on = e.target.checked;
        // ONにするたびに、投信と🐼株の年利を今の年利に合わせる (🐷株は変えない)
        if (detail.on) {
            const base = toDetailNumber(current().yield, 0);
            detail.toushin.yield = base;
            detail.panda.yield = base;
        }
    }));

    const setDetailValue = (key, field, value) => updateDetail((detail) => {
        let next = toDetailNumber(value, detail[key][field]);
        if (field === 'ratio') {
            const others = DETAIL_KEYS.reduce((sum, other) => other === key ? sum : sum + detail[other].ratio, 0);
            next = Math.min(next, 100 - others);
        }
        detail[key][field] = next;
    });

    $('detail-rows').addEventListener('click', ({ target }) => {
        if (!target.matches('[data-step]') || !target.closest('[data-key]')) return;
        const key = target.closest('[data-key]').dataset.key;
        const field = target.closest('[data-field]').dataset.field;
        setDetailValue(key, field, current().detail[key][field] + Number(target.dataset.step));
    });
    $('detail-rows').addEventListener('change', ({ target }) => {
        if (!target.matches('input') || !target.closest('[data-key]')) return;
        setDetailValue(target.closest('[data-key]').dataset.key, target.dataset.field, target.value);
        target.value = current().detail[target.closest('[data-key]').dataset.key][target.dataset.field];
    });

    // 表示を隠しても、各項目の値は計算に使われる
    $('others-on').addEventListener('change', (e) => { $('others-body').hidden = !e.target.checked; });
    $('expenses-on').addEventListener('change', (e) => update('expensesOn', e.target.checked));
    // 追加の資産
    const setExtra = (index, field, value) => updateDetail((detail) => {
        if (field === 'name') {
            const name = String(value).trim().slice(0, EXTRA_NAME_LENGTH);
            // 初期の名前に戻した場合は、名前なしとして番号に従わせる
            detail.extras[index].name = name === `追加${index + 1}` ? '' : name;
            return;
        }
        const max = field === 'amount' ? EXTRA_AMOUNT_MAX : DETAIL_MAX;
        const num = parseFloat(value);
        if (Number.isFinite(num)) detail.extras[index][field] = clamp(Math.round(num), 0, max);
    });
    $('detail-extra-add').addEventListener('click', () => updateDetail((detail) => {
        if (detail.extras.length < EXTRA_MAX_ROWS) detail.extras.push({ name: '', amount: 0, yield: 0 });
    }));
    $('detail-extras').addEventListener('click', ({ target }) => {
        const row = target.closest('.detail-extra');
        if (!row) return;
        const index = Number(row.dataset.index);
        if (target.matches('[data-remove]')) {
            document.activeElement.blur();
            updateDetail((detail) => { detail.extras.splice(index, 1); });
        } else if (target.matches('[data-step]')) {
            setExtra(index, 'yield', current().detail.extras[index].yield + Number(target.dataset.step));
        }
    });
    $('detail-extras').addEventListener('change', ({ target }) => {
        const row = target.closest('.detail-extra');
        if (!row || !target.matches('input')) return;
        setExtra(Number(row.dataset.index), target.dataset.extra, target.value);
        const extra = current().detail.extras[row.dataset.index];
        target.value = target.dataset.extra === 'name' ? getExtraName(extra, Number(row.dataset.index)) : extra[target.dataset.extra];
    });

    $('regulars-on').addEventListener('change', (e) => update('regularsOn', e.target.checked));
    $('loan-on').addEventListener('change', (e) => update('loanOn', e.target.checked));
    $('spend-on').addEventListener('change', (e) => update('spendOn', e.target.checked));

    $('birthdate-input').addEventListener('change', (e) => {
        if (!isValidBirthdate(e.target.value)) return;
        update('birthdate', e.target.value);
    });
    // 年の入力途中でもchangeが発生するため、不正な値は入力を終えてから戻す
    $('birthdate-input').addEventListener('blur', (e) => {
        e.target.value = common.birthdate;
    });

    tabButtons.forEach((button, i) => {
        button.addEventListener('click', () => {
            // iPhoneでは入力欄のフォーカスが残るため、切り替え前に入力を確定させる
            document.activeElement.blur();
            state.active = i;
            saveState();
            fillInputs();
            render();
        });
    });

    const setOpen = ({ panel, button }, open) => {
        panel.classList.toggle('open', open);
        button.setAttribute('aria-expanded', open);
    };
    const closeAll = () => panels.forEach((item) => setOpen(item, false));

    panels.forEach((item) => {
        item.button.addEventListener('click', () => {
            const open = !item.panel.classList.contains('open');
            closeAll();
            setOpen(item, open);
        });
        item.panel.querySelector('[data-close]').addEventListener('click', closeAll);
    });

    // iPhoneのSafariはボタン以外のclickがdocumentに届かないためpointerdownを使う
    document.addEventListener('pointerdown', (e) => {
        if (!e.target.closest('.panel.open, .tabs, .foot')) closeAll();
    });
    // タッチ端末では指を離しても残高表示が消えないよう、終了イベントをApexChartsに渡さない
    if (window.matchMedia('(hover: none)').matches) {
        ['touchend', 'mouseout'].forEach((type) => {
            document.querySelector('.chart-body').addEventListener(type, (e) => e.stopPropagation(), true);
        });
    }
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeAll();
    });
    // 年齢ラベルの重なりは幅で決まるため、幅が変わったら配置し直す
    let chartWidth = $('chart-withdrawal').clientWidth;
    window.addEventListener('resize', () => {
        const width = $('chart-withdrawal').clientWidth;
        if (width === chartWidth) return;
        chartWidth = width;
        render();
    });
    window.matchMedia('(min-width: 1000px)').addEventListener('change', closeAll);

    setupHistory(render);
    fillInputs();
    render();
    saveState();
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
