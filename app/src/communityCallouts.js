// Canonical English Riot IDs are the shared geometry keys. Voice comms labels
// are independent, not the Russian localization of the game's minimap.
// References: bo3.gg/valorant/articles/valorant-callouts-complete-guide,
// esports.ru/valorant/wiki/vse-pozicii-na-karte-{map}-v-valorant/,
// dotesports.com/valorant/news/all-callouts-in-valorant,
// x.com/_Od26/status/1809350063598305564 (Abyss diagram).
// Additional markers are maintained as approximate centers of actual callout areas.
const commonRU = {
  Lobby:'Лобби',Main:'Мейн',Link:'Коннектор',Site:'Плент',Tower:'Хевен',Back:'Бэксайт',
  Bridge:'Мост',Secret:'Секрет',Security:'Охрана',Vent:'Венты',Vents:'Венты',
  Bend:'Изгиб',Bottom:'Нижний мид',Top:'Верхний мид',Catwalk:'Кэтволк',Library:'Библиотека',
  Danger:'Денжер',Nest:'Гнездо',Long:'Лонг',Short:'Шорт',Exit:'Выход ТП',Teleporter:'ТП',
  Bath:'Баня',Cubby:'Нычка',Lamps:'Лампы',Hall:'Холл',Cave:'Пещера',Fountain:'Фонтан',
  Window:'Окно',Elbow:'Локоть',Garden:'Сад',Garage:'Гараж',Sewer:'Кишка',Doors:'Двери',
  Courtyard:'Двор',Drop:'Дроп',Hut:'Домик',Tree:'Дерево',Door:'Дверь',Rubble:'Камни',
  Root:'Корни',Stairs:'Лестница',Pillars:'Колонны',Upper:'Верх',Waterfall:'Водопад',
  Mound:'Горка',Gravel:'Гравий',Boba:'Боба',Market:'Маркет',Tiles:'Плитка',Alley:'Аллея',
  Crane:'Кран',Pocket:'Карман',Yard:'Двор',Arch:'Арка',Art:'Арт',Gym:'Зал',Trophy:'Трофеи',
  Rafters:'Хевен',Wine:'Вино',Pizza:'Пицца','Boat House':'Лодочная',Ramp:'Рампа',Ramps:'Рампы',
  Shop:'Магазин',Pyramids:'Пирамиды','Wood Doors':'Деревянные двери',Pillar:'Колонна',
  Cannon:'Пушка',Tunnel:'Туннель',Wall:'Стена',Arches:'Арки',Bench:'Лавка',Arcade:'Аркада',
  Generator:'Генератор',Canteen:'Столовая',Rope:'Канат',Dish:'Тарелка',Gate:'Ворота',
  Belt:'Лента',Pipes:'Трубы',Screen:'Экран',Screens:'Экраны',Yellow:'Жёлтый',Green:'Зелёный',
  Kitchen:'Кухня',Orange:'Оранжевый',Snowman:'Снеговик','Snow Pile':'Сугроб',Tube:'Труба',
  Fence:'Забор',Blue:'Синий',Boiler:'Бойлер',Pallet:'Паллет',Club:'Клуб',Plaza:'Площадь',
  Connector:'Коннектор',Shops:'Магазы',Flowers:'Цветы',Dugout:'Яма',Restaurant:'Ресторан',Mail:'Почта',
  Records:'Архив',Water:'Вода'
}
const specific = {
  Abyss: {
    'A Link':['A Link (Lights)','А линк'], 'A Tower':['A Heaven','А хевен'],
    'B Tower':['B Heaven','Б хевен'], 'Mid Top':['Top Mid (U-Hall)','Верх мида'],
    'Mid Bottom':['Bottom Mid (Carpet)','Ковёр'], 'B Nest':['B Nest (Window)','Б окно'],
    'A Main':['A Main','А мейн'], 'A Bridge':['A Bridge','Мост А']
  },
  Bind:{
    'A Lamps':['Lamps (U-Hall)','Лампы'], 'A Bath':['Showers (Bath)','Баня'],
    'B Window':['Hookah','Хука'], 'A Tower':['A Heaven','А хевен'],
    'B Garden':['B Garden','Гарден'], 'B Hall':['B Hall','Б холл'],
    'B Elbow':['B Elbow','90 / локоть'], 'A Short':['A Short','А шорт']
  },
  Haven:{
    'A Sewer':['A Short (Sewer)','Кишка / подвал'], 'A Long':['A Long','А длина'],
    'A Tower':['A Heaven','А хевен'], 'B Back':['B Backsite','Б бэксайт'],
    'C Garage':['Garage','Гараж'], 'C Window':['Garage Window','Окно гаража'],
    'Mid Window':['Mid Window','Окно мид'], 'C Long':['C Long','С длина']
  },
  Lotus:{'A Link':['A Link','Хоббит'], 'A Main':['A Main','А выход'], 'A Rubble':['A Rubble','Камни'],
    'A Top':['A Heaven','А хевен'],'B Upper':['B Upper','Б верх'],'B Site':['B Default','Б дефолт']},
  Sunset:{'B Boba':['B Boba','Боба'],'B Market':['Market','Маркет'],'A Elbow':['A Elbow','Локоть А']},
  Corrode:{'A Crane':['Crane','Кран'],'A Pocket':['A Pocket','Карман А'],'B Tower':['B Heaven','Б хевен']},
  Summit:{'A Art':['A Art','Арт'],'B Trophy':['Trophy','Трофейная'],'B Gym':['Gym','Спортзал']},
  Ascent:{'A Rafters':['A Heaven','А хевен'],'A Tree':['Tree (A Short)','Дерево / шорт'],
    'A Wine':['Wine','Вино'],'B Boat House':['Boathouse','Лодочная'],'Mid Market':['Market','Маркет'],
    'Mid Catwalk':['Catwalk','Кэтволк / шорт'],'Mid Pizza':['Pizza','Пицца']},
  Breeze:{'A Pyramids':['Pyramids','Пирамиды'],'Mid Wood Doors':['Double Doors','Двойные двери'],'B Back':['B Backsite','Б бэксайт']},
  Fracture:{'A Rope':['Ropes','Канаты'],'A Dish':['Dish','Тарелка'],'B Arcade':['Arcade','Аркада'],'B Tower':['B Tower','Б хевен']},
  Icebox:{'A Rafters':['A Rafters','А хевен'],'B Yellow':['Yellow','Жёлтый'],'B Tube':['Tube','Труба'],'B Kitchen':['Kitchen','Кухня'],'B Snowman':['Snowman','Снеговик']},
  Pearl:{'A Dugout':['Dugout','Яма'],'A Art':['Art','Арт'],'B Tower':['B Tower','Б хевен'],'Mid Doors':['Double Doors','Двойные двери']},
  Split:{'A Tower':['A Heaven','А хевен'],'B Tower':['B Heaven','Б хевен'],'B Garage':['B Main (Garage)','Гараж'],'Mid Vent':['Vents (Ropes)','Венты / канаты'],'A Sewer':['Sewer','Кишка']}
}
const extra = {
  // Areas checked against the community Abyss overview and current API geometry.
  Abyss:[
    ['A','Backsite','Бэксайт',.391,.139],['A','Default','Дефолт',.479,.135],
    ['A','Top Site','Верх плента',.434,.111],['A','Hell','Под хевеном',.497,.186],
    ['A','Plat','Платформа',.690,.085],['A','Ledge','Край плента',.360,.039],
    ['A','E-Box','Ящик',.551,.053],
    ['B','Backsite','Бэксайт',.426,.966],['B','Tetris (Default)','Тетрис / дефолт',.426,.902],
    ['B','Top Site','Верх плента',.410,.937],['B','Rafters','Рафтеры',.325,.861],
    ['B','Basement','Подвал',.357,.806],['B','Ramp','Рампа',.554,.866],
    ['B','Pillar','Столб',.631,.944],['Mid','Gap','Просвет',.419,.456],
    ['Mid','Stairs','Лестница',.669,.408],['B','Bookshelf','Стеллаж',.450,.796]
  ],
  // Positions located in the published labeled Ascent overview.
  Ascent:[
    ['A','Generator','Генератор',.319,.190],['A','Dice (Tetris)','Кубы / тетрис',.313,.126],
    ['A','Hell','Под хевеном',.251,.158],['B','Backsite','Бэксайт',.234,.861],
    ['B','Lane','Линия',.336,.806],['B','Tetris','Тетрис',.284,.795]
  ],
  // Haven: illustrated A and C callouts from earlygame.com/valorant/map-guide-haven
  // and esportsdriven.com/valorant/guides/122/valorant-haven-map-callouts-guide-with-images.
  Haven:[
    ['A','Default','Дефолт',.414,.164],['A','Backsite','Бэксайт',.340,.161],
    ['A','Hell','Под хевеном',.306,.153],['C','Default','Дефолт',.411,.833],
    ['C','Backsite','Бэксайт',.337,.863],['C','Platform','Платформа',.394,.910],
    ['C','Logs','Брёвна',.290,.766]
  ],
  // Bind: the truck and the cover next to lamps are shown on the labeled overview.
  Bind:[
    ['A','Truck','Тачка',.680,.341],['A','Tetris','Тетрис',.650,.399],
    ['B','Cubby','Б куб',.348,.279]
  ]
}
function prefix(type){return ({A:'А',B:'Б',C:'С',Mid:'Мид',AttackerSide:'Т',DefenderSide:'КТ'})[type]||''}
export function localizeCallouts(name,positions,language){
  const ru=language==='ru-RU', exact=specific[name]||{}
  const result=positions.map(p=>{
    const alias=exact[p.text]
    let text=p.text
    if(p.region==='Spawn')text= p.type==='DefenderSide'?(ru?'КТ спавн':'CT Spawn'):(ru?'Т спавн':'T Spawn')
    else if(alias)text=alias[ru?1:0]
    else if(ru){
      const label=commonRU[p.region]||p.region
      text=p.type==='Mid'&&/мид/i.test(label)?label:label+' '+prefix(p.type)
    }
    return {...p,text,official:p.text}
  })
  for(const [type,en,rus,x,y] of (positions.length>=10?extra[name]:[])||[]){
    result.push({id:'extra-'+type+'-'+en,type,group:type,region:en,
      text:ru?rus:type+' '+en,x,y,community:true})
  }
  return result
}
