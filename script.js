const init = () => {
    const KEY = 'sim3_settings';
    const TAX_RATE = 0.20315;
    const EXPENSE_COLOR = '#c62828';
    const RATE_STEPS = [0, 2, 4];
    const DEFAULT_BIRTHDATE = '1982-07-28';
    const DEFAULT_ASSETS = [1.2, 1.5, 2.0];
    const LIMITS = {
        asset: { min: 1, max: 3, init: 1.5 },
        period: { min: 80, max: 100, init: 80 },
        final: { min: 3000, max: 10000, init: 3000 },
        yield: { min: 3, max: 12, init: 5 },
        inflation: { min: 0, max: 3, init: 2 },
        pension: { min: 20, max: 40, init: 20 },
        nisa: { min: 3800, max: 10000, init: 3800 }
    };
    const FIELDS = Object.keys(LIMITS);
    const FIRE_DEFAULTS = {
        fire1: { on: true, age: 46, income: 60 },
        fire2: { on: true, age: 55, income: 20 }
    };
    const FIRE_KEYS = Object.keys(FIRE_DEFAULTS);
    const FIRE_INCOME = { min: 1, max: 100 };
    const FIRE_COLOR = '#0f766e';
    const PENSION_COLOR = '#6b3fa0';
    const EXPENSE_DEFAULT = { age: 48, name: '車', amount: 800 };
    const EXPENSE_AMOUNT = { min: 1, max: 10000 };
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
        if (key === 'period') rounded = Math.trunc(num);
        // 入力欄は3文字までなので、10以上は整数にする
        if (['asset', 'yield', 'inflation'].includes(key)) rounded = num >= 10 ? Math.round(num) : Math.round(num * 10) / 10;
        return Math.min(LIMITS[key].max, Math.max(LIMITS[key].min, rounded));
    };

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const getBirthYear = (birthdate) => Number(birthdate.slice(0, 4));

    // 期限はその年の12月までなので、今年迎える年齢より前は指定できない
    const getAgeRange = (pattern, key, birthdate) => ({
        min: key === 'fire2' ? pattern.fire1.age : new Date().getFullYear() - getBirthYear(birthdate),
        max: pattern.period
    });

    const normalizeExpense = (source, pattern, birthdate) => {
        const { min, max } = getAgeRange(pattern, 'fire1', birthdate);
        const age = parseFloat(source?.age);
        const amount = parseFloat(source?.amount);
        return {
            age: Number.isFinite(age) ? clamp(Math.trunc(age), min, max) : null,
            name: String(source?.name ?? '').slice(0, EXPENSE_NAME_LENGTH),
            amount: Number.isFinite(amount) ? clamp(amount, EXPENSE_AMOUNT.min, EXPENSE_AMOUNT.max) : null
        };
    };

    const normalizeOptions = (pattern, birthdate) => {
        FIRE_KEYS.forEach((key) => {
            const source = pattern[key] || FIRE_DEFAULTS[key];
            const defaults = FIRE_DEFAULTS[key];
            const { min, max } = getAgeRange(pattern, key, birthdate);
            const age = parseFloat(source.age);
            const income = parseFloat(source.income);
            pattern[key] = {
                on: source.on === true && (key === 'fire1' || pattern.fire1.on),
                age: clamp(Number.isFinite(age) ? Math.trunc(age) : defaults.age, min, max),
                income: clamp(Number.isFinite(income) ? income : defaults.income, FIRE_INCOME.min, FIRE_INCOME.max)
            };
        });
        pattern.expenses = (Array.isArray(pattern.expenses) ? pattern.expenses : [EXPENSE_DEFAULT])
            .slice(0, EXPENSE_MAX_ROWS)
            .map((expense) => normalizeExpense(expense, pattern, birthdate));
        return pattern;
    };

    const loadState = () => {
        try {
            const saved = JSON.parse(localStorage.getItem(KEY));
            if (saved && Array.isArray(saved.patterns)) {
                const birthdate = isValidBirthdate(saved.birthdate) ? saved.birthdate : DEFAULT_BIRTHDATE;
                return {
                    active: [0, 1, 2].includes(saved.active) ? saved.active : 1,
                    birthdate,
                    patterns: DEFAULT_ASSETS.map((asset, i) => {
                        const source = saved.patterns[i] || {};
                        const pattern = { fire1: source.fire1, fire2: source.fire2, expenses: source.expenses };
                        FIELDS.forEach((key) => {
                            pattern[key] = normalize(key, source[key], key === 'asset' ? asset : undefined);
                        });
                        return normalizeOptions(pattern, birthdate);
                    })
                };
            }
        } catch (e) {}

        return {
            active: 1,
            birthdate: DEFAULT_BIRTHDATE,
            patterns: DEFAULT_ASSETS.map((asset) => {
                const pattern = { asset };
                FIELDS.filter((key) => key !== 'asset').forEach((key) => { pattern[key] = LIMITS[key].init; });
                return normalizeOptions(pattern, DEFAULT_BIRTHDATE);
            })
        };
    };

    const state = loadState();
    const current = () => state.patterns[state.active];

    const saveState = () => {
        try {
            localStorage.setItem(KEY, JSON.stringify(state));
        } catch (e) {}
    };

    // 経過月数に応じた物価の倍率
    const getPriceLevel = (inflation, month) => Math.pow(1 + inflation / 100, month / 12);

    const isActive = ({ from, to }, month) => month >= from && month < to;

    // 1年ごとの残高 (万円)。livingは税引後・今の価値の生活費
    const simulateBalances = (plan, annualRate, living) => {
        const r = annualRate / 100 / 12;
        let balance = plan.assetMan;
        const balances = [balance];

        for (let month = 0; month < plan.periodMonths; month++) {
            const income = plan.incomes.reduce((sum, item) => sum + (isActive(item, month) ? item.amount : 0), 0);
            const shortage = living * getPriceLevel(plan.inflation, month) - income;
            // 税金は資産を取り崩す分だけにかかる。収入が余る月は差額をそのまま資産に加える
            balance = balance * (1 + r) - (shortage > 0 ? shortage / (1 - plan.taxRate) : shortage);
            plan.expenses.forEach(({ at, amount }) => {
                if (month + 1 === at) balance -= amount;
            });
            if ((month + 1) % 12 === 0) balances.push(balance);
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

    const getMonthsUntil = (age, birthdate, periodMonths) => {
        const now = new Date();
        return clamp((getBirthYear(birthdate) + age - now.getFullYear()) * 12 + 12 - now.getMonth(), 0, periodMonths);
    };

    // FIRE1は今月から、FIRE2はFIRE1終了の翌月から、それぞれ指定年齢になる年の12月まで
    const getFireIncomes = (pattern, birthdate, periodMonths) => {
        let from = 0;
        return FIRE_KEYS.filter((key) => pattern[key].on).map((key) => {
            const { age, income } = pattern[key];
            const item = { name: key.toUpperCase(), from, to: getMonthsUntil(age, birthdate, periodMonths), amount: income, age };
            from = item.to;
            return item;
        }).filter((item) => item.to > item.from);
    };

    const formatRate = (rate) => Number(rate.toFixed(2)) + '%';
    const formatAsset = (asset) => Number(asset.toFixed(2)) + '億円';

    const generateLog = (plan, { rate, gross, net }, nisaMan, pensionAmt, baseAge, targetAge) => {
        if (net < 1) return '生活費が0万円のため、計算ログはありません。';
        const { assetMan, periodMonths, finalAmount, inflation, taxRate } = plan;
        const nisaAssetMan = Math.min(assetMan, nisaMan);
        const ratioNisa = nisaAssetMan / assetMan;
        const pension = plan.incomes.find(({ name }) => name === '年金');
        const fireLines = plan.incomes.filter((item) => item !== pension)
            .map(({ name, from, to, amount, age }) => `\n・${name}収入: ${amount}万円/月 (${age}歳になる年の12月まで、${to - from}ヶ月)`).join('');
        const expenseLines = plan.expenses
            .map(({ name, at, amount, age }) => `\n・特別支出: ${name} ${amount.toLocaleString()}万円 (${age}歳になる年の12月、${at}ヶ月目)`).join('');

        return `【毎月生活費(${formatRate(rate)}) 計算詳細】
・資産: ${assetMan.toLocaleString()}万円
・NISA設定額: ${nisaMan.toLocaleString()}万円

[ 条件 ]
・目標期間: ${periodMonths}ヶ月 (${baseAge}歳 → ${targetAge}歳)
・最終残高: ${finalAmount.toLocaleString()}万円
・年利: ${rate}% (月利: ${(rate / 12).toFixed(3)}%)
・物価上昇率: ${inflation}% (生活費だけが毎年上がる)
・年金収入: ${pensionAmt}万円/月 (60歳以降、受給 ${pension ? pension.to - pension.from : 0}ヶ月)${fireLines}${expenseLines}
・年金とFIRE収入は手取り額として扱い、税金を引かない

[ 税率 ]
・課税対象の割合: ${((1 - ratioNisa) * 100).toFixed(2)}% (資産のうちNISA枠を超える分)
・取り崩し額にかかる税率: ${((1 - ratioNisa) * 100).toFixed(2)}% × 20.315% = ${(taxRate * 100).toFixed(2)}%

[ 計算方法 ]
・毎月の取り崩し額 = (生活費 - 年金・FIRE収入) ÷ (1 - ${(taxRate * 100).toFixed(2)}%)
・収入が生活費を上回る月は、差額を資産に加える
・${targetAge}歳の残高が最終残高になる生活費を逆算

[ 結果 (今の価値) ]
・税引後 生活費: ${Math.floor(net).toLocaleString()}万円 (${net.toFixed(2)}万円)
・税引前 (収入がない月の取り崩し額): ${Math.floor(gross).toLocaleString()}万円 (${gross.toFixed(2)}万円)
・${targetAge}歳時点で実際に使う額: ${Math.floor(net * getPriceLevel(inflation, periodMonths - 1)).toLocaleString()}万円`;
    };

    // 横軸は開始・60歳・目標年齢を優先し、近すぎる10歳刻みは省く
    const getAxisAges = (baseAge, targetAge) => {
        const gap = (targetAge - baseAge) * 0.12;
        const ages = [baseAge, targetAge];
        for (let age = 60; age < targetAge; age += 10) {
            if (ages.every((a) => Math.abs(a - age) >= gap)) ages.push(age);
        }
        return ages;
    };

    const renderChart = (data, baseAge, targetAge, pensionAmt, incomes, expenses) => {
        const yMax = Math.ceil(Math.max(...data) * 2 - 0.001) / 2;
        const axisAges = getAxisAges(baseAge, targetAge);
        const showPension = baseAge <= 60 && targetAge >= 60;

        const events = incomes.map(({ name, to, amount, age }) => ({
            x: baseAge + to / 12,
            text: `${name} ${amount}万円 ${age}歳まで`,
            color: FIRE_COLOR
        }));
        if (showPension) events.push({ x: 60, text: `年金${pensionAmt}万円開始`, color: PENSION_COLOR });
        expenses.forEach(({ name, at, amount, age }) => events.push({
            x: baseAge + at / 12,
            text: `${name} ${amount.toLocaleString()}万円 ${age}歳`,
            color: EXPENSE_COLOR
        }));
        events.sort((a, b) => a.x - b.x);
        const balanceAt = (x) => {
            const i = Math.min(Math.floor(x - baseAge), data.length - 2);
            return data[i] + (data[i + 1] - data[i]) * (x - baseAge - i);
        };

        const options = {
            series: [{ name: '資産残高', data: data.map((y, i) => ({ x: baseAge + i, y })) }],
            xaxis: {
                type: 'numeric',
                min: baseAge,
                max: targetAge,
                tickAmount: targetAge - baseAge,
                labels: {
                    rotate: 0,
                    hideOverlappingLabels: false,
                    formatter: (val) => axisAges.includes(Math.round(val)) ? `${Math.round(val)}歳` : '',
                    style: { colors: '#566173', fontSize: '12px' }
                },
                axisTicks: { show: false },
                axisBorder: { show: false },
                crosshairs: { stroke: { color: '#566173' } },
                tooltip: { enabled: false }
            },
            yaxis: {
                min: 0,
                max: yMax,
                tickAmount: Math.round(yMax * 10),
                labels: {
                    minWidth: 22,
                    // 目盛線は1,000万円ごと、数字は5,000万円ごとに表示する
                    formatter: (val) => {
                        if (Math.round(val * 10) % 5 !== 0) return '';
                        return val ? val.toFixed(1) : '0';
                    },
                    style: { colors: '#566173', fontSize: '12px' }
                }
            },
            annotations: {
                yaxis: Array.from({ length: yMax * 2 + 1 }, (_, i) => ({
                    y: i / 2,
                    borderColor: '#aab4c2',
                    strokeDashArray: 0
                })),
                // 年齢が近くてもラベルが重ならないよう、1件ごとに段をずらす
                xaxis: events.map(({ x, text, color }, i) => {
                    const alignEnd = (x - baseAge) / (targetAge - baseAge) > 0.55;
                    return {
                        x,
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
                }),
                points: events.map(({ x, color }) => ({
                    x,
                    y: balanceAt(x),
                    marker: { size: 5, fillColor: color, strokeColor: color }
                }))
            },
            tooltip: {
                custom: ({ dataPointIndex }) =>
                    `<div class="chart-tip">${baseAge + dataPointIndex}歳　${data[dataPointIndex].toFixed(2)}億円</div>`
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
            grid: { borderColor: '#dde2e9', padding: { left: 8, right: 14, top: 0, bottom: 0 } }
        });
        withdrawalChart.render();
    };

    const renderFire = () => {
        const p = current();
        const endYear = (key) => getBirthYear(state.birthdate) + p[key].age;
        FIRE_KEYS.forEach((key) => {
            const locked = key === 'fire2' && !p.fire1.on;
            const { min, max } = getAgeRange(p, key, state.birthdate);
            $(key).classList.toggle('off', !p[key].on);
            $(key).classList.toggle('locked', locked);
            $(`${key}-on`).checked = p[key].on;
            $(`${key}-on`).disabled = locked;
            $(`${key}-age`).min = min;
            $(`${key}-age`).max = max;
            ['age', 'income'].forEach((name) => {
                const input = $(`${key}-${name}`);
                input.disabled = !p[key].on;
                // 入力途中の値を書き換えない
                if (input !== document.activeElement) input.value = p[key][name];
            });
        });
        $('fire1-range').textContent = `${endYear('fire1')}年12月まで`;
        $('fire2-range').textContent = endYear('fire2') > endYear('fire1')
            ? `${endYear('fire1') + 1}年1月〜${endYear('fire2')}年12月`
            : 'FIRE1と同じ年齢のため期間なし';
    };

    const createExpenseRow = (index) => {
        const row = document.createElement('div');
        row.className = 'expense-row';
        row.innerHTML = `
            <label class="field-value"><input type="number" inputmode="numeric" step="1" data-name="age" aria-label="年齢">歳</label>
            <label class="field-value expense-name"><input type="text" maxlength="${EXPENSE_NAME_LENGTH}" data-name="name" aria-label="内容" placeholder="内容"></label>
            <label class="field-value"><input type="number" inputmode="decimal" step="1" data-name="amount" aria-label="金額">万円</label>
            <button type="button" class="round-btn" aria-label="特別支出を削除">−</button>`;
        row.dataset.index = index;
        return row;
    };

    const renderExpenses = () => {
        const { expenses } = current();
        const container = $('expense-rows');
        if (container.children.length !== expenses.length) {
            container.replaceChildren(...expenses.map((_, i) => createExpenseRow(i)));
        }
        container.querySelectorAll('input').forEach((input) => {
            if (input === document.activeElement) return;
            input.value = expenses[input.closest('.expense-row').dataset.index][input.dataset.name] ?? '';
        });
        $('expense-add').disabled = expenses.length >= EXPENSE_MAX_ROWS;
    };

    const render = () => {
        const p = current();
        const totalAssetMan = p.asset * 10000;
        const baseAge = getAge(state.birthdate);
        const periodYears = Math.max(1, p.period - baseAge);
        const periodMonths = periodYears * 12;
        const monthsPre60 = Math.max(0, (60 - baseAge) * 12);

        const fireIncomes = getFireIncomes(p, state.birthdate, periodMonths);
        const expenses = p.expenses.filter(({ age, amount }) => age !== null && amount !== null).map((expense) => ({
            ...expense,
            name: expense.name.trim() || '特別支出',
            at: getMonthsUntil(expense.age, state.birthdate, periodMonths)
        }));
        const plan = {
            assetMan: totalAssetMan,
            periodMonths,
            finalAmount: p.final,
            inflation: p.inflation,
            taxRate: Math.max(0, 1 - p.nisa / totalAssetMan) * TAX_RATE,
            incomes: [...fireIncomes, { name: '年金', from: monthsPre60, to: periodMonths, amount: p.pension }],
            expenses
        };

        const results = RATE_STEPS.map((step) => {
            const rate = Number((p.yield + step).toFixed(2));
            const net = calculateMonthlyLiving(plan, rate);
            return { rate, net, gross: net / (1 - plan.taxRate) };
        });
        const selected = results[rateIndex];

        tabButtons.forEach((button, i) => {
            button.textContent = formatAsset(state.patterns[i].asset);
            button.setAttribute('aria-pressed', i === state.active);
        });
        rateButtons.forEach((button, i) => {
            button.children[0].textContent = formatRate(results[i].rate);
            button.children[1].textContent = `${Math.floor(results[i].net).toLocaleString()}万円`;
            button.setAttribute('aria-pressed', i === rateIndex);
        });

        $('head-asset-amount').textContent = formatAsset(p.asset);
        $('head-rate').textContent = formatRate(selected.rate);
        $('head-inflation').textContent = formatRate(p.inflation);
        $('head-net').textContent = `毎月${Math.floor(selected.net).toLocaleString()}万円`;
        $('head-gross').textContent = `(${Math.floor(selected.gross).toLocaleString()}万円)`;
        $('settings-asset').textContent = formatAsset(p.asset);
        $('period-unit-span').textContent = `歳 (${periodYears}年)`;
        $('log-content').textContent = generateLog(plan, selected, p.nisa, p.pension, baseAge, p.period);

        const balances = simulateBalances(plan, selected.rate, selected.net).map((balance) => balance / 10000);
        $('head-warning').hidden = selected.net >= 1 && balances.every((balance) => balance >= 0);
        const data = balances.map((balance) => Math.max(0, balance));
        renderChart(data, baseAge, baseAge + periodYears, p.pension, fireIncomes, expenses);
        renderFire();
        renderExpenses();
    };

    const fillInputs = () => {
        FIELDS.forEach((key) => {
            $(`${key}-input`).value = current()[key];
            if ($(`${key}-slider`)) $(`${key}-slider`).value = current()[key];
        });
        $('birthdate-input').value = state.birthdate;
    };

    const update = (key, value) => {
        current()[key] = value;
        normalizeOptions(current(), state.birthdate);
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
            const value = normalize(key, numInput.value, current()[key]);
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

    FIRE_KEYS.forEach((key) => {
        $(`${key}-on`).addEventListener('change', (e) => {
            update(key, { ...current()[key], on: e.target.checked });
        });

        ['age', 'income'].forEach((name) => {
            const input = $(`${key}-${name}`);
            const getRange = () => name === 'age' ? getAgeRange(current(), key, state.birthdate) : FIRE_INCOME;

            input.addEventListener('input', () => {
                const value = parseFloat(input.value);
                const { min, max } = getRange();
                if (!(value >= min && value <= max) || (name === 'age' && !Number.isInteger(value))) return;
                update(key, { ...current()[key], [name]: value });
            });
            input.addEventListener('change', () => {
                const value = parseFloat(input.value);
                if (Number.isFinite(value)) update(key, { ...current()[key], [name]: value });
                input.value = current()[key][name];
            });
        });
    });

    $('expense-add').addEventListener('click', () => {
        document.activeElement.blur();
        update('expenses', [...current().expenses, {}]);
    });

    const updateExpense = (input, value) => {
        const index = Number(input.closest('.expense-row').dataset.index);
        update('expenses', current().expenses.map((expense, i) => i === index ? { ...expense, [input.dataset.name]: value } : expense));
        return current().expenses[index][input.dataset.name];
    };

    $('expense-rows').addEventListener('input', ({ target }) => {
        if (target.dataset.name === 'name') {
            updateExpense(target, target.value);
            return;
        }
        const value = parseFloat(target.value);
        const { min, max } = target.dataset.name === 'age' ? getAgeRange(current(), 'fire1', state.birthdate) : EXPENSE_AMOUNT;
        if (value >= min && value <= max) updateExpense(target, value);
    });

    $('expense-rows').addEventListener('change', ({ target }) => {
        target.value = updateExpense(target, target.value) ?? '';
    });

    $('expense-rows').addEventListener('click', ({ target }) => {
        if (!target.matches('.round-btn')) return;
        document.activeElement.blur();
        const index = Number(target.closest('.expense-row').dataset.index);
        update('expenses', current().expenses.filter((_, i) => i !== index));
    });

    $('birthdate-input').addEventListener('change', (e) => {
        if (!isValidBirthdate(e.target.value)) return;
        state.birthdate = e.target.value;
        state.patterns.forEach((pattern) => normalizeOptions(pattern, state.birthdate));
        saveState();
        render();
    });
    // 年の入力途中でもchangeが発生するため、不正な値は入力を終えてから戻す
    $('birthdate-input').addEventListener('blur', (e) => {
        e.target.value = state.birthdate;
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
