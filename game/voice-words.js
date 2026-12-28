// What a child can say, in every language of the game. Nothing here listens or draws.
// The recogniser knows only these words (art/voice.py keeps them and drops the rest), so run it again after a change.
// items: a picture of the game and its names; the first one is shown when the child reads, any of them counts when the child speaks.
// letters: how a letter is called; the first name goes to the recogniser, the others count too, because they sound almost the same.
const SAY = {
  en: {
    items: {
      'pet.bunny': 'bunny rabbit hare', 'pet.penguin': 'penguin', 'pet.chick': 'chick chicken', 'pet.bear': 'bear teddy', 'pet.pig': 'pig piggy piglet', 'pet.hedgehog': 'hedgehog', 'pet.owl': 'owl', 'pet.squirrel': 'squirrel', 'pet.turtle': 'turtle tortoise', 'pet.frog': 'frog toad', 'pet.camel': 'camel', 'pet.parrot': 'parrot', 'pet.crab': 'crab', 'pet.elephant': 'elephant', 'pet.monkey': 'monkey',
      'item.apple': 'apple', 'item.cake': 'cake cupcake', 'find.star': 'star', 'find.fish': 'fish', 'find.bell': 'bell', 'find.duck': 'duck duckling', 'find.key': 'key', 'mushroom': 'mushroom', 'boat': 'boat ship', 'rocket': 'rocket', 'decor.train': 'train', 'house': 'house home', 'palm': 'palm tree', 'cactus': 'cactus', 'flower': 'flower daisy', 'wear.crown': 'crown', 'balloon': 'balloon', 'gourd': 'pumpkin'
    },
    letters: 'a:hey,eight,k b:be,bee,p,d,v,e c:see,sea,z,t d:the,b,t,e,g e:he,b,p f:s,if,x g:d,t,z h:age,eight i:eye j:g,k k:okay,a l:el,well,hell,f m:am,n n:and,in,m,an o:oh p:pea,b,t,e q:cue,u r:are,our s:f,yes,x t:tea,p,d,e u:you,q v:b,e,z w:double x:s,ex y:why z:c,v,g',
    n(v) {
      const one = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), ten = '_ _ twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
      return v === 100 ? ['one hundred', 'hundred'] : v < 20 ? v ? [one[v]] : ['zero', 'nothing'] : [ten[Math.floor(v / 10)] + (v % 10 ? ' ' + one[v % 10] : '')];
    }
  },
  es: {
    items: {
      'pet.bunny': 'conejo conejito liebre', 'pet.penguin': 'pingüino', 'pet.chick': 'pollo pollito', 'pet.bear': 'oso osito', 'pet.pig': 'cerdo cerdito chancho', 'pet.hedgehog': 'erizo', 'pet.owl': 'búho lechuza', 'pet.squirrel': 'ardilla', 'pet.turtle': 'tortuga', 'pet.frog': 'rana sapo', 'pet.camel': 'camello', 'pet.parrot': 'loro papagayo', 'pet.crab': 'cangrejo', 'pet.elephant': 'elefante elefantito', 'pet.monkey': 'mono monito',
      'item.apple': 'manzana', 'item.cake': 'pastel torta', 'find.star': 'estrella', 'find.fish': 'pez pescado', 'find.bell': 'campana', 'find.duck': 'pato patito', 'find.key': 'llave', 'mushroom': 'hongo seta', 'boat': 'barco bote', 'rocket': 'cohete', 'decor.train': 'tren', 'house': 'casa', 'palm': 'palmera palma', 'cactus': 'cactus cacto', 'flower': 'flor', 'wear.crown': 'corona', 'balloon': 'globo', 'gourd': 'calabaza'
    },
    letters: 'a:ah b:be,ve,pe,de c:ce,se,che d:de,be,te e:he f:efe,ese g:ge,che h:hache i:y,ahí j:jota l:ele,el m:eme,ene n:ene,eme o:oh p:pe,te,be q:cu r:erre,ere s:ese,efe t:te,pe,de u:uh v:uve,ve,be z:zeta',
    n(v) {
      const one = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' '), ten = '_ _ _ treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' ');
      return v === 100 ? ['cien'] : v < 30 ? [one[v]] : [ten[Math.floor(v / 10)] + (v % 10 ? ' y ' + one[v % 10] : '')];
    }
  },
  fr: {
    items: {
      'pet.bunny': 'lapin lièvre', 'pet.penguin': 'pingouin manchot', 'pet.chick': 'poussin poulet', 'pet.bear': 'ours ourson', 'pet.pig': 'cochon cochonnet porc', 'pet.hedgehog': 'hérisson', 'pet.owl': 'hibou chouette', 'pet.squirrel': 'écureuil', 'pet.turtle': 'tortue', 'pet.frog': 'grenouille crapaud', 'pet.camel': 'chameau dromadaire', 'pet.parrot': 'perroquet', 'pet.crab': 'crabe', 'pet.elephant': 'éléphant éléphanteau', 'pet.monkey': 'singe',
      'item.apple': 'pomme', 'item.cake': 'gâteau', 'find.star': 'étoile', 'find.fish': 'poisson', 'find.bell': 'cloche clochette', 'find.duck': 'canard', 'find.key': 'clé clef', 'mushroom': 'champignon', 'boat': 'bateau', 'rocket': 'fusée', 'decor.train': 'train', 'house': 'maison', 'palm': 'palmier', 'cactus': 'cactus', 'flower': 'fleur marguerite', 'wear.crown': 'couronne', 'balloon': 'ballon montgolfière', 'gourd': 'citrouille potiron'
    },
    letters: 'a:ah,à b:bé,p,d c:ces,ses,s d:des,dé,t,b e:eux,euh f:elle,s g:j,jet h:hache i:y j:g,ji l:elle,el m:aime,n n:haine,m o:au,oh p:pé,b,t q:cul r:air,erre s:f,est t:thé,té,d,p u:eu,eut v:vé,b z:c',
    n(v) {
      const one = 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize'.split(' '); one.push('dix sept', 'dix huit', 'dix neuf'); const ten = '_ _ vingt trente quarante cinquante soixante'.split(' '), t = Math.floor(v / 10), u = v % 10;
      if (v === 100) return ['cent']; if (v < 20) return [one[v]]; if (v < 70) return [ten[t] + (u ? (u === 1 ? ' et ' : ' ') + one[u] : '')];
      return v < 80 ? [(v === 71 ? 'soixante et ' : 'soixante ') + one[v - 60]] : v === 80 ? ['quatre vingts', 'quatre vingt'] : ['quatre vingt ' + one[v - 80]];
    }
  },
  pt: {
    items: {
      'pet.bunny': 'coelho coelhinho lebre', 'pet.penguin': 'pinguim', 'pet.chick': 'pinto pintinho', 'pet.bear': 'urso ursinho', 'pet.pig': 'porco porquinho', 'pet.hedgehog': 'ouriço', 'pet.owl': 'coruja', 'pet.squirrel': 'esquilo', 'pet.turtle': 'tartaruga jabuti', 'pet.frog': 'sapo rã perereca', 'pet.camel': 'camelo', 'pet.parrot': 'papagaio arara', 'pet.crab': 'caranguejo siri', 'pet.elephant': 'elefante elefantinho', 'pet.monkey': 'macaco macaquinho',
      'item.apple': 'maçã', 'item.cake': 'bolo bolinho', 'find.star': 'estrela estrelinha', 'find.fish': 'peixe peixinho', 'find.bell': 'sino', 'find.duck': 'pato patinho', 'find.key': 'chave', 'mushroom': 'cogumelo', 'boat': 'barco navio', 'rocket': 'foguete', 'decor.train': 'trem trenzinho', 'house': 'casa', 'palm': 'palmeira coqueiro', 'cactus': 'cacto', 'flower': 'flor margarida', 'wear.crown': 'coroa', 'balloon': 'balão', 'gourd': 'abóbora'
    },
    letters: 'a:ah,há b:bê,p,d c:cê,sê,s d:dê,b,t e:é,ê f:s g:gê,já h:agá i:ir j:jota l:ele m:eme n:m o:oh,ó p:pê,b,t q:quê r:erre s:esse,f t:tê,p,d u:um v:vê,b x:xis z:zê',
    n(v) {
      const one = 'zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split(' '), ten = '_ _ vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'.split(' ');
      return v === 100 ? ['cem'] : v === 6 ? ['seis', 'meia'] : v === 14 ? ['quatorze', 'catorze'] : v < 20 ? [one[v]] : [ten[Math.floor(v / 10)] + (v % 10 ? ' e ' + one[v % 10] : '')];
    }
  },
  ru: {
    items: {
      'pet.bunny': 'заяц зайчик зайка кролик', 'pet.penguin': 'пингвин', 'pet.chick': 'цыплёнок цыпленок птенец', 'pet.bear': 'медведь мишка медвежонок', 'pet.pig': 'свинья поросёнок поросенок свинка', 'pet.hedgehog': 'ёжик ежик ёж еж', 'pet.owl': 'сова филин совёнок', 'pet.squirrel': 'белка белочка', 'pet.turtle': 'черепаха черепашка', 'pet.frog': 'лягушка жаба лягушонок', 'pet.camel': 'верблюд верблюжонок', 'pet.parrot': 'попугай', 'pet.crab': 'краб', 'pet.elephant': 'слон слонёнок слоненок', 'pet.monkey': 'обезьяна обезьянка',
      'item.apple': 'яблоко', 'item.cake': 'торт пирожное кекс', 'find.star': 'звезда звёздочка', 'find.fish': 'рыба рыбка', 'find.bell': 'колокольчик колокол', 'find.duck': 'утка уточка утёнок', 'find.key': 'ключ ключик', 'mushroom': 'гриб грибок мухомор', 'boat': 'лодка корабль кораблик', 'rocket': 'ракета', 'decor.train': 'поезд паровоз', 'house': 'дом домик', 'palm': 'пальма', 'cactus': 'кактус', 'flower': 'цветок ромашка цветочек', 'wear.crown': 'корона', 'balloon': 'шар шарик', 'gourd': 'тыква'
    },
    letters: 'а:ах б:бэ,п,бы в:вэ,вы г:гэ,к,где д:дэ,т,да е:э ё:йо ж:жэ,ша,же з:зэ,зе,с и:ы к:ка,кэ,ха л:эль,эл,ль м:эм,н,мы н:эн,м,ну о:ох п:пэ,б,т,по р:эр с:эс,со т:тэ,д,п,ты у:ух ф:эф х:ха,ка ц:цэ ч:че ш:ша,ща э:е ю:юг я:яд',
    n(v) {
      const one = 'ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать'.split(' '), ten = '_ _ двадцать тридцать сорок пятьдесят шестьдесят семьдесят восемьдесят девяносто'.split(' ');
      return v === 100 ? ['сто'] : v === 1 ? ['один', 'раз'] : v < 20 ? [one[v]] : [ten[Math.floor(v / 10)] + (v % 10 ? ' ' + one[v % 10] : '')];
    }
  }
};
for (const l of Object.values(SAY)) {
  for (const k in l.items) l.items[k] = l.items[k].split(' ');
  // Each letter becomes [the letter itself and its names]: [0] its own name for the recogniser.
  l.letters = Object.fromEntries(l.letters.split(' ').map(p => { const [c, names] = p.split(':'); return [c, [c, ...names.split(',')]]; }));
}
// The whole alphabet, to know which letters stand side by side. Letters without an entry above are never asked.
const ABC = { en: 'abcdefghijklmnopqrstuvwxyz', es: 'abcdefghijklmnñopqrstuvwxyz', fr: 'abcdefghijklmnopqrstuvwxyz', pt: 'abcdefghijklmnopqrstuvwxyz', ru: 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя' };
// Every word the recogniser has to know for a language.
const sayWords = lang => { const l = SAY[lang], all = [...Object.values(l.items).flat(), ...Object.values(l.letters).flat(), ...Array.from({ length: 101 }, (_, v) => l.n(v)).flat().flatMap(s => s.split(' '))]; return [...new Set(all)]; };
if (typeof module !== 'undefined') module.exports = { SAY, sayWords };
