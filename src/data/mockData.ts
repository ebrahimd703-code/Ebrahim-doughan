import { Restaurant, Driver } from '../types';

// Central coordinate: Beirut, Lebanon (Lat: 33.8938, Lng: 35.5018)
export const MAP_CENTER = { lat: 33.8938, lng: 35.5018 };

export const mockDrivers: Driver[] = [
  {
    id: 'dr_1',
    name: 'شادي كرم (دراج دروب)',
    phone: '+961 70 123 456',
    rating: 4.9,
    vehicleType: 'دراجة نارية (ياماها)',
    vehiclePlate: 'ط - ٢٨٩١',
    avatar: '🛵',
    lat: 33.8905,
    lng: 35.4950
  },
  {
    id: 'dr_2',
    name: 'طوني صعب',
    phone: '+961 03 987 654',
    rating: 4.8,
    vehicleType: 'سيارة (هيونداي i10)',
    vehiclePlate: 'ب - ٤٥٣٢١',
    avatar: '🚘',
    lat: 33.8990,
    lng: 35.5120
  },
  {
    id: 'dr_3',
    name: 'رائد الكردي',
    phone: '+961 76 456 789',
    rating: 4.7,
    vehicleType: 'سيارة (كيا ريو)',
    vehiclePlate: 'م - ١٠٨٩٢',
    avatar: '🚗',
    lat: 33.8860,
    lng: 35.4850
  }
];

export const mockRestaurants: Restaurant[] = [
  {
    id: 'rest_1',
    name: 'Barbar | مطعم بربار الشهير',
    nameAr: 'مطعم بربار بيروت الأصيل',
    description: 'Legends of Lebanese street food. Serving the absolute best shawarma, falafel, manousheh, and freshly squeezed juices in Lebanon.',
    descriptionAr: 'عنوان المذاق البيروتي الأصيل. نقدم أشهر شاورما على الفحم، فلافل مقرمشة، مناقيش حطب طازجة وعصائر دروب المنعشة.',
    rating: 4.9,
    deliveryTime: 25,
    deliveryFee: 3.5, // USD-based or thousands LBP, let's represent in a standard USD or styled currency unit
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=400',
    lat: 33.8955, // Hamra/Beirut
    lng: 35.4820,
    cuisines: ['شاورما', 'مناقيش', 'مشاوي', 'لبناني'],
    items: [
      {
        id: 'food_1_1',
        name: 'سندويش شاورما لحمة بربار',
        description: 'لحم بقري متبل ومشوي على الفحم مع طرطور (طحينة)، بقدونس، بصل، وطماطم مشوية في خبز لبناني طازج.',
        price: 4.5,
        category: 'شاورما',
        image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=200'
      },
      {
        id: 'food_1_2',
        name: 'منقوشة زعتر بري وجبنة قشقوان',
        description: 'مزيج رائع من الزعتر اللبناني البلدي الفاخر وزيت الزيتون مع جبنة القشقوان الذائبة المخبوزة على الحطب.',
        price: 2.8,
        category: 'المعجنات والمناقيش',
        image: 'https://images.unsplash.com/photo-1601356616077-695728ecf769?auto=format&fit=crop&q=80&w=200'
      },
      {
        id: 'food_1_3',
        name: 'صحن مشاوي مشكل بريميوم',
        description: 'سيخ شيش طاووق، سيخ كفتة لحمة، وسيخ كباب لحم، تقدم مع بيواز، بطاطا مقلية، وصوص الثوم الشهير (التوم البيروتي).',
        price: 12.0,
        category: 'مشاوي',
        image: 'https://images.unsplash.com/photo-1541518763669-27fef04b14ea?auto=format&fit=crop&q=80&w=200'
      },
      {
        id: 'food_1_4',
        name: 'كوكتيل إمبراطور الفواكه',
        description: 'طبقات من مانجو، فراولة، أفوكادو طبيعي، مغطى بالقشطة البلدية الطازجة، عسل طبيعي، قطع فواكه ومكسرات.',
        price: 3.5,
        category: 'عصائر طازجة',
        image: 'https://images.unsplash.com/photo-1519676867240-f03562e64548?auto=format&fit=crop&q=80&w=200'
      }
    ]
  },
  {
    id: 'rest_2',
    name: 'Al-Sultan Brahim | السلطان إبراهيم الشهير',
    nameAr: 'مطعم السلطان إبراهيم المأكولات البحرية',
    description: 'Fresh Mediterranean seafood, premium Lebanese mezze, and unparalleled high-end dining tradition.',
    descriptionAr: 'رحلة في عالم المأكولات البحرية الفاخرة، سمك طازج يومياً، مازة لبنانية بريميوم، وخدمة متميزة تليق بكم.',
    rating: 4.8,
    deliveryTime: 35,
    deliveryFee: 5.0,
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=400',
    lat: 33.9012, // Beirut Waterfront
    lng: 35.5050,
    cuisines: ['مأكولات بحرية', 'مازة لبنانية', 'سمك'],
    items: [
      {
        id: 'food_2_1',
        name: 'سندويش فيليه سمك مقلي مقرمش',
        description: 'سمك مغلف بخلطة بهارات البحر السرية، مقلي بدقة مع صوص تارتار ومخلل الخيار المقرمش.',
        price: 7.5,
        category: 'سندويشات بحرية',
        image: 'https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?auto=format&fit=crop&q=80&w=200'
      },
      {
        id: 'food_2_2',
        name: 'مازة حمص بالصنوبر واللحمة',
        description: 'حمص بيروتي ناعم وكريمي مضاف إليه زيت الزيتون البكر، ومزين بقطع لحم ضأن محمرة وصنوبر بلدي.',
        price: 5.5,
        category: 'المازة والمقبلات',
        image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=200'
      },
      {
        id: 'food_2_3',
        name: 'صحن رقاقات بالجبنة البلدية',
        description: 'رقائق عجين مقرمشة محشوة بمزيج غني من الأجبان اللبنانية التقليدية مع البقدونس الطازج (تأتي ٥ قطع).',
        price: 4.0,
        category: 'المازة والمقبلات',
        image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&q=80&w=200'
      },
      {
        id: 'food_2_4',
        name: 'فتوش بالدبس الرمان والسمّاق',
        description: 'مزيج من الخضار الطازجة مع دبس الرمان الفخم، زيت زيتون جبلي، خبز محمص مقرمش وسمّاق أحمر.',
        price: 3.5,
        category: 'سلطات',
        image: 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?auto=format&fit=crop&q=80&w=200'
      }
    ]
  },
  {
    id: 'rest_3',
    name: 'Kababji | كبابجي غريل',
    nameAr: 'كبابجي مشويات الشرق',
    description: 'High-quality authentic, healthy charcoal-grilled kababs and Lebanese home-style recipes.',
    descriptionAr: 'معايير جودة عالية وأكل صحي محضر بحب على الفحم. تذوق أفضل شيش طاووق، كفتة، كباب حلبي ونقاء النكهات.',
    rating: 4.7,
    deliveryTime: 22,
    deliveryFee: 4.0,
    image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=80&w=400',
    lat: 33.8890, // Ashrafieh Sassine/Beirut
    lng: 35.5180,
    cuisines: ['مشويات', 'صحي', 'كباب', 'لبناني'],
    items: [
      {
        id: 'food_3_1',
        name: 'سندويش كباب لايت خفيف',
        description: 'لحم بقري قليل الدسم متبل ببهارات كبابجي، مشوي على الفحم برفق مع حمص منزلي بقدونس وبصل.',
        price: 5.0,
        category: 'سندويشات لايت',
        image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&q=80&w=200'
      },
      {
        id: 'food_3_2',
        name: 'سندويش شيش طاووق ممتاز',
        description: 'قطع شيش طاووق متبلة بالثوم والليمون والبهارات، مشوية على الفحم مع صوص الثوم الرائع وبطاطا مقلية.',
        price: 4.8,
        category: 'سندويشات مشهورة',
        image: 'https://images.unsplash.com/photo-1577968897966-3d4325b36b61?auto=format&fit=crop&q=80&w=200'
      },
      {
        id: 'food_3_3',
        name: 'كبة مفرومة على الفحم ٤ قطع',
        description: 'كبة برغل أصيلة محشوة بلحمة مفرومة غنية مع المكسرات والبهارات اللبنانية ومشوية بنكهة جمر الحطب.',
        price: 6.0,
        category: 'مقبلات ساخنة',
        image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&q=80&w=200'
      }
    ]
  },
  {
    id: 'rest_4',
    name: 'Hawa Beirut Burger | برجر هوا بيروت',
    nameAr: 'برجر هوا بيروت والبطاطا',
    description: 'Gourmet craft burgers combining modern Smash style with iconic local spices and generous cheddar cheese.',
    descriptionAr: 'برجر كرافت معد من أجود قطع اللحم الطازجة اليومية، وممزوج بنكهات بيروتية مع الجبنة السايحة وصوص الثوم أو رمان دروب.',
    rating: 4.8,
    deliveryTime: 28,
    deliveryFee: 3.8,
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400',
    lat: 33.8995, // Mar Mikhael/Beirut
    lng: 35.5240,
    cuisines: ['برجر', 'أمريكي', 'سناك سريع'],
    items: [
      {
        id: 'food_4_1',
        name: 'برجر سماش الصخرة الروشة',
        description: 'شريحتان سماش لحم طازج، مغطى بقطعة جبن شيدر ذائبة، حلقات بصل طازجة، خس روماني، وصوص الكرز ودبس الرمان السري.',
        price: 6.5,
        category: 'برجر',
        image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=200'
      },
      {
        id: 'food_4_2',
        name: 'برجر الدجاج المقرمش بالثوم',
        description: 'صدر دجاج مقرمش ذهبي مغطس بالثوم والمايونيز والليمون، مع كول سلو محلي الصنع ومخلل خيار مالح.',
        price: 5.8,
        category: 'برجر',
        image: 'https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&q=80&w=200'
      },
      {
        id: 'food_4_3',
        name: 'بطاطا حرة فريز مع صوص الجبنة',
        description: 'مكعبات البطاطا الحارة الشهيرة بالكزبرة والثوم مع رشة شطة حارة ومصبوب عليها جبنة شيدر كريمية ساخنة.',
        price: 3.5,
        category: 'مقبلات جانبية',
        image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&q=80&w=200'
      }
    ]
  }
];

// Custom delivery addresses around Beirut, Lebanon for instant selection
export const mockSuggestedAddresses = [
  {
    addressText: 'وسط بيروت (الداون تاون)، ساحة النجمة، لبنان',
    lat: 33.8968,
    lng: 35.5018,
  },
  {
    addressText: 'كورنيش الروشة، شارع باريس (مقابل صخرة الروشة الشهيرة)، بيروت',
    lat: 33.8900,
    lng: 35.4720,
  },
  {
    addressText: 'منطقة الأشرفية، ساحة ساسين، قرب مجمع الـ ABC، بيروت',
    lat: 33.8875,
    lng: 35.5175,
  },
  {
    addressText: 'شارع الحمرا الرئيسي، قرب الجامعة الأمريكية في بيروت (AUB)، لبنان',
    lat: 33.8960,
    lng: 35.4820,
  },
  {
    addressText: 'ميناء جبيل الأثري، بيبلوس، جبل لبنان',
    lat: 34.1215,
    lng: 35.6465,
  },
  {
    addressText: 'جونيه، المعاملتين (قرب الكابل كار التلفريك)، كسروان',
    lat: 33.9810,
    lng: 35.6180,
  }
];

export const driverQuickReplies = [
  'عم حضر حالي لاستلم طلبك من المطعم هلق 🧑🏻‍🍳',
  'استلمت الأكل وهو سخن ومغلف كتير منيح، أنا على الطريق لعندك 🚗💨',
  'أنا حد الإشارة هلق، دقائق قليلة وبكون قدام باب بيتك 🚥📱',
  'وصلت صرت قدام البناية يا بطل! ناطرك تنزل أو أطلع لعندك؟ 👋🏻🚪',
  'تكرم عيونك يا غالي، ثواني وبكون حدك 👍🏻✨',
  'يسلمو كتير! إذا عجبك التوصيل السريع من دروب، ما تنسى تقييمي 5 نجوم 🌟⭐'
];
