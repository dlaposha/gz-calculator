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
    const VERIFIED_PDF_NOTE = 'Звірено за оригіналом PDF (стор. 1): бази відсотків — ОПС від (ПО + ОЗ + вислуга), премія від ПО; розраховано з бази 1 762 грн відповідно до п. 4 ПКМУ № 704 (примітка *).';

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

    const POSITIONS = [
        { title: 'Начальник Департаменту, міжрегіонального управління', category: 'Керівний склад органу / управління' },
        { title: 'Перший заступник начальника Департаменту, міжрегіонального управління', category: 'Керівний склад органу / управління' },
        { title: 'Заступник начальника Департаменту, міжрегіонального управління', category: 'Керівний склад органу / управління' },
        { title: 'Начальник управління', category: 'Керівний склад структурних підрозділів' },
        { title: 'Заступник начальника управління', category: 'Керівний склад структурних підрозділів' },
        { title: 'Начальник самостійного відділу', category: 'Керівний склад структурних підрозділів' },
        { title: 'Заступник начальника самостійного відділу', category: 'Керівний склад структурних підрозділів' },
        { title: 'Начальник відділу у складі управління', category: 'Керівний склад структурних підрозділів' },
        { title: 'Заступник начальника відділу у складі управління', category: 'Керівний склад структурних підрозділів' },
        { title: 'Начальник самостійного сектору', category: 'Керівний склад структурних підрозділів' },
        { title: 'Начальник сектору у складі управління, відділу', category: 'Керівний склад структурних підрозділів' },
        { title: 'Головні спеціаліст та інспектор, старший оперуповноважений в особливо важливих справах, старший інспектор з особливих доручень', category: 'Старший та середній начальницький склад' },
        { title: 'Старший оперуповноважений', category: 'Старший та середній начальницький склад' },
        { title: 'Оперуповноважений, старший інспектор', category: 'Старший та середній начальницький склад' },
        { title: 'Молодший інспектор', category: 'Молодший начальницький склад' }
    ];

    // Спільна таблиця середніх ставок Мін’юсту для Департаменту та міжрегіональних управлінь (окремо від правил/телеграм МОУ).
    // Пари у відсотках: [табличний % ОПС, % премії]. Звірено за оригіналами MRY_01.2024.pdf – MRY_01.2026.pdf (стор. 1).
    const RATE_TABLE_SHARED_META = {
        page: 1,
        specialRateBase: 'Посадовий оклад з урахуванням окладу за спеціальним званням та надбавки за вислугу років (колонка 3, примітка *)',
        premiumRateBase: 'Посадовий оклад (колонка 4, примітка *)',
        salaryBaseNote: 'Оклади розраховані з розміру 1 762 грн відповідно до п. 4 постанови КМУ від 30.08.2017 № 704 (примітка *)',
        coveringLetter: 'Лист Мін’юсту від 26.05.2026 № 76733/16.3.2/32-26 (стор. 1–2)',
        pdfNote: VERIFIED_PDF_NOTE
    };

    const RATE_TABLES = {
        '2024-01': {
            available: true,
            source: 'MRY_01.2024.pdf',
            ...RATE_TABLE_SHARED_META,
            rates: [
                [50, 517.5], [50, 385.2], [50, 352], [47.6, 236.1], [50, 328.7],
                [46, 147.1], [45.5, 130.1], [48.9, 217.7], [49, 326.6], [46.3, 189.9],
                [50, 120], [47.7, 190.9], [44.6, 162.9], [42.8, 154.4], [50, 250]
            ]
        },
        '2025-01': {
            available: true,
            source: 'MRY_01.2025.pdf',
            ...RATE_TABLE_SHARED_META,
            rates: [
                [50, 498.9], [50, 523.5], [50, 467], [50, 371.3], [50, 304.7],
                [50, 253.1], [50, 217.5], [50, 275.1], [56.9, 263.2], [50, 211.3],
                [50, 240], [50, 230], [50.1, 219], [49.4, 245.1], [50, 300]
            ]
        },
        '2025-06': {
            available: true,
            source: 'MRY_06.2025.pdf',
            ...RATE_TABLE_SHARED_META,
            rates: [
                null, [50, 540.9], [50, 540.3], [50, 348.8], [50, 290.5],
                [50, 260.8], [50, 224.1], [50, 336.2], [50, 330.5], [50.1, 266.2],
                [50, 240], [50, 310.8], [50.1, 248.8], [48.8, 227.2], [50, 350]
            ]
        },
        '2026-01': {
            available: true,
            source: 'MRY_01.2026.pdf',
            ...RATE_TABLE_SHARED_META,
            rates: [
                [50, 575.1], [50, 385.1], [47.1, 340.1], [50, 366.2], [50, 315.3],
                [50, 266.5], [50, 279.7], [50, 312.9], [50, 307.1], [50, 272.1],
                [50, 255], [50, 304.7], [50.1, 282.4], [50, 247.3], [50, 320]
            ]
        }
    };

    // Довідник середніх ставок для УВП та СІЗО за категоріями складу.
    // Звірено за оригіналами UVP_Sizo_01.2024.pdf – UVP_Sizo_01.2026.pdf та UVP_Sizo_mol_01.2024.pdf – UVP_Sizo_mol_01.2026.pdf (стор. 1).
    const UVP_SIZO_CATEGORIES = {
        senior_middle: {
            id: 'senior_middle',
            label: 'Середній і старший начальницький склад (УВП, ДП, СІЗО)',
            documentScope: 'За посадами осіб рядового і начальницького складу установ виконання покарань та державних підприємств, слідчих ізоляторів',
            positions: [
                'Начальник установи, слідчого ізолятора',
                'Перший заступник начальника установи, слідчого ізолятора',
                'Заступник начальника установи, слідчого ізолятора',
                'Помічник начальника установи, слідчого ізолятора',
                'Головний інженер',
                'Головний бухгалтер - начальник відділу у виправних колоніях, слідчих ізоляторах, установах виконання покарань, що виконують функції слідчого ізолятора',
                'Головні спеціалісти (керівники структурних підрозділів усіх найменувань)',
                'Начальник відділу',
                'Заступник начальника відділу',
                'Головний бухгалтер - начальник відділу у виправних центрах, виховних колоніях',
                'Черговий помічник начальника установи, слідчого ізолятора',
                'Начальник сектору (дільниці, цеху)',
                'Головний бухгалтер - начальник сектору',
                'Начальник відомчої пожежної команди',
                'Старший вихователь - начальник відділення соціально-психологічної служби',
                'Старший оперуповноважений',
                'Начальник відділення соціально-психологічної служби',
                'Старший майстер, старший контрольний майстер',
                'Старші: інспектор, інструктор, інженер (усіх найменувань), юрисконсульт',
                'Майстер, контрольний майстер',
                'Оперуповноважений',
                'Вихователь',
                'Інспектор (усіх найменувань), інструктор, психолог, юрисконсульт, інженер',
                'Заступник чергового помічника начальника установи, слідчого ізолятора'
            ],
            tables: {
                '2024-01': {
                    available: true,
                    source: 'UVP_Sizo_01.2024.pdf',
                    ...RATE_TABLE_SHARED_META,
                    rates: [
                        [46.8, 306.2], [49.5, 261.5], [49.3, 255.8], [49.6, 243.1], [50.0, 121.4],
                        [50.1, 274.4], [47.4, 258.5], [47.9, 226.9], [45.9, 195.4], [48.2, 211.8],
                        [45.8, 173.6], [46.2, 184.3], [50.3, 298.8], [47.0, 203.5], [37.1, 192.1],
                        [13.5, 203.7], [46.4, 162.6], null, [45.7, 179.7], null,
                        [47.7, 196.0], [30.0, 171.7], [45.2, 184.8], [43.2, 224.3]
                    ]
                },
                '2025-01': {
                    available: true,
                    source: 'UVP_Sizo_01.2025.pdf',
                    ...RATE_TABLE_SHARED_META,
                    rates: [
                        [46.6, 367.3], [49.4, 277.7], [49.2, 278.5], [49.5, 285.1], [45.5, 352.4],
                        [48.8, 286.2], [48.3, 233.1], [48.4, 222.5], [46.7, 182.4], [46.3, 280.8],
                        [46.1, 165.9], [46.8, 164.7], [50.2, 259.7], [48.1, 194.2], [37.3, 166.4],
                        [47.7, 194.4], [47.2, 150.1], [50.0, 0.0], [45.9, 169.8], [50.0, 147.8],
                        [48.5, 185.5], [43.3, 173.8], [45.5, 172.3], [43.6, 214.0]
                    ]
                },
                '2025-06': {
                    available: true,
                    source: 'UVP_Sizo_06.2025.pdf',
                    ...RATE_TABLE_SHARED_META,
                    rates: [
                        [31.6, 217.2], [49.4, 313.4], [49.0, 294.5], [49.8, 291.0], [50.0, 352.4],
                        [49.9, 313.9], [48.2, 293.4], [47.4, 245.4], [45.2, 209.7], [46.7, 270.1],
                        [44.8, 186.2], [45.5, 197.0], [50.4, 311.4], [47.5, 217.1], [37.3, 216.7],
                        [45.8, 220.0], [44.2, 166.9], null, [44.0, 196.0], null,
                        [46.8, 205.5], [40.0, 184.0], [43.8, 192.3], [43.9, 227.5]
                    ]
                },
                '2026-01': {
                    available: true,
                    source: 'UVP_Sizo_01.2026.pdf',
                    ...RATE_TABLE_SHARED_META,
                    rates: [
                        [46.3, 414.5], [48.9, 329.9], [48.6, 319.4], [49.6, 311.4], [50.0, 131.0],
                        [49.5, 327.8], [44.0, 200.3], [47.1, 259.4], [44.7, 217.6], [50.3, 300.0],
                        [44.2, 190.1], [45.5, 202.8], [50.9, 283.8], [46.6, 220.0], [46.4, 166.1],
                        [46.5, 217.5], [49.4, 150.1], null, [44.0, 199.5], null,
                        [46.6, 216.7], [40.0, 168.5], [43.9, 206.2], [42.9, 221.1]
                    ]
                }
            }
        },
        junior_enlisted: {
            id: 'junior_enlisted',
            label: 'Рядовий і молодший начальницький склад (УВП, СІЗО)',
            documentScope: 'За посадами осіб рядового і молодшого начальницького складу Державної кримінально-виконавчої служби України (установи виконання покарань, слідчі ізолятори)',
            positions: [
                'Заступник чергового помічника начальника установи - начальник чергової зміни',
                'Начальник чергової варти (зміни)',
                'Начальник їдальні; інспектор з обліку',
                'Старший по корпусу, боєць штурмової групи (взводу)',
                'Молодший інспектор 1 категорії, старший контролер',
                'Молодший інспектор: 2 категорії, усіх найменувань; контролер',
                'Водій-співробітник 3 класу',
                'Водій-співробітник 2 класу',
                'Водій-співробітник 1 класу',
                'Командир відділення - водій, начальник окремого поста ВПО',
                'Командир відділення, водій'
            ],
            tables: {
                '2024-01': {
                    available: true,
                    source: 'UVP_Sizo_mol_01.2024.pdf',
                    ...RATE_TABLE_SHARED_META,
                    rates: [
                        [45.6, 167.9], [44.5, 183.6], [46.5, 190.5], [46.7, 184.2], [45.7, 176.5],
                        [44.9, 167.2], [44.8, 209.0], [48.4, 181.5], [45.2, 191.1], [43.4, 186.5],
                        [45.9, 171.6]
                    ]
                },
                '2025-01': {
                    available: true,
                    source: 'UVP_Sizo_mol_01.2025.pdf',
                    ...RATE_TABLE_SHARED_META,
                    rates: [
                        [46.5, 186.5], [46.7, 171.7], [47.7, 201.9], [46.7, 186.7], [46.6, 179.9],
                        [46.2, 155.2], [46.4, 172.9], [47.6, 156.0], [47.4, 173.1], [47.8, 165.3],
                        [46.0, 158.9]
                    ]
                },
                '2025-06': {
                    available: true,
                    source: 'UVP_Sizo_mol_06.2025.pdf',
                    ...RATE_TABLE_SHARED_META,
                    rates: [
                        [45.0, 172.1], [43.9, 186.6], [47.7, 206.9], [46.2, 202.8], [45.0, 187.8],
                        [43.5, 172.1], [37.9, 219.0], [34.8, 193.9], [48.5, 216.7], [44.7, 184.2],
                        [45.1, 179.0]
                    ]
                },
                '2026-01': {
                    available: true,
                    source: 'UVP_Sizo_mol_01.2026.pdf',
                    ...RATE_TABLE_SHARED_META,
                    rates: [
                        [44.8, 176.6], [44.2, 185.6], [47.2, 221.4], [45.9, 207.1], [45.3, 188.4],
                        [43.7, 170.0], [40.0, 209.2], [45.4, 138.6], [48.2, 205.7], [44.1, 175.9],
                        [45.5, 175.8]
                    ]
                }
            }
        }
    };

    function getTableInfo(periodId) {
        return RATE_TABLES[periodId] || null;
    }

    function getPositionsForPeriod(periodId) {
        const table = getTableInfo(periodId);
        if (!table || !table.available) return [];
        return POSITIONS.map((pos, index) => ({
            index,
            title: pos.title,
            category: pos.category,
            hasRate: Boolean(table.rates[index])
        }));
    }

    function getRateEntry(periodId, positionIndex) {
        const period = PERIODS[periodId];
        const table = getTableInfo(periodId);
        const idx = Number(positionIndex);
        const pos = POSITIONS[idx];
        if (!period || !table || !table.available || !pos) {
            return null;
        }

        const pair = table.rates[idx];
        const sharedFields = {
            institutionId: JOINT_INSTITUTION.id,
            institutionName: JOINT_INSTITUTION.name,
            institutionShortName: JOINT_INSTITUTION.shortName,
            periodId,
            periodLabel: period.label,
            category: pos.category,
            positionIndex: idx,
            positionTitle: pos.title,
            source: table.source,
            page: table.page,
            specialRateBase: table.specialRateBase,
            premiumRateBase: table.premiumRateBase,
            salaryBaseNote: table.salaryBaseNote,
            coveringLetter: table.coveringLetter,
            pdfNote: table.pdfNote,
            capLimit: SPECIAL_RATE_CAP,
            capBasis: CAP_BASIS,
            capScope: CAP_SCOPE
        };

        if (!pair) {
            return {
                available: false,
                ...sharedFields,
                missingMessage: periodId === '2025-06'
                    ? MISSING_JUNE_2025_MESSAGE
                    : 'У таблиці за обраний період ставка для цієї посади відсутня'
            };
        }

        const [publishedSpecialRate, premiumRate] = pair;
        const capApplied = publishedSpecialRate > SPECIAL_RATE_CAP;
        const appliedSpecialRate = capApplied ? SPECIAL_RATE_CAP : publishedSpecialRate;

        return {
            available: true,
            ...sharedFields,
            publishedSpecialRate,
            appliedSpecialRate,
            capApplied,
            premiumRate
        };
    }

    function getUvpSizoCategories() {
        return Object.values(UVP_SIZO_CATEGORIES).map(({ id, label, documentScope }) => ({
            id,
            label,
            documentScope
        }));
    }

    function getUvpSizoPositionsForPeriod(categoryId, periodId) {
        const category = UVP_SIZO_CATEGORIES[categoryId];
        const table = category && category.tables ? category.tables[periodId] : null;
        if (!category || !table || !table.available) return [];
        return category.positions.map((title, index) => ({
            index,
            title,
            hasRate: Boolean(table.rates[index])
        }));
    }

    function getUvpSizoRateEntry(categoryId, periodId, positionIndex) {
        const category = UVP_SIZO_CATEGORIES[categoryId];
        const period = PERIODS[periodId];
        const table = category && category.tables ? category.tables[periodId] : null;
        const idx = Number(positionIndex);
        const positionTitle = category && Number.isInteger(idx) ? category.positions[idx] : undefined;
        if (!category || !period || !table || !table.available || !positionTitle) {
            return null;
        }

        const pair = table.rates[idx];
        const sharedFields = {
            agencyId: 'uvp_sizo',
            categoryId: category.id,
            categoryLabel: category.label,
            documentScope: category.documentScope,
            periodId,
            periodLabel: period.label,
            positionIndex: idx,
            positionTitle,
            source: table.source,
            page: table.page,
            specialRateBase: table.specialRateBase,
            premiumRateBase: table.premiumRateBase,
            salaryBaseNote: table.salaryBaseNote,
            coveringLetter: table.coveringLetter,
            pdfNote: table.pdfNote,
            capLimit: SPECIAL_RATE_CAP,
            capBasis: CAP_BASIS,
            capScope: UVP_SIZO_CAP_SCOPE
        };

        if (!pair) {
            return {
                available: false,
                ...sharedFields,
                missingMessage: `У таблиці за ${period.label.toLowerCase()} ставка для цієї посади відсутня`
            };
        }

        const [publishedSpecialRate, premiumRate] = pair;
        const capApplied = publishedSpecialRate > SPECIAL_RATE_CAP;
        const appliedSpecialRate = capApplied ? SPECIAL_RATE_CAP : publishedSpecialRate;

        return {
            available: true,
            ...sharedFields,
            publishedSpecialRate,
            appliedSpecialRate,
            capApplied,
            premiumRate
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

    const AGENCIES = [
        {
            id: 'mou',
            tabLabel: 'МОУ (ЗСУ)',
            fullName: 'Міністерство оборони України (Збройні Сили України)',
            status: 'ready',
            hasVerifiedFormula: true,
            capApplies: false,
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
            fullName: 'Департамент з питань виконання кримінальних покарань та міжрегіональні управління Мін’юсту (спільна таблиця)',
            status: 'ready',
            hasVerifiedFormula: true,
            capApplies: true,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — ОПС до 50%)',
                'Постанова КМУ від 13.02.2008 № 45 (Порядок № 45)',
                'Постанова КМУ від 30.08.2017 № 704 (п. 4 — оклади з 1 762 грн)',
                'MRY_01.2024.pdf, MRY_01.2025.pdf, MRY_06.2025.pdf, MRY_01.2026.pdf (стор. 1)',
                'Листи Мін’юсту від 26.05.2026 № 76733/16.3.2/32-26 та від 05.06.2026 № 83264/16.3.2/11-26'
            ],
            methodologyNote: 'Спільна таблиця середніх ставок Департаменту та МРУ за 01.2024, 01.2025, 06.2025, 01.2026. За 06.2025 для начальника ставка у таблиці відсутня (доступне ручне введення).'
        },
        {
            id: 'uvp_sizo',
            tabLabel: 'УВП та СІЗО',
            fullName: 'Установи виконання покарань та слідчі ізолятори ДКВС',
            status: 'ready',
            hasVerifiedFormula: true,
            capApplies: true,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%)',
                'Постанова КМУ від 13.02.2008 № 45 (Порядок № 45); Постанова КМУ від 30.08.2017 № 704 (п. 4 — оклади з 1 762 грн)',
                'UVP_Sizo_01.2024.pdf, UVP_Sizo_01.2025.pdf, UVP_Sizo_06.2025.pdf, UVP_Sizo_01.2026.pdf (стор. 1 — середній і старший начальницький склад УВП, ДП, СІЗО)',
                'UVP_Sizo_mol_01.2024.pdf, UVP_Sizo_mol_01.2025.pdf, UVP_Sizo_mol_06.2025.pdf, UVP_Sizo_mol_01.2026.pdf (стор. 1 — рядовий і молодший начальницький склад УВП, СІЗО)',
                'Листи Мін’юсту від 26.05.2026 № 76733/16.3.2/32-26 (додаток на 16 арк.) та від 05.06.2026 № 83264/16.3.2/11-26'
            ],
            methodologyNote: 'Автоматичні таблиці за 01.2024, 01.2025, 06.2025 та 01.2026 для двох категорій складу (134 звірені записи). Для посад без рядка у таблиці (майстри у 01.2024, 06.2025, 01.2026) та за 2018–2023 рр. доступне ручне введення.'
        },
        {
            id: 'academy',
            tabLabel: 'Пенітенціарна академія України',
            fullName: 'Пенітенціарна академія України',
            status: 'manual_only',
            hasVerifiedFormula: true,
            capApplies: true,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5; Порядок № 45; Постанова КМУ № 704',
                'Лист Мін’юсту від 01.06.2026 № 79806/16.3.2/11-26',
                'Довідники Academy (01.2024–01.2026), Academy_mol (01.2024–01.2026), Академія_2018.pdf, Akademia_2019.pdf (таблиці до калькулятора не завантажені)'
            ],
            methodologyNote: 'Формула Порядку № 925/5 та бази нарахування перевірені. Автоматичні середні ставки не завантажені — доступний розрахунок за введеними ставками.'
        },
        {
            id: 'gd',
            tabLabel: 'ДУ «Генеральна дирекція ДКВС»',
            fullName: 'Державна установа «Генеральна дирекція Державної кримінально-виконавчої служби України»',
            status: 'manual_only',
            hasVerifiedFormula: true,
            capApplies: true,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%); Порядок № 45; Постанова КМУ № 704',
                'Лист Мін’юсту від 08.06.2026 № 83737/16.3.2/24-26 (стор. 1–2)',
                'Довідники GD (01.2024–01.2026), Генер.дирекція_2018.pdf, лист № 27288 від 07.03.2023 (таблиці до калькулятора не завантажені)'
            ],
            methodologyNote: 'Формула Порядку № 925/5 і межа 50% ОПС підтверджені листом від 08.06.2026 № 83737/16.3.2/24-26. Автоматичні табличні ставки не завантажені — доступний розрахунок за введеними ставками.'
        },
        {
            id: 'vf',
            tabLabel: 'Воєнізовані формування ДКВС',
            fullName: 'Воєнізовані формування Державної кримінально-виконавчої служби України',
            status: 'manual_only',
            hasVerifiedFormula: true,
            capApplies: true,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5; Порядок № 45; Постанова КМУ № 704',
                'Довідники VF (01.2024–01.2026), VF_2019.pdf, Воєнізовані формування_2018.pdf (таблиці до калькулятора не завантажені)'
            ],
            methodologyNote: 'Формула Порядку № 925/5 та бази нарахування перевірені. Автоматичні середні ставки не завантажені — доступний розрахунок за введеними ставками.'
        },
        {
            id: 'probation',
            tabLabel: 'ДУ «Центр пробації»',
            fullName: 'Державна установа «Центр пробації»',
            status: 'manual_only',
            hasVerifiedFormula: true,
            capApplies: true,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%); Порядок № 45; Постанова КМУ № 704',
                'Лист Мін’юсту від 08.06.2026 № 83723/16.3.2/11-26 (стор. 1–2)',
                'Довідники Пробація_2018.pdf, Probatia_2019.pdf, лист № 27055 від 06.03.2023 (таблиці до калькулятора не завантажені)'
            ],
            methodologyNote: 'Формула Порядку № 925/5 і межа 50% ОПС підтверджені листом від 08.06.2026 № 83723/16.3.2/11-26. Автоматичні табличні ставки не завантажені — доступний розрахунок за введеними ставками.'
        },
        {
            id: 'training',
            tabLabel: 'Навчальні заклади та центри підвищення кваліфікації',
            fullName: 'Навчальні заклади ДКВС та центри підвищення кваліфікації',
            status: 'manual_only',
            hasVerifiedFormula: true,
            capApplies: true,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5; Порядок № 45; Постанова КМУ № 704',
                'Лист Мін’юсту від 01.06.2026 № 79806/16.3.2/11-26',
                'NavchalniZaklady (RiMNC).pdf, Центри_підв.кваліф._2018.pdf, Centr_2019.pdf, лист на навч. заклади (таблиці до калькулятора не завантажені)'
            ],
            methodologyNote: 'Формула Порядку № 925/5 та бази нарахування перевірені. Автоматичні середні ставки не завантажені — доступний розрахунок за введеними ставками.'
        }
    ];

    function checkRatesAvailability(agencyId, periodId, positionIndex, categoryId = 'senior_middle') {
        if (agencyId === 'dkvs') {
            if (positionIndex === undefined || positionIndex === null || positionIndex === '') {
                return {
                    available: false,
                    missingComponents: [],
                    message: 'Оберіть посаду зі списку.'
                };
            }
            const entry = getRateEntry(periodId, Number(positionIndex));
            if (!entry) {
                return {
                    available: false,
                    missingComponents: ['special', 'premium'],
                    message: 'Для цієї посади за обраний період немає даних про середній розмір премії та надбавки. Введіть відомі ставки вручну.'
                };
            }
            if (!entry.available) {
                const prefix = periodId === '2025-06'
                    ? `${MISSING_JUNE_2025_MESSAGE}. `
                    : '';
                return {
                    available: false,
                    missingComponents: ['special', 'premium'],
                    message: `${prefix}Для цієї посади за обраний період немає даних про середній розмір премії та надбавки. Введіть відомі ставки вручну.`
                };
            }
            return {
                available: true,
                missingComponents: [],
                entry
            };
        }

        if (agencyId === 'uvp_sizo') {
            if (positionIndex === undefined || positionIndex === null || positionIndex === '') {
                return {
                    available: false,
                    missingComponents: [],
                    message: 'Оберіть посаду зі списку.'
                };
            }
            const entry = getUvpSizoRateEntry(categoryId, periodId, Number(positionIndex));
            if (!entry) {
                return {
                    available: false,
                    missingComponents: ['special', 'premium'],
                    message: 'Для цієї посади за обраний період немає даних про середній розмір премії та надбавки. Введіть відомі ставки вручну.'
                };
            }
            if (!entry.available) {
                return {
                    available: false,
                    missingComponents: ['special', 'premium'],
                    message: `${entry.missingMessage}. Для цієї посади за обраний період немає даних про середній розмір премії та надбавки. Введіть відомі ставки вручну.`,
                    entry
                };
            }
            return {
                available: true,
                missingComponents: [],
                entry
            };
        }

        const agency = AGENCIES.find(item => item.id === agencyId);
        if (!agency) {
            return {
                available: false,
                missingComponents: ['special', 'premium'],
                message: 'Для цього органу немає даних про середній розмір премії та надбавки. Введіть відомі ставки вручну.'
            };
        }

        return {
            available: false,
            missingComponents: ['special', 'premium'],
            message: 'Для цього органу за обраний період немає даних про середній розмір премії та надбавки. Введіть відомі ставки вручну.'
        };
    }

    return {
        SPECIAL_RATE_CAP,
        CAP_BASIS,
        CAP_SCOPE,
        UVP_SIZO_CAP_SCOPE,
        MISSING_JUNE_2025_MESSAGE,
        VERIFIED_PDF_NOTE,
        JOINT_INSTITUTION,
        AGENCIES,
        PERIODS,
        POSITIONS,
        RATE_TABLES,
        UVP_SIZO_CATEGORIES,
        getTableInfo,
        getPositionsForPeriod,
        getRateEntry,
        getUvpSizoCategories,
        getUvpSizoPositionsForPeriod,
        getUvpSizoRateEntry,
        checkRatesAvailability,
        calculateAllowance
    };
}));
