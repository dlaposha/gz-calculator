'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const Zsu = require('../zsu.js');
const Dkvs = require('../dkvs.js');

test('ZSU rounding and NOPS rounding match KMU 704 and MOU 260', () => {
    assert.equal(Zsu.roundTo10(1762, 1.40), 2470);
    assert.equal(Zsu.roundTo10(1762, 0.30), 530);
    assert.equal(Zsu.roundTo10(1762, 1.95), 3440);
    assert.equal(Zsu.roundTo10(2684, 1.95), 5230);
    assert.equal(Zsu.roundTo10(2684, 0.64), 1720);
    assert.equal(Zsu.roundTo10(1000, 2.4649), 2460);
    assert.equal(Zsu.roundTo10(1000, 2.4650), 2470);

    const diverCalc = Zsu.calculateForDate({
        date: '2025-01-15',
        specialConditionCoef: 1.35,
        allowScenarioFallback: true
    });
    assert.equal(diverCalc.nopsPercent, 87.8);
});

test('ZSU 19.05.2023 vs 20.05.2023 boundary and full May 2023 split', () => {
    const common = {
        ruleMode: 'date_rules',
        serviceCategory: 'contract',
        rankCoef: 0.64,
        tariffCategory: 12,
        experience: 5,
        specialConditionCoef: 1.0,
        qualificationGrade: 'none',
        combatMonthlyRate: 0,
        combatDays: 0
    };

    const may19 = Zsu.calculateForDate({ ...common, date: '2023-05-19' });
    assert.equal(may19.base, 2684);
    assert.equal(may19.po, 5230);
    assert.equal(may19.ovz, 1720);
    assert.equal(may19.nvr, 2085);
    assert.equal(may19.nops, 5872.75);
    assert.equal(may19.premium, 25104);
    assert.equal(may19.total, 40011.75);

    const may20 = Zsu.calculateForDate({ ...common, date: '2023-05-20' });
    assert.equal(may20.base, 1762);
    assert.equal(may20.po, 3440);
    assert.equal(may20.ovz, 1130);
    assert.equal(may20.nvr, 1371);
    assert.equal(may20.nops, 3861.65);
    assert.equal(may20.premium, 16512);
    assert.equal(may20.total, 26314.65);

    const singleMay19 = Zsu.calculatePeriod({ ...common, startDate: '2023-05-19', endDate: '2023-05-19' });
    assert.equal(singleMay19.valid, true);
    assert.equal(singleMay19.totalDays, 1);
    assert.deepEqual(singleMay19.basesApplied, [2684]);
    assert.equal(singleMay19.segments[0].denominator, 31);
    assert.equal(singleMay19.totalAmount, Zsu.roundCents(40011.75 / 31));

    const singleMay20 = Zsu.calculatePeriod({ ...common, startDate: '2023-05-20', endDate: '2023-05-20' });
    assert.equal(singleMay20.valid, true);
    assert.equal(singleMay20.totalDays, 1);
    assert.deepEqual(singleMay20.basesApplied, [1762]);
    assert.equal(singleMay20.segments[0].denominator, 31);
    assert.equal(singleMay20.totalAmount, Zsu.roundCents(26314.65 / 31));

    const fullMay = Zsu.calculatePeriod({ ...common, startDate: '2023-05-01', endDate: '2023-05-31' });
    assert.equal(fullMay.valid, true);
    assert.equal(fullMay.spans481Boundary, true);
    assert.equal(fullMay.totalDays, 31);
    assert.deepEqual(fullMay.basesApplied, [2684, 1762]);
    assert.equal(fullMay.segments.length, 2);

    assert.equal(fullMay.segments[0].startDate, '2023-05-01');
    assert.equal(fullMay.segments[0].endDate, '2023-05-19');
    assert.equal(fullMay.segments[0].days, 19);
    assert.equal(fullMay.segments[0].denominator, 31);
    assert.equal(fullMay.segments[0].base, 2684);

    assert.equal(fullMay.segments[1].startDate, '2023-05-20');
    assert.equal(fullMay.segments[1].endDate, '2023-05-31');
    assert.equal(fullMay.segments[1].days, 12);
    assert.equal(fullMay.segments[1].denominator, 31);
    assert.equal(fullMay.segments[1].base, 1762);

    const expectedMayTotal = Zsu.roundCents(
        Zsu.roundCents(40011.75 * 19 / 31) + Zsu.roundCents(26314.65 * 12 / 31)
    );
    assert.equal(fullMay.totalAmount, expectedMayTotal);
});

test('ZSU PMPO comparison scenario stays available for 2023+ dates', () => {
    const comp2026 = Zsu.calculateForDate({
        date: '2026-01-15',
        ruleMode: 'pmpo_comparison',
        rankCoef: 0.64,
        tariffCategory: 12,
        experience: 5,
        allowScenarioFallback: true
    });
    assert.equal(comp2026.base, 3328);
    assert.equal(comp2026.isComparisonScenario, true);
});

test('ZSU inclusive day counts and leap February 2024', () => {
    const febPartial = Zsu.calculatePeriod({
        startDate: '2024-02-10',
        endDate: '2024-02-15',
        ruleMode: 'date_rules',
        allowScenarioFallback: true
    });
    assert.equal(febPartial.valid, true);
    assert.equal(febPartial.totalDays, 6);
    assert.equal(febPartial.segments.length, 1);
    assert.equal(febPartial.segments[0].days, 6);
    assert.equal(febPartial.segments[0].denominator, 29);

    const crossLeap = Zsu.calculatePeriod({
        startDate: '2024-01-31',
        endDate: '2024-03-01',
        ruleMode: 'date_rules',
        allowScenarioFallback: true
    });
    assert.equal(crossLeap.valid, true);
    assert.equal(crossLeap.totalDays, 31);
    assert.equal(crossLeap.segments.length, 3);
    assert.deepEqual(
        crossLeap.segments.map(s => [s.month, s.days, s.denominator]),
        [
            [1, 1, 31],
            [2, 29, 29],
            [3, 1, 31]
        ]
    );
});

test('ZSU date validation rejects invalid calendar dates and reversed ranges', () => {
    assert.equal(Zsu.validateSingleDate('2023-02-29').valid, false);
    assert.equal(Zsu.validateSingleDate('2024-04-31').valid, false);
    assert.equal(Zsu.validateDateRange('2024-03-01', '2024-02-01').valid, false);
    assert.equal(Zsu.calculatePeriod({ startDate: '2024-03-01', endDate: '2024-02-01' }).valid, false);
});

test('ZSU combat payments use calendar days of the month as denominator and 0 days = 0 UAH', () => {
    const febCombat = Zsu.calculateForDate({
        date: '2024-02-10',
        combatMonthlyRate: 30000,
        combatDays: 6,
        allowScenarioFallback: true
    });
    assert.equal(febCombat.combatDenominator, 29);
    assert.equal(febCombat.combatPayments, Zsu.roundCents(30000 * 6 / 29));

    const zeroDays = Zsu.calculateForDate({
        date: '2024-02-10',
        combatMonthlyRate: 30000,
        combatDays: 0,
        allowScenarioFallback: true
    });
    assert.equal(zeroDays.combatPayments, 0);

    const febCombatPeriod = Zsu.calculatePeriod({
        startDate: '2024-02-10',
        endDate: '2024-02-15',
        combatMonthlyRate: 30000,
        combatDays: 6,
        allowScenarioFallback: true
    });
    assert.equal(febCombatPeriod.segments[0].combatPayments, Zsu.roundCents(30000 * 6 / 29));
});

test('ZSU MOU premium metadata covers source, period, category, tariffRange, calculationBase and verificationStatus', () => {
    // 2018: без явного сценарію ставка відсутня (не підставляється мовчки)
    const year2018Missing = Zsu.resolvePremiumRule('2018-06-01', 12, 5);
    assert.equal(year2018Missing.available, false);
    assert.deepEqual(year2018Missing.missingComponents, ['premium']);
    assert.equal(year2018Missing.percent, null);
    assert.equal(year2018Missing.verificationStatus, 'missing');

    const year2018Scenario = Zsu.resolvePremiumRule('2018-06-01', 12, 5, null, 0.64, { allowScenarioFallback: true });
    assert.equal(year2018Scenario.available, true);
    assert.equal(year2018Scenario.percent, 87);
    assert.equal(year2018Scenario.verificationStatus, 'unverified');
    assert.equal(year2018Scenario.isScenario, true);
    assert.equal(year2018Scenario.period, '01.03.2018 — 31.12.2018');

    // 2019–2022: підтверджено за п. I Додатка 1 телеграм МОУ (№ 248/9240, 248/291, 248/612, 248/269)
    const year2022 = Zsu.resolvePremiumRule('2022-06-01', 12, 5);
    assert.equal(year2022.available, true);
    assert.equal(year2022.percent, 87);
    assert.equal(year2022.verificationStatus, 'confirmed');
    assert.equal(year2022.isScenario, false);
    assert.equal(year2022.period, '01.01.2022 — 31.12.2022');
    assert.ok(year2022.source.includes('248/269'));
    assert.equal(year2022.calculationBase, 'Посадовий оклад (ПО)');

    const soldier2022New = Zsu.resolvePremiumRule('2022-06-01', 1, 0);
    assert.equal(soldier2022New.percent, 210);
    assert.equal(soldier2022New.verificationStatus, 'confirmed');
    const soldier2022Exp = Zsu.resolvePremiumRule('2022-06-01', 1, 2);
    assert.equal(soldier2022Exp.percent, 161);
    assert.equal(soldier2022Exp.verificationStatus, 'confirmed');

    // Січень 2023: Додаток 1 (п. I, стор. 10) доручення МОУ № 2683/з
    const jan2023 = Zsu.resolvePremiumRule('2023-01-15', 12, 5);
    assert.equal(jan2023.percent, 208);
    assert.equal(jan2023.verificationStatus, 'confirmed');
    assert.equal(jan2023.isScenario, false);
    assert.equal(jan2023.period, '01.01.2023 — 31.01.2023');
    assert.ok(jan2023.source.includes('Додаток 1'));

    const jan2023Recruit = Zsu.resolvePremiumRule('2023-01-15', 1, 0, null, 0.25);
    assert.equal(jan2023Recruit.percent, 348.5);
    assert.equal(jan2023Recruit.verificationStatus, 'confirmed');

    // З 01.02.2023 по 31.12.2023: підтверджено за Додатком 2 (п. I, стор. 12) доручення МОУ № 2683/з для всіх розрядів 1–60
    const soldier2023New = Zsu.resolvePremiumRule('2023-05-20', 1, 0);
    assert.equal(soldier2023New.percent, 633);
    assert.equal(soldier2023New.verificationStatus, 'confirmed');
    assert.equal(soldier2023New.isScenario, false);
    assert.equal(soldier2023New.period, '01.02.2023 — 31.12.2023');
    assert.ok(soldier2023New.source.includes('2683/з'));
    assert.ok(soldier2023New.category.includes('контрактом'));

    const soldier2023Exp = Zsu.resolvePremiumRule('2023-05-20', 1, 2);
    assert.equal(soldier2023Exp.percent, 590);
    assert.equal(soldier2023Exp.verificationStatus, 'confirmed');

    const tariff12_2023 = Zsu.resolvePremiumRule('2023-05-20', 12, 5);
    assert.equal(tariff12_2023.percent, 480);
    assert.equal(tariff12_2023.verificationStatus, 'confirmed');
    assert.equal(tariff12_2023.isScenario, false);
    assert.ok(tariff12_2023.source.includes('Додаток 2'));

    // 2024–2026 (зокрема 01.01.2026): без явного вибору сценарію -> missingRate; із сценарієм -> 480% unverified
    const tariff12_2026Missing = Zsu.calculateForDate({ date: '2026-01-01', tariffCategory: 12, experience: 5 });
    assert.equal(tariff12_2026Missing.missingRate, true);
    assert.deepEqual(tariff12_2026Missing.missingComponents, ['premium']);
    assert.equal(tariff12_2026Missing.total, null);

    const tariff12_2026Scenario = Zsu.resolvePremiumRule('2026-01-01', 12, 5, null, 0.64, { allowScenarioFallback: true });
    assert.equal(tariff12_2026Scenario.available, true);
    assert.equal(tariff12_2026Scenario.percent, 480);
    assert.equal(tariff12_2026Scenario.verificationStatus, 'unverified');
    assert.equal(tariff12_2026Scenario.isScenario, true);
    assert.ok(tariff12_2026Scenario.source.includes('2683/з'));

    const manual = Zsu.resolvePremiumRule('2026-01-01', 12, 5, 250);
    assert.equal(manual.available, true);
    assert.equal(manual.percent, 250);
    assert.equal(manual.verificationStatus, 'manual');
    assert.equal(manual.isScenario, true);
});

test('DKVS uses a single joint table for Department and MRU without duplication', () => {
    assert.equal('INSTITUTIONS' in Dkvs, false);
    assert.equal(Dkvs.JOINT_INSTITUTION.id, 'joint');
    assert.ok(Dkvs.JOINT_INSTITUTION.name.includes('Департамент'));
    assert.ok(Dkvs.JOINT_INSTITUTION.name.includes('міжрегіональні управління'));
    assert.deepEqual(Object.keys(Dkvs.RATE_TABLES), ['2024-01', '2025-01', '2025-06', '2026-01']);
});

test('DKVS Jan 2025 Deputy Head of Division in Department preserves control result 25 760 UAH and verified PDF metadata', () => {
    const entry = Dkvs.getRateEntry('2025-01', 8);
    assert.ok(entry);
    assert.equal(entry.available, true);
    assert.equal(entry.positionTitle, 'Заступник начальника відділу у складі управління');
    assert.equal(entry.periodId, '2025-01');
    assert.equal(entry.category, 'Керівний склад структурних підрозділів');
    assert.equal(entry.source, 'MRY_01.2025.pdf');
    assert.equal(entry.page, 1);
    assert.ok(entry.coveringLetter.includes('76733/16.3.2/32-26'));
    assert.ok(entry.specialRateBase.includes('вислугу'));
    assert.ok(entry.premiumRateBase.includes('Посадовий оклад'));
    assert.ok(entry.salaryBaseNote.includes('1 762'));
    assert.equal(entry.publishedSpecialRate, 56.9);
    assert.equal(entry.appliedSpecialRate, 50);
    assert.equal(entry.capApplied, true);
    assert.equal(entry.premiumRate, 263.2);
    assert.ok(entry.capBasis.includes('83264/16.3.2/11-26'));
    assert.ok(entry.capScope.includes('Законом № 2262-XII'));

    const calc = Dkvs.calculateAllowance({
        salary: 5000,
        rank: 1000,
        seniority: 40,
        publishedSpecialRate: entry.publishedSpecialRate,
        premiumRate: entry.premiumRate,
        applyCap50: true
    });
    assert.equal(calc.seniorityAmount, 2400);
    assert.equal(calc.specialAmount, 4200);
    assert.equal(calc.premiumAmount, 13160);
    assert.equal(calc.total, 25760);
});

test('DKVS June 2025 missing row for Head of Department / Interregional Office returns exact message', () => {
    const positions = Dkvs.getPositionsForPeriod('2025-06');
    assert.equal(positions.length, 15);
    assert.equal(positions[0].hasRate, false);

    const missingEntry = Dkvs.getRateEntry('2025-06', 0);
    assert.ok(missingEntry);
    assert.equal(missingEntry.available, false);
    assert.equal(missingEntry.positionTitle, 'Начальник Департаменту, міжрегіонального управління');
    assert.equal(missingEntry.source, 'MRY_06.2025.pdf');
    assert.equal(missingEntry.missingMessage, 'У таблиці за червень 2025 ставка для цієї посади відсутня');
});

test('DKVS AGENCIES registry and checkRatesAvailability cover all 8 agencies without silent zeros', () => {
    assert.equal(Dkvs.AGENCIES.length, 8);
    assert.deepEqual(
        Dkvs.AGENCIES.map(a => a.id),
        ['mou', 'dkvs', 'uvp_sizo', 'academy', 'gd', 'vf', 'probation', 'training']
    );

    const dkvsOk = Dkvs.checkRatesAvailability('dkvs', '2025-01', 8);
    assert.equal(dkvsOk.available, true);
    assert.deepEqual(dkvsOk.missingComponents, []);

    const dkvsJuneMissing = Dkvs.checkRatesAvailability('dkvs', '2025-06', 0);
    assert.equal(dkvsJuneMissing.available, false);
    assert.deepEqual(dkvsJuneMissing.missingComponents, ['special', 'premium']);
    assert.ok(dkvsJuneMissing.message.includes('У таблиці за червень 2025 ставка для цієї посади відсутня'));
    assert.ok(dkvsJuneMissing.message.includes('премії та надбавки'));

    for (const id of ['academy', 'gd', 'vf', 'probation', 'training']) {
        const res = Dkvs.checkRatesAvailability(id, '2026-01', null);
        assert.equal(res.available, false);
        assert.deepEqual(res.missingComponents, ['special', 'premium']);
        assert.ok(res.message.includes('немає даних про середній розмір премії та надбавки'));
    }

    const uvpAgency = Dkvs.AGENCIES.find(a => a.id === 'uvp_sizo');
    assert.equal(uvpAgency.status, 'ready');
});

test('UVP and SIZO covers 2 verified categories, 4 months and 134 rate entries', () => {
    const categories = Dkvs.getUvpSizoCategories();
    assert.deepEqual(categories.map(c => c.id), ['senior_middle', 'junior_enlisted']);

    const periods = ['2024-01', '2025-01', '2025-06', '2026-01'];
    let seniorCount = 0;
    let seniorNulls = 0;
    for (const periodId of periods) {
        const table = Dkvs.UVP_SIZO_CATEGORIES.senior_middle.tables[periodId];
        assert.equal(table.rates.length, 24);
        for (const pair of table.rates) {
            if (pair === null) seniorNulls += 1;
            else seniorCount += 1;
        }
    }
    assert.equal(seniorCount, 90);
    assert.equal(seniorNulls, 6);

    let juniorCount = 0;
    for (const periodId of periods) {
        const table = Dkvs.UVP_SIZO_CATEGORIES.junior_enlisted.tables[periodId];
        assert.equal(table.rates.length, 11);
        for (const pair of table.rates) {
            if (pair !== null) juniorCount += 1;
        }
    }
    assert.equal(juniorCount, 44);
    assert.equal(seniorCount + juniorCount, 134);
});

test('UVP and SIZO Chief Engineer rates across 2024-2026 match PDFs and junior_enlisted lookup works', () => {
    const expectedChiefEngineer = [
        ['2024-01', 'UVP_Sizo_01.2024.pdf', 50.0, 121.4],
        ['2025-01', 'UVP_Sizo_01.2025.pdf', 45.5, 352.4],
        ['2025-06', 'UVP_Sizo_06.2025.pdf', 50.0, 352.4],
        ['2026-01', 'UVP_Sizo_01.2026.pdf', 50.0, 131.0]
    ];
    for (const [periodId, source, expectedSpecial, expectedPremium] of expectedChiefEngineer) {
        const entry = Dkvs.getUvpSizoRateEntry('senior_middle', periodId, 4);
        assert.ok(entry);
        assert.equal(entry.available, true);
        assert.equal(entry.positionTitle, 'Головний інженер');
        assert.equal(entry.source, source);
        assert.equal(entry.page, 1);
        assert.equal(entry.publishedSpecialRate, expectedSpecial);
        assert.equal(entry.appliedSpecialRate, expectedSpecial);
        assert.equal(entry.capApplied, false);
        assert.equal(entry.premiumRate, expectedPremium);
        assert.ok(entry.specialRateBase.includes('вислугу'));
        assert.ok(entry.premiumRateBase.includes('Посадовий оклад'));
        assert.ok(entry.salaryBaseNote.includes('1 762'));
    }

    const chiefJan2025 = Dkvs.getUvpSizoRateEntry('senior_middle', '2025-01', 4);
    const calc = Dkvs.calculateAllowance({
        salary: 5000,
        rank: 1000,
        seniority: 40,
        publishedSpecialRate: chiefJan2025.publishedSpecialRate,
        premiumRate: chiefJan2025.premiumRate,
        applyCap50: true
    });
    assert.equal(calc.seniorityAmount, 2400);
    assert.equal(calc.specialAmount, 3822);
    assert.equal(calc.premiumAmount, 17620);
    assert.equal(calc.total, 29842);

    const juniorEntry = Dkvs.getUvpSizoRateEntry('junior_enlisted', '2026-01', 4);
    assert.ok(juniorEntry);
    assert.equal(juniorEntry.available, true);
    assert.equal(juniorEntry.positionTitle, 'Молодший інспектор 1 категорії, старший контролер');
    assert.equal(juniorEntry.source, 'UVP_Sizo_mol_01.2026.pdf');
    assert.equal(juniorEntry.publishedSpecialRate, 45.3);
    assert.equal(juniorEntry.premiumRate, 188.4);
});

test('UVP and SIZO preserves missing master rows as null and applies 50% OPS cap above 50%', () => {
    for (const missingPeriod of ['2024-01', '2025-06', '2026-01']) {
        for (const idx of [17, 19]) {
            const avail = Dkvs.checkRatesAvailability('uvp_sizo', missingPeriod, idx, 'senior_middle');
            assert.equal(avail.available, false);
            assert.deepEqual(avail.missingComponents, ['special', 'premium']);
            assert.ok(avail.message.includes('ставка для цієї посади відсутня'));
            assert.ok(avail.message.includes('Введіть відомі ставки вручну'));
        }
    }

    const seniorMasterJan25 = Dkvs.getUvpSizoRateEntry('senior_middle', '2025-01', 17);
    assert.equal(seniorMasterJan25.available, true);
    assert.equal(seniorMasterJan25.publishedSpecialRate, 50.0);
    assert.equal(seniorMasterJan25.premiumRate, 0.0);

    const masterJan25 = Dkvs.getUvpSizoRateEntry('senior_middle', '2025-01', 19);
    assert.equal(masterJan25.available, true);
    assert.equal(masterJan25.publishedSpecialRate, 50.0);
    assert.equal(masterJan25.premiumRate, 147.8);

    const cappedEntry = Dkvs.getUvpSizoRateEntry('senior_middle', '2026-01', 12);
    assert.equal(cappedEntry.available, true);
    assert.equal(cappedEntry.positionTitle, 'Головний бухгалтер - начальник сектору');
    assert.equal(cappedEntry.publishedSpecialRate, 50.9);
    assert.equal(cappedEntry.appliedSpecialRate, 50);
    assert.equal(cappedEntry.capApplied, true);
    assert.equal(cappedEntry.premiumRate, 283.8);
});
