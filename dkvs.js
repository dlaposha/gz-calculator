(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.DkvsCalculator = factory();
    }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const SPECIAL_RATE_CAP = 50;
    const CAP_BASIS = 'Пункт 1 глави 5 розділу II Порядку № 925/5, Порядок № 45, лист Мін’юсту від 05.06.2026 № 83264/16.3.2/11-26 (додатково до листа від 26.05.2026 № 76733/16.3.2/32-26)';
    const CAP_SCOPE = 'У разі підготовки на виконання рішень судових інстанцій довідок про грошове забезпечення для перерахунку пенсій особам, які проходили службу в ДКВС (Департамент та МРУ) і яким призначена пенсія за Законом № 2262-XII, максимальний розмір ОПС у цих довідках не повинен перевищувати 50% (з урахуванням ОЗ та вислуги).';
    const UVP_SIZO_CAP_SCOPE = 'У разі підготовки на виконання рішень судових інстанцій довідок про грошове забезпечення для перерахунку пенсій особам, які проходили службу в органах і установах ДКВС (зокрема в УВП та СІЗО) і яким призначена пенсія за Законом № 2262-XII, максимальний розмір ОПС не повинен перевищувати 50% (п. 1 гл. 5 розд. II Порядку № 925/5, Порядок № 45, лист Мін’юсту від 26.05.2026 № 76733/16.3.2/32-26 з додатком на 16 арк. та лист від 05.06.2026 № 83264/16.3.2/11-26).';
    const MISSING_JUNE_2025_MESSAGE = 'У таблиці за червень 2025 ставка для цієї посади відсутня';

    const JOINT_INSTITUTION = {
        id: 'joint',
        name: 'Департамент з питань виконання кримінальних покарань, міжрегіональні управління з питань виконання кримінальних покарань Міністерства юстиції (спільна таблиця)',
        shortName: 'Департамент і МРУ (спільна таблиця)'
    };

    const PERIODS = {
        '2024-01': { id: '2024-01', label: 'Січень 2024' },
        '2025-01': { id: '2025-01', label: 'Січень 2025' },
        '2025-06': { id: '2025-06', label: 'Червень 2025' },
        '2026-01': { id: '2026-01', label: 'Січень 2026' }
    };

    const TOP_AGENCIES = [
        {
            id: 'mou',
            tabLabel: 'МОУ (ЗСУ)',
            fullName: 'Міністерство оборони України (Збройні Сили України)',
            status: 'ready',
            hasVerifiedFormula: true,
            capApplies: false,
            origin: 'restored',
            sources: [
                'Постанова КМУ від 30.08.2017 № 704 (Додатки 1, 14)',
                'Постанова КМУ від 12.05.2023 № 481 (база 1 762 грн з 20.05.2023)',
                'Наказ МОУ від 07.06.2018 № 260',
                'Телеграми МОУ № 248/9240, № 248/291, № 248/612, № 248/269; доручення МОУ від 01.02.2023 № 2683/з'
            ],
            methodologyNote: 'Підтверджені ставки премій МОУ за 2019–2023 рр. (загальні частини). Для 2018 та 2024–2026 рр. доступне ручне введення або явний сценарний розрахунок.'
        },
        {
            id: 'dkvs',
            tabLabel: 'ДКВС',
            fullName: 'Державна кримінально-виконавча служба України (система Мін’юсту)',
            status: 'ready',
            hasVerifiedFormula: true,
            capApplies: true,
            origin: 'restored',
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%)',
                'Постанова КМУ від 13.02.2008 № 45 (Порядок № 45)',
                'Постанова КМУ від 30.08.2017 № 704 (п. 4 — оклади з 1 762 грн)',
                'Листи Мін’юсту від 26.05.2026 № 76733/16.3.2/32-26 та від 05.06.2026 № 83264/16.3.2/11-26'
            ],
            methodologyNote: 'Єдина вкладка ДКВС із сімома підвкладками груп установ: готові JSON-довідники для Департаменту/МРУ та УВП/СІЗО і ручне введення за перевіреною формулою для решти п’яти груп.'
        },
        {
            id: 'sbu',
            tabLabel: 'СБУ',
            fullName: 'Служба безпеки України',
            status: 'missing_rules',
            hasVerifiedFormula: false,
            capApplies: null,
            origin: 'added',
            missingDetails: {
                salary: 'Оклади: не підключено тарифні коефіцієнти та перелік посад СБУ.',
                allowances: 'Надбавки: відсутній перевірений порядок обчислення ОПС, вислуги та спеціальних надбавок СБУ.',
                premium: 'Премія: відсутні відомчі та середні ставки щомісячної премії СБУ.',
                formula: 'Правило обчислення: відомчий порядок розрахунку грошового забезпечення СБУ не підтверджено джерелами; формули МОУ та ДКВС і межа ОПС 50% не переносяться за аналогією.'
            },
            requiredDocuments: [
                'Інструкція СБУ про грошове забезпечення військовослужбовців СБУ (зі схемою складових та базами нарахування)',
                'Додатки до постанови КМУ від 30.08.2017 № 704 у частині СБУ та відомчий перелік тарифних коефіцієнтів посад',
                'Накази чи довідки СБУ про розміри або середні розміри ОПС та щомісячної премії за відповідні періоди'
            ],
            sources: [
                'Постанова КМУ від 30.08.2017 № 704 (базова рамка ГЗ; відомчі додатки та переліки СБУ відсутні в локальному проєкті)'
            ],
            methodologyNote: 'Для СБУ наразі не підтверджено ані відомчу формулу, ані середні ставки. Підсумок не формується, доки не підключені офіційні документи СБУ.'
        },
        {
            id: 'dsns',
            tabLabel: 'ДСНС',
            fullName: 'Державна служба України з надзвичайних ситуацій',
            status: 'missing_rules',
            hasVerifiedFormula: false,
            capApplies: null,
            origin: 'added',
            missingDetails: {
                salary: 'Оклади: не підключено схеми тарифних розрядів посад і спеціальних звань служби цивільного захисту ДСНС.',
                allowances: 'Надбавки: не підтверджено правила та граничні розміри ОПС, вислуги й надбавки за особливі умови служби ДСНС.',
                premium: 'Премія: відсутні відомчі накази та середні ставки щомісячної премії ДСНС.',
                formula: 'Правило обчислення: відомчий порядок за наказом МВС № 623 не підтверджено у калькуляторі; норми МОУ та Мін’юсту (зокрема межа 50% ОПС) не застосовуються за аналогією.'
            },
            requiredDocuments: [
                'Наказ МВС від 20.07.2018 № 623 про грошове забезпечення осіб рядового і начальницького складу служби цивільного захисту в актуальній редакції',
                'Додатки до постанови КМУ від 30.08.2017 № 704 для служби цивільного захисту (ПО та ОЗ)',
                'Накази або довідки ДСНС про розміри (середні розміри) ОПС та премії і чинні роз’яснення щодо пенсійних довідок за Порядком № 45'
            ],
            sources: [
                'Постанова КМУ від 30.08.2017 № 704 (відомчий наказ МВС № 623 та довідки ДСНС відсутні в локальному проєкті)'
            ],
            methodologyNote: 'Для ДСНС формула й середні ставки ще не перевірені за першоджерелами, тому автоматичний або ручний підсумок тимчасово недоступний.'
        },
        {
            id: 'dpsu',
            tabLabel: 'ДПСУ',
            fullName: 'Державна прикордонна служба України',
            status: 'missing_rules',
            hasVerifiedFormula: false,
            capApplies: null,
            origin: 'added',
            missingDetails: {
                salary: 'Оклади: не підключено тарифні розряди військовослужбовців та переліки посад органів ДПСУ.',
                allowances: 'Надбавки: не підтверджено відомчі правила та коефіцієнти ОПС, вислуги й прикордонних надбавок ДПСУ.',
                premium: 'Премія: відсутні директиви та середні ставки щомісячної премії ДПСУ.',
                formula: 'Правило обчислення: порядок за наказом МВС № 558 не підтверджено у калькуляторі; правила МОУ та Мін’юсту не переносяться за аналогією.'
            },
            requiredDocuments: [
                'Наказ МВС від 25.06.2018 № 558 про грошове забезпечення військовослужбовців ДПСУ в актуальній редакції',
                'Додатки до постанови КМУ від 30.08.2017 № 704 у частині військовослужбовців ДПСУ',
                'Накази, директиви або довідки Адміністрації ДПСУ про розміри ОПС і щомісячної премії за відповідні періоди'
            ],
            sources: [
                'Постанова КМУ від 30.08.2017 № 704 (наказ МВС № 558 та ставки ДПСУ відсутні в локальному проєкті)'
            ],
            methodologyNote: 'Для ДПСУ відомча методика та ставки ще не підтверджені документами; підсумок не формується до підключення першоджерел.'
        }
    ];

    const DKVS_SUBTABS = [
        {
            id: 'dept_mru',
            tabLabel: 'Департамент та МРУ',
            fullName: 'Департамент з питань виконання кримінальних покарань та міжрегіональні управління Мін’юсту',
            status: 'ready',
            dataFile: 'dkvs-dept-mru.json',
            defaultCategory: 'joint',
            hasVerifiedFormula: true,
            capApplies: true,
            capScope: CAP_SCOPE,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%)',
                'Постанова КМУ від 13.02.2008 № 45 (Порядок № 45); Постанова КМУ від 30.08.2017 № 704 (п. 4 — 1 762 грн)',
                'MRY_01.2024.pdf, MRY_01.2025.pdf, MRY_06.2025.pdf, MRY_01.2026.pdf (стор. 1; дані в data/dkvs-dept-mru.json)',
                'Листи Мін’юсту від 26.05.2026 № 76733/16.3.2/32-26 та від 05.06.2026 № 83264/16.3.2/11-26'
            ],
            methodologyNote: 'Спільна таблиця Департаменту та МРУ за 01.2024, 01.2025, 06.2025, 01.2026 (59 наявних записів + 1 пропуск у 06.2025 для начальника). Для 2018–2023 рр. і відсутнього рядка 06.2025 доступне ручне введення.'
        },
        {
            id: 'uvp_sizo',
            tabLabel: 'УВП та СІЗО',
            fullName: 'Установи виконання покарань та слідчі ізолятори ДКВС',
            status: 'ready',
            dataFile: 'dkvs-uvp-sizo.json',
            defaultCategory: 'senior_middle',
            hasVerifiedFormula: true,
            capApplies: true,
            capScope: UVP_SIZO_CAP_SCOPE,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%)',
                'Постанова КМУ від 13.02.2008 № 45 (Порядок № 45); Постанова КМУ від 30.08.2017 № 704 (п. 4 — 1 762 грн)',
                'UVP_Sizo_01.2024.pdf–UVP_Sizo_01.2026.pdf та UVP_Sizo_mol_01.2024.pdf–UVP_Sizo_mol_01.2026.pdf (стор. 1; дані в data/dkvs-uvp-sizo.json)',
                'Листи Мін’юсту від 26.05.2026 № 76733/16.3.2/32-26 (додаток на 16 арк.) та від 05.06.2026 № 83264/16.3.2/11-26'
            ],
            methodologyNote: 'Дві категорії складу за 01.2024, 01.2025, 06.2025 та 01.2026 (134 звірені записи). Для посад без рядка у таблиці (майстри у 01.2024, 06.2025, 01.2026) та за 2018–2023 рр. доступне ручне введення.'
        },
        {
            id: 'academy',
            tabLabel: 'Пенітенціарна академія',
            fullName: 'Пенітенціарна академія України',
            status: 'manual_only',
            dataFile: null,
            defaultCategory: null,
            hasVerifiedFormula: true,
            capApplies: true,
            capScope: UVP_SIZO_CAP_SCOPE,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%); Порядок № 45; Постанова КМУ № 704',
                'Лист Мін’юсту від 01.06.2026 № 79806/16.3.2/11-26',
                'Необхідні таблиці для підключення: Academy_01.2024–01.2026.pdf, Academy_mol_01.2024–01.2026.pdf, Академія_2018.pdf, Akademia_2019.pdf, Лист 27057 від 06.03.23'
            ],
            methodologyNote: 'Формулу Порядку № 925/5 і бази нарахування (вислуга від ПО+ОЗ, ОПС від ПО+ОЗ+вислуга, премія від ПО) перевірено. Середні ставки до JSON-бази ще не завантажені — доступний розрахунок за введеними ставками.'
        },
        {
            id: 'gd',
            tabLabel: 'Генеральна дирекція',
            fullName: 'ДУ «Генеральна дирекція Державної кримінально-виконавчої служби України»',
            status: 'manual_only',
            dataFile: null,
            defaultCategory: null,
            hasVerifiedFormula: true,
            capApplies: true,
            capScope: UVP_SIZO_CAP_SCOPE,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%); Порядок № 45; Постанова КМУ № 704',
                'Лист Мін’юсту від 08.06.2026 № 83737/16.3.2/24-26 (стор. 1–2)',
                'Необхідні таблиці для підключення: GD_01.2024–01.2026.pdf, Генер.дирекція_2018.pdf, Лист Гендирекція 2024–2026, Лист 27288 від 07.03.23'
            ],
            methodologyNote: 'Формулу Порядку № 925/5 і межу 50% ОПС підтверджено листом від 08.06.2026 № 83737/16.3.2/24-26. Автоматичні табличні ставки ще не перенесені в JSON — доступний розрахунок за введеними ставками.'
        },
        {
            id: 'vf',
            tabLabel: 'Воєнізовані формування',
            fullName: 'Воєнізовані формування Державної кримінально-виконавчої служби України',
            status: 'manual_only',
            dataFile: null,
            defaultCategory: null,
            hasVerifiedFormula: true,
            capApplies: true,
            capScope: UVP_SIZO_CAP_SCOPE,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%); Порядок № 45; Постанова КМУ № 704',
                'Необхідні таблиці для підключення: VF_01.2024–01.2026.pdf, VF_2019.pdf, Воєнізовані формування_2018.pdf, Лист Мін’юсту від 26.05.2026 № 76733/16.3.2/32-26'
            ],
            methodologyNote: 'Формулу Порядку № 925/5 та бази нарахування перевірено. Автоматичні табличні ставки ще не перенесені в JSON — доступний розрахунок за введеними ставками.'
        },
        {
            id: 'probation',
            tabLabel: 'Центр пробації',
            fullName: 'Державна установа «Центр пробації»',
            status: 'manual_only',
            dataFile: null,
            defaultCategory: null,
            hasVerifiedFormula: true,
            capApplies: true,
            capScope: UVP_SIZO_CAP_SCOPE,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%); Порядок № 45; Постанова КМУ № 704',
                'Лист Мін’юсту від 08.06.2026 № 83723/16.3.2/11-26 (стор. 1–2)',
                'Необхідні таблиці для підключення: Пробація_2018.pdf, Probatia_2019.pdf, Лист Пробація середні % 2024–2026, Лист 27055 від 06.03.23'
            ],
            methodologyNote: 'Формулу Порядку № 925/5 і межу 50% ОПС підтверджено листом від 08.06.2026 № 83723/16.3.2/11-26. Автоматичні табличні ставки ще не перенесені в JSON — доступний розрахунок за введеними ставками.'
        },
        {
            id: 'training',
            tabLabel: 'Навчальні заклади та центри',
            fullName: 'Навчальні заклади ДКВС та центри підвищення кваліфікації',
            status: 'manual_only',
            dataFile: null,
            defaultCategory: null,
            hasVerifiedFormula: true,
            capApplies: true,
            capScope: UVP_SIZO_CAP_SCOPE,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%); Порядок № 45; Постанова КМУ № 704',
                'Лист Мін’юсту від 01.06.2026 № 79806/16.3.2/11-26',
                'Необхідні таблиці для підключення: NavchalniZaklady (RiMNC).pdf, Навч.заклади_ряд.і_молодш._2018.pdf, Центри_підв.кваліф._2018.pdf, Centr_2019.pdf, Лист на навч.заклади'
            ],
            methodologyNote: 'Формулу Порядку № 925/5 та бази нарахування перевірено. Автоматичні табличні ставки ще не перенесені в JSON — доступний розрахунок за введеними ставками.'
        }
    ];

    const LEGACY_TAB_TO_SUBTAB = new Set(DKVS_SUBTABS.map(item => item.id));
    const groupDatasets = Object.create(null);
    const groupLoadErrors = Object.create(null);

    function registerGroupData(dataset) {
        if (!dataset || typeof dataset !== 'object' || !dataset.institutionGroup) {
            throw new Error('Некоректна структура довідника ставок.');
        }
        groupDatasets[dataset.institutionGroup] = dataset;
        delete groupLoadErrors[dataset.institutionGroup];
        return dataset;
    }

    function getSubtabMeta(groupId) {
        return DKVS_SUBTABS.find(item => item.id === groupId) || null;
    }

    function getGroupDataset(groupId) {
        return groupDatasets[groupId] || null;
    }

    function getGroupLoadError(groupId) {
        return groupLoadErrors[groupId] || null;
    }

    async function loadGroupData(groupId, basePath = './data') {
        const subtab = getSubtabMeta(groupId);
        if (!subtab || !subtab.dataFile) {
            return { ok: false, error: 'Для цієї групи установ немає файлу довідника.' };
        }
        if (groupDatasets[groupId]) {
            return { ok: true, dataset: groupDatasets[groupId] };
        }
        if (typeof fetch !== 'function') {
            const msg = `Не вдалося завантажити довідник ставок (${subtab.dataFile}): fetch недоступний.`;
            groupLoadErrors[groupId] = msg;
            return { ok: false, error: msg };
        }

        const cleanBase = String(basePath || './data').replace(/\/+$/, '');
        const url = `${cleanBase}/${subtab.dataFile}`;
        try {
            const response = await fetch(url);
            if (!response || !response.ok) {
                throw new Error(`HTTP ${response ? response.status : 'error'}`);
            }
            const dataset = await response.json();
            registerGroupData(dataset);
            return { ok: true, dataset };
        } catch (err) {
            const msg = `Не вдалося завантажити довідник ставок (${subtab.dataFile}). Запустіть сайт через локальний HTTP-сервер або відкрийте на GitHub Pages.`;
            groupLoadErrors[groupId] = msg;
            return { ok: false, error: msg };
        }
    }

    if (typeof require === 'function' && typeof module === 'object') {
        try {
            registerGroupData(require('./data/dkvs-dept-mru.json'));
            registerGroupData(require('./data/dkvs-uvp-sizo.json'));
        } catch (err) {
            // У Node-середовищі відсутні файли обробляються через loadGroupData / getGroupLoadError.
        }
    }

    function resolveRouteParams(tabParam, subtabParam) {
        const rawTab = typeof tabParam === 'string' ? tabParam.trim() : '';
        const rawSubtab = typeof subtabParam === 'string' ? subtabParam.trim() : '';

        if (rawTab === 'dkvs') {
            const validSub = getSubtabMeta(rawSubtab) ? rawSubtab : 'dept_mru';
            return { tab: 'dkvs', subtab: validSub };
        }
        if (LEGACY_TAB_TO_SUBTAB.has(rawTab)) {
            return { tab: 'dkvs', subtab: rawTab };
        }
        if (TOP_AGENCIES.some(item => item.id === rawTab)) {
            return { tab: rawTab, subtab: null };
        }
        return { tab: 'mou', subtab: null };
    }

    function getGroupCategories(groupId) {
        const dataset = getGroupDataset(groupId);
        if (!dataset || !dataset.categories) return [];
        return Object.entries(dataset.categories).map(([id, cat]) => ({
            id,
            label: cat.label,
            documentScope: cat.documentScope
        }));
    }

    function getGroupPositionsForPeriod(groupId, categoryId, periodId) {
        const subtab = getSubtabMeta(groupId);
        const dataset = getGroupDataset(groupId);
        if (!subtab || !dataset || !dataset.categories) return [];

        const resolvedCatId = categoryId || subtab.defaultCategory;
        const category = dataset.categories[resolvedCatId];
        const periodObj = category && category.periods ? category.periods[periodId] : null;
        if (!category || !periodObj || !Array.isArray(category.positions)) return [];

        return category.positions.map((pos, index) => {
            const entry = periodObj.rates ? periodObj.rates[pos.id] : null;
            const hasSpecial = Boolean(entry && typeof entry.special === 'number');
            const hasPremium = Boolean(entry && typeof entry.premium === 'number');
            return {
                index,
                id: pos.id,
                title: pos.title,
                roleGroup: pos.roleGroup || category.label,
                hasRate: hasSpecial && hasPremium
            };
        });
    }

    function lookupRate({
        agency = 'dkvs',
        institutionGroup,
        period,
        personnelCategory,
        positionId,
        applyCap50 = true
    }) {
        if (agency !== 'dkvs') {
            return null;
        }
        const subtab = getSubtabMeta(institutionGroup);
        const dataset = getGroupDataset(institutionGroup);
        const periodMeta = PERIODS[period];
        if (!subtab || !dataset || !periodMeta) {
            return null;
        }

        const categoryId = personnelCategory || subtab.defaultCategory;
        const category = dataset.categories ? dataset.categories[categoryId] : null;
        const periodObj = category && category.periods ? category.periods[period] : null;
        if (!category || !periodObj) {
            return null;
        }

        let pos = null;
        let posIndex = -1;
        if (typeof positionId === 'number' || (typeof positionId === 'string' && /^\d+$/.test(positionId))) {
            const idx = Number(positionId);
            if (idx >= 0 && idx < category.positions.length) {
                pos = category.positions[idx];
                posIndex = idx;
            }
        } else if (typeof positionId === 'string' && positionId !== '') {
            posIndex = category.positions.findIndex(item => item.id === positionId);
            pos = posIndex >= 0 ? category.positions[posIndex] : null;
        }

        if (!pos) {
            return null;
        }

        const rateEntry = periodObj.rates ? periodObj.rates[pos.id] : null;
        const sharedFields = {
            agency: 'dkvs',
            institutionGroup: subtab.id,
            institutionId: subtab.id === 'dept_mru' ? JOINT_INSTITUTION.id : subtab.id,
            institutionName: dataset.institutionName,
            institutionShortName: subtab.tabLabel,
            periodId: period,
            periodLabel: periodObj.label || periodMeta.label,
            categoryId,
            categoryLabel: category.label,
            category: pos.roleGroup || category.label,
            documentScope: category.documentScope,
            positionIndex: posIndex,
            positionId: pos.id,
            positionTitle: pos.title,
            source: periodObj.source.document,
            page: periodObj.source.page,
            specialRateBase: dataset.bases.special,
            premiumRateBase: dataset.bases.premium,
            salaryBaseNote: dataset.bases.salaryBase,
            coveringLetter: dataset.coveringLetter,
            capLimit: SPECIAL_RATE_CAP,
            capBasis: CAP_BASIS,
            capScope: subtab.capScope
        };

        const missingSpecial = !rateEntry || typeof rateEntry.special !== 'number' || !Number.isFinite(rateEntry.special);
        const missingPremium = !rateEntry || typeof rateEntry.premium !== 'number' || !Number.isFinite(rateEntry.premium);

        if (missingSpecial || missingPremium) {
            const missingComponents = [];
            if (missingSpecial) missingComponents.push('special');
            if (missingPremium) missingComponents.push('premium');

            let missingMessage;
            if (subtab.id === 'dept_mru' && period === '2025-06') {
                missingMessage = MISSING_JUNE_2025_MESSAGE;
            } else {
                missingMessage = `У таблиці за ${(periodObj.label || periodMeta.label).toLowerCase()} ставка для цієї посади відсутня`;
            }

            return {
                available: false,
                missingComponents,
                missingMessage,
                ...sharedFields
            };
        }

        const publishedSpecialRate = rateEntry.special;
        const premiumRate = rateEntry.premium;
        const capApplied = Boolean(applyCap50 && publishedSpecialRate > SPECIAL_RATE_CAP);
        const appliedSpecialRate = capApplied ? SPECIAL_RATE_CAP : publishedSpecialRate;

        return {
            available: true,
            missingComponents: [],
            ...sharedFields,
            publishedSpecialRate,
            appliedSpecialRate,
            capApplied,
            premiumRate
        };
    }

    function getPositionsForPeriod(periodId) {
        return getGroupPositionsForPeriod('dept_mru', 'joint', periodId);
    }

    function getRateEntry(periodId, positionIdOrIndex) {
        return lookupRate({
            agency: 'dkvs',
            institutionGroup: 'dept_mru',
            period: periodId,
            personnelCategory: 'joint',
            positionId: positionIdOrIndex,
            applyCap50: true
        });
    }

    function getUvpSizoCategories() {
        return getGroupCategories('uvp_sizo');
    }

    function getUvpSizoPositionsForPeriod(categoryId, periodId) {
        return getGroupPositionsForPeriod('uvp_sizo', categoryId, periodId);
    }

    function getUvpSizoRateEntry(categoryId, periodId, positionIdOrIndex) {
        return lookupRate({
            agency: 'dkvs',
            institutionGroup: 'uvp_sizo',
            period: periodId,
            personnelCategory: categoryId,
            positionId: positionIdOrIndex,
            applyCap50: true
        });
    }

    function formatMissingComponentsMessage(missingComponents, prefixText = '') {
        const hasSp = missingComponents.includes('special');
        const hasPr = missingComponents.includes('premium');
        let what = 'середній розмір премії та надбавки';
        if (hasSp && !hasPr) what = 'середній розмір надбавки';
        else if (!hasSp && hasPr) what = 'середній розмір премії';
        const prefix = prefixText ? `${prefixText}. ` : '';
        return `${prefix}Для цієї посади за обраний період немає даних про ${what}. Введіть відомі ставки вручну.`;
    }

    function checkRatesAvailability(agencyOrGroupId, periodId, positionIdOrIndex, categoryId = null, institutionGroup = null) {
        // Підтримка виклику checkRatesAvailability('dkvs', periodId, pos, cat, groupId) і прямого groupId ('dept_mru', 'uvp_sizo', ...)
        let resolvedGroup = institutionGroup;
        if (!resolvedGroup) {
            if (agencyOrGroupId === 'dkvs') resolvedGroup = 'dept_mru';
            else if (getSubtabMeta(agencyOrGroupId)) resolvedGroup = agencyOrGroupId;
        }

        if (resolvedGroup) {
            const subtab = getSubtabMeta(resolvedGroup);
            if (!subtab) {
                return {
                    available: false,
                    missingComponents: ['special', 'premium'],
                    message: 'Невідома група установ ДКВС.'
                };
            }

            if (subtab.dataFile) {
                const loadErr = getGroupLoadError(resolvedGroup);
                if (loadErr || !getGroupDataset(resolvedGroup)) {
                    return {
                        available: false,
                        loadFailed: true,
                        missingComponents: ['special', 'premium'],
                        message: loadErr || `Довідник ставок для «${subtab.tabLabel}» ще не завантажено.`
                    };
                }

                if (positionIdOrIndex === undefined || positionIdOrIndex === null || positionIdOrIndex === '') {
                    return {
                        available: false,
                        missingComponents: [],
                        message: 'Оберіть посаду зі списку.'
                    };
                }

                const entry = lookupRate({
                    agency: 'dkvs',
                    institutionGroup: resolvedGroup,
                    period: periodId,
                    personnelCategory: categoryId || subtab.defaultCategory,
                    positionId: positionIdOrIndex,
                    applyCap50: true
                });

                if (!entry) {
                    return {
                        available: false,
                        missingComponents: ['special', 'premium'],
                        message: formatMissingComponentsMessage(['special', 'premium'])
                    };
                }
                if (!entry.available) {
                    return {
                        available: false,
                        missingComponents: entry.missingComponents,
                        message: formatMissingComponentsMessage(entry.missingComponents, entry.missingMessage),
                        entry
                    };
                }
                return {
                    available: true,
                    missingComponents: [],
                    entry
                };
            }

            return {
                available: false,
                missingComponents: ['special', 'premium'],
                message: `Для установи «${subtab.tabLabel}» за обраний період немає завантажених даних про середній розмір премії та надбавки. Введіть відомі ставки вручну.`
            };
        }

        const topAgency = TOP_AGENCIES.find(item => item.id === agencyOrGroupId);
        if (!topAgency) {
            return {
                available: false,
                missingComponents: ['salary', 'allowances', 'premium', 'formula'],
                message: 'Невідомий орган.'
            };
        }

        if (topAgency.status === 'missing_rules') {
            return {
                available: false,
                missingFormula: true,
                missingComponents: ['salary', 'allowances', 'premium', 'formula'],
                message: `Для органу «${topAgency.tabLabel}» формула та ставки ще не підтверджені джерелами.`,
                missingDetails: topAgency.missingDetails,
                requiredDocuments: topAgency.requiredDocuments
            };
        }

        return {
            available: false,
            missingComponents: ['special', 'premium'],
            message: formatMissingComponentsMessage(['special', 'premium'])
        };
    }

    function calculateAllowance({
        salary,
        rank,
        seniority,
        publishedSpecialRate,
        premiumRate,
        applyCap50 = true
    }) {
        const salaryNum = Number(salary);
        const rankNum = Number(rank);
        const seniorityNum = Number(seniority);
        const publishedSpecialNum = Number(publishedSpecialRate);
        const premiumNum = Number(premiumRate);

        if (!Number.isFinite(salaryNum) || salaryNum <= 0) {
            throw new Error('Посадовий оклад має бути більшим за 0.');
        }
        if (!Number.isFinite(rankNum) || rankNum < 0) {
            throw new Error('Оклад за спеціальним званням не може бути від’ємним.');
        }
        if (!Number.isFinite(seniorityNum) || seniorityNum < 0 || seniorityNum > 100) {
            throw new Error('Відсоток надбавки за вислугу має бути від 0 до 100.');
        }
        if (!Number.isFinite(publishedSpecialNum) || publishedSpecialNum < 0) {
            throw new Error('Табличний відсоток ОПС має бути невід’ємним.');
        }
        if (!Number.isFinite(premiumNum) || premiumNum < 0) {
            throw new Error('Відсоток премії має бути невід’ємним.');
        }

        const capApplied = applyCap50 && publishedSpecialNum > SPECIAL_RATE_CAP;
        const appliedSpecialRate = capApplied ? SPECIAL_RATE_CAP : publishedSpecialNum;

        const salaryCents = Math.round(salaryNum * 100);
        const rankCents = Math.round(rankNum * 100);
        const seniorityCents = Math.round((salaryCents + rankCents) * seniorityNum / 100);
        const specialCents = Math.round((salaryCents + rankCents + seniorityCents) * appliedSpecialRate / 100);
        const uncappedSpecialCents = Math.round((salaryCents + rankCents + seniorityCents) * publishedSpecialNum / 100);
        const premiumCents = Math.round(salaryCents * premiumNum / 100);
        const totalCents = salaryCents + rankCents + seniorityCents + specialCents + premiumCents;
        const uncappedTotalCents = salaryCents + rankCents + seniorityCents + uncappedSpecialCents + premiumCents;

        return {
            salaryCents,
            rankCents,
            seniorityCents,
            specialCents,
            uncappedSpecialCents,
            premiumCents,
            totalCents,
            uncappedTotalCents,
            salary: salaryCents / 100,
            rank: rankCents / 100,
            seniorityAmount: seniorityCents / 100,
            specialAmount: specialCents / 100,
            uncappedSpecialAmount: uncappedSpecialCents / 100,
            premiumAmount: premiumCents / 100,
            total: totalCents / 100,
            uncappedTotal: uncappedTotalCents / 100,
            publishedSpecialRate: publishedSpecialNum,
            appliedSpecialRate,
            capApplied,
            capLimit: SPECIAL_RATE_CAP,
            premiumRate: premiumNum
        };
    }

    return {
        SPECIAL_RATE_CAP,
        CAP_BASIS,
        CAP_SCOPE,
        UVP_SIZO_CAP_SCOPE,
        MISSING_JUNE_2025_MESSAGE,
        JOINT_INSTITUTION,
        PERIODS,
        TOP_AGENCIES,
        DKVS_SUBTABS,
        registerGroupData,
        loadGroupData,
        getSubtabMeta,
        getGroupDataset,
        getGroupLoadError,
        getGroupCategories,
        getGroupPositionsForPeriod,
        lookupRate,
        resolveRouteParams,
        getPositionsForPeriod,
        getRateEntry,
        getUvpSizoCategories,
        getUvpSizoPositionsForPeriod,
        getUvpSizoRateEntry,
        checkRatesAvailability,
        calculateAllowance
    };
}));
