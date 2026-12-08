const positions = [
    'Начальник Департаменту, міжрегіонального управління',
    'Перший заступник начальника Департаменту, міжрегіонального управління',
    'Заступник начальника Департаменту, міжрегіонального управління',
    'Начальник управління',
    'Заступник начальника управління',
    'Начальник самостійного відділу',
    'Заступник начальника самостійного відділу',
    'Начальник відділу у складі управління',
    'Заступник начальника відділу у складі управління',
    'Начальник самостійного сектору',
    'Начальник сектору у складі управління, відділу',
    'Головні спеціаліст та інспектор, старший оперуповноважений в особливо важливих справах, старший інспектор з особливих доручень',
    'Старший оперуповноважений',
    'Оперуповноважений, старший інспектор',
    'Молодший інспектор'
];

// Пари у відсотках: надбавка за особливості служби, премія.
// Джерела: MRY_01.2024.pdf, MRY_01.2025.pdf, MRY_06.2025.pdf, MRY_01.2026.pdf.
const rates = {
    '2024-01': [
        [50, 517.5], [50, 385.2], [50, 352], [47.6, 236.1], [50, 328.7],
        [46, 147.1], [45.5, 130.1], [48.9, 217.7], [49, 326.6], [46.3, 189.9],
        [50, 120], [47.7, 190.9], [44.6, 162.9], [42.8, 154.4], [50, 250]
    ],
    '2025-01': [
        [50, 498.9], [50, 523.5], [50, 467], [50, 371.3], [50, 304.7],
        [50, 253.1], [50, 217.5], [50, 275.1], [56.9, 263.2], [50, 211.3],
        [50, 240], [50, 230], [50.1, 219], [49.4, 245.1], [50, 300]
    ],
    '2025-06': [
        null, [50, 540.9], [50, 540.3], [50, 348.8], [50, 290.5],
        [50, 260.8], [50, 224.1], [50, 336.2], [50, 330.5], [50.1, 266.2],
        [50, 240], [50, 310.8], [50.1, 248.8], [48.8, 227.2], [50, 350]
    ],
    '2026-01': [
        [50, 575.1], [50, 385.1], [47.1, 340.1], [50, 366.2], [50, 315.3],
        [50, 266.5], [50, 279.7], [50, 312.9], [50, 307.1], [50, 272.1],
        [50, 255], [50, 304.7], [50.1, 282.4], [50, 247.3], [50, 320]
    ]
};

const money = new Intl.NumberFormat('uk-UA', {style: 'currency', currency: 'UAH'});
const percentage = new Intl.NumberFormat('uk-UA', {maximumFractionDigits: 2});
const form = document.querySelector('#calculation');
const {month, position, salary, rank, seniority} = form.elements;
const result = document.querySelector('#result');
const components = document.querySelector('#components');
const cap = document.querySelector('#cap');

function updatePositions() {
    const previous = position.value;
    position.replaceChildren(new Option('Оберіть посаду', ''));
    rates[month.value].forEach((rate, index) => {
        if (rate) position.add(new Option(positions[index], String(index)));
    });
    position.value = previous;
    if (position.selectedIndex < 0) position.selectedIndex = 0;
}

form.addEventListener('input', () => { result.hidden = true; });
month.addEventListener('change', updatePositions);
form.addEventListener('submit', (event) => {
    event.preventDefault();
    const [publishedSpecialRate, premiumRate] = rates[month.value][position.value];
    const specialRate = Math.min(publishedSpecialRate, 50);
    const salaryCents = Math.round(salary.valueAsNumber * 100);
    const rankCents = Math.round(rank.valueAsNumber * 100);
    const seniorityCents = Math.round((salaryCents + rankCents) * seniority.valueAsNumber / 100);
    const specialCents = Math.round((salaryCents + rankCents + seniorityCents) * specialRate / 100);
    const premiumCents = Math.round(salaryCents * premiumRate / 100);
    const rows = [
        ['Посадовий оклад', salaryCents],
        ['Оклад за спеціальним званням', rankCents],
        ['Надбавка за вислугу', seniorityCents],
        [`Надбавка за особливості служби (${percentage.format(specialRate)} %)`, specialCents],
        [`Премія (${percentage.format(premiumRate)} %)`, premiumCents],
        ['Разом', salaryCents + rankCents + seniorityCents + specialCents + premiumCents]
    ];
    components.replaceChildren(...rows.map(([name, cents]) => {
        const row = document.createElement('div');
        const label = document.createElement('dt');
        const value = document.createElement('dd');
        label.textContent = name;
        value.textContent = money.format(cents / 100);
        row.append(label, value);
        return row;
    }));
    cap.hidden = publishedSpecialRate <= 50;
    cap.textContent = `У таблиці Мін’юсту надбавка становить ${percentage.format(publishedSpecialRate)} %. Для довідки застосовано межу 50 %.`;
    result.hidden = false;
});

updatePositions();
