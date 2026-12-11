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
    const MISSING_MONTH_TABLE_MESSAGE = 'За цей місяць немає таблиці середніх ставок';
    const DKVS_RULES_START_MONTH = '2018-03';
    const UK_MONTH_NAMES = [
        'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
        'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
    ];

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

    const STRUCTURES = [
        {
            id: 'mou',
            tabLabel: 'Збройні сили України',
            fullName: 'Збройні сили України (Міністерство оборони України)',
            searchAliases: ['МОУ', 'ЗСУ', 'Збройні сили України', 'Міністерство оборони України'],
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
            id: 'dsns',
            tabLabel: 'Державна служба України з надзвичайних ситуацій (ДСНС / МНС)',
            fullName: 'Державна служба України з надзвичайних ситуацій (ДСНС / МНС)',
            searchAliases: ['ДСНС', 'МНС', 'служба цивільного захисту', 'Державна служба з надзвичайних ситуацій'],
            status: 'partial_public',
            hasVerifiedFormula: true,
            capApplies: false,
            origin: 'added',
            dataFile: 'public-rates.json',
            formulaBasis: 'Постанова КМУ від 30.08.2017 № 704; Наказ МВС від 20.07.2018 № 623 «Про затвердження Інструкції про порядок виплати грошового забезпечення... особам рядового і начальницького складу служби цивільного захисту» (підтверджено розрахунками в ЄДРСР № 300/7373/24 та № 600/810/26-а; межа 50% ОПС Мін’юсту не застосовується).',
            sources: [
                'Постанова КМУ від 30.08.2017 № 704; Наказ МВС від 20.07.2018 № 623',
                'ЄДРСР № 300/7373/24 (Івано-Франківський ОАС від 10.03.2025, № 125694249) — підтверджене середнє 6 ДПРЗ на 01.2023',
                'ЄДРСР № 600/810/26-а (Чернівецький ОАС від 19.08.2026, 7ААС від 08.10.2026, № 140437368) — довідковий приклад на 01.2024'
            ],
            methodologyNote: 'Формулу (вислуга від ПО+ОЗ, ОПС від ПО+ОЗ+вислуга, премія від ПО) перевірено за Наказом МВС № 623 та ЄДРСР. Підключено підтверджений запис з ЄДРСР № 300/7373/24; для інших посад і періодів доступне ручне введення.'
        },
        {
            id: 'dpsu',
            tabLabel: 'Державна прикордонна служба України',
            fullName: 'Державна прикордонна служба України',
            searchAliases: ['ДПСУ', 'прикордонна служба', 'прикордонники'],
            status: 'missing_rules',
            hasVerifiedFormula: false,
            capApplies: null,
            origin: 'added',
            missingDetails: {
                salary: 'Оклади: не підключено тарифні розряди військовослужбовців та переліки посад органів ДПСУ.',
                allowances: 'Надбавки: Наказ МВС від 25.06.2018 № 558 визначено як профільну рамку, однак відомчі розміри ОПС і прикордонних надбавок у проєкті не перевірені за першоджерелами.',
                premium: 'Премія: відсутні директиви, листи та середні ставки щомісячної премії ДПСУ.',
                formula: 'Правило обчислення: детальна відомча схема Наказу МВС № 558 у калькуляторі ще не підтверджена; норми МОУ та Мін’юсту не переносяться за аналогією.'
            },
            requiredDocuments: [
                'Наказ МВС від 25.06.2018 № 558 (зареєстровано в Мін’юсті № 854/32306) в актуальній редакції',
                'Додаток 2 та відповідні додатки до постанови КМУ від 30.08.2017 № 704 у частині ДПСУ',
                'Офіційні листи/довідки Адміністрації ДПСУ або органів охорони кордону про середні розміри ОПС та премії і релевантні рішення ЄДРСР'
            ],
            sources: [
                'Постанова КМУ від 30.08.2017 № 704; Наказ МВС від 25.06.2018 № 558 (визначено реквізити актів; ставки у локальному проєкті відсутні)'
            ],
            methodologyNote: 'Для ДПСУ визначено базові нормативні акти (ПКМУ № 704, Наказ МВС № 558), проте середні ставки й повна перевірена формула ще не підключені.'
        },
        {
            id: 'sbu',
            tabLabel: 'Служба безпеки України',
            fullName: 'Служба безпеки України',
            searchAliases: ['СБУ', 'Служба безпеки'],
            status: 'missing_rules',
            hasVerifiedFormula: false,
            capApplies: null,
            origin: 'added',
            missingDetails: {
                salary: 'Оклади: не підключено тарифні коефіцієнти та відомчий перелік посад СБУ.',
                allowances: 'Надбавки: відсутній перевірений порядок обчислення ОПС, вислуги та спеціальних надбавок СБУ.',
                premium: 'Премія: відсутні відомчі накази, листи та середні ставки щомісячної премії СБУ.',
                formula: 'Правило обчислення: відомча інструкція СБУ у відкритих джерелах не підтверджена у повному обсязі; формули МОУ та ДКВС не переносяться за аналогією.'
            },
            requiredDocuments: [
                'Інструкція про грошове забезпечення військовослужбовців СБУ (зі схемою складових та базами нарахування)',
                'Тарифна сітка посад СБУ за постановою КМУ від 30.08.2017 № 704',
                'Офіційні довідки чи листи СБУ та рішення ЄДРСР щодо середніх розмірів ОПС і щомісячної премії'
            ],
            sources: [
                'Постанова КМУ від 30.08.2017 № 704 (відомчі інструкції та переліки СБУ в проєкті відсутні)'
            ],
            methodologyNote: 'Для СБУ формула та середні ставки ще не підтверджені джерелами, тому розрахунок не виконується.'
        },
        {
            id: 'npu',
            tabLabel: 'Національна поліція України',
            fullName: 'Національна поліція України',
            searchAliases: ['НПУ', 'Нацполіція', 'поліція', 'міліція'],
            status: 'salaries_only',
            hasSalaryDirectory: true,
            hasVerifiedFormula: true,
            capApplies: null,
            dataFile: 'npu-salaries.json',
            origin: 'added',
            missingDetails: {
                salary: 'Оклади: підключено довідник ПО та ОЗ НПУ зі звіркою редакцій ПКМУ № 988 (02.12.2015–08.06.2026) у data/npu-salaries.json.',
                allowances: 'Надбавка за специфічні умови: формулу та межу «до 100%» підтверджено розд. II п. 4 Наказу МВС № 260; середньої ставки в базі немає, вводиться вручну.',
                premium: 'Щомісячна премія: базу нарахування (ГЗ постійного характеру) підтверджено розд. II п. 12 Наказу МВС № 260 (у ред. № 539); відсоток за положенням про преміювання / довідкою вводиться вручну.',
                formula: 'Правило обчислення: вислуга за Додатком 11 ПКМУ № 988 (від ПО + ОЗ), специфічні умови (від ПО + ОЗ + вислуга), премія (від ПО + ОЗ + вислуга + специфічні умови).'
            },
            requiredDocuments: [
                'Індивідуальні накази / довідки органу поліції про розмір надбавки за специфічні умови проходження служби та щомісячної премії або відповідні середні ставки за посадою',
                'Затверджене положення про преміювання конкретного органу поліції (розд. II п. 12 Наказу МВС № 260)'
            ],
            sources: [
                'Постанова КМУ від 11.11.2015 № 988 «Про грошове забезпечення поліцейських Національної поліції» (Додатки 1, 3–11; ред. 02.12.2015, 26.09.2020 № 865, 10.11.2021 № 1145)',
                'Наказ МВС від 06.04.2016 № 260 (реєстр. Мін’юсту № 669/28799, у т.ч. Наказ МВС від 17.07.2020 № 539) — розд. II п. 3, п. 4, п. 12'
            ],
            methodologyNote: 'Для НПУ підключено звірений за датами довідник ПО/ОЗ (ПКМУ № 988) та перевірені формули за Наказом МВС № 260 (вислуга, специфічні умови, премія); ставки надбавки за специфічні умови та премії вводяться вручну.'
        },
        {
            id: 'ngu',
            tabLabel: 'Національна гвардія України',
            fullName: 'Національна гвардія України',
            searchAliases: ['НГУ', 'Нацгвардія', 'Національна гвардія', 'внутрішні війська'],
            status: 'partial_public',
            hasVerifiedFormula: true,
            capApplies: false,
            origin: 'added',
            dataFile: 'public-rates.json',
            formulaBasis: 'Постанова КМУ від 30.08.2017 № 704; Наказ МВС від 15.03.2018 № 200 (Мін’юст № 405/31857 — вислуга від ПО+ОВЗ, ОПС до 100% від ПО+ОВЗ+вислуга, премія від ПО; підтверджено розрахунком у ЄДРСР № 520/8582/26; межа 50% Мін’юсту не застосовується).',
            sources: [
                'Постанова КМУ від 30.08.2017 № 704; Наказ МВС від 15.03.2018 № 200 (№ 405/31857)',
                'ЄДРСР № 520/8582/26 (Харківський ОАС від 22.06.2026, № 137624084; апеляція відкрита ухвалою № 138554497) — середнє НА НГУ на 01.2023',
                'ЄДРСР № 620/4346/24 (Чернігівський ОАС від 18.06.2024, 6ААС від 24.10.2024, № 122610718) — довідковий приклад граничних ставок'
            ],
            methodologyNote: 'Формулу (вислуга від ПО+ОВЗ, ОПС від ПО+ОВЗ+вислуга, премія від ПО) підтверджено за Наказом МВС № 200 і ЄДРСР. Підключено запис з ЄДРСР № 520/8582/26; для інших посад і періодів доступне ручне введення.'
        },
        {
            id: 'dkvs',
            tabLabel: 'Державна кримінально-виконавча служба України',
            fullName: 'Державна кримінально-виконавча служба України (система Мін’юсту)',
            searchAliases: ['ДКВС', 'Державна пенітенціарна служба', 'ДПтС', 'пенітенціарна', 'УВП', 'СІЗО', 'Мін’юст'],
            status: 'ready',
            hasVerifiedFormula: true,
            capApplies: true,
            origin: 'restored',
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%)',
                'Постанова КМУ від 13.02.2008 № 45 (Порядок № 45)',
                'Постанова КМУ від 30.08.2017 № 704 (п. 4 — оклади з 1 762 грн)',
                'DKVS_Dept_MRU_2018-03.pdf, DKVS_Dept_MRU_2019-03.pdf та листи Мін’юсту № 27026, № 58665 і № 58667 (історичні таблиці)',
                'Листи Мін’юсту від 26.05.2026 № 76733/16.3.2/32-26 та від 05.06.2026 № 83264/16.3.2/11-26'
            ],
            methodologyNote: 'Єдина група ДКВС (історична назва — Державна пенітенціарна служба) із сімома підвкладками груп установ: готові JSON-довідники для Департаменту/МРУ та УВП/СІЗО і ручне введення за перевіреною формулою для решти п’яти груп.'
        },
        {
            id: 'dfs',
            tabLabel: 'Державна фіскальна служба',
            fullName: 'Державна фіскальна служба (податкова міліція)',
            searchAliases: ['ДФС', 'фіскальна служба', 'податкова міліція'],
            status: 'missing_rules',
            hasVerifiedFormula: false,
            capApplies: null,
            origin: 'added',
            missingDetails: {
                salary: 'Оклади: тарифні розряди податкової міліції за Додатками 9–11 до ПКМУ № 704 не завантажені.',
                allowances: 'Надбавки: правила та розміри ОПС за Наказом Мінфіну від 2018 № 616 не перевірені за першоджерелом.',
                premium: 'Премія: відомчі та середні ставки преміювання податкової міліції ДФС відсутні.',
                formula: 'Правило обчислення: порядок обчислення за Наказом Мінфіну № 616 у проєкті не підтверджено; норми інших органів не переносяться.'
            },
            requiredDocuments: [
                'Наказ Мінфіну № 616 (2018) «Про затвердження Порядку виплати грошового забезпечення особам рядового і начальницького складу податкової міліції»',
                'Додатки 9, 10, 11 до постанови КМУ від 30.08.2017 № 704',
                'Офіційні довідки ДФС / БЕБ та рішення ЄДРСР про середні розміри ОПС та премії'
            ],
            sources: [
                'Постанова КМУ від 30.08.2017 № 704 (Додатки 9–11); Наказ Мінфіну № 616 (реквізити актів; ставки у проєкті відсутні)'
            ],
            methodologyNote: 'Для податкової міліції ДФС не підключено формулу за Наказом Мінфіну № 616 і середні ставки.'
        },
        {
            id: 'dsst',
            tabLabel: 'Державна спеціальна служба транспорту',
            fullName: 'Державна спеціальна служба транспорту (ДССТ)',
            searchAliases: ['ДССТ', 'служба транспорту'],
            status: 'missing_rules',
            hasVerifiedFormula: false,
            capApplies: null,
            origin: 'added',
            missingDetails: {
                salary: 'Оклади: тарифні розряди за Додатком 2 до ПКМУ № 704 та специфічні штатні переліки ДССТ не завантажені.',
                allowances: 'Надбавки: не підтверджено, чи застосовуються в окремі періоди особливі відомчі коефіцієнти НОПС саме для ДССТ.',
                premium: 'Премія: відсутні окремі телеграми/доручення та середні ставки премії ДССТ (ставки загальних частин ЗСУ без підтвердження не переносяться).',
                formula: 'Правило обчислення: застосування наказів МОУ (зокрема № 260) до підрозділів ДССТ потребує підтвердження окремими документами ДССТ/МОУ.'
            },
            requiredDocuments: [
                'Накази МОУ та Адміністрації ДССТ щодо умов виплати грошового забезпечення, НОПС та преміювання ДССТ',
                'Додаток 2 до ПКМУ № 704 у частині посад ДССТ',
                'Відомчі довідки або телеграми щодо розмірів премії ДССТ за відповідні роки'
            ],
            sources: [
                'Закон України «Про Державну спеціальну службу транспорту» (ст. 16); ПКМУ № 704 (Додаток 2)'
            ],
            methodologyNote: 'Попри входження ДССТ до системи МОУ, автоматичні ставки ЗСУ без підтвердження телеграмами ДССТ не застосовуються за аналогією.'
        },
        {
            id: 'szru',
            tabLabel: 'Служба зовнішньої розвідки України',
            fullName: 'Служба зовнішньої розвідки України',
            searchAliases: ['СЗРУ', 'СЗР', 'зовнішня розвідка', 'розвідка'],
            status: 'missing_rules',
            hasVerifiedFormula: false,
            capApplies: null,
            origin: 'added',
            missingDetails: {
                salary: 'Оклади: не підключено тарифну сітку СЗРУ (та застосування коеф. 1,8 / 1,4 за ПКМУ № 729 від липня 2021).',
                allowances: 'Надбавки: відсутній перевірений порядок обчислення ОПС, вислуги та спеціальних надбавок розвідувального органу.',
                premium: 'Премія: відсутні відкриті відомчі нормативи та середні ставки щомісячної премії СЗРУ.',
                formula: 'Правило обчислення: відомчий порядок СЗРУ не підтверджено першоджерелами в проєкті; формули інших органів не переносяться.'
            },
            requiredDocuments: [
                'Відомчий порядок виплати грошового забезпечення військовослужбовцям СЗРУ',
                'Редакції ПКМУ № 704 (Додаток 5 до 07.2021) та ПКМУ № 729 щодо коефіцієнтів окладів розвідувальних органів',
                'Офіційні довідки СЗРУ чи релевантні рішення ЄДРСР про виплачені складові ГЗ'
            ],
            sources: [
                'Постанова КМУ від 30.08.2017 № 704; Постанова КМУ № 729 (07.2021)'
            ],
            methodologyNote: 'Для СЗРУ формула і середні ставки наразі не підключені.'
        },
        {
            id: 'dso',
            tabLabel: 'Державна служба охорони',
            fullName: 'Державна служба охорони (історична назва ДСО / Поліція охорони або УДО)',
            searchAliases: ['ДСО', 'Державна служба охорони', 'поліція охорони', 'УДО'],
            status: 'missing_rules',
            hasVerifiedFormula: false,
            capApplies: null,
            origin: 'added',
            missingDetails: {
                salary: 'Оклади: для ДСО при МВС / Поліції охорони діють схеми ПКМУ № 988 (а для Управління державної охорони — Додаток 3 ПКМУ № 704); оклади не завантажені.',
                allowances: 'Надбавки: не підтверджено порядок і розміри специфічних / особливих надбавок залежно від реформованої структури (ДСО → Поліція охорони / УДО).',
                premium: 'Премія: відсутні підтверджені відомчі та середні ставки премії ДСО / Поліції охорони.',
                formula: 'Правило обчислення: формула не підтверджена джерелами в проєкті та залежить від розмежування ДСО (ПКМУ № 988, Наказ МВС № 260) й УДО (ПКМУ № 704).'
            },
            requiredDocuments: [
                'Постанова КМУ № 988 та Наказ МВС від 06.04.2016 № 260 (у частині ДСО / Поліції охорони)',
                'Прирівняння посад ДСО при МВС до посад Поліції охорони (або документи УДО за Додатком 3 ПКМУ № 704 за відповідної підпорядкованості)',
                'Довідки/листи підрозділів та рішення ЄДРСР про середні ставки надбавок і премії'
            ],
            sources: [
                'Постанова КМУ від 11.11.2015 № 988; Наказ МВС № 260 (Поліція охорони / ДСО); Постанова КМУ № 704 (Додаток 3 для УДО)'
            ],
            methodologyNote: 'Для Державної служби охорони потрібне точне розмежування відомчої належності (ДСО при МВС / Поліція охорони vs УДО) та підтверджені ставки.'
        }
    ];
    const TOP_AGENCIES = STRUCTURES;

    const DKVS_SUBTABS = [
        {
            id: 'dept_mru',
            tabLabel: 'Департамент та МРУ',
            fullName: 'Департамент з питань виконання кримінальних покарань та міжрегіональні управління Мін’юсту',
            status: 'ready',
            dataFile: 'dkvs-dept-mru.json',
            defaultCategory: 'joint',
            hasVerifiedFormula: true,
            capApplies: false,
            capScope: CAP_SCOPE,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%)',
                'Постанова КМУ від 13.02.2008 № 45 (Порядок № 45); Постанова КМУ від 30.08.2017 № 704 (п. 4 — 1 762 грн)',
                'DKVS_Dept_MRU_2024-01.pdf, DKVS_Dept_MRU_2025-01.pdf, DKVS_Dept_MRU_2025-06.pdf, DKVS_Dept_MRU_2026-01.pdf (стор. 1; дані в data/dkvs-dept-mru.json)',
                'Листи Мін’юсту від 26.05.2026 № 76733/16.3.2/32-26 та від 05.06.2026 № 83264/16.3.2/11-26'
            ],
            methodologyNote: 'Оберіть вибірку за органом та періодом. Історичні таблиці охоплюють березень 2018 і 2019 та січень 2020–2023. Для відсутніх ставок доступне ручне введення.'
        },
        {
            id: 'uvp_sizo',
            tabLabel: 'УВП та СІЗО',
            fullName: 'Установи виконання покарань та слідчі ізолятори ДКВС',
            status: 'ready',
            dataFile: 'dkvs-uvp-sizo.json',
            defaultCategory: 'senior_middle',
            hasVerifiedFormula: true,
            capApplies: false,
            capScope: UVP_SIZO_CAP_SCOPE,
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%)',
                'Постанова КМУ від 13.02.2008 № 45 (Порядок № 45); Постанова КМУ від 30.08.2017 № 704 (п. 4 — 1 762 грн)',
                'DKVS_UVP_SIZO_senior_2024-01.pdf–DKVS_UVP_SIZO_senior_2026-01.pdf та DKVS_UVP_SIZO_junior_2024-01.pdf–DKVS_UVP_SIZO_junior_2026-01.pdf (стор. 1; дані в data/dkvs-uvp-sizo.json)',
                'Листи Мін’юсту від 26.05.2026 № 76733/16.3.2/32-26 (додаток на 16 арк.) та від 05.06.2026 № 83264/16.3.2/11-26'
            ],
            methodologyNote: 'Дві категорії складу за 01.2024, 01.2025, 06.2025 та 01.2026 (134 звірені записи). Для посад без рядка у таблиці (майстри у 01.2024, 06.2025, 01.2026) та за 2018–2023 рр. доступне ручне введення.'
        },
        {
            id: 'academy',
            tabLabel: 'Пенітенціарна академія',
            fullName: 'Пенітенціарна академія України',
            status: 'ready',
            dataFile: 'dkvs-academy.json',
            defaultCategory: 'commanding',
            hasVerifiedFormula: true,
            capApplies: false,
            capScope: 'Межа 50% надбавки за особливості проходження служби за п. 1 гл. 5 розд. II Порядку № 925/5.',
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%); Порядок № 45; Постанова КМУ № 704',
                'Лист Мін’юсту від 01.06.2026 № 79806/16.3.2/11-26',
                'DKVS_Academy_commanding_2024-01..2026-01.pdf та DKVS_Academy_junior_2024-01..2026-01.pdf (стор. 1; ставки в data/dkvs-academy.json)'
            ],
            methodologyNote: 'Середні фактично виплачені ставки двох категорій складу за січень 2024, січень і червень 2025 та січень 2026 року (128 записів).'
        },
        {
            id: 'gd',
            tabLabel: 'Генеральна дирекція',
            fullName: 'ДУ «Генеральна дирекція Державної кримінально-виконавчої служби України»',
            status: 'ready',
            dataFile: 'dkvs-gd.json',
            defaultCategory: 'joint',
            hasVerifiedFormula: true,
            capApplies: false,
            capScope: 'У разі підготовки на виконання рішень судових інстанцій довідок про грошове забезпечення для перерахунку пенсій особам, які проходили службу в ДУ «Генеральна дирекція ДКВС України» і яким призначена пенсія за Законом № 2262-XII, максимальний розмір ОПС у цих довідках не повинен перевищувати 50% (п. 1 гл. 5 розд. II Порядку № 925/5, Порядок № 45, лист Мін’юсту від 08.06.2026 № 83737/16.3.2/24-26, стор. 2).',
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%); Порядок № 45; Постанова КМУ № 704 (п. 4 — база 1 762 грн)',
                'Лист Мін’юсту від 08.06.2026 № 83737/16.3.2/24-26 (стор. 1–2; додаток на 12 арк.)',
                'DKVS_GD_2018-03.pdf (стор. 1), лист Мін’юсту № 27288 від 07.03.2023 (таблиці на стор. 3–5 PDF) та таблиці DKVS_GD_2024-01.pdf–DKVS_GD_2026-01.pdf (стор. 1)'
            ],
            methodologyNote: 'Середні ставки за березень 2018, січень 2020–2022 та чотири місяці 2024–2026 (53 записи). Межа 50% ОПС підтверджена листом від 08.06.2026 № 83737/16.3.2/24-26. База ОПС: ПО + ОЗ + вислуга; база премії: ПО.'
        },
        {
            id: 'vf',
            tabLabel: 'Воєнізовані формування',
            fullName: 'Воєнізовані формування Державної кримінально-виконавчої служби України',
            status: 'ready',
            dataFile: 'dkvs-vf.json',
            defaultCategory: 'joint',
            hasVerifiedFormula: true,
            capApplies: false,
            capScope: 'Межа 50% надбавки за особливості проходження служби за п. 1 гл. 5 розд. II Порядку № 925/5.',
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%); Порядок № 45; Постанова КМУ № 704',
                'DKVS_VF_2018-03.pdf, DKVS_VF_2019-03.pdf, DKVS_VF_2024-01.pdf, DKVS_VF_2025-01.pdf, DKVS_VF_2025-06.pdf та DKVS_VF_2026-01.pdf (стор. 1; ставки в data/dkvs-vf.json)'
            ],
            methodologyNote: 'Середні фактично виплачені ставки за березень 2018 і 2019, січень 2024, січень і червень 2025 та січень 2026 року (38 записів).'
        },
        {
            id: 'probation',
            tabLabel: 'Центр пробації',
            fullName: 'Державна установа «Центр пробації»',
            status: 'ready',
            dataFile: 'dkvs-probation.json',
            defaultCategory: 'joint',
            hasVerifiedFormula: true,
            capApplies: false,
            capScope: 'Межа 50% надбавки за особливості проходження служби за п. 1 гл. 5 розд. II Порядку № 925/5.',
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%); Порядок № 45; Постанова КМУ № 704',
                'Лист Мін’юсту від 08.06.2026 № 83723/16.3.2/11-26 (стор. 1–2)',
                'DKVS_Probation_2018-03.pdf (стор. 1 — березень 2018), DKVS_Probation_2019-03.pdf (стор. 1 — березень 2019), Лист Мін’юсту від 06.03.2023 № 27055/16.3.2/11-23 (MJU_Letter_2023-03-06_No_27055_Probation_2020-2022.pdf, стор. 14–16 — січень 2020, 2021, 2022; ставки в data/dkvs-probation.json)'
            ],
            methodologyNote: 'Середні фактично виплачені ставки за березень 2018, березень 2019 та січень 2020–2022 років (окремі посади в таблицях 2018, 2021 і 2022 років відсутні). Для інших місяців доступне ручне введення.'
        },
        {
            id: 'training',
            tabLabel: 'Навчальні заклади та центри',
            fullName: 'Навчальні заклади ДКВС та центри підвищення кваліфікації',
            status: 'ready',
            dataFile: 'dkvs-training.json',
            defaultCategory: 'schools_junior_enlisted',
            hasVerifiedFormula: true,
            capApplies: false,
            capScope: 'Межа 50% надбавки за особливості проходження служби за п. 1 гл. 5 розд. II Порядку № 925/5.',
            sources: [
                'Наказ Мін’юсту від 28.03.2018 № 925/5 (п. 1 гл. 5 розд. II — межа ОПС 50%); Порядок № 45; Постанова КМУ № 704',
                'Лист Мін’юсту від 01.06.2026 № 79806/16.3.2/11-26',
                'DKVS_Training_schools_junior_2018-03.pdf, DKVS_Training_centres_commanding_2018-03.pdf, DKVS_Training_schools_junior_2019-03.pdf та DKVS_Training_centres_commanding_2019-03.pdf (стор. 1; ставки в data/dkvs-training.json)'
            ],
            methodologyNote: 'Середні фактично виплачені ставки за березень 2018 та березень 2019 року для двох окремих груп (53 записи). Для інших місяців доступне ручне введення.'
        }
    ];

    const LEGACY_TAB_TO_SUBTAB = new Set(DKVS_SUBTABS.map(item => item.id));
    const groupDatasets = Object.create(null);
    const groupLoadErrors = Object.create(null);
    let publicRatesDataset = null;
    let publicRatesLoadError = null;

    function filterStructures(query = '') {
        const q = String(query || '').trim().toLowerCase();
        if (!q) return STRUCTURES.slice();
        return STRUCTURES.filter(item => {
            if (item.tabLabel.toLowerCase().includes(q)) return true;
            if (item.fullName.toLowerCase().includes(q)) return true;
            return Array.isArray(item.searchAliases)
                && item.searchAliases.some(alias => alias.toLowerCase().includes(q));
        });
    }

    function registerPublicRatesData(data) {
        if (!data || typeof data !== 'object' || !Array.isArray(data.records)) {
            throw new Error('Некоректна структура публічного довідника ставок.');
        }
        publicRatesDataset = data;
        publicRatesLoadError = null;
        return data;
    }

    function getPublicRatesLoadError() {
        return publicRatesLoadError;
    }

    async function loadPublicRatesData(basePath = './data') {
        if (publicRatesDataset) {
            return { ok: true, dataset: publicRatesDataset };
        }
        if (typeof fetch !== 'function') {
            publicRatesLoadError = 'Не вдалося завантажити публічний довідник ставок (public-rates.json): fetch недоступний.';
            return { ok: false, error: publicRatesLoadError };
        }
        const cleanBase = String(basePath || './data').replace(/\/+$/, '');
        const url = `${cleanBase}/public-rates.json`;
        try {
            const response = await fetch(url);
            if (!response || !response.ok) {
                throw new Error(`HTTP ${response ? response.status : 'error'}`);
            }
            const dataset = await response.json();
            registerPublicRatesData(dataset);
            return { ok: true, dataset };
        } catch (err) {
            publicRatesLoadError = 'Не вдалося завантажити довідник публічних ставок (public-rates.json). Запустіть сайт через локальний HTTP-сервер або відкрийте на GitHub Pages.';
            return { ok: false, error: publicRatesLoadError };
        }
    }

    function getPublicRatesForAgency(agencyId) {
        if (!publicRatesDataset || !Array.isArray(publicRatesDataset.records)) {
            return { autoRecords: [], referenceRecords: [] };
        }
        const matching = publicRatesDataset.records.filter(rec => rec.agency === agencyId);
        return {
            autoRecords: matching.filter(rec => rec.autoApply === true),
            referenceRecords: matching.filter(rec => rec.autoApply !== true)
        };
    }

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

    let npuSalariesDataset = null;
    let npuSalariesLoadError = null;

    function registerNpuSalariesData(data) {
        if (!data || typeof data !== 'object' || !Array.isArray(data.positions) || !Array.isArray(data.ranks)) {
            throw new Error('Некоректна структура довідника окладів НПУ.');
        }
        npuSalariesDataset = data;
        npuSalariesLoadError = null;
        return data;
    }

    function getNpuSalariesLoadError() {
        return npuSalariesLoadError;
    }

    async function loadNpuSalariesData(basePath = './data') {
        if (npuSalariesDataset) {
            return { ok: true, dataset: npuSalariesDataset };
        }
        if (typeof fetch !== 'function') {
            npuSalariesLoadError = 'Не вдалося завантажити довідник окладів НПУ (npu-salaries.json): fetch недоступний.';
            return { ok: false, error: npuSalariesLoadError };
        }
        const cleanBase = String(basePath || './data').replace(/\/+$/, '');
        const url = `${cleanBase}/npu-salaries.json`;
        try {
            const response = await fetch(url);
            if (!response || !response.ok) {
                throw new Error(`HTTP ${response ? response.status : 'error'}`);
            }
            const dataset = await response.json();
            registerNpuSalariesData(dataset);
            return { ok: true, dataset };
        } catch (err) {
            npuSalariesLoadError = 'Не вдалося завантажити довідник окладів НПУ (npu-salaries.json). Запустіть сайт через локальний HTTP-сервер або відкрийте на GitHub Pages.';
            return { ok: false, error: npuSalariesLoadError };
        }
    }

    function getNpuRanks() {
        return npuSalariesDataset ? npuSalariesDataset.ranks.slice() : [];
    }

    function getNpuOrgans() {
        return npuSalariesDataset ? npuSalariesDataset.organs.slice() : [];
    }

    function getNpuRegionsForOrgan(organCode) {
        if (!npuSalariesDataset) return [];
        const codeNum = Number(organCode);
        const usedRegionCodes = new Set(
            npuSalariesDataset.positions
                .filter(pos => pos.organCode === codeNum)
                .map(pos => pos.regionCode)
        );
        const list = npuSalariesDataset.regions.filter(reg => usedRegionCodes.has(reg.code));
        if (list.length > 0 && usedRegionCodes.has(0)) {
            return [
                { code: 0, order: 0, title: 'Загальні / апаратні посади (без територіальної групи)' },
                ...list
            ];
        }
        return list;
    }

    function getNpuPositions(organCode, regionCode = 0) {
        if (!npuSalariesDataset) return [];
        const orgNum = Number(organCode);
        const regNum = Number(regionCode || 0);
        return npuSalariesDataset.positions
            .filter(pos => pos.organCode === orgNum && pos.regionCode === regNum)
            .map(({ posCode, title, salary, regionCode: rCode }) => ({
                posCode,
                title,
                salary,
                regionCode: rCode
            }));
    }

    const NPU_SENIORITY_BRACKETS = [
        { id: 'lt1', label: 'До 1 року (0%)', minYears: 0, maxYearsExclusive: 1, rate: 0 },
        { id: '1_2', label: 'Від 1 до 2 років (5%)', minYears: 1, maxYearsExclusive: 2, rate: 5 },
        { id: '2_4', label: 'Від 2 до 4 років (10%)', minYears: 2, maxYearsExclusive: 4, rate: 10 },
        { id: '4_7', label: 'Від 4 до 7 років (15%)', minYears: 4, maxYearsExclusive: 7, rate: 15 },
        { id: '7_10', label: 'Від 7 до 10 років (20%)', minYears: 7, maxYearsExclusive: 10, rate: 20 },
        { id: '10_13', label: 'Від 10 до 13 років (25%)', minYears: 10, maxYearsExclusive: 13, rate: 25 },
        { id: '13_16', label: 'Від 13 до 16 років (30%)', minYears: 13, maxYearsExclusive: 16, rate: 30 },
        { id: '16_19', label: 'Від 16 до 19 років (35%)', minYears: 16, maxYearsExclusive: 19, rate: 35 },
        { id: '19_22', label: 'Від 19 до 22 років (40%)', minYears: 19, maxYearsExclusive: 22, rate: 40 },
        { id: '22_25', label: 'Від 22 до 25 років (45%)', minYears: 22, maxYearsExclusive: 25, rate: 45 },
        { id: '25plus', label: 'Від 25 років і більше (50%)', minYears: 25, maxYearsExclusive: null, rate: 50 }
    ];

    function getNpuSeniorityScale() {
        if (npuSalariesDataset && Array.isArray(npuSalariesDataset.seniorityScale)) {
            return npuSalariesDataset.seniorityScale.slice();
        }
        return NPU_SENIORITY_BRACKETS.slice();
    }

    function getNpuSeniorityRate(yearsOrScaleId) {
        const scale = getNpuSeniorityScale();
        if (typeof yearsOrScaleId === 'string') {
            const byId = scale.find(item => item.id === yearsOrScaleId);
            if (byId) return byId.rate;
            if (yearsOrScaleId.trim() !== '' && Number.isFinite(Number(yearsOrScaleId))) {
                yearsOrScaleId = Number(yearsOrScaleId);
            } else {
                return 0;
            }
        }
        const years = Number(yearsOrScaleId);
        if (!Number.isFinite(years) || years < 0) {
            return 0;
        }
        const bracket = scale.find(
            item => years >= item.minYears && (item.maxYearsExclusive === null || years < item.maxYearsExclusive)
        );
        return bracket ? bracket.rate : 50;
    }

    function getNpuEditions() {
        return npuSalariesDataset && Array.isArray(npuSalariesDataset.editions)
            ? npuSalariesDataset.editions.slice()
            : [];
    }

    function resolveNpuEdition(dateStr) {
        if (!dateStr || typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
            return null;
        }
        const cleanDate = dateStr.trim();
        const editions = getNpuEditions();
        return editions.find(ed => cleanDate >= ed.effectiveFrom && cleanDate <= ed.effectiveTo) || null;
    }

    function resolveNpuSalary({
        date,
        organCode,
        regionCode = 0,
        posCode,
        rankId
    }) {
        if (!npuSalariesDataset) {
            return {
                confirmed: false,
                message: 'Оклад на обрану дату не підтверджено',
                reason: 'Довідник окладів НПУ не завантажено.',
                edition: null,
                annex: null,
                salary: null,
                rankSalary: null
            };
        }

        const orgNum = Number(organCode);
        const regNum = Number(regionCode || 0);
        const posNum = Number(posCode);
        const organ = npuSalariesDataset.organs.find(o => o.code === orgNum) || null;
        const region = regNum === 0
            ? { code: 0, title: 'Загальні / апаратні посади (без територіальної групи)' }
            : (npuSalariesDataset.regions.find(r => r.code === regNum) || null);
        const pos = npuSalariesDataset.positions.find(
            p => p.organCode === orgNum && p.regionCode === regNum && p.posCode === posNum
        ) || null;
        const rank = typeof rankId === 'string' && !/^\d+$/.test(rankId)
            ? (npuSalariesDataset.ranks.find(r => r.title === rankId) || null)
            : (npuSalariesDataset.ranks.find(r => r.id === Number(rankId)) || null);
        const annexInfo = npuSalariesDataset.annexMap ? (npuSalariesDataset.annexMap[String(orgNum)] || null) : null;

        if (!organ || !pos || !rank) {
            return {
                confirmed: false,
                message: 'Оклад на обрану дату не підтверджено',
                reason: 'Не знайдено обраний орган, посаду або спеціальне звання у довіднику.',
                edition: null,
                annex: annexInfo,
                salary: null,
                rankSalary: rank ? rank.salary : null,
                organCode: orgNum,
                organTitle: organ ? organ.title : '',
                regionCode: regNum,
                regionTitle: region ? region.title : '',
                posCode: posNum,
                posTitle: pos ? pos.title : '',
                rankId: rank ? rank.id : null,
                rankTitle: rank ? rank.title : ''
            };
        }

        const edition = resolveNpuEdition(date);
        const posKey = `${orgNum}:${regNum}:${pos.posCode}`;
        const baseResult = {
            edition,
            annex: annexInfo,
            organCode: orgNum,
            organTitle: organ.title,
            regionCode: regNum,
            regionTitle: region ? region.title : '',
            posCode: pos.posCode,
            posTitle: pos.title,
            posKey,
            rankId: rank.id,
            rankTitle: rank.title,
            snapshotSalary: pos.salary,
            rankSalary: rank.salary
        };

        if (!edition) {
            return {
                ...baseResult,
                confirmed: false,
                message: 'Оклад на обрану дату не підтверджено',
                reason: 'Обрана дата поза діапазоном звірених редакцій ПКМУ № 988 (02.12.2015 – 08.06.2026).'
            };
        }

        if (annexInfo && Array.isArray(edition.unconfirmedAnnexes) && edition.unconfirmedAnnexes.includes(annexInfo.annexNumber)) {
            return {
                ...baseResult,
                confirmed: false,
                message: 'Оклад на обрану дату не підтверджено',
                reason: edition.unconfirmedAnnexReason || `${annexInfo.annex} змінювався у цій редакції та не підтверджений наявним знімком.`
            };
        }

        if (Array.isArray(edition.excludedPosKeys) && edition.excludedPosKeys.includes(posKey)) {
            return {
                ...baseResult,
                confirmed: false,
                message: 'Оклад на обрану дату не підтверджено',
                reason: edition.excludedReason || 'Посада була відсутня у цій редакції ПКМУ № 988.'
            };
        }

        const override = edition.positionOverrides ? edition.positionOverrides[posKey] : null;
        return {
            ...baseResult,
            confirmed: true,
            message: null,
            salary: override ? override.salary : pos.salary,
            isOverridden: Boolean(override),
            rowNote: override ? override.note : null
        };
    }

    function calculateNpuAllowance({
        date,
        organCode,
        regionCode = 0,
        posCode,
        rankId,
        seniorityYears = 0,
        seniorityScaleId = null,
        specificRate = null,
        premiumRate = null
    }) {
        const spRaw = specificRate === undefined || specificRate === '' ? null : specificRate;
        const prRaw = premiumRate === undefined || premiumRate === '' ? null : premiumRate;
        if (spRaw !== null) {
            const spNum = Number(spRaw);
            if (!Number.isFinite(spNum) || spNum < 0 || spNum > 100) {
                throw new Error('Надбавка за специфічні умови за Наказом МВС № 260 має бути від 0 до 100%.');
            }
        }
        if (prRaw !== null) {
            const prNum = Number(prRaw);
            if (!Number.isFinite(prNum) || prNum < 0) {
                throw new Error('Відсоток щомісячної премії не може бути від’ємним.');
            }
        }

        const salaryInfo = resolveNpuSalary({ date, organCode, regionCode, posCode, rankId });
        if (!salaryInfo.confirmed) {
            return {
                ok: true,
                confirmedSalary: false,
                complete: false,
                title: 'Оклад на обрану дату не підтверджено',
                salaryInfo,
                total: null,
                knownSubtotal: null,
                missingItems: [salaryInfo.reason ? `${salaryInfo.message}: ${salaryInfo.reason}` : salaryInfo.message],
                hasAppliedRules: false,
                acts: [],
                formulas: []
            };
        }

        const seniorityRate = getNpuSeniorityRate(seniorityScaleId || seniorityYears);
        const spNorm = normalizeManualRateInput(spRaw);
        const prNorm = normalizeManualRateInput(prRaw);

        const salaryCents = Math.round(salaryInfo.salary * 100);
        const rankCents = Math.round(salaryInfo.rankSalary * 100);
        const seniorityBaseCents = salaryCents + rankCents;
        const seniorityCents = Math.round(seniorityBaseCents * seniorityRate / 100);

        const specificBaseCents = salaryCents + rankCents + seniorityCents;
        const specialCents = spNorm !== null ? Math.round(specificBaseCents * spNorm / 100) : null;

        const premiumBaseCents = specialCents !== null ? (salaryCents + rankCents + seniorityCents + specialCents) : null;
        const premiumCents = (premiumBaseCents !== null && prNorm !== null)
            ? Math.round(premiumBaseCents * prNorm / 100)
            : null;

        const missingItems = [];
        if (spNorm === null) {
            missingItems.push('Надбавка за специфічні умови проходження служби: ставка відсутня (встановлюється наказом керівника / дозволом МВС / Голови НПУ або за довідкою; введіть відсоток від 0 до 100 вручну).');
        }
        if (prNorm === null) {
            missingItems.push('Щомісячна премія: ставка відсутня (розмір встановлюється наказом керівника відповідно до положення про преміювання та наявного фонду ГЗ або за довідкою; введіть відсоток вручну).');
        } else if (specialCents === null) {
            missingItems.push('Щомісячна премія: неможливо обчислити без відсотка надбавки за специфічні умови, оскільки вона входить до бази преміювання.');
        }

        const complete = specialCents !== null && premiumCents !== null;
        const totalCents = complete ? (salaryCents + rankCents + seniorityCents + specialCents + premiumCents) : null;
        const knownSubtotalCents = salaryCents + rankCents + seniorityCents + (specialCents || 0);
        const isPost539 = Boolean(date && date >= '2020-08-21');
        const premiumActNote = isPost539
            ? 'Наказ МВС від 06.04.2016 № 260, розд. II п. 12 (у ред. Наказу МВС від 17.07.2020 № 539, чинна з 21.08.2020)'
            : 'Наказ МВС від 06.04.2016 № 260, розд. II п. 12 (первинна редакція від 06.04.2016, чинна з 27.05.2016)';

        const acts = [
            salaryInfo.edition.label,
            `${salaryInfo.annex ? `${salaryInfo.annex.annex} (${salaryInfo.annex.title})` : 'Схема ПО'}, рядок ${salaryInfo.posCode}: «${salaryInfo.posTitle}»; Додаток 1: «${salaryInfo.rankTitle}»`,
            'Додаток 11 ПКМУ № 988; Наказ МВС від 06.04.2016 № 260 (реєстр. Мін’юсту № 669/28799), розд. II п. 3 (стаж з 02.12.2015 / 27.05.2016)',
            'ПКМУ № 988 пп. 1 п. 4; Наказ МВС № 260, розд. II п. 4 (специфічні умови до 100% за наказом керівника)',
            premiumActNote
        ];
        if (salaryInfo.rowNote) {
            acts.push(salaryInfo.rowNote);
        }

        const formulas = [
            `Посадовий оклад (ПО): ${salaryInfo.salary} грн (${salaryInfo.annex ? salaryInfo.annex.annex : 'ПКМУ № 988'}, код ${salaryInfo.posCode}).`,
            `Оклад за спеціальним званням (ОЗ): ${salaryInfo.rankSalary} грн (Додаток 1 ПКМУ № 988).`,
            `Надбавка за стаж служби: ${seniorityRate}% від бази (ПО + ОЗ) = ${(seniorityCents / 100).toFixed(2)} грн (Додаток 11 ПКМУ № 988; розд. II п. 3 Наказу МВС № 260).`,
            spNorm !== null
                ? `Надбавка за специфічні умови: ${spNorm}% (введено вручну; межа до 100%) від бази (ПО + ОЗ + стаж) = ${(specialCents / 100).toFixed(2)} грн (розд. II п. 4 Наказу МВС № 260).`
                : 'Надбавка за специфічні умови: ставка не введена (база: ПО + ОЗ + стаж; розд. II п. 4 Наказу МВС № 260).',
            premiumCents !== null
                ? `Щомісячна премія: ${prNorm}% (введено вручну) від бази (ПО + ОЗ + стаж + специфічні умови) = ${(premiumCents / 100).toFixed(2)} грн (${premiumActNote}).`
                : 'Щомісячна премія: ставка або повна база ще не введені (база за абз. 6 п. 12 розд. II: ПО + ОЗ + щомісячні додаткові види ГЗ постійного характеру).'
        ];

        return {
            ok: true,
            confirmedSalary: true,
            complete,
            usedManual: spNorm !== null || prNorm !== null,
            title: complete ? 'Розрахунок за введеними ставками' : 'Відомі складові (очікується ручне введення відсутніх ставок)',
            salaryInfo,
            salary: salaryCents / 100,
            rank: rankCents / 100,
            seniorityRate,
            seniorityAmount: seniorityCents / 100,
            specificRate: spNorm,
            specialAmount: specialCents !== null ? specialCents / 100 : null,
            premiumRate: prNorm,
            premiumAmount: premiumCents !== null ? premiumCents / 100 : null,
            knownSubtotal: knownSubtotalCents / 100,
            total: totalCents !== null ? totalCents / 100 : null,
            missingItems,
            hasAppliedRules: true,
            acts,
            formulas
        };
    }

    if (typeof require === 'function' && typeof module === 'object') {
        try {
            registerGroupData(require('./data/dkvs-dept-mru.json'));
            registerGroupData(require('./data/dkvs-uvp-sizo.json'));
            registerGroupData(require('./data/dkvs-gd.json'));
            registerGroupData(require('./data/dkvs-academy.json'));
            registerGroupData(require('./data/dkvs-vf.json'));
            registerGroupData(require('./data/dkvs-probation.json'));
            registerGroupData(require('./data/dkvs-training.json'));
            registerPublicRatesData(require('./data/public-rates.json'));
            registerNpuSalariesData(require('./data/npu-salaries.json'));
        } catch (err) {
            // У Node-середовищі відсутні файли обробляються через load*Data.
        }
    }

    function resolveRouteParams(tabParam, subtabParam) {
        const rawTab = typeof tabParam === 'string' ? tabParam.trim() : '';
        const rawSubtab = typeof subtabParam === 'string' ? subtabParam.trim() : '';

        if (!rawTab) {
            return { tab: '', subtab: null };
        }
        if (rawTab === 'dkvs') {
            const validSub = getSubtabMeta(rawSubtab) ? rawSubtab : 'dept_mru';
            return { tab: 'dkvs', subtab: validSub };
        }
        if (LEGACY_TAB_TO_SUBTAB.has(rawTab)) {
            return { tab: 'dkvs', subtab: rawTab };
        }
        if (STRUCTURES.some(item => item.id === rawTab)) {
            return { tab: rawTab, subtab: null };
        }
        return { tab: '', subtab: null };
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

    function isValidMonthId(periodId) {
        if (typeof periodId !== 'string') return false;
        const m = /^(\d{4})-(\d{2})$/.exec(periodId.trim());
        if (!m) return false;
        const year = Number(m[1]);
        const month = Number(m[2]);
        return year >= 1990 && year <= 2100 && month >= 1 && month <= 12;
    }

    function formatMonthLabel(periodId) {
        if (!isValidMonthId(periodId)) return String(periodId || '');
        const [yearStr, monthStr] = periodId.trim().split('-');
        const monthName = UK_MONTH_NAMES[Number(monthStr) - 1];
        return `${monthName} ${yearStr}`;
    }

    function getGroupPeriods(groupId, categoryId = null) {
        const subtab = getSubtabMeta(groupId);
        const dataset = getGroupDataset(groupId);
        if (!subtab || !subtab.dataFile || !dataset || !dataset.categories) {
            return [];
        }
        const resolvedCatId = categoryId && dataset.categories[categoryId]
            ? categoryId
            : (subtab.defaultCategory && dataset.categories[subtab.defaultCategory]
                ? subtab.defaultCategory
                : Object.keys(dataset.categories)[0]);
        const category = resolvedCatId ? dataset.categories[resolvedCatId] : null;
        if (!category || !category.periods) {
            return [];
        }
        return Object.keys(category.periods)
            .sort()
            .map(id => ({
                id,
                label: category.periods[id].label || (PERIODS[id] ? PERIODS[id].label : formatMonthLabel(id))
            }));
    }

    function hasTableForPeriod(groupId, categoryId, periodId) {
        const subtab = getSubtabMeta(groupId);
        const dataset = getGroupDataset(groupId);
        if (!subtab || !subtab.dataFile || !dataset || !dataset.categories || !isValidMonthId(periodId)) {
            return false;
        }
        const resolvedCatId = categoryId || subtab.defaultCategory;
        const category = dataset.categories[resolvedCatId];
        return Boolean(category && category.periods && category.periods[periodId]);
    }

    function getGroupPositionsForPeriod(groupId, categoryId, periodId) {
        const subtab = getSubtabMeta(groupId);
        const dataset = getGroupDataset(groupId);
        if (!subtab || !dataset || !dataset.categories) return [];

        const resolvedCatId = categoryId || subtab.defaultCategory;
        const category = dataset.categories[resolvedCatId];
        if (!category || !Array.isArray(category.positions)) return [];
        const periodObj = category.periods ? category.periods[periodId] : null;

        return category.positions.map((pos, index) => {
            const entry = periodObj && periodObj.rates ? periodObj.rates[pos.id] : null;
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
        applyCap50 = false
    }) {
        if (agency !== 'dkvs') {
            return null;
        }
        const subtab = getSubtabMeta(institutionGroup);
        const dataset = getGroupDataset(institutionGroup);
        if (!subtab || !dataset || !isValidMonthId(period)) {
            return null;
        }

        const categoryId = personnelCategory || subtab.defaultCategory;
        const category = dataset.categories ? dataset.categories[categoryId] : null;
        const periodObj = category && category.periods ? category.periods[period] : null;
        if (!category || !periodObj) {
            return null;
        }
        const periodLabel = periodObj.label || (PERIODS[period] ? PERIODS[period].label : formatMonthLabel(period));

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
            institutionName: category.institutionName ?? dataset.institutionName,
            institutionShortName: subtab.tabLabel,
            periodId: period,
            periodLabel,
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
            salaryBaseNote: periodObj.source.salaryBaseNote ?? dataset.bases.salaryBase,
            coveringLetter: periodObj.source.coveringLetter ?? dataset.coveringLetter,
            letter: periodObj.source.letter ?? null,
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
                missingMessage = `У таблиці за ${periodLabel.toLowerCase()} ставка для цієї посади відсутня`;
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
            applyCap50: false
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
            applyCap50: false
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

                if (!hasTableForPeriod(resolvedGroup, categoryId || subtab.defaultCategory, periodId)) {
                    return {
                        available: false,
                        missingTable: true,
                        missingComponents: ['special', 'premium'],
                        message: `${MISSING_MONTH_TABLE_MESSAGE}. Введіть відомі ставки ОПС та премії вручну.`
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
                    applyCap50: false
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

        if (topAgency.status === 'salaries_only') {
            return {
                available: false,
                salaryDirectoryOnly: true,
                missingComponents: ['special', 'premium'],
                message: `Для органу «${topAgency.tabLabel}» підключено довідник окладів за редакціями ПКМУ № 988 і формули за Наказом МВС № 260. Середні ставки надбавки за специфічні умови та премії відсутні — введіть їх вручну.`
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

    function findScenarioCandidate(institutionGroup, periodId, personnelCategory, positionId) {
        const subtab = getSubtabMeta(institutionGroup);
        const dataset = getGroupDataset(institutionGroup);
        if (!subtab || !subtab.dataFile || !dataset || !dataset.categories) {
            return null;
        }
        const catId = personnelCategory || subtab.defaultCategory;
        const category = dataset.categories[catId];
        if (!category || !category.periods || !positionId) {
            return null;
        }

        const orderedIds = Object.keys(category.periods).sort();
        const priorIds = orderedIds.filter(id => id < periodId).reverse();
        const laterIds = orderedIds.filter(id => id > periodId);

        for (const candidatePeriodId of [...priorIds, ...laterIds]) {
            const entry = lookupRate({
                agency: 'dkvs',
                institutionGroup,
                period: candidatePeriodId,
                personnelCategory: catId,
                positionId,
                applyCap50: false
            });
            if (entry && entry.available) {
                return {
                    periodId: candidatePeriodId,
                    periodLabel: entry.periodLabel,
                    publishedSpecialRate: entry.publishedSpecialRate,
                    appliedSpecialRate: entry.appliedSpecialRate,
                    capApplied: entry.capApplied,
                    premiumRate: entry.premiumRate,
                    source: entry.source,
                    page: entry.page,
                    coveringLetter: entry.coveringLetter,
                    letter: entry.letter
                };
            }
        }
        return null;
    }

    function formatDkvsSourceLabel(entry) {
        if (!entry) return '';
        const letter = entry.letter || entry.coveringLetter;
        const baseDoc = `${entry.source}, стор. ${entry.page}`;
        if (letter) {
            return `${letter}; ${baseDoc}`;
        }
        const periodLower = entry.periodLabel ? entry.periodLabel.toLowerCase() : entry.periodId;
        return `Таблиця Мін’юсту за ${periodLower} (${baseDoc})`;
    }

    function normalizeManualRateInput(value) {
        if (value === undefined || value === null || value === '') return null;
        const num = Number(value);
        return Number.isFinite(num) && num >= 0 ? num : null;
    }

    function resolveDkvsRates({
        institutionGroup,
        periodId,
        personnelCategory = null,
        positionId = null,
        manualSpecialRate = null,
        manualPremiumRate = null,
        allowScenarioFallback = false
    }) {
        const subtab = getSubtabMeta(institutionGroup);
        if (!subtab) {
            return {
                available: false,
                mode: 'missing',
                missingComponents: ['special', 'premium'],
                missingMessage: 'Невідома група установ ДКВС.',
                scenarioCandidate: null
            };
        }

        if (!isValidMonthId(periodId)) {
            return {
                available: false,
                mode: 'missing',
                rulesConfirmed: false,
                missingComponents: ['special', 'premium'],
                missingMessage: 'Оберіть коректний місяць і рік.',
                scenarioCandidate: null
            };
        }

        const cleanPeriodId = periodId.trim();
        if (cleanPeriodId < DKVS_RULES_START_MONTH) {
            return {
                available: false,
                mode: 'unverified_period',
                rulesConfirmed: false,
                missingComponents: ['special', 'premium'],
                missingMessage: 'Для періодів до березня 2018 року правила розрахунку за Наказом Мін’юсту № 925/5 та ПКМУ № 704 не підтверджені. Ручне введення недоступне.',
                scenarioCandidate: null
            };
        }

        const manualSp = normalizeManualRateInput(manualSpecialRate);
        const manualPr = normalizeManualRateInput(manualPremiumRate);
        const hasManualSp = manualSp !== null;
        const hasManualPr = manualPr !== null;
        const hasAnyManual = hasManualSp || hasManualPr;

        if (!subtab.dataFile) {
            if (hasManualSp && hasManualPr) {
                return {
                    available: true,
                    mode: 'manual',
                    rulesConfirmed: true,
                    publishedSpecialRate: manualSp,
                    appliedSpecialRate: manualSp,
                    capApplied: false,
                    premiumRate: manualPr,
                    specialSource: 'Введено вручну',
                    premiumSource: 'Введено вручну',
                    missingComponents: [],
                    scenarioCandidate: null
                };
            }
            const missingComponents = [];
            if (!hasManualSp) missingComponents.push('special');
            if (!hasManualPr) missingComponents.push('premium');
            return {
                available: false,
                mode: 'missing',
                missingTable: true,
                rulesConfirmed: true,
                missingComponents,
                missingMessage: `${MISSING_MONTH_TABLE_MESSAGE} (довідник для «${subtab.tabLabel}» не завантажено). Введіть відомі ставки ОПС та премії вручну.`,
                scenarioCandidate: null
            };
        }

        const loadErr = getGroupLoadError(institutionGroup);
        if (loadErr || !getGroupDataset(institutionGroup)) {
            if (hasManualSp && hasManualPr) {
                return {
                    available: true,
                    mode: 'manual',
                    rulesConfirmed: true,
                    publishedSpecialRate: manualSp,
                    appliedSpecialRate: manualSp,
                    capApplied: false,
                    premiumRate: manualPr,
                    specialSource: 'Введено вручну',
                    premiumSource: 'Введено вручну',
                    missingComponents: [],
                    scenarioCandidate: null
                };
            }
            return {
                available: false,
                loadFailed: true,
                mode: 'missing',
                rulesConfirmed: true,
                missingComponents: ['special', 'premium'],
                missingMessage: loadErr || `Довідник ставок для «${subtab.tabLabel}» ще не завантажено.`,
                scenarioCandidate: null
            };
        }

        const resolvedCatId = personnelCategory || subtab.defaultCategory;
        const hasMonthTable = hasTableForPeriod(institutionGroup, resolvedCatId, cleanPeriodId);

        if (!hasMonthTable) {
            const scenarioCandidate = positionId
                ? findScenarioCandidate(institutionGroup, cleanPeriodId, resolvedCatId, positionId)
                : null;
            if (hasManualSp && hasManualPr) {
                return {
                    available: true,
                    mode: 'manual',
                    missingTable: true,
                    rulesConfirmed: true,
                    publishedSpecialRate: manualSp,
                    appliedSpecialRate: manualSp,
                    capApplied: false,
                    premiumRate: manualPr,
                    specialSource: 'Введено вручну',
                    premiumSource: 'Введено вручну',
                    missingComponents: [],
                    scenarioCandidate
                };
            }
            if (allowScenarioFallback && scenarioCandidate) {
                const sp = hasManualSp ? manualSp : scenarioCandidate.publishedSpecialRate;
                const pr = hasManualPr ? manualPr : scenarioCandidate.premiumRate;
                return {
                    available: true,
                    mode: hasAnyManual ? 'manual' : 'scenario',
                    missingTable: true,
                    rulesConfirmed: true,
                    publishedSpecialRate: sp,
                    appliedSpecialRate: sp,
                    capApplied: false,
                    premiumRate: pr,
                    scenarioCandidate,
                    specialSource: hasManualSp ? 'Введено вручну' : `Сценарій (${scenarioCandidate.periodLabel}; ${formatDkvsSourceLabel(scenarioCandidate)})`,
                    premiumSource: hasManualPr ? 'Введено вручну' : `Сценарій (${scenarioCandidate.periodLabel}; ${formatDkvsSourceLabel(scenarioCandidate)})`,
                    missingComponents: []
                };
            }
            const missingComponents = [];
            if (!hasManualSp) missingComponents.push('special');
            if (!hasManualPr) missingComponents.push('premium');
            const scenarioHint = scenarioCandidate
                ? ' Введіть відомі ставки ОПС та премії вручну або увімкніть сценарний розрахунок.'
                : ' Введіть відомі ставки ОПС та премії вручну.';
            return {
                available: false,
                mode: 'missing',
                missingTable: true,
                rulesConfirmed: true,
                missingComponents,
                missingMessage: `${MISSING_MONTH_TABLE_MESSAGE}.${scenarioHint}`,
                scenarioCandidate
            };
        }

        if (!positionId) {
            if (hasManualSp && hasManualPr) {
                return {
                    available: true,
                    mode: 'manual',
                    rulesConfirmed: true,
                    publishedSpecialRate: manualSp,
                    appliedSpecialRate: manualSp,
                    capApplied: false,
                    premiumRate: manualPr,
                    specialSource: 'Введено вручну',
                    premiumSource: 'Введено вручну',
                    missingComponents: [],
                    scenarioCandidate: null
                };
            }
            return {
                available: false,
                mode: 'select_position',
                rulesConfirmed: true,
                missingComponents: [],
                missingMessage: 'Оберіть посаду зі списку.',
                scenarioCandidate: null
            };
        }

        const entry = lookupRate({
            agency: 'dkvs',
            institutionGroup,
            period: cleanPeriodId,
            personnelCategory: resolvedCatId,
            positionId,
            applyCap50: false
        });

        if (entry && entry.available) {
            const sp = hasManualSp ? manualSp : entry.publishedSpecialRate;
            const pr = hasManualPr ? manualPr : entry.premiumRate;
            return {
                available: true,
                mode: hasAnyManual ? 'manual' : 'confirmed',
                publishedSpecialRate: sp,
                appliedSpecialRate: sp,
                capApplied: false,
                premiumRate: pr,
                entry,
                specialSource: hasManualSp ? 'Введено вручну' : formatDkvsSourceLabel(entry),
                premiumSource: hasManualPr ? 'Введено вручну' : formatDkvsSourceLabel(entry),
                missingComponents: [],
                scenarioCandidate: null
            };
        }

        const scenarioCandidate = findScenarioCandidate(institutionGroup, cleanPeriodId, resolvedCatId, positionId);
        if (hasManualSp && hasManualPr) {
            return {
                available: true,
                mode: 'manual',
                publishedSpecialRate: manualSp,
                appliedSpecialRate: manualSp,
                capApplied: false,
                premiumRate: manualPr,
                entry,
                specialSource: 'Введено вручну',
                premiumSource: 'Введено вручну',
                missingComponents: [],
                scenarioCandidate
            };
        }

        if (allowScenarioFallback && scenarioCandidate) {
            const sp = hasManualSp ? manualSp : scenarioCandidate.publishedSpecialRate;
            const pr = hasManualPr ? manualPr : scenarioCandidate.premiumRate;
            return {
                available: true,
                mode: hasAnyManual ? 'manual' : 'scenario',
                publishedSpecialRate: sp,
                appliedSpecialRate: sp,
                capApplied: false,
                premiumRate: pr,
                entry,
                scenarioCandidate,
                specialSource: hasManualSp ? 'Введено вручну' : `Сценарій (${scenarioCandidate.periodLabel}, ${scenarioCandidate.source}, стор. ${scenarioCandidate.page})`,
                premiumSource: hasManualPr ? 'Введено вручну' : `Сценарій (${scenarioCandidate.periodLabel}, ${scenarioCandidate.source}, стор. ${scenarioCandidate.page})`,
                missingComponents: []
            };
        }

        const missingComponents = [];
        if (!hasManualSp) missingComponents.push('special');
        if (!hasManualPr) missingComponents.push('premium');
        const baseMsg = entry && entry.missingMessage
            ? entry.missingMessage
            : `Для цієї посади за обраний період ставки відсутні`;
        const scenarioHint = scenarioCandidate
            ? ` Введіть відомі ставки вручну або увімкніть сценарний розрахунок.`
            : ` Введіть відомі ставки вручну.`;

        return {
            available: false,
            mode: 'missing',
            missingComponents,
            missingMessage: `${baseMsg}.${scenarioHint}`,
            entry,
            scenarioCandidate
        };
    }

    function calculateAllowance({
        salary,
        rank,
        seniority,
        publishedSpecialRate,
        premiumRate,
        applyCap50 = false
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
        MISSING_MONTH_TABLE_MESSAGE,
        DKVS_RULES_START_MONTH,
        JOINT_INSTITUTION,
        PERIODS,
        STRUCTURES,
        TOP_AGENCIES,
        DKVS_SUBTABS,
        filterStructures,
        registerGroupData,
        loadGroupData,
        registerPublicRatesData,
        loadPublicRatesData,
        getPublicRatesForAgency,
        getPublicRatesLoadError,
        registerNpuSalariesData,
        loadNpuSalariesData,
        getNpuSalariesLoadError,
        getNpuRanks,
        getNpuOrgans,
        getNpuRegionsForOrgan,
        getNpuPositions,
        NPU_SENIORITY_BRACKETS,
        getNpuSeniorityScale,
        getNpuSeniorityRate,
        getNpuEditions,
        resolveNpuEdition,
        resolveNpuSalary,
        calculateNpuAllowance,
        getSubtabMeta,
        getGroupDataset,
        getGroupLoadError,
        getGroupCategories,
        getGroupPeriods,
        hasTableForPeriod,
        getGroupPositionsForPeriod,
        lookupRate,
        resolveRouteParams,
        getPositionsForPeriod,
        getRateEntry,
        getUvpSizoCategories,
        getUvpSizoPositionsForPeriod,
        getUvpSizoRateEntry,
        findScenarioCandidate,
        resolveDkvsRates,
        checkRatesAvailability,
        calculateAllowance
    };
}));
