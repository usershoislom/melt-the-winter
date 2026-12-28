// Short words of the home island in the five languages of the game.
const TEXT = {
  en: {
    title: "Pip's home island", close: 'Close', skip: 'Skip', skipNote: 'for testing', menu: 'To try things out', furnish: 'Things', hut: 'Hut', house: 'House', build: 'Build', minute: '1 minute', hours: '8 hours',
    carrot: 'Carrot', gourd: 'Pumpkin', log: 'Logs', coin: 'Coins', fast: '2 minutes', slow: 'till tomorrow', plant: 'What shall we plant?', bring: 'Bring', boat: 'Out to sea', sail: 'Set sail', night: 'Time to rest',
    done: 'Clean!', felled: 'The plot is clear', opened: 'New home!', ready: 'Ready!', upgrade: 'A bigger house', turn: 'Turn', away: 'Put away', put: 'Put', gift: 'Gift', needHouse: 'Big house',
    f: { bed: 'Bed', table: 'Table', chair: 'Chair', rug: 'Rug', lamp: 'Lamp', shelf: 'Shelf', plant: 'Plant', toys: 'Toys', sofa: 'Sofa', stove: 'Fireplace' },
    test: 'To try things out', plusHours: '8 hours later', plusDay: 'Next day', plusCoins: '50 coins', plusLogs: '20 logs', sound: 'Sound', restart: 'Start this island over', sure: 'Tap again to start over',
    about: 'This page is only for trying the island. Coins are shared with the whole game.',
    ask: { bundle: n => `${n} logs. How many bundles of ten, and how many left over?`, pay: n => `The price is ${n} logs. How many bundles is that?`, plant: (r, c) => `${r} rows of ${c}. How many seeds?`, order: (n, g) => `${n} wanted, ${g} already here. How many more?` }
  },
  es: {
    title: 'La isla de Pip', close: 'Cerrar', skip: 'Saltar', skipNote: 'para probar', menu: 'Para probar', furnish: 'Cosas', hut: 'Cabaña', house: 'Casa', build: 'Construir', minute: '1 minuto', hours: '8 horas',
    carrot: 'Zanahoria', gourd: 'Calabaza', log: 'Troncos', coin: 'Monedas', fast: '2 minutos', slow: 'hasta mañana', plant: '¿Qué plantamos?', bring: 'Trae', boat: 'Al mar', sail: 'Zarpar', night: 'Hora de descansar',
    done: '¡Limpio!', felled: 'El terreno está listo', opened: '¡Casa nueva!', ready: '¡Lista!', upgrade: 'Una casa más grande', turn: 'Girar', away: 'Guardar', put: 'Poner', gift: 'Regalo', needHouse: 'Casa grande',
    f: { bed: 'Cama', table: 'Mesa', chair: 'Silla', rug: 'Alfombra', lamp: 'Lámpara', shelf: 'Estante', plant: 'Planta', toys: 'Juguetes', sofa: 'Sofá', stove: 'Chimenea' },
    test: 'Para probar', plusHours: '8 horas después', plusDay: 'Día siguiente', plusCoins: '50 monedas', plusLogs: '20 troncos', sound: 'Sonido', restart: 'Empezar esta isla de nuevo', sure: 'Toca otra vez para empezar de nuevo',
    about: 'Esta página es solo para probar la isla. Las monedas son las mismas en todo el juego.',
    ask: { bundle: n => `${n} troncos. ¿Cuántos atados de diez y cuántos sueltos?`, pay: n => `Cuesta ${n} troncos. ¿Cuántos atados son?`, plant: (r, c) => `${r} filas de ${c}. ¿Cuántas semillas?`, order: (n, g) => `Hacen falta ${n} y ya hay ${g}. ¿Cuántos más?` }
  },
  fr: {
    title: "L'île de Pip", close: 'Fermer', skip: 'Passer', skipNote: 'pour essayer', menu: 'Pour essayer', furnish: 'Objets', hut: 'Cabane', house: 'Maison', build: 'Construire', minute: '1 minute', hours: '8 heures',
    carrot: 'Carotte', gourd: 'Citrouille', log: 'Bûches', coin: 'Pièces', fast: '2 minutes', slow: "jusqu'à demain", plant: 'Que veux-tu planter ?', bring: 'Apporte', boat: 'En mer', sail: 'Partir', night: "C'est l'heure du repos",
    done: 'Tout propre !', felled: 'Le terrain est prêt', opened: 'Nouvelle maison !', ready: 'Prête !', upgrade: 'Une maison plus grande', turn: 'Tourner', away: 'Ranger', put: 'Poser', gift: 'Cadeau', needHouse: 'Grande maison',
    f: { bed: 'Lit', table: 'Table', chair: 'Chaise', rug: 'Tapis', lamp: 'Lampe', shelf: 'Étagère', plant: 'Plante', toys: 'Jouets', sofa: 'Canapé', stove: 'Cheminée' },
    test: 'Pour essayer', plusHours: '8 heures plus tard', plusDay: 'Le lendemain', plusCoins: '50 pièces', plusLogs: '20 bûches', sound: 'Son', restart: 'Recommencer cette île', sure: 'Touche encore pour recommencer',
    about: "Cette page sert seulement à essayer l'île. Les pièces sont les mêmes dans tout le jeu.",
    ask: { bundle: n => `${n} bûches. Combien de fagots de dix, et combien en reste-t-il ?`, pay: n => `Le prix est de ${n} bûches. Cela fait combien de fagots ?`, plant: (r, c) => `${r} rangées de ${c}. Combien de graines ?`, order: (n, g) => `Il en faut ${n}, il y en a déjà ${g}. Combien en manque-t-il ?` }
  },
  pt: {
    title: 'A ilha do Pip', close: 'Fechar', skip: 'Pular', skipNote: 'para testar', menu: 'Para testar', furnish: 'Coisas', hut: 'Cabana', house: 'Casa', build: 'Construir', minute: '1 minuto', hours: '8 horas',
    carrot: 'Cenoura', gourd: 'Abóbora', log: 'Troncos', coin: 'Moedas', fast: '2 minutos', slow: 'até amanhã', plant: 'O que vamos plantar?', bring: 'Traga', boat: 'Para o mar', sail: 'Zarpar', night: 'Hora de descansar',
    done: 'Limpinho!', felled: 'O terreno está livre', opened: 'Casa nova!', ready: 'Pronta!', upgrade: 'Uma casa maior', turn: 'Girar', away: 'Guardar', put: 'Colocar', gift: 'Presente', needHouse: 'Casa grande',
    f: { bed: 'Cama', table: 'Mesa', chair: 'Cadeira', rug: 'Tapete', lamp: 'Abajur', shelf: 'Estante', plant: 'Planta', toys: 'Brinquedos', sofa: 'Sofá', stove: 'Lareira' },
    test: 'Para testar', plusHours: '8 horas depois', plusDay: 'Dia seguinte', plusCoins: '50 moedas', plusLogs: '20 troncos', sound: 'Som', restart: 'Recomeçar esta ilha', sure: 'Toque de novo para recomeçar',
    about: 'Esta página serve só para testar a ilha. As moedas são as mesmas em todo o jogo.',
    ask: { bundle: n => `${n} troncos. Quantos feixes de dez e quantos sobram?`, pay: n => `Custa ${n} troncos. Quantos feixes são?`, plant: (r, c) => `${r} fileiras de ${c}. Quantas sementes?`, order: (n, g) => `Precisa de ${n}, já tem ${g}. Quantos faltam?` }
  },
  ru: {
    title: 'Домашний остров Пипа', close: 'Закрыть', skip: 'Пропустить', skipNote: 'для проверки', menu: 'Для проверки', furnish: 'Вещи', hut: 'Домик', house: 'Дом', build: 'Построить', minute: '1 минута', hours: '8 часов',
    carrot: 'Морковь', gourd: 'Тыква', log: 'Брёвна', coin: 'Монеты', fast: '2 минуты', slow: 'до завтра', plant: 'Что посадим?', bring: 'Принеси', boat: 'В море', sail: 'Плыть', night: 'Пора отдыхать',
    done: 'Чисто!', felled: 'Участок готов', opened: 'Новый дом!', ready: 'Готово!', upgrade: 'Дом побольше', turn: 'Повернуть', away: 'Убрать', put: 'Поставить', gift: 'Подарок', needHouse: 'Нужен дом',
    f: { bed: 'Кровать', table: 'Стол', chair: 'Стул', rug: 'Коврик', lamp: 'Лампа', shelf: 'Полка', plant: 'Цветок', toys: 'Игрушки', sofa: 'Диван', stove: 'Камин' },
    test: 'Для проверки', plusHours: 'Прошло 8 часов', plusDay: 'Следующий день', plusCoins: '50 монет', plusLogs: '20 брёвен', sound: 'Звук', restart: 'Начать этот остров заново', sure: 'Нажмите ещё раз, чтобы начать заново',
    about: 'Эта страница только для проверки острова. Монеты общие со всей игрой.',
    ask: { bundle: n => `Брёвен ${n}. Сколько связок по десять и сколько останется?`, pay: n => `Цена: ${n} брёвен. Сколько это связок?`, plant: (r, c) => `Рядов ${r}, в каждом по ${c}. Сколько семян?`, order: (n, g) => `Нужно ${n}, уже есть ${g}. Сколько ещё принести?` }
  }
};
