const init = () => {
    const KEY = 'sim4_settings';
    // v4を初めて開いた時だけ、v3の保存内容を引き継ぐ
    const V3_KEY = 'sim3_settings';
    const TAX_RATE = 0.20315;
    const EXPENSE_COLOR = '#c62828';
    // グラフで60歳以降の1年に割り当てる幅 (60歳までを1とする)
    const SENIOR_YEAR_WIDTH = 0.3;
    const AGE_LABEL_WIDTH = 29;
    const RATE_STEPS = [0, 1, 2, 3];
    // 詳細設定の内訳。割合の初期値の残りは現金
    const DETAIL_ASSETS = {
        toushin: { label: '投信', ratio: 60, yield: null },
        pig: { label: '🐷株', ratio: 22, yield: 10 },
        panda: { label: '🐼株', ratio: 11, yield: null }
    };
    const DETAIL_KEYS = Object.keys(DETAIL_ASSETS);
    const DETAIL_MAX = 99;
    const EXTRA_MAX_ROWS = 5;
    const EXTRA_AMOUNT_MAX = 9999;
    const EXTRA_NAME_LENGTH = 6;
    // 名前が空の追加の資産は「追加{n}」と表示する
    const getExtraName = (extra, index) => extra.name || `追加${index + 1}`;
    const DEFAULT_BIRTHDATE = '1982-07-28';
    const DEFAULT_ASSETS = [1.2, 1.5, 2.0];
    const LIMITS = {
        asset: { min: 1, max: 3, init: 1.5 },
        period: { min: 80, max: 99, init: 80 },
        final: { min: 0.3, max: 2, init: 0.3 }, // 億円
        yield: { min: 0, max: 9.9, init: 5 },
        inflation: { min: 0, max: 9.9, init: 2 },
        pension: { min: 20, max: 99, init: 20 },
        nisa: { min: 3600, max: 9999, init: 3600 },
        loan: { min: 1, max: 99, init: 15 } // 万円/月
    };
    const FIELDS = Object.keys(LIMITS);
    const COMMON_FIELDS = ['period', 'final', 'pension', 'nisa', 'loan', 'inflation'];
    // 住宅ローンの最終返済月
    const LOAN_END = { year: 2052, month: 2 };
    const PATTERN_FIELDS = FIELDS.filter((key) => !COMMON_FIELDS.includes(key));
    // afterの収入が終わった翌月から始まる
    const INCOMES = {
        fire1: { label: '🐷メイン', icon: '🐷', after: null, defaults: { on: true, age: 46, income: 60 } },
        fire2: { label: '🐷バイト', icon: '🐷', after: 'fire1', defaults: { on: true, age: 55, income: 10 } },
        panda1: { label: '🐼メイン', icon: '🐼', after: null, defaults: { on: true, age: 49, income: 30 } },
        panda2: { label: '🐼バイト', icon: '🐼', after: 'panda1', defaults: { on: true, age: 55, income: 10 } }
    };
    const INCOME_KEYS = Object.keys(INCOMES);
    const START_DEFAULT = { on: false, age: 50 };
    const INCOME_RANGE = { min: 1, max: 99 };
    const INCOME_COLOR = '#0f766e';
    const PENSION_COLOR = '#6b3fa0';
    const LOAN_COLOR = '#8d5524';
    const EXPENSE_LISTS = {
        expenses: { label: '特別支出', hasAge: true, maxAmount: 9999, defaults: [{ age: 48, name: '車', amount: 800 }] },
        regulars: { label: '年定期支出', hasAge: false, maxAmount: 999, defaults: [{ name: '里帰り等', amount: 60 }, { name: '旅行等', amount: 120 }] }
    };
    const EXPENSE_KEYS = Object.keys(EXPENSE_LISTS);
    const AGE_MAX = 99;
    const EXPENSE_MAX_ROWS = 5;
    const EXPENSE_NAME_LENGTH = 10;

    const $ = (id) => document.getElementById(id);
    const tabButtons = [...$('tabs').children];
    const rateButtons = [...$('rates').children];
    const settingsPanel = $('settings-panel');
    const logPanel = $('log-panel');
    const panels = [
        { panel: settingsPanel, button: $('toggle-settings-btn') },
        { panel: logPanel, button: $('toggle-log-btn') }
    ];

    let withdrawalChart = null;
    let rateIndex = 0;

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
        if (key === 'loan') rounded = Math.round(num);
        if (key === 'final') rounded = Math.round(num * 10) / 10;
        if (key === 'period') rounded = Math.trunc(num);
        if (key === 'asset') rounded = Math.round(num * 100) / 100;
        if (['yield', 'inflation'].includes(key)) rounded = Math.round(num * 10) / 10;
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

    const getStartAgeRange = (common) => ({ min: getAge(common.birthdate), max: common.period - 1 });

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
        // 追加の資産は、資産額(万円)と年利を持つ。最大5件
        detail.extras = (Array.isArray(source.extras) ? source.extras : []).slice(0, EXTRA_MAX_ROWS).map((extra) => {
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
            loanOn: savedCommon.loanOn !== false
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
        return normalizeState({ active, common, patterns });
    };

    const state = loadState();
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
    // 課税されるのは、NISA枠を超えた投信と株、追加の資産。現金とNISA枠内の投信は非課税
    const getTaxableRatio = (p, { baseMan, extrasMan, totalMan }) => {
        if (!p.detail.on) return Math.max(0, 1 - common.nisa / totalMan);
        const toushinMan = baseMan * p.detail.toushin.ratio / 100;
        const stocksMan = baseMan * (p.detail.panda.ratio + p.detail.pig.ratio) / 100;
        return (toushinMan - Math.min(common.nisa, toushinMan) + stocksMan + extrasMan) / totalMan;
    };

    // 経過月数に応じた物価の倍率
    const getPriceLevel = (inflation, month) => Math.pow(1 + inflation / 100, month / 12);

    const isActive = ({ from, to }, month) => month >= from && month < to;

    // 1年ごとの残高 (万円)。livingは税引後・今の価値の生活費
    // flowsを渡すと、1年ごとの収入・運用益・支出も記録する
    const simulateBalances = (plan, annualRate, living, flows) => {
        const r = annualRate / 100 / 12;
        let balance = plan.assetMan;
        const balances = [balance];
        let flow = { income: 0, returns: 0, spending: 0 };

        for (let month = 0; month < plan.periodMonths; month++) {
            const priceLevel = getPriceLevel(plan.inflation, month);
            const income = plan.incomes.reduce((sum, item) => sum + (isActive(item, month) ? item.amount * (item.indexed ? priceLevel : 1) : 0), 0);
            // ローンの返済額は物価が上がっても変わらない
            const payment = month < plan.loan.months ? plan.loan.amount : 0;
            const shortage = living * priceLevel + payment - income;
            flow.income += income;
            flow.returns += balance * r;
            flow.spending += living * priceLevel + payment;
            // 税金は資産を取り崩す分だけにかかる。収入が余る月は差額をそのまま資産に加える
            balance = balance * (1 + r) - (shortage > 0 ? shortage / (1 - plan.taxRate) : shortage);
            plan.expenses.forEach(({ at, amount }) => {
                if (month + 1 !== at) return;
                balance -= amount;
                flow.spending += amount;
            });
            if ((month + 1) % 12 !== 0) continue;
            balances.push(balance);
            flows?.push(flow);
            flow = { income: 0, returns: 0, spending: 0 };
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

    const generateLog = (plan, { rate, living, gross, net }, regulars, baseAge, startMonth, detail) => {
        if (net < 1) return '生活費が0万円のため、計算ログはありません。';
        const { assetMan, baseMan, periodMonths, finalAmount, inflation, taxRate, taxableRatio } = plan;
        const { nisa: nisaMan, pension: pensionAmt, period: targetAge } = common;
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
            .map(({ name, amount }) => `\n・年定期支出: ${name.trim() || '年定期支出'} ${amount.toLocaleString()}万円/年`).join('');

        const { loan } = plan;
        const loanLine = loan.months ? `\n・住宅ローン: ${loan.amount}万円/月 (${LOAN_END.year}年${LOAN_END.month}月まで、${loan.months}ヶ月。物価が上がっても同じ額)` : '';

        return `【毎月生活費(${formatRate(rate)}) 計算詳細】
・資産: ${assetMan.toLocaleString()}万円${assetMan !== baseMan ? ` (資産 ${baseMan.toLocaleString()}万円 + 追加 ${(assetMan - baseMan).toLocaleString()}万円)` : ''}
・NISA設定額: ${nisaMan.toLocaleString()}万円

[ 条件 ]
・目標期間: ${periodMonths}ヶ月 (${baseAge}歳 → ${targetAge}歳)${startLine}
・最終残高: ${finalAmount.toLocaleString()}万円
・年利: ${rate}% (月利: ${(rate / 12).toFixed(3)}%)${detail.on ? ' = 内訳の割合×年利の合計' : ''}${detailLines}
・物価上昇率: ${inflation}% (生活費・年定期支出・年金が毎年上がる)
・年金収入: ${pensionAmt}万円/月 (${startMonth === null ? '今' : '開始時点'}の価値。受給開始時の額は${(pensionAmt * getPriceLevel(inflation, pension.from)).toFixed(1)}万円、受給 ${pension.to - pension.from}ヶ月)${incomeLines}${expenseLines}${regularLines}${loanLine}
・年金と🐷🐼の収入は手取り額として扱い、税金を引かない

[ 税率 ]
・課税対象の割合: ${(taxableRatio * 100).toFixed(2)}% (${detail.on ? '投信のNISA枠を超える分と株。現金は非課税' : '資産のうちNISA枠を超える分'})
・取り崩し額にかかる税率: ${(taxableRatio * 100).toFixed(2)}% × 20.315% = ${(taxRate * 100).toFixed(2)}%

[ 計算方法 ]
・毎月の取り崩し額 = (生活費 + 年定期支出の月割り + 返済中の住宅ローン - 年金と🐷🐼の収入) ÷ (1 - ${(taxRate * 100).toFixed(2)}%)
・収入が支出を上回る月は、差額を資産に加える
・${targetAge}歳の残高が最終残高になる生活費を逆算

[ 結果 (${startMonth === null ? '今' : '開始時点'}の価値) ]
・毎月使える合計: ${living.toFixed(2)}万円 - 年定期支出の月割り: ${(living - net).toFixed(2)}万円
・税引後 生活費: ${formatMan(net)}
・税引前 (収入がない月に生活費として取り崩す額): ${formatMan(gross)}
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
        const returns = ceilMan(flow.returns);
        const income = ceilMan(flow.income) + returns;
        const man = (value) => `${value.toLocaleString('ja-JP')}万円`;
        const lines = [
            `収入: ${man(income)} (月${man(ceilMan((flow.income + flow.returns) / 12))})`,
            `<span class="up">(不労所得: +${man(returns)})</span>`,
            `支出: ${man(ceilMan(flow.spending))} (月${man(ceilMan(flow.spending / 12))})`
        ];
        return `<div class="year-flow">${lines.map((line) => `<div>${line}</div>`).join('')}</div>`;
    };

    const yearDiffLine = (data, i) => {
        if (i === 0) return '';
        const diff = Math.round((data[i] - data[i - 1]) * 1000000) / 100;
        const [sign, tone] = diff > 0 ? ['+ ', 'up'] : diff < 0 ? ['- ', 'down'] : ['', ''];
        const amount = ceilMan(Math.abs(diff)).toLocaleString('ja-JP');
        return `<div class="year-diff ${tone}">(前年比 ${sign}${amount}万円)</div>`;
    };

    const renderChart = (data, flows, baseAge, targetAge, pensionAmt, incomes, expenses, loan) => {
        const yMax = Math.ceil(Math.max(...data) * 10 - 0.001) / 10;
        // 推移が見えるよう、縦軸は0ではなく最低残高の少し下から始める
        const yMin = Math.max(0, Math.floor(Math.min(...data) * 10 - 1) / 10);
        // 出来事が集まる60歳までを広く見せるため、60歳以降は1年の幅を狭める
        const compressed = baseAge < 60 && targetAge > 60;
        const toX = (age) => compressed && age > 60 ? 60 + (age - 60) * SENIOR_YEAR_WIDTH : age;
        const toAge = (x) => compressed && x > 60 ? 60 + (x - 60) / SENIOR_YEAR_WIDTH : x;
        const maxX = toX(targetAge);
        const axisAges = getAxisAges(baseAge, targetAge, toX);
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
        const balanceAt = (x) => {
            const i = Math.min(Math.floor(x - baseAge), data.length - 2);
            return data[i] + (data[i + 1] - data[i]) * (x - baseAge - i);
        };

        const ageLabels = placeEventAges(events, axisAges, (age) => (toX(age) - baseAge) / (maxX - baseAge));

        const options = {
            series: [{ name: '資産残高', data: data.map((y, i) => ({ x: toX(baseAge + i), y })) }],
            xaxis: {
                type: 'numeric',
                min: baseAge,
                max: maxX,
                // 0.1刻みにすると、60歳の前後どちらも整数の年齢が目盛りに乗る
                tickAmount: Math.round((maxX - baseAge) * (compressed ? 10 : 1)),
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
                    const left = (toX(x) - baseAge) / (maxX - baseAge) * getPlotWidth();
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
                })), ...(compressed ? [{ x: 60, x2: maxX, fillColor: PENSION_COLOR, opacity: 0.2, borderColor: 'transparent' }] : [])],
                points: events.map(({ x, color }) => ({
                    x: toX(x),
                    y: balanceAt(x),
                    marker: { size: 5, fillColor: color, strokeColor: color }
                }))
            },
            tooltip: {
                custom: ({ dataPointIndex }) =>
                    `<div class="chart-tip">${baseAge + dataPointIndex}歳　${data[dataPointIndex].toFixed(2)}億円${yearDiffLine(data, dataPointIndex)}${dataPointIndex ? yearFlowLines(flows[dataPointIndex - 1]) : ''}</div>`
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
            colors: ['#1f5fbf'],
            dataLabels: { enabled: false },
            stroke: { curve: 'straight', width: 2.5 },
            fill: { type: 'solid', opacity: 0.12 },
            grid: { borderColor: '#dde2e9', padding: { left: 8, right: 14, top: 0, bottom: 14 } }
        });
        withdrawalChart.render();
    };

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
        const taxableRatio = getTaxableRatio(p, allocation);
        const plan = {
            loan: { amount: common.loan, months: common.loanOn ? loanEnd : 0 },
            assetMan: totalAssetMan,
            baseMan: allocation.baseMan,
            periodMonths,
            finalAmount: common.final * 10000,
            inflation: common.inflation,
            taxableRatio,
            taxRate: taxableRatio * TAX_RATE,
            incomes: [...incomes, { name: '年金', from: monthsPre60, to: periodMonths, amount: common.pension, indexed: true }],
            expenses
        };

        // 詳細ONの間は利回りボタンを使わず、加重平均の年利1本で計算する
        const results = (p.detail.on ? [0] : RATE_STEPS).map((step) => {
            const rate = p.detail.on ? getBlendedRate(p.detail, allocation) : Number((p.yield + step).toFixed(2));
            const living = calculateMonthlyLiving(plan, rate);
            const net = Math.max(0, living - regularTotal / 12);
            return { rate, living, net, gross: net / (1 - plan.taxRate) };
        });
        const selected = p.detail.on ? results[0] : results[rateIndex];

        tabButtons.forEach((button, i) => {
            button.textContent = formatAsset(state.patterns[i].asset);
            button.setAttribute('aria-pressed', i === state.active);
        });
        $('rates').hidden = p.detail.on;
        rateButtons.forEach((button, i) => {
            if (!results[i]) return;
            button.children[0].textContent = formatRate(results[i].rate);
            button.children[1].textContent = formatMan(results[i].net).replace('万円', '');
            button.setAttribute('aria-pressed', i === rateIndex);
        });

        $('head-asset-amount').textContent = `${(totalAssetMan / 10000).toFixed(2)}億円`;
        $('head-rate').textContent = formatRate(selected.rate);
        $('head-inflation').textContent = formatRate(common.inflation);
        $('head-net').textContent = `毎月${formatMan(selected.net)}`;
        $('head-gross').textContent = `(${formatMan(selected.gross)})`;
        $('settings-asset').textContent = formatAsset(p.asset);
        $('period-unit-span').textContent = `歳 (残${periodYears}年)`;
        $('log-content').textContent = generateLog(plan, selected, regulars, baseAge, p.start.on ? startMonth : null, p.detail);

        const flows = [];
        const balances = simulateBalances(plan, selected.rate, selected.living, flows).map((balance) => balance / 10000);
        $('head-warning').hidden = selected.net >= 1 && balances.every((balance) => balance >= 0);
        const data = balances.map((balance) => Math.max(0, balance));
        renderChart(data, flows, baseAge, baseAge + periodYears, common.pension, incomes, expenses, plan.loan);
        renderDetail(p);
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
        $('yield-field').classList.toggle('excluded', detail.on);
        $('yield-input').disabled = detail.on;
        $('yield-slider').disabled = detail.on;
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

    rateButtons.forEach((button, i) => {
        button.addEventListener('click', () => {
            rateIndex = i;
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
        if (!e.target.closest('.panel.open, .tabs, .rates, .foot')) closeAll();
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

    fillInputs();
    render();
    saveState();
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
