(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.DkvsCalculator = factory();
    }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const SPECIAL_RATE_CAP = 50;
    const CAP_BASIS = 'Глава 5 розділу II Порядку № 925/5, Порядок № 45, лист Мін’юсту від 05.06.2026 № 83264';

    const INSTITUTIONS = {
        mru: {
            id: 'mru',
            name: 'Міжрегіональні управління з питань виконання кримінальних покарань Мін’юсту (МРУ)',
            shortName: 'МРУ Мін’юсту'
        },
        department: {
            id: 'department',
            name: 'Департамент з питань виконання кримінальних покарань (Департамент)',
            shortName: 'Департамент ДКВС'
        }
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

    // Таблиці середніх ставок Мін’юсту ведуться окремо від правил/телеграм МОУ.
    // Для Департаменту ставки за аналогією не підставляються до отримання підтверджених PDF-таблиць.
    const RATE_TABLES = {
        mru: {
            '2024-01': {
                available: true,
                source: 'MRY_01.2024.pdf',
                rates: [
                    [50, 517.5], [50, 385.2], [50, 352], [47.6, 236.1], [50, 328.7],
                    [46, 147.1], [45.5, 130.1], [48.9, 217.7], [49, 326.6], [46.3, 189.9],
                    [50, 120], [47.7, 190.9], [44.6, 162.9], [42.8, 154.4], [50, 250]
                ]
            },
            '2025-01': {
                available: true,
                source: 'MRY_01.2025.pdf',
                rates: [
                    [50, 498.9], [50, 523.5], [50, 467], [50, 371.3], [50, 304.7],
                    [50, 253.1], [50, 217.5], [50, 275.1], [56.9, 263.2], [50, 211.3],
                    [50, 240], [50, 230], [50.1, 219], [49.4, 245.1], [50, 300]
                ]
            },
            '2025-06': {
                available: true,
                source: 'MRY_06.2025.pdf',
                rates: [
                    null, [50, 540.9], [50, 540.3], [50, 348.8], [50, 290.5],
                    [50, 260.8], [50, 224.1], [50, 336.2], [50, 330.5], [50.1, 266.2],
                    [50, 240], [50, 310.8], [50.1, 248.8], [48.8, 227.2], [50, 350]
                ]
            },
            '2026-01': {
                available: true,
                source: 'MRY_01.2026.pdf',
                rates: [
                    [50, 575.1], [50, 385.1], [47.1, 340.1], [50, 366.2], [50, 315.3],
                    [50, 266.5], [50, 279.7], [50, 312.9], [50, 307.1], [50, 272.1],
                    [50, 255], [50, 304.7], [50.1, 282.4], [50, 247.3], [50, 320]
                ]
            }
        },
        department: {
            '2024-01': {
                available: false,
                source: 'Відсутній PDF-довідник Департаменту за 01.2024 (доступ до теки Google Drive обмежений)',
                missingDocument: 'Таблиця середніх ставок Департаменту з питань виконання кримінальних покарань за січень 2024 року',
                rates: []
            },
            '2025-01': {
                available: false,
                source: 'Відсутній PDF-довідник Департаменту за 01.2025 (доступ до теки Google Drive обмежений)',
                missingDocument: 'Таблиця середніх ставок Департаменту з питань виконання кримінальних покарань за січень 2025 року',
                rates: []
            },
            '2025-06': {
                available: false,
                source: 'Відсутній PDF-довідник Департаменту за 06.2025 (доступ до теки Google Drive обмежений)',
                missingDocument: 'Таблиця середніх ставок Департаменту з питань виконання кримінальних покарань за червень 2025 року',
                rates: []
            },
            '2026-01': {
                available: false,
                source: 'Відсутній PDF-довідник Департаменту за 01.2026 (доступ до теки Google Drive обмежений)',
                missingDocument: 'Таблиця середніх ставок Департаменту з питань виконання кримінальних покарань за січень 2026 року',
                rates: []
            }
        }
    };

    function getTableInfo(institutionId, periodId) {
        const instTables = RATE_TABLES[institutionId];
        if (!instTables) return null;
        return instTables[periodId] || null;
    }

    function getAvailablePositions(institutionId, periodId) {
        const table = getTableInfo(institutionId, periodId);
        if (!table || !table.available) return [];
        const list = [];
        table.rates.forEach((pair, index) => {
            if (pair && POSITIONS[index]) {
                list.push({
                    index,
                    title: POSITIONS[index].title,
                    category: POSITIONS[index].category
                });
            }
        });
        return list;
    }

    function getRateEntry(institutionId, periodId, positionIndex) {
        const institution = INSTITUTIONS[institutionId];
        const period = PERIODS[periodId];
        const table = getTableInfo(institutionId, periodId);
        const pos = POSITIONS[Number(positionIndex)];
        if (!institution || !period || !table || !table.available || !pos) {
            return null;
        }
        const pair = table.rates[Number(positionIndex)];
        if (!pair) return null;

        const [publishedSpecialRate, premiumRate] = pair;
        const capApplied = publishedSpecialRate > SPECIAL_RATE_CAP;
        const appliedSpecialRate = capApplied ? SPECIAL_RATE_CAP : publishedSpecialRate;

        return {
            institutionId,
            institutionName: institution.name,
            institutionShortName: institution.shortName,
            periodId,
            periodLabel: period.label,
            category: pos.category,
            positionIndex: Number(positionIndex),
            positionTitle: pos.title,
            source: table.source,
            publishedSpecialRate,
            appliedSpecialRate,
            capApplied,
            capLimit: SPECIAL_RATE_CAP,
            capBasis: CAP_BASIS,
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

    return {
        SPECIAL_RATE_CAP,
        CAP_BASIS,
        INSTITUTIONS,
        PERIODS,
        POSITIONS,
        RATE_TABLES,
        getTableInfo,
        getAvailablePositions,
        getRateEntry,
        calculateAllowance
    };
}));
