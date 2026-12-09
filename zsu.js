(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.ZsuCalculator = factory();
    }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const KMU_704_START_DATE = '2018-03-01';
    const SHAAS_2020_DATE = '2020-01-29';
    const KMU_168_START_DATE = '2022-02-24';
    const MOU_2683_START_DATE = '2023-02-01';
    const KMU_481_START_DATE = '2023-05-20';
    const KMU_168_70K_START_DATE = '2024-04-01';
    const MAX_SUPPORTED_DATE = '2026-12-31';

    // Прожитковий мінімум для працездатних осіб на 1 січня відповідного року (закони про Держбюджет).
    const PMPO_BY_YEAR = {
        2018: 1762,
        2019: 1921,
        2020: 2102,
        2021: 2270,
        2022: 2481,
        2023: 2684,
        2024: 3028,
        2025: 3028,
        2026: 3328
    };

    // Додаток 1 до постанови КМУ № 704: тарифні коефіцієнти посадових окладів (1–60 розряди).
    const TARIFF_COEFFICIENTS = {
        1: 1.4, 2: 1.45, 3: 1.5, 4: 1.55, 5: 1.6, 6: 1.65, 7: 1.7, 8: 1.75, 9: 1.8, 10: 1.85,
        11: 1.9, 12: 1.95, 13: 2.0, 14: 2.08, 15: 2.16, 16: 2.24, 17: 2.32, 18: 2.4, 19: 2.48, 20: 2.56,
        21: 2.64, 22: 2.72, 23: 2.8, 24: 2.88, 25: 2.96, 26: 3.04, 27: 3.12, 28: 3.2, 29: 3.28, 30: 3.36,
        31: 3.44, 32: 3.52, 33: 3.6, 34: 3.68, 35: 3.76, 36: 3.84, 37: 3.92, 38: 4.0, 39: 4.08, 40: 4.16,
        41: 4.24, 42: 4.32, 43: 4.4, 44: 4.48, 45: 4.56, 46: 4.64, 47: 4.72, 48: 4.8, 49: 4.88, 50: 4.96,
        51: 5.04, 52: 5.12, 53: 5.2, 54: 5.28, 55: 5.36, 56: 5.44, 57: 5.52, 58: 5.6, 59: 5.68, 60: 5.76
    };

    // Додаток 14 до постанови КМУ № 704 (зі змінами ПКМУ № 1038): тарифні коефіцієнти за військовим званням.
    const RANK_OPTIONS = [
        { code: 'recruit', label: 'Рекрут', coef: 0.25 },
        { code: 'soldier', label: 'Солдат', coef: 0.30 },
        { code: 'senior_soldier', label: 'Старший солдат', coef: 0.34 },
        { code: 'junior_sergeant', label: 'Молодший сержант', coef: 0.38 },
        { code: 'sergeant', label: 'Сержант', coef: 0.42 },
        { code: 'senior_sergeant', label: 'Старший сержант', coef: 0.46 },
        { code: 'chief_sergeant', label: 'Головний сержант', coef: 0.50 },
        { code: 'staff_sergeant', label: 'Штаб-сержант', coef: 0.54 },
        { code: 'master_sergeant', label: 'Майстер-сержант', coef: 0.58 },
        { code: 'senior_master_sergeant', label: 'Старший майстер-сержант', coef: 0.59 },
        { code: 'chief_master_sergeant', label: 'Головний майстер-сержант', coef: 0.60 },
        { code: 'junior_lieutenant', label: 'Молодший лейтенант', coef: 0.62 },
        { code: 'lieutenant', label: 'Лейтенант', coef: 0.64 },
        { code: 'senior_lieutenant', label: 'Старший лейтенант', coef: 0.68 },
        { code: 'captain', label: 'Капітан', coef: 0.72 },
        { code: 'major', label: 'Майор', coef: 0.76 },
        { code: 'lieutenant_colonel', label: 'Підполковник', coef: 0.80 },
        { code: 'colonel', label: 'Полковник', coef: 0.84 },
        { code: 'brigadier_general', label: 'Бригадний генерал', coef: 0.88 },
        { code: 'major_general', label: 'Генерал-майор', coef: 0.92 },
        { code: 'lieutenant_general', label: 'Генерал-лейтенант', coef: 0.96 },
        { code: 'general', label: 'Генерал', coef: 1.00 }
    ];

    // Правила щомісячної премії МОУ ведуться окремо від таблиць Мін’юсту (ДКВС).
    // Звірено за оригіналами телеграм МОУ № 248/9240 (2019), № 248/291 (2020), № 248/612 (2021), № 248/269 (2022)
    // та окремим дорученням МОУ від 01.02.2023 № 2683/з (Додатки 1 та 2).
    const CONTRACT_SERVICE_CATEGORY_LABEL = 'Військовослужбовці ЗСУ за контрактом / призовом під час мобілізації (загальні частини, крім ССО, ДШВ, МП, плавскладу та окремих в/ч п. II)';
    const PREMIUM_CALCULATION_BASE_LABEL = 'Посадовий оклад (ПО)';

    const TELEGRAMS_2019_2022_BY_YEAR = {
        2019: {
            period: '01.01.2019 — 31.12.2019',
            source: 'Телеграма МОУ від 28.12.2018 № 248/9240 (п. 1, Додаток 1, п. I, стор. 1–3)'
        },
        2020: {
            period: '01.01.2020 — 31.12.2020',
            source: 'Телеграма МОУ від 14.01.2020 № 248/291 (п. 1, Додаток 1, п. I, стор. 1–3)'
        },
        2021: {
            period: '01.01.2021 — 31.12.2021',
            source: 'Телеграма МОУ від 27.01.2021 № 248/612 (п. 1, Додаток 1, п. I, стор. 1–3)'
        },
        2022: {
            period: '01.01.2022 — 31.12.2022',
            source: 'Телеграма МОУ від 14.01.2022 № 248/269 (п. 1, Додаток 1, п. I, стор. 1–3)'
        }
    };

    const MOU_PREMIUM_RULES = {
        scale2019_2022: {
            category: CONTRACT_SERVICE_CATEGORY_LABEL,
            calculationBase: PREMIUM_CALCULATION_BASE_LABEL,
            unverified2018Source: 'Телеграма МОУ за 2018 рік у джерелах відсутня (сценарно застосовано шкалу п. I Додатка 1 телеграми від 28.12.2018 № 248/9240)',
            byTariff: {
                1: { less1year: 210, more1year: 161 },
                2: { less1year: 199, more1year: 150 },
                3: { less1year: 187, more1year: 138 },
                4: { less1year: 176, more1year: 130 },
                5: { less1year: 166, more1year: 123 },
                6: { less1year: 156, more1year: 116 },
                7: { less1year: 147, more1year: 110 },
                8: { less1year: 139, more1year: 105 },
                9: { less1year: 131, more1year: 100 },
                10: { less1year: 123, more1year: 95 },
                11: { less1year: 116, more1year: 91 },
                12: { less1year: 109, more1year: 87 },
                13: { less1year: 103, more1year: 84 },
                14: { less1year: 93, more1year: 77 },
                15: { less1year: 83, more1year: 70 },
                16: { less1year: 75, more1year: 65 },
                17: { less1year: 67, more1year: 60 },
                18: { less1year: 60, more1year: 57 },
                19: { less1year: 53, more1year: 53 },
                20: { less1year: 47, more1year: 47 },
                21: { less1year: 41, more1year: 41 },
                22: { less1year: 40, more1year: 40 }
            },
            default23_60: { less1year: 35, more1year: 35 }
        },
        january2023: {
            period: '01.01.2023 — 31.01.2023',
            category: CONTRACT_SERVICE_CATEGORY_LABEL,
            calculationBase: PREMIUM_CALCULATION_BASE_LABEL,
            source: 'Окреме доручення МОУ від 01.02.2023 № 2683/з, п. 1.2, Додаток 1 (п. I, стор. 10)',
            recruitTariff1Less1Year: 348.5,
            split1_11: {
                1: { less1year: 343, more1year: 294 },
                2: { less1year: 330, more1year: 282 },
                3: { less1year: 317, more1year: 270 },
                4: { less1year: 306, more1year: 260 },
                5: { less1year: 297, more1year: 251 },
                6: { less1year: 289, more1year: 243 },
                7: { less1year: 281, more1year: 235 },
                8: { less1year: 275, more1year: 229 },
                9: { less1year: 267, more1year: 221 },
                10: { less1year: 260, more1year: 216 },
                11: { less1year: 257, more1year: 214 }
            },
            flat12_20: {
                12: 208, 13: 204, 14: 195, 15: 184, 16: 176,
                17: 168, 18: 163, 19: 160, 20: 153
            },
            default21_60: 140
        },
        from2023_02: {
            period: '01.02.2023 — 31.12.2023',
            category: CONTRACT_SERVICE_CATEGORY_LABEL,
            calculationBase: PREMIUM_CALCULATION_BASE_LABEL,
            confirmedSource: 'Окреме доручення МОУ від 01.02.2023 № 2683/з, п. 1.2, Додаток 2 (п. I, стор. 12)',
            unverified2024PlusSource: 'Відсоток із Додатка 2 (п. I, стор. 12) доручення МОУ від 01.02.2023 № 2683/з (діє на 2023 р.); документ МОУ про дію у 2024–2026 рр. відсутній',
            split1_5: {
                1: { less1year: 633, more1year: 590 },
                2: { less1year: 603, more1year: 567 },
                3: { less1year: 578, more1year: 544 },
                4: { less1year: 556, more1year: 535 },
                5: { less1year: 534, more1year: 523 }
            },
            flat6_20: {
                6: 513, 7: 505, 8: 492, 9: 489, 10: 486,
                11: 483, 12: 480, 13: 467, 14: 455, 15: 443,
                16: 429, 17: 420, 18: 412, 19: 405, 20: 395
            },
            default21_60: 390
        }
    };

    const MONTH_NAMES_UK = [
        'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
        'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
    ];

    function roundCents(value) {
        return Math.round((value + Number.EPSILON) * 100) / 100;
    }

    // Пункт 4 постанови КМУ № 704: округлення окладів до 10 грн (до 4,99 грн — відкидається, від 5 грн — до 10 грн).
    function roundTo10(baseAmount, coefficient) {
        const coefScaled = Math.round(Number(coefficient) * 100);
        const exactCents = Math.round(Number(baseAmount) * coefScaled); // amount * 100
        const remainderCents = exactCents % 1000;
        const baseTenCents = exactCents - remainderCents;
        return (remainderCents >= 500 ? baseTenCents + 1000 : baseTenCents) / 100;
    }

    function daysInMonth(year, month) {
        return new Date(Date.UTC(year, month, 0)).getUTCDate();
    }

    function pad2(n) {
        return String(n).padStart(2, '0');
    }

    function formatIsoDate(year, month, day) {
        return `${year}-${pad2(month)}-${pad2(day)}`;
    }

    function formatDisplayDate(isoDate) {
        const parsed = parseIsoDate(isoDate);
        if (!parsed) return isoDate;
        return `${pad2(parsed.day)}.${pad2(parsed.month)}.${parsed.year}`;
    }

    function parseIsoDate(dateStr) {
        if (typeof dateStr !== 'string') return null;
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
        if (!match) return null;
        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);
        if (month < 1 || month > 12) return null;
        const dim = daysInMonth(year, month);
        if (day < 1 || day > dim) return null;
        return {
            year,
            month,
            day,
            iso: formatIsoDate(year, month, day),
            utcMs: Date.UTC(year, month - 1, day)
        };
    }

    function validateSingleDate(dateStr) {
        const parsed = parseIsoDate(dateStr);
        if (!parsed) {
            return { valid: false, error: 'Вкажіть коректну календарну дату у форматі РРРР-ММ-ДД.' };
        }
        if (parsed.iso < KMU_704_START_DATE || parsed.iso > MAX_SUPPORTED_DATE) {
            return {
                valid: false,
                error: `Дата має бути в межах дії ПКМУ № 704 у калькуляторі: з ${formatDisplayDate(KMU_704_START_DATE)} по ${formatDisplayDate(MAX_SUPPORTED_DATE)}.`
            };
        }
        return { valid: true, parsed };
    }

    function validateDateRange(startStr, endStr) {
        const startCheck = validateSingleDate(startStr);
        if (!startCheck.valid) {
            return { valid: false, error: `Дата початку: ${startCheck.error}` };
        }
        const endCheck = validateSingleDate(endStr);
        if (!endCheck.valid) {
            return { valid: false, error: `Дата завершення: ${endCheck.error}` };
        }
        if (startCheck.parsed.utcMs > endCheck.parsed.utcMs) {
            return { valid: false, error: 'Дата початку не може бути пізнішою за дату завершення періоду.' };
        }
        return { valid: true, start: startCheck.parsed, end: endCheck.parsed };
    }

    function getExperiencePercentage(years) {
        const y = Number(years) || 0;
        if (y >= 25) return 0.50;
        if (y >= 20) return 0.45;
        if (y >= 15) return 0.40;
        if (y >= 10) return 0.35;
        if (y >= 5) return 0.30;
        if (y >= 1) return 0.25;
        return 0;
    }

    function resolveBaseRule(isoDate, ruleMode = 'date_rules') {
        const parsed = parseIsoDate(isoDate);
        if (!parsed) {
            throw new Error(`Некоректна дата: ${isoDate}`);
        }
        const year = parsed.year;
        const pmpo = PMPO_BY_YEAR[year];
        if (!pmpo) {
            throw new Error(`Відсутній ПМПО для ${year} року`);
        }

        if (ruleMode === 'pmpo_comparison') {
            const isAfter481 = isoDate >= KMU_481_START_DATE;
            return {
                base: pmpo,
                ruleCode: 'pmpo_comparison',
                ruleLabel: isAfter481
                    ? `Сценарій порівняння за ПМПО (${year}: ${pmpo} грн); чинна норма ПКМУ № 481 з 20.05.2023 — 1 762 грн`
                    : `ПМПО на 01.01.${year} (${pmpo} грн)`,
                isStatutory481CapActive: false,
                isComparisonScenario: isAfter481
            };
        }

        if (ruleMode === 'fixed_1762') {
            return {
                base: 1762,
                ruleCode: 'fixed_1762',
                ruleLabel: 'Фіксована база 1 762 грн (ПМПО на 01.01.2018 / ПКМУ № 481)',
                isStatutory481CapActive: true,
                isComparisonScenario: false
            };
        }

        // Основний режим 'date_rules': вибір за датою згідно з редакціями ПКМУ № 704 та № 481.
        if (isoDate < SHAAS_2020_DATE) {
            return {
                base: 1762,
                ruleCode: 'kmu_704_redaction_103',
                ruleLabel: 'ПКМУ № 704 (ред. № 103 до 28.01.2020): база 1 762 грн',
                isStatutory481CapActive: false,
                isComparisonScenario: false
            };
        }
        if (isoDate < KMU_481_START_DATE) {
            return {
                base: pmpo,
                ruleCode: 'kmu_704_pmpo',
                ruleLabel: `ПКМУ № 704 до № 481 (29.01.2020–19.05.2023): ПМПО ${year} = ${pmpo} грн`,
                isStatutory481CapActive: false,
                isComparisonScenario: false
            };
        }
        return {
            base: 1762,
            ruleCode: 'kmu_481_1762',
            ruleLabel: 'ПКМУ № 704 у ред. ПКМУ № 481 (з 20.05.2023): база 1 762 грн',
            isStatutory481CapActive: true,
            isComparisonScenario: false
        };
    }

    function resolvePremiumRule(isoDate, tariffCategory, experience, customPremiumPercent = null, rankCoef = 0.64, options = {}) {
        const tariff = Number(tariffCategory);
        const exp = Number(experience) || 0;
        const allowScenarioFallback = Boolean(options && options.allowScenarioFallback);
        const seniorityLabel = exp < 1 ? 'вислуга до 1 року' : 'вислуга понад 1 рік';

        if (customPremiumPercent !== null && customPremiumPercent !== '' && Number.isFinite(Number(customPremiumPercent))) {
            const pct = Math.max(0, Number(customPremiumPercent));
            return {
                available: true,
                missingComponents: [],
                percent: pct,
                coef: pct / 100,
                source: 'Ручне введення користувача (відсоток із довідки / телеграми)',
                period: `За введеною датою (${formatDisplayDate(isoDate)})`,
                category: CONTRACT_SERVICE_CATEGORY_LABEL,
                tariffRange: `${tariff} тарифний розряд`,
                calculationBase: PREMIUM_CALCULATION_BASE_LABEL,
                verificationStatus: 'manual',
                isScenario: true,
                isManual: true,
                note: 'Розрахунок за введеною ставкою премії.'
            };
        }

        const parsed = parseIsoDate(isoDate);
        const year = parsed ? parsed.year : Number(String(isoDate).slice(0, 4));

        if (isoDate < '2023-01-01') {
            const rule = MOU_PREMIUM_RULES.scale2019_2022;
            const pair = rule.byTariff[tariff] || rule.default23_60;
            const percent = exp < 1 ? pair.less1year : pair.more1year;
            const telegram = TELEGRAMS_2019_2022_BY_YEAR[year];
            const tariffRange = tariff <= 22 ? `${tariff} розряд (сітка 1–22)` : '23–60 тарифні розряди';

            if (telegram) {
                return {
                    available: true,
                    missingComponents: [],
                    percent,
                    coef: percent / 100,
                    source: telegram.source,
                    period: telegram.period,
                    category: rule.category,
                    tariffRange,
                    calculationBase: rule.calculationBase,
                    verificationStatus: 'confirmed',
                    isScenario: false,
                    isManual: false,
                    note: `Підтверджено за п. I Додатка 1 телеграми МОУ на ${year} рік (${seniorityLabel}).`
                };
            }

            if (!allowScenarioFallback) {
                return {
                    available: false,
                    missingComponents: ['premium'],
                    percent: null,
                    coef: null,
                    scenarioCandidatePercent: percent,
                    scenarioCandidatePeriod: 'січень–грудень 2019',
                    source: rule.unverified2018Source,
                    period: '01.03.2018 — 31.12.2018',
                    category: rule.category,
                    tariffRange,
                    calculationBase: rule.calculationBase,
                    verificationStatus: 'missing',
                    isScenario: false,
                    isManual: false,
                    missingMessage: 'Для цієї посади за 2018 рік немає даних про середній розмір премії (відсутня телеграма МОУ за 2018 рік). Введіть відому ставку вручну або увімкніть сценарний розрахунок.',
                    note: `Телеграма МОУ за 2018 рік відсутня (${seniorityLabel}).`
                };
            }

            return {
                available: true,
                missingComponents: [],
                percent,
                coef: percent / 100,
                scenarioCandidatePercent: percent,
                scenarioCandidatePeriod: 'січень–грудень 2019',
                source: rule.unverified2018Source,
                period: '01.03.2018 — 31.12.2018',
                category: rule.category,
                tariffRange,
                calculationBase: rule.calculationBase,
                verificationStatus: 'unverified',
                isScenario: true,
                isManual: false,
                note: `Сценарно застосовано ставку 2019 року (${seniorityLabel}) — телеграма МОУ за 2018 рік відсутня.`
            };
        }

        if (isoDate < MOU_2683_START_DATE) {
            const ruleJan = MOU_PREMIUM_RULES.january2023;
            let percent;
            let tariffRange;
            if (tariff === 1 && Number(rankCoef) === 0.25 && exp < 1) {
                percent = ruleJan.recruitTariff1Less1Year;
                tariffRange = '1 розряд (рекрут, до 1 року)';
            } else if (ruleJan.split1_11[tariff]) {
                const pair = ruleJan.split1_11[tariff];
                percent = exp < 1 ? pair.less1year : pair.more1year;
                tariffRange = '1–11 тарифні розряди (з поділом за вислугою)';
            } else if (ruleJan.flat12_20[tariff] !== undefined) {
                percent = ruleJan.flat12_20[tariff];
                tariffRange = '12–20 тарифні розряди (єдина колонка)';
            } else {
                percent = ruleJan.default21_60;
                tariffRange = '21–60 тарифні розряди (єдина колонка)';
            }

            return {
                available: true,
                missingComponents: [],
                percent,
                coef: percent / 100,
                source: ruleJan.source,
                period: ruleJan.period,
                category: ruleJan.category,
                tariffRange,
                calculationBase: ruleJan.calculationBase,
                verificationStatus: 'confirmed',
                isScenario: false,
                isManual: false,
                note: `Підтверджено за Додатком 1 (п. I, стор. 10) до доручення МОУ № 2683/з на січень 2023 року (${tariff <= 11 ? seniorityLabel : 'незалежно від вислуги'}).`
            };
        }

        const rule2023 = MOU_PREMIUM_RULES.from2023_02;
        let percent;
        let tariffRange;
        let splitDesc;
        if (rule2023.split1_5[tariff]) {
            const pair = rule2023.split1_5[tariff];
            percent = exp < 1 ? pair.less1year : pair.more1year;
            tariffRange = '1–5 тарифні розряди (з поділом за вислугою)';
            splitDesc = seniorityLabel;
        } else if (rule2023.flat6_20[tariff] !== undefined) {
            percent = rule2023.flat6_20[tariff];
            tariffRange = '6–20 тарифні розряди (єдина колонка)';
            splitDesc = 'єдина колонка незалежно від вислуги';
        } else {
            percent = rule2023.default21_60;
            tariffRange = '21–60 тарифні розряди (єдина колонка)';
            splitDesc = 'єдина колонка незалежно від вислуги';
        }

        if (year === 2023) {
            return {
                available: true,
                missingComponents: [],
                percent,
                coef: percent / 100,
                source: rule2023.confirmedSource,
                period: rule2023.period,
                category: rule2023.category,
                tariffRange,
                calculationBase: rule2023.calculationBase,
                verificationStatus: 'confirmed',
                isScenario: false,
                isManual: false,
                note: `Підтверджено за Додатком 2 (п. I, стор. 12) до доручення МОУ № 2683/з для ${tariff} розряду (${splitDesc}).`
            };
        }

        if (!allowScenarioFallback) {
            return {
                available: false,
                missingComponents: ['premium'],
                percent: null,
                coef: null,
                scenarioCandidatePercent: percent,
                scenarioCandidatePeriod: 'лютий–грудень 2023',
                source: rule2023.unverified2024PlusSource,
                period: `${year} рік (чинний документ МОУ за ${year} р. відсутній; у № 2683/з — ${rule2023.period})`,
                category: rule2023.category,
                tariffRange,
                calculationBase: rule2023.calculationBase,
                verificationStatus: 'missing',
                isScenario: false,
                isManual: false,
                missingMessage: `Для ${year} року немає даних про підтверджений розмір щомісячної премії (відсутній документ МОУ на ${year} рік). Введіть відому ставку вручну або увімкніть сценарний розрахунок.`,
                note: `Для ${year} року документ МОУ відсутній; доступна сценарна ставка ${percent}% із періоду 01.02–31.12.2023 (${splitDesc}).`
            };
        }

        return {
            available: true,
            missingComponents: [],
            percent,
            coef: percent / 100,
            scenarioCandidatePercent: percent,
            scenarioCandidatePeriod: 'лютий–грудень 2023',
            source: rule2023.unverified2024PlusSource,
            period: `${year} рік (чинний документ МОУ за ${year} р. відсутній; у № 2683/з — ${rule2023.period})`,
            category: rule2023.category,
            tariffRange,
            calculationBase: rule2023.calculationBase,
            verificationStatus: 'unverified',
            isScenario: true,
            isManual: false,
            note: `Сценарно застосовано відсоток з Додатка 2 (п. I, стор. 12) доручення МОУ № 2683/з (${splitDesc}); дія на ${year} рік документом не підтверджена.`
        };
    }

    function resolveQualificationPercent(qualificationGrade, specialConditionCoef) {
        const isFlightCrew = Number(specialConditionCoef) === 1.45 || Number(specialConditionCoef) === 1.55;
        if (qualificationGrade === 'class2') return isFlightCrew ? 5 : 3;
        if (qualificationGrade === 'class1') return isFlightCrew ? 7 : 5;
        if (qualificationGrade === 'master') return isFlightCrew ? 9 : 7;
        return 0;
    }

    function calculateForDate(params) {
        const {
            date,
            ruleMode = 'date_rules',
            serviceCategory = 'contract',
            rankCoef = 0.64,
            tariffCategory = 12,
            experience = 5,
            specialConditionCoef = 1.0,
            qualificationGrade = 'none',
            customPremiumPercent = null,
            combatMonthlyRate = 0,
            combatDays = 0,
            include70kReward = false,
            conscriptSalary = 0,
            allowScenarioFallback = false
        } = params;

        const dateCheck = validateSingleDate(date);
        if (!dateCheck.valid) {
            throw new Error(dateCheck.error);
        }
        const { year, month } = dateCheck.parsed;
        const dim = daysInMonth(year, month);
        const baseRule = resolveBaseRule(date, ruleMode);

        // Строкова служба: окремий режим (за Наказом МОУ № 260 не отримують НВР, НОПС, премію за контрактом/мобілізацією та ОВЗ).
        if (serviceCategory === 'conscript') {
            const manualPo = Math.max(0, roundCents(Number(conscriptSalary) || 0));
            const effectiveCombatDays = Math.max(0, Math.min(Number(combatDays) || 0, dim));
            let combatMonthlyPart = 0;
            if (date >= KMU_168_START_DATE && Number(combatMonthlyRate) > 0 && effectiveCombatDays > 0) {
                combatMonthlyPart = roundCents(Number(combatMonthlyRate) * (effectiveCombatDays / dim));
            }
            const total = roundCents(manualPo + combatMonthlyPart);
            return {
                date,
                year,
                month,
                daysInMonth: dim,
                serviceCategory,
                base: baseRule.base,
                ruleCode: baseRule.ruleCode,
                ruleLabel: baseRule.ruleLabel,
                isStatutory481CapActive: baseRule.isStatutory481CapActive,
                isComparisonScenario: baseRule.isComparisonScenario,
                po: manualPo,
                ovz: 0,
                expPercent: 0,
                nvr: 0,
                nopsPercent: 0,
                nops: 0,
                premiumPercent: 0,
                premiumCoef: 0,
                premium: 0,
                premiumSource: 'Для строкової служби премія за контрактом/мобілізацією не застосовується (наказ МОУ № 260)',
                premiumPeriod: `За введеною датою (${formatDisplayDate(date)})`,
                premiumCategory: 'Військовослужбовці строкової військової служби',
                premiumTariffRange: 'Не застосовується (окремі ставки додатків 12–13 ПКМУ № 704)',
                premiumCalculationBase: 'Не застосовується',
                premiumVerificationStatus: 'not_applicable',
                isScenarioPremium: true,
                premiumNote: 'Оклад строковика вводиться вручну (таблиці додатків 12–13 ПКМУ № 704 у довідник не завантажені).',
                qualificationPercent: 0,
                qualificationAmount: 0,
                baseTotal: manualPo,
                combatMonthlyPart,
                combat70kPart: 0,
                combatPayments: combatMonthlyPart,
                combatDenominator: dim,
                effectiveCombatDays,
                total
            };
        }

        const tariffCoef = TARIFF_COEFFICIENTS[Number(tariffCategory)];
        if (!tariffCoef) {
            throw new Error(`Невідомий тарифний розряд: ${tariffCategory}`);
        }

        const po = roundTo10(baseRule.base, tariffCoef);
        const ovz = roundTo10(baseRule.base, rankCoef);
        const expPercent = getExperiencePercentage(experience);
        const nvr = roundCents((po + ovz) * expPercent);

        // Розділ VI Наказу МОУ № 260: базові 65 % * коефіцієнт, заокруглення вгору до 1 знака після коми.
        const specialCoefNum = Number(specialConditionCoef) || 1.0;
        const nopsPercent = Math.ceil(65 * specialCoefNum * 10 - 1e-9) / 10;
        const nops = roundCents((po + ovz + nvr) * (nopsPercent / 100));

        const premiumInfo = resolvePremiumRule(
            date,
            tariffCategory,
            experience,
            customPremiumPercent,
            rankCoef,
            { allowScenarioFallback }
        );

        if (!premiumInfo.available) {
            return {
                date,
                year,
                month,
                daysInMonth: dim,
                serviceCategory,
                base: baseRule.base,
                ruleCode: baseRule.ruleCode,
                ruleLabel: baseRule.ruleLabel,
                isStatutory481CapActive: baseRule.isStatutory481CapActive,
                isComparisonScenario: baseRule.isComparisonScenario,
                missingRate: true,
                missingComponents: premiumInfo.missingComponents,
                missingMessage: premiumInfo.missingMessage,
                scenarioCandidatePercent: premiumInfo.scenarioCandidatePercent,
                po,
                ovz,
                expPercent,
                nvr,
                nopsPercent,
                nops,
                premiumPercent: null,
                premiumCoef: null,
                premium: null,
                premiumSource: premiumInfo.source,
                premiumPeriod: premiumInfo.period,
                premiumCategory: premiumInfo.category,
                premiumTariffRange: premiumInfo.tariffRange,
                premiumCalculationBase: premiumInfo.calculationBase,
                premiumVerificationStatus: premiumInfo.verificationStatus,
                isScenarioPremium: false,
                isManualPremium: false,
                premiumNote: premiumInfo.note,
                qualificationPercent: resolveQualificationPercent(qualificationGrade, specialCoefNum),
                qualificationAmount: roundCents(po * (resolveQualificationPercent(qualificationGrade, specialCoefNum) / 100)),
                baseTotal: null,
                combatMonthlyPart: 0,
                combat70kPart: 0,
                combatPayments: 0,
                combatDenominator: dim,
                effectiveCombatDays: 0,
                combatWarning: null,
                total: null
            };
        }

        const premium = roundCents(po * premiumInfo.coef);

        const qualificationPercent = resolveQualificationPercent(qualificationGrade, specialCoefNum);
        const qualificationAmount = roundCents(po * (qualificationPercent / 100));

        const baseTotal = roundCents(po + ovz + nvr + nops + premium + qualificationAmount);

        const effectiveCombatDays = Math.max(0, Math.min(Number(combatDays) || 0, dim));
        let combatMonthlyPart = 0;
        let combatWarning = null;
        if (Number(combatMonthlyRate) > 0 && effectiveCombatDays > 0) {
            if (date < KMU_168_START_DATE) {
                combatWarning = 'Постанова КМУ № 168 діє з 24.02.2022 — до цієї дати бойові виплати не нараховуються.';
            } else {
                // Пропорційно кількості календарних днів у конкретному місяці (а не 30!).
                combatMonthlyPart = roundCents(Number(combatMonthlyRate) * (effectiveCombatDays / dim));
            }
        }

        let combat70kPart = 0;
        if (include70kReward && Number(combatDays) >= 30 && date >= KMU_168_70K_START_DATE) {
            // Одноразова винагорода 70 000 грн за кожні 30 днів сумарного виконання завдань на ЛБЗ.
            combat70kPart = Math.floor(Number(combatDays) / 30) * 70000;
        }

        const combatPayments = roundCents(combatMonthlyPart + combat70kPart);
        const total = roundCents(baseTotal + combatPayments);

        return {
            date,
            year,
            month,
            daysInMonth: dim,
            serviceCategory,
            base: baseRule.base,
            ruleCode: baseRule.ruleCode,
            ruleLabel: baseRule.ruleLabel,
            isStatutory481CapActive: baseRule.isStatutory481CapActive,
            isComparisonScenario: baseRule.isComparisonScenario,
            po,
            ovz,
            expPercent,
            nvr,
            nopsPercent,
            nops,
            premiumPercent: premiumInfo.percent,
            premiumCoef: premiumInfo.coef,
            premium,
            premiumSource: premiumInfo.source,
            premiumPeriod: premiumInfo.period,
            premiumCategory: premiumInfo.category,
            premiumTariffRange: premiumInfo.tariffRange,
            premiumCalculationBase: premiumInfo.calculationBase,
            premiumVerificationStatus: premiumInfo.verificationStatus,
            isScenarioPremium: premiumInfo.isScenario,
            isManualPremium: Boolean(premiumInfo.isManual),
            missingRate: false,
            missingComponents: [],
            premiumNote: premiumInfo.note,
            qualificationPercent,
            qualificationAmount,
            baseTotal,
            combatMonthlyPart,
            combat70kPart,
            combatPayments,
            combatDenominator: dim,
            effectiveCombatDays,
            combatWarning,
            total
        };
    }

    function splitMonthSegments(year, month, firstDay, lastDay, ruleMode) {
        const boundaries = [];
        if (ruleMode === 'date_rules') {
            if (year === 2020 && month === 1) boundaries.push(29);
            if (year === 2023 && month === 2) boundaries.push(1);
            if (year === 2023 && month === 5) boundaries.push(20);
        } else {
            // Навіть у режимі ПМПО або фікс 1762 премія МОУ № 2683/з змінюється 01.02.2023 (перший день місяця).
        }

        const cutPoints = [firstDay];
        for (const b of boundaries) {
            if (b > firstDay && b <= lastDay) {
                cutPoints.push(b);
            }
        }

        const segments = [];
        for (let i = 0; i < cutPoints.length; i++) {
            const segStart = cutPoints[i];
            const segEnd = (i + 1 < cutPoints.length) ? cutPoints[i + 1] - 1 : lastDay;
            segments.push({
                startDay: segStart,
                endDay: segEnd,
                days: segEnd - segStart + 1,
                startDate: formatIsoDate(year, month, segStart),
                endDate: formatIsoDate(year, month, segEnd)
            });
        }
        return segments;
    }

    function calculatePeriod(params) {
        const {
            startDate,
            endDate,
            ruleMode = 'date_rules',
            experience = 5
        } = params;

        const rangeCheck = validateDateRange(startDate, endDate);
        if (!rangeCheck.valid) {
            return { valid: false, error: rangeCheck.error };
        }

        const { start, end } = rangeCheck;
        const originalExp = Number(experience) || 0;
        const segments = [];
        let totalAmount = 0;
        let totalDays = 0;
        let totalMonthsEquivalent = 0;
        const basesApplied = new Set();

        let year = start.year;
        let month = start.month;

        while (year < end.year || (year === end.year && month <= end.month)) {
            const dim = daysInMonth(year, month);
            const firstDay = (year === start.year && month === start.month) ? start.day : 1;
            const lastDay = (year === end.year && month === end.month) ? end.day : dim;
            const monthsFromStart = (year - start.year) * 12 + (month - start.month);
            const segmentExp = originalExp + monthsFromStart / 12;

            const monthSlices = splitMonthSegments(year, month, firstDay, lastDay, ruleMode);
            const coveredDaysInMonth = lastDay - firstDay + 1;
            for (const slice of monthSlices) {
                const monthlyCalc = calculateForDate({
                    ...params,
                    date: slice.startDate,
                    experience: segmentExp
                });
                if (monthlyCalc.missingRate) {
                    return {
                        valid: false,
                        missingRate: true,
                        missingComponents: monthlyCalc.missingComponents,
                        error: monthlyCalc.missingMessage
                    };
                }
                const fraction = slice.days / dim;
                const segmentBaseAmount = roundCents(monthlyCalc.baseTotal * fraction);
                const segmentCombatAmount = coveredDaysInMonth > 0
                    ? roundCents(monthlyCalc.combatPayments * (slice.days / coveredDaysInMonth))
                    : 0;
                const amount = roundCents(segmentBaseAmount + segmentCombatAmount);
                const dailyRate = roundCents(monthlyCalc.baseTotal / dim);

                basesApplied.add(monthlyCalc.base);
                totalDays += slice.days;
                totalMonthsEquivalent += fraction;
                totalAmount = roundCents(totalAmount + amount);

                segments.push({
                    year,
                    month,
                    monthName: MONTH_NAMES_UK[month - 1],
                    startDate: slice.startDate,
                    endDate: slice.endDate,
                    days: slice.days,
                    daysInMonth: dim,
                    denominator: dim,
                    isPartialMonth: slice.days !== dim,
                    fraction,
                    base: monthlyCalc.base,
                    ruleCode: monthlyCalc.ruleCode,
                    ruleLabel: monthlyCalc.ruleLabel,
                    monthlyTotal: monthlyCalc.total,
                    monthlyBaseTotal: monthlyCalc.baseTotal,
                    dailyRate,
                    amount,
                    po: monthlyCalc.po,
                    ovz: monthlyCalc.ovz,
                    nvr: monthlyCalc.nvr,
                    nops: monthlyCalc.nops,
                    premium: monthlyCalc.premium,
                    premiumPercent: monthlyCalc.premiumPercent,
                    premiumVerificationStatus: monthlyCalc.premiumVerificationStatus,
                    isScenarioPremium: monthlyCalc.isScenarioPremium,
                    qualificationAmount: monthlyCalc.qualificationAmount,
                    combatPayments: segmentCombatAmount
                });
            }

            month += 1;
            if (month > 12) {
                month = 1;
                year += 1;
            }
        }

        const spansBoundary = start.iso < KMU_481_START_DATE && end.iso >= KMU_481_START_DATE;

        return {
            valid: true,
            startDate: start.iso,
            endDate: end.iso,
            ruleMode,
            spans481Boundary: spansBoundary,
            basesApplied: Array.from(basesApplied),
            totalDays,
            totalMonthsEquivalent,
            averageMonthly: totalMonthsEquivalent > 0 ? roundCents(totalAmount / totalMonthsEquivalent) : 0,
            averageDaily: totalDays > 0 ? roundCents(totalAmount / totalDays) : 0,
            totalAmount,
            segments
        };
    }

    return {
        KMU_704_START_DATE,
        SHAAS_2020_DATE,
        KMU_168_START_DATE,
        MOU_2683_START_DATE,
        KMU_481_START_DATE,
        KMU_168_70K_START_DATE,
        MAX_SUPPORTED_DATE,
        PMPO_BY_YEAR,
        TARIFF_COEFFICIENTS,
        RANK_OPTIONS,
        MOU_PREMIUM_RULES,
        MONTH_NAMES_UK,
        roundCents,
        roundTo10,
        daysInMonth,
        parseIsoDate,
        formatDisplayDate,
        validateSingleDate,
        validateDateRange,
        getExperiencePercentage,
        resolveBaseRule,
        resolvePremiumRule,
        resolveQualificationPercent,
        calculateForDate,
        calculatePeriod
    };
}));
