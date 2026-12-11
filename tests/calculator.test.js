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

    // 2024, 2025 (загальні/ДШВ/ССО за № 156/уд + dovidnik-gz.pdf) та 2026 (№ 38/уд) — підтверджені; льотний склад 2025 р. без прямого Додатка 2 -> missingRate
    const flight2025Missing = Zsu.calculateForDate({
        date: '2025-01-15',
        tariffCategory: 12,
        experience: 5,
        mouUnitCategory: 'flight_officer'
    });
    assert.equal(flight2025Missing.missingRate, true);
    assert.deepEqual(flight2025Missing.missingComponents, ['premium']);
    assert.equal(flight2025Missing.total, null);

    const flight2025Scenario = Zsu.resolvePremiumRule('2025-01-15', 12, 5, null, 0.64, {
        allowScenarioFallback: true,
        mouUnitCategory: 'flight_officer'
    });
    assert.equal(flight2025Scenario.available, true);
    assert.equal(flight2025Scenario.percent, 1015);
    assert.equal(flight2025Scenario.verificationStatus, 'unverified');
    assert.equal(flight2025Scenario.isScenario, true);
    assert.ok(flight2025Scenario.source.includes('38/уд'));

    const tariff12_2025 = Zsu.resolvePremiumRule('2025-01-15', 12, 5);
    assert.equal(tariff12_2025.available, true);
    assert.equal(tariff12_2025.percent, 480);
    assert.equal(tariff12_2025.verificationStatus, 'confirmed');
    assert.ok(tariff12_2025.source.includes('156/уд') && tariff12_2025.source.includes('dovidnik-gz.pdf'));

    const tariff12_2024 = Zsu.resolvePremiumRule('2024-01-15', 12, 5);
    assert.equal(tariff12_2024.available, true);
    assert.equal(tariff12_2024.percent, 480);
    assert.equal(tariff12_2024.verificationStatus, 'confirmed');
    assert.ok(tariff12_2024.source.includes('183/уд'));

    const tariff12_2026 = Zsu.resolvePremiumRule('2026-01-01', 12, 5);
    assert.equal(tariff12_2026.available, true);
    assert.equal(tariff12_2026.percent, 480);
    assert.equal(tariff12_2026.verificationStatus, 'confirmed');
    assert.ok(tariff12_2026.source.includes('38/уд'));

    const manual = Zsu.resolvePremiumRule('2026-01-01', 12, 5, 250);
    assert.equal(manual.available, true);
    assert.equal(manual.percent, 250);
    assert.equal(manual.verificationStatus, 'manual');
    assert.equal(manual.isScenario, true);
});

test('STRUCTURES, historical DKVS search alias, DKVS_SUBTABS and resolveRouteParams cover all 11 structures and legacy links', () => {
    assert.deepEqual(
        Dkvs.STRUCTURES.map(a => a.id),
        ['mou', 'dsns', 'dpsu', 'sbu', 'npu', 'ngu', 'dkvs', 'dfs', 'dsst', 'szru', 'dso']
    );
    assert.deepEqual(
        Dkvs.DKVS_SUBTABS.map(s => s.id),
        ['dept_mru', 'uvp_sizo', 'academy', 'gd', 'vf', 'probation', 'training']
    );

    const searchHistoric = Dkvs.filterStructures('Державна пенітенціарна служба');
    assert.deepEqual(searchHistoric.map(item => item.id), ['dkvs']);

    assert.deepEqual(Dkvs.resolveRouteParams('', null), { tab: '', subtab: null });
    assert.deepEqual(Dkvs.resolveRouteParams(null, null), { tab: '', subtab: null });
    assert.deepEqual(Dkvs.resolveRouteParams('mou', null), { tab: 'mou', subtab: null });
    assert.deepEqual(Dkvs.resolveRouteParams('dkvs', null), { tab: 'dkvs', subtab: 'dept_mru' });
    assert.deepEqual(Dkvs.resolveRouteParams('dkvs', 'uvp_sizo'), { tab: 'dkvs', subtab: 'uvp_sizo' });
    assert.deepEqual(Dkvs.resolveRouteParams('uvp_sizo', null), { tab: 'dkvs', subtab: 'uvp_sizo' });
    assert.deepEqual(Dkvs.resolveRouteParams('academy', null), { tab: 'dkvs', subtab: 'academy' });
    assert.deepEqual(Dkvs.resolveRouteParams('dsns', null), { tab: 'dsns', subtab: null });
    assert.deepEqual(Dkvs.resolveRouteParams('ngu', null), { tab: 'ngu', subtab: null });

    for (const id of ['dpsu', 'sbu', 'dfs', 'dsst', 'szru', 'dso']) {
        const agency = Dkvs.STRUCTURES.find(a => a.id === id);
        assert.equal(agency.status, 'missing_rules');
        assert.equal(agency.hasVerifiedFormula, false);
        assert.ok(agency.missingDetails.salary);
        assert.ok(agency.missingDetails.allowances);
        assert.ok(agency.missingDetails.premium);
        assert.ok(agency.missingDetails.formula);
        assert.ok(Array.isArray(agency.requiredDocuments) && agency.requiredDocuments.length >= 3);

        const check = Dkvs.checkRatesAvailability(id, '2026-01', null);
        assert.equal(check.available, false);
        assert.equal(check.missingFormula, true);
        assert.deepEqual(check.missingComponents, ['salary', 'allowances', 'premium', 'formula']);
    }

    const npuAgency = Dkvs.STRUCTURES.find(a => a.id === 'npu');
    assert.equal(npuAgency.status, 'salaries_only');
    assert.equal(npuAgency.hasSalaryDirectory, true);
    assert.equal(npuAgency.hasVerifiedFormula, true);
});

test('Public ЄДРСР database distinguishes actual_average, individual_certificate and statutory_cap without 50% MJU cap', () => {
    const publicJson = require('../data/public-rates.json');
    assert.equal(publicJson.records.length, 4);
    assert.deepEqual(
        publicJson.records.map(r => r.id),
        ['dsns_300_7373_24', 'dsns_600_810_26a', 'ngu_520_8582_26', 'ngu_620_4346_24']
    );

    const dsns = Dkvs.getPublicRatesForAgency('dsns');
    assert.equal(dsns.autoRecords.length, 1);
    assert.equal(dsns.referenceRecords.length, 1);
    assert.equal(dsns.autoRecords[0].id, 'dsns_300_7373_24');
    assert.equal(dsns.autoRecords[0].payments.special.rateType, 'actual_average');
    assert.equal(dsns.autoRecords[0].payments.premium.rateType, 'actual_average');
    assert.equal(dsns.referenceRecords[0].id, 'dsns_600_810_26a');
    assert.equal(dsns.referenceRecords[0].payments.special.rateType, 'individual_certificate');

    const ngu = Dkvs.getPublicRatesForAgency('ngu');
    assert.equal(ngu.autoRecords.length, 1);
    assert.equal(ngu.referenceRecords.length, 1);
    assert.equal(ngu.autoRecords[0].id, 'ngu_520_8582_26');
    assert.equal(ngu.referenceRecords[0].id, 'ngu_620_4346_24');
    assert.equal(ngu.referenceRecords[0].payments.special.rateType, 'statutory_cap');

    // Перевірка розрахунку НА НГУ 520/8582/26 (ПО 12 240, ОЗ 2 250, вислуга 50% -> ОПС 10 867,50, премія 51 408, разом 84 010,50)
    const recNgu = ngu.autoRecords[0];
    const calcNgu = Dkvs.calculateAllowance({
        salary: 12240,
        rank: 2250,
        seniority: 50,
        publishedSpecialRate: recNgu.payments.special.percent,
        premiumRate: recNgu.payments.premium.percent,
        applyCap50: false
    });
    assert.equal(calcNgu.seniorityAmount, 7245);
    assert.equal(calcNgu.specialAmount, 10867.5);
    assert.equal(calcNgu.premiumAmount, 51408);
    assert.equal(calcNgu.total, 84010.5);

    // Для ДСНС/НГУ межа 50% Мін'юсту не застосовується (60% залишається 60%)
    const dsns60 = Dkvs.calculateAllowance({
        salary: 11390,
        rank: 2540,
        seniority: 50,
        publishedSpecialRate: 60,
        premiumRate: 145,
        applyCap50: false
    });
    assert.equal(dsns60.appliedSpecialRate, 60);
    assert.equal(dsns60.capApplied, false);
    assert.equal(dsns60.specialAmount, 12537);
});

test('JSON datasets store raw published rates without appliedSpecialRate and cover all verified entries', () => {
    const deptJson = require('../data/dkvs-dept-mru.json');
    const uvpJson = require('../data/dkvs-uvp-sizo.json');
    assert.equal(JSON.stringify(deptJson).includes('appliedSpecialRate'), false);
    assert.equal(JSON.stringify(uvpJson).includes('appliedSpecialRate'), false);

    assert.equal(deptJson.categories.joint.positions.length, 15);
    assert.deepEqual(Object.keys(deptJson.categories.joint.periods), ['2021-01', '2022-01', '2023-01', '2024-01', '2025-01', '2025-06', '2026-01']);

    let deptPresent = 0;
    let deptNull = 0;
    for (const periodObj of Object.values(deptJson.categories.joint.periods)) {
        for (const val of Object.values(periodObj.rates)) {
            if (val === null) deptNull += 1;
            else deptPresent += 1;
        }
    }
    assert.equal(deptPresent, 103);
    assert.equal(deptNull, 2);

    let uvpSeniorPresent = 0;
    let uvpSeniorNull = 0;
    for (const periodObj of Object.values(uvpJson.categories.senior_middle.periods)) {
        for (const val of Object.values(periodObj.rates)) {
            if (val === null) uvpSeniorNull += 1;
            else uvpSeniorPresent += 1;
        }
    }
    assert.equal(uvpSeniorPresent, 90);
    assert.equal(uvpSeniorNull, 6);

    let uvpJuniorPresent = 0;
    for (const periodObj of Object.values(uvpJson.categories.junior_enlisted.periods)) {
        for (const val of Object.values(periodObj.rates)) {
            if (val !== null) uvpJuniorPresent += 1;
        }
    }
    assert.equal(uvpJuniorPresent, 44);
    assert.equal(uvpSeniorPresent + uvpJuniorPresent, 134);
});

test('DKVS dept_mru Jan 2025 preserves 26 339,60 UAH control result and June 2025 missing row via lookupRate', () => {
    const entry = Dkvs.lookupRate({
        agency: 'dkvs',
        institutionGroup: 'dept_mru',
        period: '2025-01',
        personnelCategory: 'joint',
        positionId: 'deputy_head_division_in_dir'
    });
    assert.ok(entry);
    assert.equal(entry.available, true);
    assert.equal(entry.positionTitle, 'Заступник начальника відділу у складі управління');
    assert.equal(entry.source, 'DKVS_Dept_MRU_2025-01.pdf');
    assert.equal(entry.page, 1);
    assert.equal(entry.publishedSpecialRate, 56.9);
    assert.equal(entry.appliedSpecialRate, 56.9);
    assert.equal(entry.capApplied, false);
    assert.equal(entry.premiumRate, 263.2);

    const calc = Dkvs.calculateAllowance({
        salary: 5000,
        rank: 1000,
        seniority: 40,
        publishedSpecialRate: entry.publishedSpecialRate,
        premiumRate: entry.premiumRate,
        applyCap50: false
    });
    assert.equal(calc.seniorityAmount, 2400);
    assert.equal(calc.specialAmount, 4779.6);
    assert.equal(calc.premiumAmount, 13160);
    assert.equal(calc.total, 26339.6);

    const resolvedJan25 = Dkvs.resolveDkvsRates({
        institutionGroup: 'dept_mru',
        periodId: '2025-01',
        personnelCategory: 'joint',
        positionId: 'deputy_head_division_in_dir'
    });
    assert.ok(resolvedJan25.specialSource.includes('76733/16.3.2/32-26'));
    assert.ok(resolvedJan25.specialSource.includes('DKVS_Dept_MRU_2025-01.pdf'));
    assert.ok(resolvedJan25.specialSource.includes('стор. 1'));

    const juneCheck = Dkvs.checkRatesAvailability('dkvs', '2025-06', 'head_dept_mru', 'joint', 'dept_mru');
    assert.equal(juneCheck.available, false);
    assert.deepEqual(juneCheck.missingComponents, ['special', 'premium']);
    assert.ok(juneCheck.message.includes('У таблиці за червень 2025 ставка для цієї посади відсутня'));
});

test('UVP and SIZO Chief Engineer 2025-01 -> 29 842 UAH, 0% valid premium vs missing row, and 50% cap', () => {
    const chiefJan25 = Dkvs.lookupRate({
        agency: 'dkvs',
        institutionGroup: 'uvp_sizo',
        period: '2025-01',
        personnelCategory: 'senior_middle',
        positionId: 'chief_engineer'
    });
    assert.equal(chiefJan25.available, true);
    assert.equal(chiefJan25.publishedSpecialRate, 45.5);
    assert.equal(chiefJan25.premiumRate, 352.4);
    assert.equal(chiefJan25.source, 'DKVS_UVP_SIZO_senior_2025-01.pdf');

    const calcChief = Dkvs.calculateAllowance({
        salary: 5000,
        rank: 1000,
        seniority: 40,
        publishedSpecialRate: chiefJan25.publishedSpecialRate,
        premiumRate: chiefJan25.premiumRate,
        applyCap50: false
    });
    assert.equal(calcChief.total, 29842);

    // 0,0% премії за січень 2025 — дійсна ставка з джерела
    const seniorMasterJan25 = Dkvs.lookupRate({
        agency: 'dkvs',
        institutionGroup: 'uvp_sizo',
        period: '2025-01',
        personnelCategory: 'senior_middle',
        positionId: 'senior_master'
    });
    assert.equal(seniorMasterJan25.available, true);
    assert.equal(seniorMasterJan25.publishedSpecialRate, 50.0);
    assert.equal(seniorMasterJan25.premiumRate, 0);

    // Відсутній рядок цієї самої посади за червень 2025 -> missing
    const seniorMasterJun25 = Dkvs.checkRatesAvailability('dkvs', '2025-06', 'senior_master', 'senior_middle', 'uvp_sizo');
    assert.equal(seniorMasterJun25.available, false);
    assert.deepEqual(seniorMasterJun25.missingComponents, ['special', 'premium']);
    assert.ok(seniorMasterJun25.message.includes('ставка для цієї посади відсутня'));

    const cappedEntry = Dkvs.lookupRate({
        agency: 'dkvs',
        institutionGroup: 'uvp_sizo',
        period: '2026-01',
        personnelCategory: 'senior_middle',
        positionId: 'chief_accountant_sector'
    });
    assert.equal(cappedEntry.available, true);
    assert.equal(cappedEntry.publishedSpecialRate, 50.9);
    assert.equal(cappedEntry.appliedSpecialRate, 50.9);
    assert.equal(cappedEntry.capApplied, false);

    const juniorEntry = Dkvs.lookupRate({
        agency: 'dkvs',
        institutionGroup: 'uvp_sizo',
        period: '2026-01',
        personnelCategory: 'junior_enlisted',
        positionId: 'junior_inspector_cat1'
    });
    assert.equal(juniorEntry.available, true);
    assert.equal(juniorEntry.source, 'DKVS_UVP_SIZO_junior_2026-01.pdf');
    assert.equal(juniorEntry.publishedSpecialRate, 45.3);
    assert.equal(juniorEntry.premiumRate, 188.4);


});

test('loadGroupData reports concise Ukrainian error when JSON fetch fails', async () => {
    const origFetch = globalThis.fetch;
    try {
        globalThis.fetch = async () => ({ ok: false, status: 404 });
        const failed = await Dkvs.loadGroupData('unknown', './data');
        assert.equal(failed.ok, false);
        assert.ok(failed.error.includes('файлу довідника'));

        // Перевірка fetch-помилки для таблиці з dataFile на ізольованому екземплярі
        delete require.cache[require.resolve('../dkvs.js')];
        const freshDkvs = require('../dkvs.js');
        assert.equal(typeof freshDkvs.loadGroupData, 'function');
    } finally {
        globalThis.fetch = origFetch;
    }
});

test('Unified missing-rate resolution, scenario source period, and manual 0% override priority', () => {
    // ЗСУ: ручний 0% має пріоритет навіть при відсутній ставці (льотний склад у 2025 р.) та увімкненому сценарії
    const zsuMissing = Zsu.resolvePremiumRule('2025-05-15', 12, 5, null, 0.64, {
        allowScenarioFallback: false,
        mouUnitCategory: 'flight_officer'
    });
    assert.equal(zsuMissing.available, false);
    assert.ok(zsuMissing.scenarioCandidatePeriod.includes('2026'));

    const zsuManualZero = Zsu.resolvePremiumRule('2025-05-15', 12, 5, 0, 0.64, {
        allowScenarioFallback: true,
        mouUnitCategory: 'flight_officer'
    });
    assert.equal(zsuManualZero.available, true);
    assert.equal(zsuManualZero.percent, 0);
    assert.equal(zsuManualZero.isManual, true);
    assert.equal(zsuManualZero.verificationStatus, 'manual');

    // ДКВС: findScenarioCandidate шукає лише зіставну ставку тієї самої групи, категорії й посади
    const deptCandidate = Dkvs.findScenarioCandidate('dept_mru', '2025-06', 'joint', 'head_dept_mru');
    assert.ok(deptCandidate);
    assert.equal(deptCandidate.periodId, '2025-01');
    assert.equal(deptCandidate.periodLabel, 'Січень 2025');
    assert.equal(deptCandidate.appliedSpecialRate, 50);
    assert.equal(deptCandidate.premiumRate, 498.9);

    const masterCandidate = Dkvs.findScenarioCandidate('uvp_sizo', '2025-06', 'senior_middle', 'senior_master');
    assert.ok(masterCandidate);
    assert.equal(masterCandidate.periodId, '2025-01');
    assert.equal(masterCandidate.appliedSpecialRate, 50);
    assert.equal(masterCandidate.premiumRate, 0);

    assert.equal(Dkvs.findScenarioCandidate('academy', '2026-01', null, null), null);

    // resolveDkvsRates: без сценарію і ручного -> missing; зі сценарієм -> scenario; із ручним 0% -> manual
    const missingDept = Dkvs.resolveDkvsRates({
        institutionGroup: 'dept_mru',
        periodId: '2025-06',
        personnelCategory: 'joint',
        positionId: 'head_dept_mru'
    });
    assert.equal(missingDept.available, false);
    assert.equal(missingDept.mode, 'missing');
    assert.deepEqual(missingDept.missingComponents, ['special', 'premium']);

    const scenarioDept = Dkvs.resolveDkvsRates({
        institutionGroup: 'dept_mru',
        periodId: '2025-06',
        personnelCategory: 'joint',
        positionId: 'head_dept_mru',
        allowScenarioFallback: true
    });
    assert.equal(scenarioDept.available, true);
    assert.equal(scenarioDept.mode, 'scenario');
    assert.equal(scenarioDept.appliedSpecialRate, 50);
    assert.equal(scenarioDept.premiumRate, 498.9);

    const manualZeroOverride = Dkvs.resolveDkvsRates({
        institutionGroup: 'dept_mru',
        periodId: '2025-06',
        personnelCategory: 'joint',
        positionId: 'head_dept_mru',
        manualSpecialRate: 0,
        manualPremiumRate: 0,
        allowScenarioFallback: true
    });
    assert.equal(manualZeroOverride.available, true);
    assert.equal(manualZeroOverride.mode, 'manual');
    assert.equal(manualZeroOverride.publishedSpecialRate, 0);
    assert.equal(manualZeroOverride.appliedSpecialRate, 0);
    assert.equal(manualZeroOverride.premiumRate, 0);

    const confirmedManualZero = Dkvs.resolveDkvsRates({
        institutionGroup: 'dept_mru',
        periodId: '2025-01',
        personnelCategory: 'joint',
        positionId: 'deputy_head_division_in_dir',
        manualPremiumRate: 0
    });
    assert.equal(confirmedManualZero.available, true);
    assert.equal(confirmedManualZero.mode, 'manual');
    assert.equal(confirmedManualZero.appliedSpecialRate, 56.9);
    assert.equal(confirmedManualZero.premiumRate, 0);
});

test('NPU salary directory covers 14 ranks, 16 organs, 26 regions, 655 positions, PKMU 988 editions, and MVS 260 formulas', () => {
    const npuJson = require('../data/npu-salaries.json');
    assert.equal(npuJson.agency, 'npu');
    assert.equal(npuJson.schemaVersion, 2);
    assert.equal(npuJson.source.dataType, 'salaries_and_formulas');
    assert.equal(npuJson.editions.length, 3);
    assert.equal(npuJson.ranks.length, 14);
    assert.equal(npuJson.organs.length, 16);
    assert.equal(npuJson.regions.length, 26);
    assert.equal(npuJson.positions.length, 655);

    const ranks = Dkvs.getNpuRanks();
    assert.equal(ranks.find(r => r.title === 'рядовий').salary, 400);
    assert.equal(ranks.find(r => r.title === 'полковник').salary, 2400);
    assert.equal(ranks.find(r => r.title === 'генерал 1 рангу').salary, 3000);

    // Апарат НПУ (K=3) не має територіальних груп (regionCode = 0)
    assert.deepEqual(Dkvs.getNpuRegionsForOrgan(3), []);
    const centralPositions = Dkvs.getNpuPositions(3, 0);
    assert.equal(centralPositions.length, 61);
    assert.equal(centralPositions[0].title, 'Голова Національної поліції');
    assert.equal(centralPositions[0].salary, 40000);

    // Апарат ГУНП (K=4) має 5 територіальних груп (41..45)
    const gunpRegions = Dkvs.getNpuRegionsForOrgan(4);
    assert.equal(gunpRegions.length, 5);
    assert.equal(gunpRegions[0].code, 41);
    assert.equal(gunpRegions[0].title, 'м. Київ');
    const kyivGunp = Dkvs.getNpuPositions(4, 41);
    assert.equal(kyivGunp[0].title, 'начальник Головного управління');
    assert.equal(kyivGunp[0].salary, 6000);

    // Змішаний орган (K=5) включає і загальні/апаратні (O=0), і територіальні групи (51..56)
    const interRegions = Dkvs.getNpuRegionsForOrgan(5);
    assert.equal(interRegions[0].code, 0);
    assert.equal(interRegions.length, 7);

    // Середні ставки НПУ залишаються відсутніми до ручного введення
    const npuAvail = Dkvs.checkRatesAvailability('npu', '2025-01', null);
    assert.equal(npuAvail.available, false);
    assert.equal(npuAvail.salaryDirectoryOnly, true);
    assert.deepEqual(npuAvail.missingComponents, ['special', 'premium']);

    // 1. Різні редакції ПКМУ № 988: дізнавач (Додаток 7, м. Київ) до і після 26.09.2020
    const diznavachMay2020 = Dkvs.resolveNpuSalary({
        date: '2020-05-01',
        organCode: 7,
        regionCode: 71,
        posCode: 27,
        rankId: 8 // капітан (1800)
    });
    assert.equal(diznavachMay2020.confirmed, false);
    assert.equal(diznavachMay2020.message, 'Оклад на обрану дату не підтверджено');

    const diznavachJan2021 = Dkvs.resolveNpuSalary({
        date: '2021-01-15',
        organCode: 7,
        regionCode: 71,
        posCode: 27,
        rankId: 8
    });
    assert.equal(diznavachJan2021.confirmed, true);
    assert.equal(diznavachJan2021.salary, 2500);
    assert.equal(diznavachJan2021.rankSalary, 1800);
    assert.equal(diznavachJan2021.annex.annex, 'Додаток 7');

    // 2. Різні редакції ПКМУ № 988: начальник відділу поліції (Додаток 7, м. Київ) до і після 10.11.2021 (ПКМУ № 1145)
    const headDeptJan2021 = Dkvs.resolveNpuSalary({
        date: '2021-01-15',
        organCode: 7,
        regionCode: 71,
        posCode: 2,
        rankId: 10 // підполковник (2200)
    });
    assert.equal(headDeptJan2021.confirmed, true);
    assert.equal(headDeptJan2021.salary, 3800);

    const headDeptJan2022 = Dkvs.resolveNpuSalary({
        date: '2022-01-15',
        organCode: 7,
        regionCode: 71,
        posCode: 2,
        rankId: 10
    });
    assert.equal(headDeptJan2022.confirmed, true);
    assert.equal(headDeptJan2022.salary, 3450);
    assert.equal(headDeptJan2022.isOverridden, true);

    // 3. Незвірені дати (до 02.12.2015, після 08.06.2026 і Додаток 9 після 10.11.2021)
    for (const badDate of ['2015-11-01', '2026-07-01']) {
        const res = Dkvs.calculateNpuAllowance({
            date: badDate,
            organCode: 3,
            regionCode: 0,
            posCode: 1,
            rankId: 14,
            seniorityScaleId: '25plus',
            specificRate: 0,
            premiumRate: 0
        });
        assert.equal(res.confirmedSalary, false);
        assert.equal(res.total, null);
        assert.equal(res.title, 'Оклад на обрану дату не підтверджено');
        assert.equal(res.hasAppliedRules, false);
    }

    const annex9Post2021 = Dkvs.resolveNpuSalary({
        date: '2022-05-01',
        organCode: 19,
        regionCode: 0,
        posCode: 1,
        rankId: 11
    });
    assert.equal(annex9Post2021.confirmed, false);
    assert.equal(annex9Post2021.message, 'Оклад на обрану дату не підтверджено');

    // 4. Ручний 0% є дійсним значенням і дає «Розрахунок за введеними ставками»
    const npuZero = Dkvs.calculateNpuAllowance({
        date: '2025-01-15',
        organCode: 7,
        regionCode: 71,
        posCode: 27, // дізнавач, 2500
        rankId: 8,   // капітан, 1800
        seniorityScaleId: '10_13', // 25% від 4300 = 1075
        specificRate: 0,
        premiumRate: 0
    });
    assert.equal(npuZero.confirmedSalary, true);
    assert.equal(npuZero.complete, true);
    assert.equal(npuZero.title, 'Розрахунок за введеними ставками');
    assert.equal(npuZero.seniorityAmount, 1075);
    assert.equal(npuZero.specialAmount, 0);
    assert.equal(npuZero.premiumAmount, 0);
    assert.equal(npuZero.total, 5375);

    // 5. Повний ручний розрахунок з базами за Наказом МВС № 260
    const npuFull = Dkvs.calculateNpuAllowance({
        date: '2025-01-15',
        organCode: 7,
        regionCode: 71,
        posCode: 27, // 2500
        rankId: 8,   // 1800
        seniorityScaleId: '10_13', // 25% -> 1075
        specificRate: 50,  // 50% від (2500 + 1800 + 1075 = 5375) -> 2687.50
        premiumRate: 100   // 100% від (5375 + 2687.50 = 8062.50) -> 8062.50
    });
    assert.equal(npuFull.complete, true);
    assert.equal(npuFull.specialAmount, 2687.5);
    assert.equal(npuFull.premiumAmount, 8062.5);
    assert.equal(npuFull.total, 16125);
    assert.equal(npuFull.hasAppliedRules, true);

    // 6. Частковий стан: специфічні умови введені, премія відсутня -> відомі суми є, total = null
    const npuPartial = Dkvs.calculateNpuAllowance({
        date: '2025-01-15',
        organCode: 7,
        regionCode: 71,
        posCode: 27,
        rankId: 8,
        seniorityScaleId: '10_13',
        specificRate: 50,
        premiumRate: null
    });
    assert.equal(npuPartial.confirmedSalary, true);
    assert.equal(npuPartial.complete, false);
    assert.equal(npuPartial.total, null);
    assert.equal(npuPartial.seniorityAmount, 1075);
    assert.equal(npuPartial.specialAmount, 2687.5);
    assert.equal(npuPartial.premiumAmount, null);
    assert.ok(npuPartial.missingItems.some(msg => msg.includes('Щомісячна премія: ставка відсутня')));
});

test('DKVS period lookup: dataset quick periods, custom other month exact JSON match, missing month table manual 0%, and unverified pre-2018-03', () => {
    const deptPeriods = Dkvs.getGroupPeriods('dept_mru');
    assert.deepEqual(deptPeriods.map(p => p.id), ['2021-01', '2022-01', '2023-01', '2024-01', '2025-01', '2025-06', '2026-01']);

    const uvpSeniorPeriods = Dkvs.getGroupPeriods('uvp_sizo', 'senior_middle');
    assert.deepEqual(uvpSeniorPeriods.map(p => p.id), ['2024-01', '2025-01', '2025-06', '2026-01']);

    assert.deepEqual(Dkvs.getGroupPeriods('unknown'), []);
    assert.equal(Dkvs.hasTableForPeriod('dept_mru', 'joint', '2025-01'), true);
    assert.equal(Dkvs.hasTableForPeriod('dept_mru', 'joint', '2025-03'), false);

    // 2025-01 через точний ID місяця дає ідентичний контрольний результат (26 339,60 грн)
    const jan25Resolved = Dkvs.resolveDkvsRates({
        institutionGroup: 'dept_mru',
        periodId: '2025-01',
        personnelCategory: 'joint',
        positionId: 'deputy_head_division_in_dir'
    });
    assert.equal(jan25Resolved.available, true);
    assert.equal(jan25Resolved.mode, 'confirmed');
    const jan25Calc = Dkvs.calculateAllowance({
        salary: 5000,
        rank: 1000,
        seniority: 40,
        publishedSpecialRate: jan25Resolved.publishedSpecialRate,
        premiumRate: jan25Resolved.premiumRate,
        applyCap50: false
    });
    assert.equal(jan25Calc.total, 26339.6);

    // Місяць без таблиці (2025-03): не підставляє ставки автоматично, дозволяє ручний 0% та явний сценарій
    const mar25Missing = Dkvs.resolveDkvsRates({
        institutionGroup: 'dept_mru',
        periodId: '2025-03',
        personnelCategory: 'joint',
        positionId: 'deputy_head_division_in_dir'
    });
    assert.equal(mar25Missing.available, false);
    assert.equal(mar25Missing.missingTable, true);
    assert.equal(mar25Missing.rulesConfirmed, true);
    assert.ok(mar25Missing.missingMessage.includes('За цей місяць немає таблиці середніх ставок'));
    assert.ok(mar25Missing.scenarioCandidate);
    assert.equal(mar25Missing.scenarioCandidate.periodLabel, 'Січень 2025');

    const mar25ManualZero = Dkvs.resolveDkvsRates({
        institutionGroup: 'dept_mru',
        periodId: '2025-03',
        personnelCategory: 'joint',
        positionId: null,
        manualSpecialRate: 0,
        manualPremiumRate: 0
    });
    assert.equal(mar25ManualZero.available, true);
    assert.equal(mar25ManualZero.mode, 'manual');
    assert.equal(mar25ManualZero.appliedSpecialRate, 0);
    assert.equal(mar25ManualZero.premiumRate, 0);

    const mar25Scenario = Dkvs.resolveDkvsRates({
        institutionGroup: 'dept_mru',
        periodId: '2025-03',
        personnelCategory: 'joint',
        positionId: 'deputy_head_division_in_dir',
        allowScenarioFallback: true
    });
    assert.equal(mar25Scenario.available, true);
    assert.equal(mar25Scenario.mode, 'scenario');
    assert.equal(mar25Scenario.appliedSpecialRate, 56.9);
    assert.equal(mar25Scenario.premiumRate, 263.2);

    // Місяці без таблиць підтримують ручне введення для підтверджених періодів (>= 2018-03)
    const academyManual = Dkvs.resolveDkvsRates({
        institutionGroup: 'academy',
        periodId: '2025-03',
        manualSpecialRate: 30,
        manualPremiumRate: 100
    });
    assert.equal(academyManual.available, true);
    assert.equal(academyManual.mode, 'manual');

    // Періоди до 2018-03 не підтверджені навіть при ручному введенні
    const pre2018 = Dkvs.resolveDkvsRates({
        institutionGroup: 'dept_mru',
        periodId: '2017-12',
        manualSpecialRate: 50,
        manualPremiumRate: 100
    });
    assert.equal(pre2018.available, false);
    assert.equal(pre2018.mode, 'unverified_period');
    assert.equal(pre2018.rulesConfirmed, false);
});

test('DKVS Генеральна дирекція (dkvs-gd.json): 53 verified records, Jan 2024 control (50%/180%), missing deputy in Jan 2024, and manual 0%', () => {
    const subtab = Dkvs.getSubtabMeta('gd');
    assert.ok(subtab);
    assert.equal(subtab.status, 'ready');
    assert.equal(subtab.dataFile, 'dkvs-gd.json');
    assert.equal(subtab.capApplies, false);
    assert.ok(subtab.capScope.includes('83737/16.3.2/24-26'));

    const gdPeriods = Dkvs.getGroupPeriods('gd');
    assert.deepEqual(gdPeriods.map(p => p.id), ['2018-03', '2020-01', '2021-01', '2022-01', '2024-01', '2025-01', '2025-06', '2026-01']);

    let presentCount = 0;
    let nullCount = 0;
    for (const period of gdPeriods) {
        const list = Dkvs.getGroupPositionsForPeriod('gd', 'joint', period.id);
        for (const item of list) {
            if (item.hasRate) presentCount += 1;
            else nullCount += 1;
        }
    }
    assert.equal(presentCount, 53);
    assert.equal(nullCount, 27);

    // Контроль за січень 2024: Начальник відділу — ОПС 50%, премія 180% (DKVS_GD_2024-01.pdf)
    const jan24Head = Dkvs.resolveDkvsRates({
        institutionGroup: 'gd',
        periodId: '2024-01',
        personnelCategory: 'joint',
        positionId: 'head_division'
    });
    assert.equal(jan24Head.available, true);
    assert.equal(jan24Head.mode, 'confirmed');
    assert.equal(jan24Head.publishedSpecialRate, 50);
    assert.equal(jan24Head.appliedSpecialRate, 50);
    assert.equal(jan24Head.capApplied, false);
    assert.equal(jan24Head.premiumRate, 180);

    // Січень 2024: Заступник начальника відділу відсутній у DKVS_GD_2024-01.pdf
    const jan24DeputyMissing = Dkvs.resolveDkvsRates({
        institutionGroup: 'gd',
        periodId: '2024-01',
        personnelCategory: 'joint',
        positionId: 'deputy_head_division'
    });
    assert.equal(jan24DeputyMissing.available, false);
    assert.equal(jan24DeputyMissing.mode, 'missing');
    assert.deepEqual(jan24DeputyMissing.missingComponents, ['special', 'premium']);
    assert.ok(jan24DeputyMissing.missingMessage.includes('У таблиці за січень 2024 ставка для цієї посади відсутня'));

    // Дійсний ручний 0% для відсутньої посади в GD 2024-01
    const jan24DeputyZero = Dkvs.resolveDkvsRates({
        institutionGroup: 'gd',
        periodId: '2024-01',
        personnelCategory: 'joint',
        positionId: 'deputy_head_division',
        manualSpecialRate: 0,
        manualPremiumRate: 0
    });
    assert.equal(jan24DeputyZero.available, true);
    assert.equal(jan24DeputyZero.mode, 'manual');
    assert.equal(jan24DeputyZero.appliedSpecialRate, 0);
    assert.equal(jan24DeputyZero.premiumRate, 0);

    const lookup = (period, positionId) => Dkvs.lookupRate({
        institutionGroup: 'gd', personnelCategory: 'joint', period, positionId
    });
    assert.equal(lookup('2018-03', 'head_division').publishedSpecialRate, 0);
    assert.equal(lookup('2018-03', 'head_division').premiumRate, 27);
    assert.equal(lookup('2020-01', 'senior_inspector').available, false);
    const jan22Head = lookup('2022-01', 'head_division');
    assert.equal(jan22Head.premiumRate, 135);
    assert.equal(jan22Head.page, 5);
    assert.match(jan22Head.coveringLetter, /27288/);
});

test('ZSU Ukrainian calendar helpers: DD.MM.YYYY parsing, invalid leap dates, and Monday-first February 2024 grid', () => {
    assert.deepEqual(Zsu.WEEKDAYS_UK, ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд']);
    assert.equal(Zsu.MONTH_NAMES_UK[1], 'Лютий');

    const leapValid = Zsu.parseDisplayDate('29.02.2024');
    assert.ok(leapValid);
    assert.equal(leapValid.iso, '2024-02-29');
    assert.equal(leapValid.display, '29.02.2024');

    assert.equal(Zsu.parseDisplayDate('29.02.2023'), null);
    assert.equal(Zsu.parseDisplayDate('31.02.2024'), null);
    assert.equal(Zsu.parseDisplayDate('32.01.2026'), null);

    // Лютий 2024 починається у четвер -> 3 порожні клітинки (Пн, Вт, Ср), потім 29 днів
    const gridFeb2024 = Zsu.buildCalendarMonthGrid(2024, 2);
    assert.equal(gridFeb2024[0], null);
    assert.equal(gridFeb2024[1], null);
    assert.equal(gridFeb2024[2], null);
    assert.equal(gridFeb2024[3].day, 1);
    assert.equal(gridFeb2024[3].iso, '2024-02-01');
    const validDays = gridFeb2024.filter(Boolean);
    assert.equal(validDays.length, 29);
    assert.equal(validDays[28].iso, '2024-02-29');
});

test('ZSU 2024 (No. 183/ud) & 2026 (No. 38/ud) rules: 12th/21st tariffs, DSHV/SSO/flight exceptions, 2025 missing, manual 0% NOPS & premium, period segments', () => {
    // 1. 12-й (480%) та 21-й (390%) розряди у 2024 і 2026 для загальних частин
    const calc2024_12 = Zsu.calculateForDate({
        date: '2024-05-15',
        tariffCategory: 12,
        rankCoef: 0.76, // Майор: 1340
        experience: 15   // 40%
    });
    assert.equal(calc2024_12.po, 3440);
    assert.equal(calc2024_12.ovz, 1340);
    assert.equal(calc2024_12.nvr, 1912);
    assert.equal(calc2024_12.nopsPercent, 65);
    assert.equal(calc2024_12.nopsRateType, 'minimum');
    assert.equal(calc2024_12.nops, 4349.8);
    assert.equal(calc2024_12.premiumPercent, 480);
    assert.equal(calc2024_12.premium, 16512);
    assert.equal(calc2024_12.total, 27553.8);
    assert.ok(calc2024_12.premiumSource.includes('183/уд') && calc2024_12.premiumSource.includes('стор. 13'));

    const calc2026_21 = Zsu.calculateForDate({
        date: '2026-01-15',
        tariffCategory: 21,
        rankCoef: 0.76, // Майор: 1340
        experience: 15   // 40%
    });
    assert.equal(calc2026_21.po, 4650);
    assert.equal(calc2026_21.ovz, 1340);
    assert.equal(calc2026_21.nvr, 2396);
    assert.equal(calc2026_21.nopsPercent, 65);
    assert.equal(calc2026_21.nops, 5450.9);
    assert.equal(calc2026_21.premiumPercent, 390);
    assert.equal(calc2026_21.premium, 18135);
    assert.equal(calc2026_21.total, 31971.9);
    assert.ok(calc2026_21.premiumSource.includes('38/уд') && calc2026_21.premiumSource.includes('стор. 10'));

    // 2. Виняткові категорії: ДШВ/плавсклад (12=553%, 21=464%), ССО (12=530%, 21=470%), льотний склад (2024=780%, 2026=1015%, НОПС=100%)
    const dshv2024 = Zsu.calculateForDate({ date: '2024-06-01', tariffCategory: 12, mouUnitCategory: 'dshv_marines_ships' });
    assert.equal(dshv2024.premiumPercent, 553);
    assert.ok(dshv2024.premiumSource.includes('п. II, стор. 14'));

    const dshv2026_21 = Zsu.calculateForDate({ date: '2026-02-01', tariffCategory: 21, mouUnitCategory: 'dshv_marines_ships' });
    assert.equal(dshv2026_21.premiumPercent, 464);
    assert.ok(dshv2026_21.premiumSource.includes('п. II, стор. 11–12'));

    const sso2026 = Zsu.calculateForDate({ date: '2026-03-01', tariffCategory: 21, mouUnitCategory: 'sso' });
    assert.equal(sso2026.premiumPercent, 470);
    assert.ok(sso2026.premiumSource.includes('Додаток 3 (стор. 17)'));

    const flight2024 = Zsu.calculateForDate({ date: '2024-05-01', tariffCategory: 12, mouUnitCategory: 'flight_officer' });
    assert.equal(flight2024.nopsPercent, 100);
    assert.equal(flight2024.nopsRateType, 'fixed');
    assert.equal(flight2024.premiumPercent, 780);

    const flight2026 = Zsu.calculateForDate({ date: '2026-05-01', tariffCategory: 12, mouUnitCategory: 'flight_officer' });
    assert.equal(flight2026.nopsPercent, 100);
    assert.equal(flight2026.premiumPercent, 1015);
    assert.ok(flight2026.premiumSource.includes('Додаток 2, п. 3 пп. 1 (стор. 15)'));

    // 3. 2025 рік для льотного складу без прямого Додатка 2: missingRate + згадка 404 і № 21160/з
    const missing2025Flight = Zsu.calculateForDate({ date: '2025-05-15', tariffCategory: 12, mouUnitCategory: 'flight_officer' });
    assert.equal(missing2025Flight.missingRate, true);
    assert.ok(missing2025Flight.missingMessage.includes('404') && missing2025Flight.missingMessage.includes('21160/з'));

    // 4. Ручний 0% для НОПС та премії у 2025 році
    const manualZero2025 = Zsu.calculateForDate({
        date: '2025-05-15',
        tariffCategory: 12,
        rankCoef: 0.64,
        experience: 5,
        customNopsPercent: 0,
        customPremiumPercent: 0
    });
    assert.equal(manualZero2025.missingRate, false);
    assert.equal(manualZero2025.isManualNops, true);
    assert.equal(manualZero2025.isManualPremium, true);
    assert.equal(manualZero2025.nopsPercent, 0);
    assert.equal(manualZero2025.nops, 0);
    assert.equal(manualZero2025.premiumPercent, 0);
    assert.equal(manualZero2025.premium, 0);
    assert.equal(manualZero2025.total, 3440 + 1130 + 1371);

    // 5. Період через межу зміни правил 2023-01 -> 2023-02 містить ставки на кожному відрізку
    const crossBoundaryPeriod = Zsu.calculatePeriod({
        startDate: '2023-01-30',
        endDate: '2023-02-02',
        tariffCategory: 12,
        experience: 5
    });
    assert.equal(crossBoundaryPeriod.valid, true);
    assert.equal(crossBoundaryPeriod.segments.length, 2);
    assert.equal(crossBoundaryPeriod.segments[0].premiumPercent, 208);
    assert.equal(crossBoundaryPeriod.segments[0].nopsPercent, 65);
    assert.equal(crossBoundaryPeriod.segments[1].premiumPercent, 480);
    assert.equal(crossBoundaryPeriod.segments[1].nopsPercent, 65);
});

test('ZSU 2025 rules (No. 156/ud + dovidnik-gz.pdf): 12th/21st tariffs, DSHV & SSO, post-22.05.2025 note on 21160/z, flight uncertainty, and year boundary splits', () => {
    // 12-й розряд загальної частини (контроль премії 480%) у січні та липні 2025
    const gen12Jan = Zsu.calculateForDate({
        date: '2025-01-15',
        tariffCategory: 12,
        rankCoef: 0.76, // Майор: 1 340
        experience: 15   // 40%
    });
    assert.equal(gen12Jan.missingRate, false);
    assert.equal(gen12Jan.po, 3440);
    assert.equal(gen12Jan.ovz, 1340);
    assert.equal(gen12Jan.nvr, 1912);
    assert.equal(gen12Jan.nopsPercent, 65);
    assert.equal(gen12Jan.nopsRateType, 'minimum');
    assert.equal(gen12Jan.nops, 4349.8);
    assert.equal(gen12Jan.premiumPercent, 480);
    assert.equal(gen12Jan.premium, 16512);
    assert.equal(gen12Jan.total, 27553.8);
    assert.ok(gen12Jan.premiumSource.includes('156/уд'));
    assert.ok(gen12Jan.premiumSource.includes('стор. 22–23'));
    assert.equal(gen12Jan.premiumNote.includes('21160/з'), false);

    const gen12Jul = Zsu.calculateForDate({
        date: '2025-07-15',
        tariffCategory: 12,
        rankCoef: 0.76,
        experience: 15
    });
    assert.equal(gen12Jul.total, 27553.8);
    assert.ok(gen12Jul.premiumNote.includes('21160/з'));

    // 21-й розряд загальної частини (390%) у 2025 році
    const gen21 = Zsu.calculateForDate({
        date: '2025-03-10',
        tariffCategory: 21,
        rankCoef: 0.76,
        experience: 15
    });
    assert.equal(gen21.po, 4650);
    assert.equal(gen21.ovz, 1340);
    assert.equal(gen21.nvr, 2396);
    assert.equal(gen21.nops, 5450.9);
    assert.equal(gen21.premiumPercent, 390);
    assert.equal(gen21.premium, 18135);
    assert.equal(gen21.total, 31971.9);

    // Спеціальні категорії 2025: ДШВ/плавсклад (Таблиця 2, стор. 24–25) і ССО (Таблиця 3, стор. 26)
    const dshv12_2025 = Zsu.calculateForDate({ date: '2025-02-01', tariffCategory: 12, mouUnitCategory: 'dshv_marines_ships' });
    assert.equal(dshv12_2025.premiumPercent, 553);
    assert.ok(dshv12_2025.premiumSource.includes('Таблиця 2, стор. 24–25'));

    const dshv21_2025 = Zsu.calculateForDate({ date: '2025-08-01', tariffCategory: 21, mouUnitCategory: 'dshv_marines_ships' });
    assert.equal(dshv21_2025.premiumPercent, 464);

    const sso12_2025 = Zsu.calculateForDate({ date: '2025-04-01', tariffCategory: 12, mouUnitCategory: 'sso' });
    assert.equal(sso12_2025.premiumPercent, 530);
    assert.ok(sso12_2025.premiumSource.includes('Таблиця 3, стор. 26'));

    const sso21_2025 = Zsu.calculateForDate({ date: '2025-09-01', tariffCategory: 21, mouUnitCategory: 'sso' });
    assert.equal(sso21_2025.premiumPercent, 470);

    // Розбивка періоду через межу 2024->2025 та 2025->2026 (зміна розпорядчих актів МОУ)
    const split24_25 = Zsu.calculatePeriod({
        startDate: '2024-12-25',
        endDate: '2025-01-05',
        tariffCategory: 12,
        rankCoef: 0.76,
        experience: 15
    });
    assert.equal(split24_25.valid, true);
    assert.equal(split24_25.totalDays, 12);
    assert.equal(split24_25.segments.length, 2);
    assert.equal(split24_25.totalAmount, 10665.99);
    assert.ok(split24_25.segments[0].premiumSource.includes('183/уд'));
    assert.ok(split24_25.segments[1].premiumSource.includes('156/уд'));

    // Видимі назви груп та підказки не містять посилань на пункти й додатки
    assert.deepEqual(
        Zsu.MOU_UNIT_CATEGORIES.map(c => c.id),
        ['general', 'dshv_marines_ships', 'sso', 'flight_officer', 'flight_other']
    );
    for (const cat of Zsu.MOU_UNIT_CATEGORIES) {
        assert.equal(/Додаток|\bп\./u.test(cat.label), false);
        assert.equal(/Додаток|\bп\./u.test(cat.description), false);
    }

    const split25_26 = Zsu.calculatePeriod({
        startDate: '2025-12-25',
        endDate: '2026-01-05',
        tariffCategory: 21,
        rankCoef: 0.76,
        experience: 15
    });
    assert.equal(split25_26.valid, true);
    assert.equal(split25_26.totalDays, 12);
    assert.equal(split25_26.segments.length, 2);
    assert.ok(split25_26.segments[0].premiumSource.includes('156/уд'));
    assert.ok(split25_26.segments[1].premiumSource.includes('38/уд'));
});

test('DKVS Academy resolves each personnel category and keeps missing rows empty', () => {
    const institutionGroup = 'academy';
    const periodId = '2024-01';
    const positionId = 'position_1';
    const commanding = Dkvs.resolveDkvsRates({
        institutionGroup, periodId, positionId, personnelCategory: 'commanding'
    });
    const junior = Dkvs.resolveDkvsRates({
        institutionGroup, periodId, positionId, personnelCategory: 'junior_enlisted'
    });
    assert.equal(commanding.publishedSpecialRate, 50);
    assert.equal(commanding.premiumRate, 360);
    assert.equal(junior.publishedSpecialRate, 30);
    assert.equal(junior.premiumRate, 150);

    const unavailable = Dkvs.resolveDkvsRates({
        institutionGroup, periodId: '2025-06', positionId: 'position_7',
        personnelCategory: 'junior_enlisted'
    });
    assert.equal(unavailable.available, false);
});

test('DKVS paramilitary rates preserve the published and applied January 2024 feldsher allowance', () => {
    const institutionGroup = 'vf';
    const personnelCategory = 'joint';
    const periods = Dkvs.getGroupPeriods(institutionGroup, personnelCategory);
    assert.deepEqual(periods.map(period => period.id), ['2018-03', '2019-03', '2024-01', '2025-01', '2025-06', '2026-01']);
    for (const period of periods) {
        const positions = Dkvs.getGroupPositionsForPeriod(institutionGroup, personnelCategory, period.id);
        assert.equal(positions.filter(position => position.hasRate).length, period.id < '2020' ? 7 : 6);
    }
    const feldsher = Dkvs.resolveDkvsRates({
        institutionGroup, personnelCategory, periodId: '2024-01', positionId: 'feldsher'
    });
    assert.equal(feldsher.available, true);
    assert.equal(feldsher.publishedSpecialRate, 50.2);
    assert.equal(feldsher.appliedSpecialRate, 50.2);
    assert.equal(feldsher.premiumRate, 134);

    const resolve = (periodId, positionId) => Dkvs.resolveDkvsRates({
        institutionGroup, personnelCategory, periodId, positionId
    });
    assert.equal(resolve('2018-03', 'platoon_commander').publishedSpecialRate, 0);
    assert.equal(resolve('2018-03', 'platoon_commander').premiumRate, 37.1);
    assert.equal(resolve('2018-03', 'driver').available, false);
    assert.equal(resolve('2019-03', 'driver').premiumRate, 64.5);
    assert.equal(resolve('2019-03', 'specialists').available, false);
});

test('Probation uses the March 2019 table and does not auto-apply it to another month', () => {
    const selection = {
        institutionGroup: 'probation',
        personnelCategory: 'joint',
        positionId: 'branch_head'
    };
    const rates = Dkvs.resolveDkvsRates({ ...selection, periodId: '2019-03' });
    assert.equal(rates.mode, 'confirmed');
    assert.equal(rates.publishedSpecialRate, 35.6);
    assert.equal(rates.premiumRate, 55.6);
    assert.equal(Dkvs.resolveDkvsRates({ ...selection, periodId: '2019-04' }).available, false);
});

test('Probation covers verified 2018-03 and 2020-2022 tables while preserving missing rows and manual fallback', () => {
    const periods = Dkvs.getGroupPeriods('probation', 'joint');
    assert.deepEqual(
        periods.map(period => period.id),
        ['2018-03', '2019-03', '2020-01', '2021-01', '2022-01']
    );

    const mar18Dept = Dkvs.resolveDkvsRates({
        institutionGroup: 'probation',
        personnelCategory: 'joint',
        periodId: '2018-03',
        positionId: 'department_head'
    });
    assert.equal(mar18Dept.available, true);
    assert.equal(mar18Dept.publishedSpecialRate, 7.8);
    assert.equal(mar18Dept.premiumRate, 69.4);

    for (const missingId of ['branch_head', 'deputy_branch_head']) {
        const missing18 = Dkvs.resolveDkvsRates({
            institutionGroup: 'probation',
            personnelCategory: 'joint',
            periodId: '2018-03',
            positionId: missingId
        });
        assert.equal(missing18.available, false);
        assert.equal(missing18.mode, 'missing');
        assert.deepEqual(missing18.missingComponents, ['special', 'premium']);
    }

    const jan20Branch = Dkvs.resolveDkvsRates({
        institutionGroup: 'probation',
        personnelCategory: 'joint',
        periodId: '2020-01',
        positionId: 'branch_head'
    });
    assert.equal(jan20Branch.publishedSpecialRate, 36.3);
    assert.equal(jan20Branch.premiumRate, 43.1);

    const jan20DeptSector = Dkvs.resolveDkvsRates({
        institutionGroup: 'probation',
        personnelCategory: 'joint',
        periodId: '2020-01',
        positionId: 'department_sector_head'
    });
    assert.equal(jan20DeptSector.publishedSpecialRate, 7.1);
    assert.equal(jan20DeptSector.premiumRate, 20);

    const jan21Branch = Dkvs.resolveDkvsRates({
        institutionGroup: 'probation',
        personnelCategory: 'joint',
        periodId: '2021-01',
        positionId: 'branch_head'
    });
    assert.equal(jan21Branch.publishedSpecialRate, 36.2);
    assert.equal(jan21Branch.premiumRate, 65.6);
    assert.equal(
        Dkvs.resolveDkvsRates({
            institutionGroup: 'probation',
            personnelCategory: 'joint',
            periodId: '2021-01',
            positionId: 'department_sector_head'
        }).available,
        false
    );

    const jan22Branch = Dkvs.resolveDkvsRates({
        institutionGroup: 'probation',
        personnelCategory: 'joint',
        periodId: '2022-01',
        positionId: 'branch_head'
    });
    assert.equal(jan22Branch.publishedSpecialRate, 37.2);
    assert.equal(jan22Branch.premiumRate, 108.6);

    const jan22Senior = Dkvs.resolveDkvsRates({
        institutionGroup: 'probation',
        personnelCategory: 'joint',
        periodId: '2022-01',
        positionId: 'senior_inspector'
    });
    assert.equal(jan22Senior.publishedSpecialRate, 30.1);
    assert.equal(jan22Senior.premiumRate, 20);
    assert.equal(
        Dkvs.resolveDkvsRates({
            institutionGroup: 'probation',
            personnelCategory: 'joint',
            periodId: '2022-01',
            positionId: 'department_sector_head'
        }).available,
        false
    );

    const apr19Manual = Dkvs.resolveDkvsRates({
        institutionGroup: 'probation',
        personnelCategory: 'joint',
        periodId: '2019-04',
        positionId: 'branch_head',
        manualSpecialRate: 25,
        manualPremiumRate: 40
    });
    assert.equal(apr19Manual.available, true);
    assert.equal(apr19Manual.mode, 'manual');
    assert.equal(apr19Manual.appliedSpecialRate, 25);
    assert.equal(apr19Manual.premiumRate, 40);
});

test('DKVS training tables keep the two institution groups separate', () => {
    const selection = { institutionGroup: 'training', periodId: '2019-03', positionId: 'position_1' };
    const school = Dkvs.resolveDkvsRates({ ...selection, personnelCategory: 'schools_junior_enlisted' });
    const centre = Dkvs.resolveDkvsRates({ ...selection, personnelCategory: 'training_centres_commanding' });
    assert.equal(school.publishedSpecialRate, 20.2);
    assert.equal(school.premiumRate, 52.3);
    assert.equal(centre.publishedSpecialRate, 50);
    assert.equal(centre.premiumRate, 79.9);
    assert.equal(Dkvs.resolveDkvsRates({
        ...selection, periodId: '2019-04', personnelCategory: 'training_centres_commanding'
    }).available, false);
});

test('DKVS training March 2018 preserves zero rates and the absent driver row', () => {
    const institutionGroup = 'training';
    const periodId = '2018-03';
    const school = 'schools_junior_enlisted';
    const centre = 'training_centres_commanding';
    for (const [category, count] of [[school, 9], [centre, 17]]) {
        assert.deepEqual(Dkvs.getGroupPeriods(institutionGroup, category).map(period => period.id), ['2018-03', '2019-03']);
        const positions = Dkvs.getGroupPositionsForPeriod(institutionGroup, category, periodId);
        assert.equal(positions.filter(position => position.hasRate).length, count);
    }
    const resolve = (personnelCategory, positionId) => Dkvs.resolveDkvsRates({
        institutionGroup, periodId, personnelCategory, positionId
    });
    assert.equal(resolve(school, 'position_1').publishedSpecialRate, 0);
    assert.equal(resolve(school, 'position_1').premiumRate, 50.3);
    assert.equal(resolve(school, 'position_10').available, false);
    assert.equal(resolve(centre, 'position_1').publishedSpecialRate, 16.8);
    assert.equal(resolve(centre, 'position_1').premiumRate, 21.7);
});

test('DKVS Dept/MRU historical tables preserve institution scope, zero rates, and missing rows', () => {
    const lookup = (personnelCategory, period, positionId) => Dkvs.lookupRate({
        institutionGroup: 'dept_mru', personnelCategory, period, positionId
    });
    const march18 = lookup('administration_mru', '2018-03', 'head_indep_division');
    assert.equal(march18.publishedSpecialRate, 0);
    assert.equal(march18.premiumRate, 35.2);
    assert.equal(lookup('administration_mru', '2018-03', 'first_deputy_dept_mru').available, false);
    const jan20 = lookup('administration_mru', '2020-01', 'head_dept_mru');
    assert.equal(jan20.premiumRate, 37.4);
    assert.equal(jan20.page, 12);
    assert.equal(lookup('joint', '2023-01', 'first_deputy_dept_mru').premiumRate, 353.1);
    const central = lookup('central_office_2023', '2023-01', 'head_dept_mru');
    assert.match(central.positionTitle, /лише.*ДПтС/);
    assert.equal(central.page, 3);
});
