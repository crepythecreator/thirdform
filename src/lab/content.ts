export type Option = { id: string; label: string }
type BaseChallenge = {
  id: string
  title: string
  prompt: string
  explanation: string
  story: string
}
export type Challenge = BaseChallenge & (
  | { kind: 'choice' | 'risk' | 'visual'; options: Option[]; correct: string; graphic?: string }
  | { kind: 'sequence'; items: Option[]; correct: string[] }
  | { kind: 'sort'; items: Option[]; groups: Option[]; correct: Record<string, string> }
  | { kind: 'amount'; seed: number }
)
export type ChallengeInput = { choice: string; order: string[]; groups: Record<string, string>; amount: string }

export const challenges: readonly Challenge[] = [
  {
    id: 'forms-sort', kind: 'sort', title: 'Где хранится рубль?',
    prompt: 'Отнесите каждый пример к одной из трёх форм рубля.',
    items: [{ id: 'coin', label: 'Монета в бумажнике' }, { id: 'account', label: 'Деньги на банковском счёте, к которому привязана карта' }, { id: 'wallet', label: 'Остаток на счёте цифрового рубля' }],
    groups: [{ id: 'cash', label: 'Наличные' }, { id: 'bank', label: 'Безналичные' }, { id: 'digital', label: 'Цифровые' }],
    correct: { coin: 'cash', account: 'bank', wallet: 'digital' },
    explanation: 'Монета относится к наличным. Деньги на обычном банковском счёте — к безналичным. Цифровые рубли хранятся на счёте цифрового рубля на платформе Банка России.',
    story: 'tri-formy-rublya',
  },
  {
    id: 'form-print', kind: 'visual', title: 'Прочитайте принт «Без тела»',
    prompt: 'На принте знак ₽ распадается на квадраты. Какую идею передаёт этот рисунок?',
    graphic: '₽ · ▪',
    options: [{ id: 'rate', label: 'У рубля появляется другой обменный курс' }, { id: 'shape', label: 'Рубль может существовать в другой форме' }, { id: 'crypto', label: 'Рубль превращается в криптоактив' }],
    correct: 'shape', explanation: 'Пиксели изображают переход к цифровой форме. Сам рисунок не обозначает новый курс или отдельный актив.',
    story: 'grafika-kollekcii',
  },
  {
    id: 'equal-value', kind: 'amount', title: 'Поменяйте форму',
    prompt: 'Выберите сумму в условных наличных рублях. Затем укажите, сколько цифровых рублей соответствует той же номинальной сумме.',
    seed: 750, explanation: 'Смена формы сохраняет номинал. Сравните одно и то же количество рублей в трёх представлениях.',
    story: 'tri-formy-rublya',
  },
  {
    id: 'balance-interest', kind: 'choice', title: 'Что произойдёт с остатком?',
    prompt: 'На счёте цифрового рубля лежат 1000 ₽. Операций за месяц не было. Вырастет ли остаток за счёт процентов?',
    options: [{ id: 'grow', label: 'Вырастет как вклад' }, { id: 'same', label: 'Останется 1000 ₽' }, { id: 'rate', label: 'Изменится по курсу цифрового рубля' }],
    correct: 'same', explanation: 'На остаток цифровых рублей проценты не начисляются. Номинал рубля одинаков во всех трёх формах.',
    story: 'komissii-i-procenty',
  },
  {
    id: 'payment-order', kind: 'sequence', title: 'Соберите платёж',
    prompt: 'Расположите шаги учебной оплаты по QR. Кнопки со стрелками перемещают шаг на одну позицию.',
    items: [{ id: 'confirm', label: 'Подтвердить оплату' }, { id: 'result', label: 'Проверить, прошла ли операция' }, { id: 'scan', label: 'Открыть QR для оплаты' }, { id: 'check', label: 'Сверить получателя и сумму' }],
    correct: ['scan', 'check', 'confirm', 'result'],
    explanation: 'Сначала откройте платёж, затем проверьте сумму и получателя. Подтверждение идёт после проверки. По итоговому статусу можно понять, прошла ли операция.',
    story: 'kak-polzovatsya',
  },
  {
    id: 'wrong-recipient', kind: 'risk', title: 'Найдите ошибку в платеже',
    prompt: 'В учебном примере вы покупаете книгу за 450 ₽ в магазине «Страница». Выберите строку, из-за которой нужно остановиться.',
    options: [{ id: 'price', label: 'Сумма · 450 ₽' }, { id: 'name', label: 'Получатель · Кафе «Буква»' }, { id: 'draft', label: 'Статус · Ожидает подтверждения' }],
    correct: 'name', explanation: 'Получатель не совпадает с магазином. Уточните реквизиты до подтверждения. В этом упражнении денег и настоящих реквизитов нет.',
    story: 'bezopasnost',
  },
  {
    id: 'cash-myth', kind: 'choice', title: 'Миф или факт?',
    prompt: '«Из-за появления цифрового рубля придётся отказаться от наличных». Как точнее ответить?',
    options: [{ id: 'myth', label: 'Миф. Появилась дополнительная форма рубля' }, { id: 'fact', label: 'Факт. Цифровой рубль заменяет банкноты' }],
    correct: 'myth', explanation: 'Цифровой рубль дополняет наличные и безналичные деньги. Форму оплаты человек выбирает в доступных ему сценариях.',
    story: 'mify-o-cifrovom-ruble',
  },
  {
    id: 'currency-compare', kind: 'sort', title: 'Разведите два понятия',
    prompt: 'Отнесите каждое утверждение к одной из двух категорий.',
    items: [{ id: 'issuer', label: 'Выпускает Банк России' }, { id: 'price', label: 'Цена биткоина меняется на рынке' }, { id: 'nominal', label: 'Номинал соответствует наличному рублю' }],
    groups: [{ id: 'ruble', label: 'Цифровой рубль' }, { id: 'bitcoin', label: 'Биткоин' }],
    correct: { issuer: 'ruble', price: 'bitcoin', nominal: 'ruble' },
    explanation: 'Цифровой рубль выпускает Банк России. Это форма национальной валюты. У биткоина другая модель выпуска и рыночная цена.',
    story: 'cifrovoy-rubl-i-kripta',
  },
  {
    id: 'wallet-check', kind: 'choice', title: 'Где открыть цифровой кошелёк?',
    prompt: 'Что связывает банковское приложение и счёт цифрового рубля?',
    options: [{ id: 'access', label: 'Приложение даёт доступ к счёту на платформе Банка России' }, { id: 'bank', label: 'Каждое приложение создаёт отдельную цифровую валюту' }],
    correct: 'access', explanation: 'Приложение служит способом входа в цифровой кошелёк. Счёт открыт на платформе Банка России.',
    story: 'cifrovoy-koshelek',
  },
  {
    id: 'diagnostic', kind: 'choice', title: 'С чего начать?',
    prompt: 'В приложении отображаются 250 ₽ на обычном счёте и 250 ₽ в цифровых рублях. Какое утверждение верно?',
    options: [{ id: 'same', label: 'Номинал равен. Место хранения различается' }, { id: 'price', label: 'Цифровые рубли нужно пересчитать по рыночной цене' }],
    correct: 'same', explanation: 'Номинал одинаков. Деньги на обычном банковском счёте и цифровой кошелёк относятся к разным формам. Если вы впервые сталкиваетесь с этой разницей, начните с модуля FORM.',
    story: 'tri-formy-rublya',
  },
  {
    id: 'nominal-post', kind: 'choice', title: 'Проверка после FORM',
    prompt: 'У вас есть 500 ₽ наличными. Какой номинал у такой же суммы в цифровом кошельке?',
    options: [{ id: 'different', label: 'Зависит от текущего курса' }, { id: 'same', label: 'Также 500 ₽' }],
    correct: 'same', explanation: 'Наличные и цифровые рубли имеют одинаковый номинал. Место хранения и способ доступа различаются.',
    story: 'tri-formy-rublya',
  },
]

export type LabModule = {
  id: string
  number: string
  name: string
  object: string
  product: string
  mark: string
  goal: string
  takeaway: string
  stories: readonly string[]
  tasks: readonly string[]
}
export const modules: readonly LabModule[] = [
  { id: 'form', number: '001', name: 'FORM', object: 'Без тела', product: 'bez-tela', mark: '₽', goal: 'Различите три формы денег и найдите их в повседневных ситуациях.', takeaway: 'Рубль имеет три формы. Цифровой рубль выпускает Банк России.', stories: ['tri-formy-rublya', 'grafika-kollekcii'], tasks: ['forms-sort', 'form-print'] },
  { id: 'value', number: '002', name: 'VALUE', object: 'Равенство', product: 'ravenstvo', mark: '1=1=1', goal: 'Сравните одинаковые суммы и разберите, чем номинал отличается от комиссии и процентов.', takeaway: 'Смена формы денег сохраняет номинал. Комиссии и проценты описывают отдельные условия.', stories: ['komissii-i-procenty', 'tri-formy-rublya'], tasks: ['equal-value', 'balance-interest'] },
  { id: 'storage', number: '003', name: 'STORAGE', object: 'Хранилище', product: 'hranilishche', mark: '▣', goal: 'Проследите путь платежа, найдите цифровой кошелёк и проверьте получателя.', takeaway: 'Счёт цифрового рубля открыт на платформе Банка России. Перед оплатой сверяйте сумму и получателя.', stories: ['cifrovoy-koshelek', 'kak-polzovatsya', 'bezopasnost'], tasks: ['payment-order', 'wrong-recipient'] },
  { id: 'difference', number: '004', name: 'DIFFERENCE', object: 'Не крипта', product: 'ne-kripta', mark: '≠', goal: 'Проверьте распространённые мифы и сравните цифровой рубль с биткоином.', takeaway: 'Цифровой рубль и биткоин различаются по выпуску, номиналу и ценообразованию.', stories: ['cifrovoy-rubl-i-kripta', 'mify-o-cifrovom-ruble'], tasks: ['cash-myth', 'currency-compare'] },
]
export const storyModules = (slug: string) => modules.filter((module) => module.stories.includes(slug))
export const storyPath = (slug: string) => `/learn/${slug}`
export const modulePath = (id: string) => `/learn/modules/${id}`
export const challengePath = (id: string) => `/learn/challenges/${id}`
export const reviewed = '2026-12-12'

export function evaluate(task: Challenge, input: ChallengeInput) {
  switch (task.kind) {
    case 'sort': return task.items.every(({ id }) => input.groups[id] === task.correct[id])
    case 'sequence': return task.correct.every((id, index) => input.order[index] === id)
    case 'amount': return Number(input.choice) === Number(input.amount)
    default: return input.choice === task.correct
  }
}


export const storyPractice: Record<string, { question: string; exercise: string; task: string }> = {
  'tri-formy-rublya': { question: 'Что остаётся одинаковым, если одни и те же деньги представлены тремя способами?', exercise: 'Выберите сумму и сравните три формы. Затем разложите примеры по категориям.', task: 'forms-sort' },
  'mify-o-cifrovom-ruble': { question: 'Что изменится для наличных с появлением цифрового рубля?', exercise: 'Отличите право выбора способа оплаты от слуха об отмене банкнот.', task: 'cash-myth' },
  'kak-polzovatsya': { question: 'Когда проверять сумму и получателя — до или после подтверждения?', exercise: 'Соберите учебный платёж из четырёх шагов.', task: 'payment-order' },
  'bezopasnost': { question: 'Как заметить подмену до подтверждения оплаты?', exercise: 'Найдите несоответствие в учебной форме оплаты.', task: 'wrong-recipient' },
  'cifrovoy-koshelek': { question: 'Что открывает приложение и где на самом деле находится счёт?', exercise: 'Сопоставьте способ доступа с местом хранения денег.', task: 'wallet-check' },
  'cifrovoy-rubl-i-kripta': { question: 'Почему цифровой способ записи сам по себе ничего не говорит о цене денег?', exercise: 'Разделите утверждения о цифровом рубле и биткоине.', task: 'currency-compare' },
  'komissii-i-procenty': { question: 'Что произойдёт с номиналом, если на остаток не начисляют проценты?', exercise: 'Проверьте это на примере остатка без операций.', task: 'balance-interest' },
  'grafika-kollekcii': { question: 'Что означают пиксели на знаке ₽?', exercise: 'Прочитайте графику футболки «Без тела».', task: 'form-print' },
}
