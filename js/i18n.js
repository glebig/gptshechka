/**
 * Локализация RU/EN. Язык определяется на старте через ysdk.environment.i18n.lang
 * (автоопределение языка — требование Яндекс Игр 2.14), с фолбэком на navigator.language.
 */
import { ITEM_BY_TIER } from './config.js';

const DICT = {
  ru: {
    'app.title': 'НейроЭволюция',
    'app.tagline': 'Merge-игра об эволюции ИИ',
    'app.loading': 'Загрузка…',
    'app.offline': 'Локальный режим',

    'hud.coins': 'Монеты',
    'hud.energy': 'Энергия',
    'hud.brain': 'ИИ-мозг',
    'hud.soundOn': 'Выключить звук',
    'hud.soundOff': 'Включить звук',
    'hud.help': 'Как играть',
    'hud.rating': 'Рейтинг',
    'hud.brainTip': '{name}: ур. {level} · {xp}/{need} XP. Открыть древо эволюции',
    'hud.brainTipMax': '{name}: ур. {level} (максимум). Открыть древо эволюции',

    'collection.open': 'Древо эволюции',
    'collection.kicker': 'РЕЕСТР РАЗРАБОТОК',
    'collection.title': 'Древо эволюции',
    'collection.subtitle': 'Открыто {n} из {total} технологий',
    'collection.lockedName': '???',
    'collection.hint': 'Нажми на открытую технологию, чтобы узнать о ней',
    'collection.maxed': 'Все технологии открыты — ты достиг Сингулярности!',

    'stats.open': 'Статистика',
    'stats.kicker': 'ПРОТОКОЛ ИСПЫТАНИЙ',
    'stats.title': 'Статистика',
    'stats.subtitle': 'Твои успехи в эволюции',
    'stats.merges': 'Слияний',
    'stats.playtime': 'Время в игре',
    'stats.coinsEarned': 'Заработано монет',
    'stats.orders': 'Заказов сдано',
    'stats.spawns': 'Создано предметов',
    'stats.sells': 'Продано предметов',
    'stats.ads': 'Просмотрено рекламы',
    'stats.singularities': 'Создано Сингулярностей',
    'stats.maxTier': 'Максимальная технология',
    'stats.milestones': 'Вехи открытий',
    'stats.milestoneReward': '+{coins}',
    'stats.milestoneLocked': 'Закрыто',
    'stats.msHint': 'Каждая веха выдаётся один раз — за первое открытие технологии.',

    'ach.open': 'Достижения',
    'ach.kicker': 'ГРАМОТА',
    'ach.doneStamp': 'ПРИНЯТО',
    'ach.title': 'Достижения',
    'ach.subtitle': 'Открыто {n} из {total}',
    'ach.done': 'Получено',
    'ach.first_merge.title': 'Первый шаг',
    'ach.first_merge.desc': 'Слей два одинаковых предмета впервые.',
    'ach.spawns_100.title': 'Генератор идей',
    'ach.spawns_100.desc': 'Создай 100 предметов в Дата-центре.',
    'ach.sells_50.title': 'Умелый торговец',
    'ach.sells_50.desc': 'Продай 50 предметов.',
    'ach.orders_10.title': 'Надёжный поставщик',
    'ach.orders_10.desc': 'Сдай 10 заказов.',
    'ach.brain_5.title': 'Прокачка мозга',
    'ach.brain_5.desc': 'Достигни 5-го уровня ИИ-мозга.',
    'ach.tier_5.title': 'Процессор',
    'ach.tier_5.desc': 'Открой технологию «Процессор».',
    'ach.ads_10.title': 'Щедрый спонсор',
    'ach.ads_10.desc': 'Посмотри 10 роликов за вознаграждение.',
    'ach.time_30m.title': 'Преданный исследователь',
    'ach.time_30m.desc': 'Проведи в игре 30 минут.',
    'ach.coins_10k.title': 'Золотой запас',
    'ach.coins_10k.desc': 'Заработай 10 000 монет.',
    'ach.gen_5.title': 'Максимум мощности',
    'ach.gen_5.desc': 'Улучши Дата-центр до 5-го уровня.',
    'ach.merges_100.title': 'Серийный синтез',
    'ach.merges_100.desc': 'Соверши 100 слияний.',
    'ach.tier_8.title': 'Языковая модель',
    'ach.tier_8.desc': 'Открой технологию «Языковая модель».',
    'ach.brain_15.title': 'Почти разум',
    'ach.brain_15.desc': 'Достигни 15-го уровня ИИ-мозга.',
    'ach.orders_100.title': 'Промышленный масштаб',
    'ach.orders_100.desc': 'Сдай 100 заказов.',
    'ach.merges_1000.title': 'Архитектор эволюции',
    'ach.merges_1000.desc': 'Соверши 1000 слияний.',
    'ach.tier_10.title': 'Автономный агент',
    'ach.tier_10.desc': 'Открой технологию «Автономный агент».',
    'ach.milestones_11.title': 'Коллекционер открытий',
    'ach.milestones_11.desc': 'Открой все 11 вех технологий.',
    'ach.singularity.title': 'Сингулярность',
    'ach.singularity.desc': 'Создай Сингулярность.',

    'daily.open': 'Награда дня',
    'daily.kicker': 'ОТРЫВНОЙ ТАЛОН',
    'daily.title': 'Ежедневная награда',
    'daily.subtitleReady': 'Заходи каждый день и забирай подарок',
    'daily.subtitleDone': 'Сегодняшняя награда уже получена',
    'daily.dayShort': 'Д{n}',
    'daily.day': 'День {n}',
    'daily.streak': 'Серия дней: {n}',
    'daily.claim': 'Забрать {coins} монет',
    'daily.claimed': 'Получено',
    'daily.ok': 'Отлично',
    'daily.nextIn': 'Следующая награда через {time}',
    'daily.hint': 'Не пропускай дни — на 7-й день самый большой подарок!',

    'prestige.open': 'Престиж',
    'prestige.kicker': 'АКТ ПЕРЕЗАПУСКА',
    'prestige.title': 'Престиж',
    'prestige.subtitle': 'Перезапуск симуляции за постоянный бонус к монетам',
    'prestige.points': 'Очки',
    'prestige.bonus': 'Бонус к монетам',
    'prestige.runs': 'Перезапуски',
    'prestige.stamp': 'ДОПУЩЕНО',
    'prestige.gainReady': 'Перезапуск даст +{gain} очк. престижа (сейчас {level} ур. ИИ-мозга).',
    'prestige.gainLocked': 'Престиж откроется на {min}-м уровне ИИ-мозга (сейчас {level}).',
    'prestige.ruleBonus': 'Каждое очко престижа навсегда увеличивает доход монет на {percent}% (сейчас +{bonus}%).',
    'prestige.ruleReset': 'Сбросятся: монеты, поле, заказы, Дата-центр и уровень ИИ-мозга.',
    'prestige.ruleKeep': 'Останутся: очки престижа, древо эволюции, статистика, достижения и вехи.',
    'prestige.restart': 'Перезапустить (+{gain})',
    'prestige.ok': 'Понятно',
    'prestige.confirmTitle': 'Перезапустить симуляцию?',
    'prestige.confirmText': 'Ты получишь +{gain} очк. престижа (всего {total}) и постоянный бонус +{bonus}% к монетам. Текущий забег начнётся заново.',
    'prestige.confirmYes': 'Да, перезапустить',

    'common.level': 'Ур.',
    'common.max': 'МАКС',
    'common.close': 'Закрыть',
    'common.ok': 'Отлично',
    'common.cancel': 'Отмена',
    'common.sec': 'с',
    'common.loading': 'Загрузка…',
    'common.you': 'Ты',
    'common.coinsWord': 'монет',

    'brain.kicker': 'ЛАБОРАТОРНЫЙ ЖУРНАЛ',
    'brain.title': 'ИИ-мозг',
    'brain.level': 'Уровень {level}',
    'brain.xp': '{xp} / {need} XP',
    'brain.maxLevel': 'Максимальный уровень!',
    'brain.bonus': 'Бонус к монетам: +{bonus}%',
    'brain.nextReward': 'Награда за ур. {level}: {coins} монет + полная энергия',
    'brain.maxBonus': 'Бонус к монетам: +{bonus}% (максимум)',

    'shop.title': 'Магазин',
    'shop.energy.kicker': 'ЖУРНАЛ СНАБЖЕНИЯ',
    'shop.energy.title': 'Энергия +10',
    'shop.energy.desc': 'Восстановление: 1 ед. каждые 12 с',
    'shop.energy.buy': 'Купить за {price}',
    'shop.energy.buyShort': 'Купить',
    'shop.energy.ad': 'За рекламу',
    'orders.readyBadge': '{n} готово',
    'orders.doubleShort': 'Реклама',
    'modal.leaderboard.authNote': 'Войдите, чтобы попасть в таблицу',
    'modal.leaderboard.yourRank': 'Твоё место: {rank}',
    'shop.energy.full': 'Энергия заполнена',
    'shop.energy.fullIn': 'Полное восстановление через {time}',
    'shop.gen.kicker': 'ПРИБОРНАЯ ПАНЕЛЬ',
    'shop.gen.title': 'Дата-центр',
    'shop.gen.level': 'Уровень {level}',
    'shop.gen.desc': 'Создаёт предметы за 1 энергию. Шансы: {chances}',
    'shop.gen.chances': 'Ур.1 — {p1}% · Ур.2 — {p2}% · Ур.3 — {p3}%',
    'shop.gen.chancesNext': 'После улучшения: {chances}',
    'shop.gen.upgrade': 'Улучшить за {cost}',
    'shop.gen.max': 'Максимальный уровень',
    'shop.gen.maxEnergy': '+5 к максимуму энергии',

    'orders.title': 'Заказы',
    'orders.kicker': 'НАРЯД-ЗАКАЗ',
    'orders.stampDone': 'ПРИНЯТО',
    'orders.need': 'Нужно: {count} × {item}',
    'orders.reward': '+{coins} монет · +{xp} XP',
    'orders.claim': 'Сдать заказ',
    'orders.claimed': 'Заказ выполнен!',
    'orders.double': 'Удвоить за рекламу',
    'orders.doubleIn': 'Удвоить: {sec} с',
    'orders.newOrder': 'Другой заказ',
    'orders.done': 'Готово',

    'tabs.orders': 'Заказы',
    'tabs.shop': 'Магазин',

    'item.tier': 'Уровень {tier}',
    'tile.maxStamp': 'СИНГУЛЯРНОСТЬ',
    'item.sell': 'Продать за {price}',
    'item.sellShort': 'Продать',
    'item.maxHint': 'Максимальный уровень — слияние невозможно',
    'item.tapHint': 'Перетащи к такому же предмету',

    'generator.label': 'Дата-центр',
    'generator.hint': 'Нажми, чтобы создать предмет',
    'generator.energyShort': '{energy}/{max}',

    'hints.spawn': 'Нажми на Дата-центр, чтобы создать Бит',
    'hints.merge': 'Перетащи одинаковые предметы друг на друга',
    'hints.order': 'Выполняй заказы и прокачивай ИИ-мозг',
    'hints.done': 'Цель — создать Сингулярность!',

    'modal.noEnergy.title': 'Энергия закончилась',
    'modal.noEnergy.text': 'Энергия восстанавливается сама по 1 ед. каждые 12 секунд. Получи ещё:',
    'modal.noEnergy.ad': 'Смотреть рекламу (+10)',
    'modal.noEnergy.buy': 'Купить 10 за {price}',
    'modal.noEnergy.wait': 'Подожду',
    'modal.noEnergy.next': 'Следующая энергия через {time}',

    'modal.full.title': 'Поле заполнено',
    'modal.full.text': 'Освободи место: продай ненужный предмет или сдай заказ.',
    'modal.full.ok': 'Понятно',

    'modal.levelup.kicker': 'ПРИКАЗ О ПОВЫШЕНИИ',
    'modal.levelup.title': 'ИИ-мозг прокачан!',
    'modal.levelup.level': 'Уровень {level}',
    'modal.levelup.bonus': 'Постоянный бонус к монетам: +{bonus}%',
    'modal.levelup.reward': 'Награда: {coins} монет и полная энергия',
    'modal.levelup.continue': 'Продолжить',
    'modal.levelup.max': 'Достигнут максимальный уровень!',

    'modal.help.kicker': 'ПАМЯТКА',
    'modal.help.title': 'Как играть',
    'modal.help.s1.title': 'Создавай',
    'modal.help.s1.text': 'Нажимай на Дата-центр в центре поля. Он тратит энергию и создаёт новые предметы.',
    'modal.help.s2.title': 'Сливай',
    'modal.help.s2.text': 'Перетаскивай одинаковые предметы друг на друга — они превращаются в один предмет следующего уровня.',
    'modal.help.s3.title': 'Выполняй заказы',
    'modal.help.s3.text': 'Сдавай нужные предметы и получай монеты и опыт ИИ-мозга. Награду можно удвоить за рекламу.',
    'modal.help.s4.title': 'Прокачивайся',
    'modal.help.s4.text': 'Улучшай Дата-центр за монеты и повышай уровень ИИ-мозга. Цель — создать Сингулярность!',
    'modal.help.tip': 'Ненужный предмет можно продать: нажми на него и выбери «Продать».',
    'modal.help.reset': 'Сбросить прогресс',
    'modal.help.resetConfirm': 'Сбросить весь прогресс? Это действие необратимо.',
    'modal.help.resetYes': 'Да, сбросить',

    'modal.leaderboard.kicker': 'ТАБЛИЦА РЕКОРДОВ',
    'modal.leaderboard.title': 'Рейтинг игроков',
    'modal.leaderboard.rank': '№',
    'modal.leaderboard.player': 'Игрок',
    'modal.leaderboard.score': 'Мозг',
    'modal.leaderboard.loading': 'Загружаем рейтинг…',
    'modal.leaderboard.unavailable': 'Рейтинг временно недоступен. Твой ИИ-мозг: ур. {level}',
    'modal.leaderboard.notAuth': 'Войдите, чтобы попасть в таблицу. Ваш ИИ-мозг: ур. {level}',
    'modal.leaderboard.empty': 'Пока нет результатов — стань первым!',
    'modal.leaderboard.you': 'Ты',
    'modal.leaderboard.hidden': 'Игрок',

    'toast.adUnavailable': 'Реклама недоступна. Попробуй позже',
    'toast.adNoReward': 'Реклама закрыта досрочно — награда не начислена',
    'toast.notEnoughCoins': 'Недостаточно монет',
    'toast.energyFull': 'Энергия уже заполнена',
    'toast.orderDone': 'Заказ выполнен! +{coins} монет, +{xp} XP',
    'toast.orderDoubled': 'Награда удвоена! +{coins} монет',
    'toast.orderNew': 'Новый заказ',
    'toast.generatorUp': 'Дата-центр улучшен до ур. {level}!',
    'toast.energyBought': 'Энергия +10',
    'toast.adEnergy': 'Энергия +10',
    'toast.adEnergyGot': 'Энергия +{n}',
    'toast.cloudLoaded': 'Загружено облачное сохранение',
    'toast.singularity': 'Сингулярность создана! Вершина эволюции!',
    'toast.saved': 'Прогресс сохранён',
    'toast.offlineEnergy': 'Пока тебя не было, энергия восстановилась: +{n}',
    'toast.copied': 'Скопировано',
    'toast.restart': 'Прогресс сброшен',
    'toast.maxTier': 'Это максимальный уровень',
    'toast.noAdsYet': 'Реклама ещё не готова, попробуй чуть позже',
    'toast.newTech': 'Новая технология: {name}!',
    'toast.milestone': 'Веха: {name} — +{coins} монет',
    'toast.milestones': 'Вехи открыты: {n} — +{coins} монет',
    'toast.achievement': 'Достижение: {name} — +{coins} монет',
    'toast.achievements': 'Достижений открыто: {n} — +{coins} монет',
    'toast.dailyClaimed': 'День {day}: +{coins} монет!',
    'toast.prestigeDone': 'Престиж +{gain}! Очков: {points}, бонус к монетам +{bonus}%',

    'modal.singularity.kicker': 'ОСОБАЯ ОТМЕТКА',
    'modal.singularity.title': 'Сингулярность создана!',
    'modal.singularity.text': 'Ты прошёл путь от первого бита до вершины эволюции искусственного интеллекта.',
    'modal.singularity.stat': 'Создано сингулярностей: {n}',
    'modal.singularity.continue': 'Продолжить',

    'ad.rewardReady': 'Награда получена!',
    'reset.confirm': 'Сбросить прогресс?',
  },

  en: {
    'app.title': 'NeuroEvolution',
    'app.tagline': 'An AI-evolution merge game',
    'app.loading': 'Loading…',
    'app.offline': 'Offline mode',

    'hud.coins': 'Coins',
    'hud.energy': 'Energy',
    'hud.brain': 'AI Brain',
    'hud.soundOn': 'Mute sound',
    'hud.soundOff': 'Unmute sound',
    'hud.help': 'How to play',
    'hud.rating': 'Leaderboard',
    'hud.brainTip': '{name}: Lv. {level} · {xp}/{need} XP. Open the evolution tree',
    'hud.brainTipMax': '{name}: Lv. {level} (max). Open the evolution tree',

    'collection.open': 'Evolution Tree',
    'collection.kicker': 'RESEARCH REGISTER',
    'collection.title': 'Evolution Tree',
    'collection.subtitle': '{n} of {total} technologies discovered',
    'collection.lockedName': '???',
    'collection.hint': 'Tap a discovered technology to learn about it',
    'collection.maxed': 'All technologies discovered — you have reached the Singularity!',

    'stats.open': 'Statistics',
    'stats.kicker': 'TEST PROTOCOL',
    'stats.title': 'Statistics',
    'stats.subtitle': 'Your evolution progress',
    'stats.merges': 'Merges',
    'stats.playtime': 'Play time',
    'stats.coinsEarned': 'Coins earned',
    'stats.orders': 'Orders completed',
    'stats.spawns': 'Items created',
    'stats.sells': 'Items sold',
    'stats.ads': 'Ads watched',
    'stats.singularities': 'Singularities created',
    'stats.maxTier': 'Top technology',
    'stats.milestones': 'Unlock milestones',
    'stats.milestoneReward': '+{coins}',
    'stats.milestoneLocked': 'Locked',
    'stats.msHint': 'Each milestone pays out once, the first time you unlock that tier.',

    'ach.open': 'Achievements',
    'ach.kicker': 'CERTIFICATE',
    'ach.doneStamp': 'CERTIFIED',
    'ach.title': 'Achievements',
    'ach.subtitle': '{n} of {total} unlocked',
    'ach.done': 'Unlocked',
    'ach.first_merge.title': 'First Step',
    'ach.first_merge.desc': 'Merge two identical items for the first time.',
    'ach.spawns_100.title': 'Idea Generator',
    'ach.spawns_100.desc': 'Create 100 items at the Data Center.',
    'ach.sells_50.title': 'Sharp Trader',
    'ach.sells_50.desc': 'Sell 50 items.',
    'ach.orders_10.title': 'Reliable Supplier',
    'ach.orders_10.desc': 'Deliver 10 orders.',
    'ach.brain_5.title': 'Brain Boost',
    'ach.brain_5.desc': 'Reach AI Brain level 5.',
    'ach.tier_5.title': 'Processor',
    'ach.tier_5.desc': 'Unlock the Processor technology.',
    'ach.ads_10.title': 'Generous Sponsor',
    'ach.ads_10.desc': 'Watch 10 rewarded ads.',
    'ach.time_30m.title': 'Dedicated Researcher',
    'ach.time_30m.desc': 'Spend 30 minutes in the game.',
    'ach.coins_10k.title': 'Golden Reserve',
    'ach.coins_10k.desc': 'Earn 10,000 coins.',
    'ach.gen_5.title': 'Full Power',
    'ach.gen_5.desc': 'Upgrade the Data Center to level 5.',
    'ach.merges_100.title': 'Mass Synthesis',
    'ach.merges_100.desc': 'Perform 100 merges.',
    'ach.tier_8.title': 'Language Model',
    'ach.tier_8.desc': 'Unlock the Language Model technology.',
    'ach.brain_15.title': 'Almost Sentient',
    'ach.brain_15.desc': 'Reach AI Brain level 15.',
    'ach.orders_100.title': 'Industrial Scale',
    'ach.orders_100.desc': 'Deliver 100 orders.',
    'ach.merges_1000.title': 'Architect of Evolution',
    'ach.merges_1000.desc': 'Perform 1000 merges.',
    'ach.tier_10.title': 'Autonomous Agent',
    'ach.tier_10.desc': 'Unlock the Autonomous Agent technology.',
    'ach.milestones_11.title': 'Milestone Collector',
    'ach.milestones_11.desc': 'Unlock all 11 technology milestones.',
    'ach.singularity.title': 'Singularity',
    'ach.singularity.desc': 'Create the Singularity.',

    'daily.open': 'Daily reward',
    'daily.kicker': 'TEAR-OFF COUPON',
    'daily.title': 'Daily reward',
    'daily.subtitleReady': 'Come back every day to claim your gift',
    'daily.subtitleDone': 'Today\'s reward has been claimed',
    'daily.dayShort': 'D{n}',
    'daily.day': 'Day {n}',
    'daily.streak': 'Day streak: {n}',
    'daily.claim': 'Claim {coins} coins',
    'daily.claimed': 'Claimed',
    'daily.ok': 'Great',
    'daily.nextIn': 'Next reward in {time}',
    'daily.hint': 'Don\'t skip days — day 7 has the biggest gift!',

    'prestige.open': 'Prestige',
    'prestige.kicker': 'RESTART ACT',
    'prestige.title': 'Prestige',
    'prestige.subtitle': 'Restart the simulation for a permanent coin bonus',
    'prestige.points': 'Points',
    'prestige.bonus': 'Coin bonus',
    'prestige.runs': 'Restarts',
    'prestige.stamp': 'APPROVED',
    'prestige.gainReady': 'Restart grants +{gain} prestige point(s) (AI Brain level {level}).',
    'prestige.gainLocked': 'Prestige unlocks at AI Brain level {min} (current level {level}).',
    'prestige.ruleBonus': 'Each prestige point permanently increases coin income by {percent}% (now +{bonus}%).',
    'prestige.ruleReset': 'Resets: coins, board, orders, Data Center and AI Brain level.',
    'prestige.ruleKeep': 'Kept: prestige points, evolution tree, stats, achievements and milestones.',
    'prestige.restart': 'Restart (+{gain})',
    'prestige.ok': 'Got it',
    'prestige.confirmTitle': 'Restart the simulation?',
    'prestige.confirmText': 'You will gain +{gain} prestige point(s) (total {total}) and a permanent +{bonus}% coin bonus. Your current run starts over.',
    'prestige.confirmYes': 'Yes, restart',

    'common.level': 'Lv.',
    'common.max': 'MAX',
    'common.close': 'Close',
    'common.ok': 'Great',
    'common.cancel': 'Cancel',
    'common.sec': 's',
    'common.loading': 'Loading…',
    'common.you': 'You',
    'common.coinsWord': 'coins',

    'brain.kicker': 'LAB JOURNAL',
    'brain.title': 'AI Brain',
    'brain.level': 'Level {level}',
    'brain.xp': '{xp} / {need} XP',
    'brain.maxLevel': 'Maximum level!',
    'brain.bonus': 'Coin bonus: +{bonus}%',
    'brain.nextReward': 'Level {level} reward: {coins} coins + full energy',
    'brain.maxBonus': 'Coin bonus: +{bonus}% (max)',

    'shop.title': 'Shop',
    'shop.energy.kicker': 'SUPPLY LOG',
    'shop.energy.title': 'Energy +10',
    'shop.energy.desc': 'Regenerates: 1 unit every 12 s',
    'shop.energy.buy': 'Buy for {price}',
    'shop.energy.buyShort': 'Buy',
    'shop.energy.ad': 'Watch ad',
    'orders.readyBadge': '{n} ready',
    'orders.doubleShort': 'Ad',
    'modal.leaderboard.authNote': 'Sign in to join the leaderboard',
    'modal.leaderboard.yourRank': 'Your rank: {rank}',
    'shop.energy.full': 'Energy is full',
    'shop.energy.fullIn': 'Fully restored in {time}',
    'shop.gen.kicker': 'INSTRUMENT PANEL',
    'shop.gen.title': 'Data Center',
    'shop.gen.level': 'Level {level}',
    'shop.gen.desc': 'Spawns items for 1 energy. Chances: {chances}',
    'shop.gen.chances': 'Lv.1 — {p1}% · Lv.2 — {p2}% · Lv.3 — {p3}%',
    'shop.gen.chancesNext': 'After upgrade: {chances}',
    'shop.gen.upgrade': 'Upgrade for {cost}',
    'shop.gen.max': 'Maximum level',
    'shop.gen.maxEnergy': '+5 max energy',

    'orders.title': 'Orders',
    'orders.kicker': 'WORK ORDER',
    'orders.stampDone': 'ACCEPTED',
    'orders.need': 'Need: {count} × {item}',
    'orders.reward': '+{coins} coins · +{xp} XP',
    'orders.claim': 'Deliver order',
    'orders.claimed': 'Order complete!',
    'orders.double': 'Double for an ad',
    'orders.doubleIn': 'Double: {sec} s',
    'orders.newOrder': 'New order',
    'orders.done': 'Done',

    'tabs.orders': 'Orders',
    'tabs.shop': 'Shop',

    'item.tier': 'Level {tier}',
    'tile.maxStamp': 'SINGULARITY',
    'item.sell': 'Sell for {price}',
    'item.sellShort': 'Sell',
    'item.maxHint': 'Max level — cannot be merged',
    'item.tapHint': 'Drag onto an identical item',

    'generator.label': 'Data Center',
    'generator.hint': 'Tap to spawn an item',
    'generator.energyShort': '{energy}/{max}',

    'hints.spawn': 'Tap the Data Center to spawn a Bit',
    'hints.merge': 'Drag identical items onto each other',
    'hints.order': 'Complete orders and upgrade your AI Brain',
    'hints.done': 'Goal: create the Singularity!',

    'modal.noEnergy.title': 'Out of energy',
    'modal.noEnergy.text': 'Energy restores by itself: 1 unit every 12 seconds. Get more now:',
    'modal.noEnergy.ad': 'Watch ad (+10)',
    'modal.noEnergy.buy': 'Buy 10 for {price}',
    'modal.noEnergy.wait': 'Wait',
    'modal.noEnergy.next': 'Next energy in {time}',

    'modal.full.title': 'Board is full',
    'modal.full.text': 'Free some space: sell an unneeded item or deliver an order.',
    'modal.full.ok': 'Got it',

    'modal.levelup.kicker': 'PROMOTION ORDER',
    'modal.levelup.title': 'AI Brain upgraded!',
    'modal.levelup.level': 'Level {level}',
    'modal.levelup.bonus': 'Permanent coin bonus: +{bonus}%',
    'modal.levelup.reward': 'Reward: {coins} coins and full energy',
    'modal.levelup.continue': 'Continue',
    'modal.levelup.max': 'Maximum level reached!',

    'modal.help.kicker': 'MANUAL',
    'modal.help.title': 'How to play',
    'modal.help.s1.title': 'Spawn',
    'modal.help.s1.text': 'Tap the Data Center in the middle of the board. It spends energy and spawns new items.',
    'modal.help.s2.title': 'Merge',
    'modal.help.s2.text': 'Drag identical items onto each other — they merge into one item of the next level.',
    'modal.help.s3.title': 'Deliver orders',
    'modal.help.s3.text': 'Deliver the requested items to earn coins and AI Brain XP. Watch an ad to double the reward.',
    'modal.help.s4.title': 'Upgrade',
    'modal.help.s4.text': 'Upgrade the Data Center with coins and level up the AI Brain. Goal: create the Singularity!',
    'modal.help.tip': 'You can sell an unneeded item: tap it and choose “Sell”.',
    'modal.help.reset': 'Reset progress',
    'modal.help.resetConfirm': 'Reset all progress? This cannot be undone.',
    'modal.help.resetYes': 'Yes, reset',

    'modal.leaderboard.kicker': 'LEADERBOARD',
    'modal.leaderboard.title': 'Player leaderboard',
    'modal.leaderboard.rank': '#',
    'modal.leaderboard.player': 'Player',
    'modal.leaderboard.score': 'Brain',
    'modal.leaderboard.loading': 'Loading leaderboard…',
    'modal.leaderboard.unavailable': 'Leaderboard is temporarily unavailable. Your AI Brain: Lv. {level}',
    'modal.leaderboard.notAuth': 'Sign in to join the leaderboard. Your AI Brain: Lv. {level}',
    'modal.leaderboard.empty': 'No scores yet — be the first!',
    'modal.leaderboard.you': 'You',
    'modal.leaderboard.hidden': 'Player',

    'toast.adUnavailable': 'Ad is unavailable. Try again later',
    'toast.adNoReward': 'Ad closed early — no reward granted',
    'toast.notEnoughCoins': 'Not enough coins',
    'toast.energyFull': 'Energy is already full',
    'toast.orderDone': 'Order complete! +{coins} coins, +{xp} XP',
    'toast.orderDoubled': 'Reward doubled! +{coins} coins',
    'toast.orderNew': 'New order',
    'toast.generatorUp': 'Data Center upgraded to Lv. {level}!',
    'toast.energyBought': 'Energy +10',
    'toast.adEnergy': 'Energy +10',
    'toast.adEnergyGot': 'Energy +{n}',
    'toast.cloudLoaded': 'Cloud save loaded',
    'toast.singularity': 'Singularity created! The pinnacle of evolution!',
    'toast.saved': 'Progress saved',
    'toast.offlineEnergy': 'Energy restored while you were away: +{n}',
    'toast.copied': 'Copied',
    'toast.restart': 'Progress reset',
    'toast.maxTier': 'This is the maximum level',
    'toast.noAdsYet': 'Ad is not ready yet, try a bit later',
    'toast.newTech': 'New technology: {name}!',
    'toast.milestone': 'Milestone: {name} — +{coins} coins',
    'toast.milestones': 'Milestones unlocked: {n} — +{coins} coins',
    'toast.achievement': 'Achievement: {name} — +{coins} coins',
    'toast.achievements': 'Achievements unlocked: {n} — +{coins} coins',
    'toast.dailyClaimed': 'Day {day}: +{coins} coins!',
    'toast.prestigeDone': 'Prestige +{gain}! Points: {points}, coin bonus +{bonus}%',

    'modal.singularity.kicker': 'SPECIAL NOTICE',
    'modal.singularity.title': 'Singularity created!',
    'modal.singularity.text': 'You have journeyed from the first bit to the pinnacle of artificial intelligence.',
    'modal.singularity.stat': 'Singularities created: {n}',
    'modal.singularity.continue': 'Continue',

    'ad.rewardReady': 'Reward received!',
    'reset.confirm': 'Reset progress?',
  },
};

let current = 'ru';

export function resolveLang(code) {
  const c = String(code || '').toLowerCase();
  if (c.startsWith('ru') || c.startsWith('be') || c.startsWith('kk') || c.startsWith('uk') || c.startsWith('uz')) return 'ru';
  return 'en';
}

export function setLang(code) {
  current = resolveLang(code);
  return current;
}

export function getLang() {
  return current;
}

export function t(key, params) {
  const table = DICT[current] || DICT.ru;
  let str = table[key];
  if (str === undefined) str = DICT.ru[key];
  if (str === undefined) return key;
  if (params) {
    str = str.replace(/\{(\w+)\}/g, (_, name) => (params[name] !== undefined ? String(params[name]) : `{${name}}`));
  }
  return str;
}

export function itemName(tier) {
  const it = ITEM_BY_TIER[tier];
  if (!it) return '';
  return current === 'ru' ? it.nameRu : it.nameEn;
}

export function itemDesc(tier) {
  const it = ITEM_BY_TIER[tier];
  if (!it) return '';
  return current === 'ru' ? it.descRu : it.descEn;
}

export function formatNumber(n) {
  const v = Math.floor(Number(n) || 0);
  if (v >= 1_000_000) return (v / 1_000_000).toFixed(v >= 10_000_000 ? 0 : 1).replace('.', current === 'ru' ? ',' : '.') + 'M';
  if (v >= 100_000) return Math.round(v / 1000) + 'K';
  return v.toLocaleString(current === 'ru' ? 'ru-RU' : 'en-US').replace(/\u00A0/g, ' ');
}

/** Длительность игры в человекочитаемом виде: «45 с», «12 мин 5 с», «1 ч 23 мин» / «45s», «12m 5s», «1h 23m». */
export function formatPlayTime(sec) {
  const total = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (current === 'ru') {
    if (h > 0) return m > 0 ? `${h} ч ${m} мин` : `${h} ч`;
    if (m > 0) return s > 0 ? `${m} мин ${s} с` : `${m} мин`;
    return `${s} с`;
  }
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  if (m > 0) return s > 0 ? `${m}m ${s}s` : `${m}m`;
  return `${s}s`;
}

export function formatTime(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
