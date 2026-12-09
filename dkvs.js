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
            hasVerifiedFormula: false,
            capApplies: null,
            dataFile: 'npu-salaries.json',
            origin: 'added',
            missingDetails: {
                salary: 'Оклади: підключено довідник ПО та ОЗ НПУ за постановою КМУ від 11.11.2015 № 988 (Додатки 1, 3–10) із локальної бази.',
                allowances: 'Надбавки: ставка відсутня (у базі немає підтверджених середніх фактично виплачених ставок надбавки за специфічні умови).',
                premium: 'Премія: ставка відсутня (відсутні підтверджені середні ставки та фіксована база преміювання за Наказом МВС № 260).',
                formula: 'Правило обчислення: підсумок ГЗ не формується до підтвердження бази преміювання та середніх ставок.'
            },
            requiredDocuments: [
                'Листи/довідки підрозділів НПУ та рішення ЄДРСР про середні фактично виплачені розміри надбавки за специфічні умови та премії',
                'Підтвердження чинної бази преміювання за Наказом МВС від 06.04.2016 № 260 (зі змінами за наказом № 539)'
            ],
            sources: [
                'Постанова КМУ від 11.11.2015 № 988 «Про грошове забезпечення поліцейських Національної поліції» (Додатки 1, 3–10 — ПО та ОЗ у data/npu-salaries.json)',
                'Наказ МВС від 06.04.2016 № 260 (Порядок № 260, Мін’юст № 669/28799)'
            ],
            methodologyNote: 'Для Нацполіції підключено лише довідник посадових окладів і окладів за спеціальними званнями за ПКМУ № 988; надбавки й премія перебувають у стані «Ставка відсутня».'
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

    if (typeof require === 'function' && typeof module === 'object') {
        try {
            registerGroupData(require('./data/dkvs-dept-mru.json'));
            registerGroupData(require('./data/dkvs-uvp-sizo.json'));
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

        if (topAgency.status === 'salaries_only') {
            return {
                available: false,
                salaryDirectoryOnly: true,
                missingComponents: ['allowances', 'premium', 'formula'],
                message: `Для органу «${topAgency.tabLabel}» підключено лише довідник окладів (ПО та ОЗ за ПКМУ № 988). Надбавки та премія — ставка відсутня.`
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

        const orderedIds = Object.keys(PERIODS);
        const targetIdx = orderedIds.indexOf(periodId);
        const priorIds = [];
        const laterIds = [];
        for (let i = orderedIds.length - 1; i >= 0; i -= 1) {
            if (orderedIds[i] !== periodId && (targetIdx === -1 || i < targetIdx)) {
                priorIds.push(orderedIds[i]);
            }
        }
        for (let i = 0; i < orderedIds.length; i += 1) {
            if (orderedIds[i] !== periodId && targetIdx !== -1 && i > targetIdx) {
                laterIds.push(orderedIds[i]);
            }
        }

        for (const candidatePeriodId of [...priorIds, ...laterIds]) {
            const entry = lookupRate({
                agency: 'dkvs',
                institutionGroup,
                period: candidatePeriodId,
                personnelCategory: catId,
                positionId,
                applyCap50: true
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
                    page: entry.page
                };
            }
        }
        return null;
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

        const manualSp = normalizeManualRateInput(manualSpecialRate);
        const manualPr = normalizeManualRateInput(manualPremiumRate);
        const hasManualSp = manualSp !== null;
        const hasManualPr = manualPr !== null;
        const hasAnyManual = hasManualSp || hasManualPr;

        if (!subtab.dataFile) {
            if (hasManualSp && hasManualPr) {
                const capApplied = manualSp > SPECIAL_RATE_CAP;
                return {
                    available: true,
                    mode: 'manual',
                    publishedSpecialRate: manualSp,
                    appliedSpecialRate: capApplied ? SPECIAL_RATE_CAP : manualSp,
                    capApplied,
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
                missingComponents,
                missingMessage: `Для установи «${subtab.tabLabel}» таблиця середніх ставок не завантажена. Введіть відомі ставки ОПС та премії вручну.`,
                scenarioCandidate: null
            };
        }

        const loadErr = getGroupLoadError(institutionGroup);
        if (loadErr || !getGroupDataset(institutionGroup)) {
            if (hasManualSp && hasManualPr) {
                const capApplied = manualSp > SPECIAL_RATE_CAP;
                return {
                    available: true,
                    mode: 'manual',
                    publishedSpecialRate: manualSp,
                    appliedSpecialRate: capApplied ? SPECIAL_RATE_CAP : manualSp,
                    capApplied,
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
                missingComponents: ['special', 'premium'],
                missingMessage: loadErr || `Довідник ставок для «${subtab.tabLabel}» ще не завантажено.`,
                scenarioCandidate: null
            };
        }

        if (!positionId) {
            if (hasManualSp && hasManualPr) {
                const capApplied = manualSp > SPECIAL_RATE_CAP;
                return {
                    available: true,
                    mode: 'manual',
                    publishedSpecialRate: manualSp,
                    appliedSpecialRate: capApplied ? SPECIAL_RATE_CAP : manualSp,
                    capApplied,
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
                missingComponents: [],
                missingMessage: 'Оберіть посаду зі списку.',
                scenarioCandidate: null
            };
        }

        const entry = lookupRate({
            agency: 'dkvs',
            institutionGroup,
            period: periodId,
            personnelCategory: personnelCategory || subtab.defaultCategory,
            positionId,
            applyCap50: true
        });

        if (entry && entry.available) {
            const sp = hasManualSp ? manualSp : entry.publishedSpecialRate;
            const pr = hasManualPr ? manualPr : entry.premiumRate;
            const capApplied = sp > SPECIAL_RATE_CAP;
            return {
                available: true,
                mode: hasAnyManual ? 'manual' : 'confirmed',
                publishedSpecialRate: sp,
                appliedSpecialRate: capApplied ? SPECIAL_RATE_CAP : sp,
                capApplied,
                premiumRate: pr,
                entry,
                specialSource: hasManualSp ? 'Введено вручну' : `${entry.source} (стор. ${entry.page})`,
                premiumSource: hasManualPr ? 'Введено вручну' : `${entry.source} (стор. ${entry.page})`,
                missingComponents: [],
                scenarioCandidate: null
            };
        }

        const scenarioCandidate = findScenarioCandidate(institutionGroup, periodId, personnelCategory, positionId);
        if (hasManualSp && hasManualPr) {
            const capApplied = manualSp > SPECIAL_RATE_CAP;
            return {
                available: true,
                mode: 'manual',
                publishedSpecialRate: manualSp,
                appliedSpecialRate: capApplied ? SPECIAL_RATE_CAP : manualSp,
                capApplied,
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
            const capApplied = sp > SPECIAL_RATE_CAP;
            return {
                available: true,
                mode: hasAnyManual ? 'manual' : 'scenario',
                publishedSpecialRate: sp,
                appliedSpecialRate: capApplied ? SPECIAL_RATE_CAP : sp,
                capApplied,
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
        findScenarioCandidate,
        resolveDkvsRates,
        checkRatesAvailability,
        calculateAllowance
    };
}));
