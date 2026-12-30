import type { ImageAsset } from "./types";

export const resortImages = {
  /* ── Real photography (June 2026 shoot, curated from 98-photo gallery) ── */
  galTopchanPeaks: {
    src: "/images/resort/gallery/gal-topchan-peaks.jpg",
    localSrc: "/images/resort/gallery/gal-topchan-peaks.jpg",
    position: "center",
    alt: {
      ru: "Топчан с занавесями на фоне снежных вершин Чимгана",
      uz: "Çimyonning qorli çöqqilari fonida pardali topçan",
      en: "Curtained topchan against the snowy peaks of Chimgan",
    },
  },
  galTopchanRidge: {
    src: "/images/resort/gallery/gal-topchan-ridge.jpg",
    localSrc: "/images/resort/gallery/gal-topchan-ridge.jpg",
    position: "center",
    alt: {
      ru: "Топчаны на фоне горного хребта",
      uz: "Toğ tizmasi fonidagi topçanlar",
      en: "Topchans against the mountain ridge",
    },
  },
  galTopchanRow: {
    src: "/images/resort/gallery/gal-topchan-row.jpg",
    localSrc: "/images/resort/gallery/gal-topchan-row.jpg",
    position: "center",
    alt: {
      ru: "Ряд топчанов среди молодых сосен",
      uz: "Yoş qarağaylar orasidagi topçanlar qatori",
      en: "Row of topchans among young pines",
    },
  },
  galTerritoryPanorama: {
    src: "/images/resort/gallery/gal-territory-panorama.jpg",
    localSrc: "/images/resort/gallery/gal-territory-panorama.jpg",
    position: "center",
    alt: {
      ru: "Панорама территории CHIMGAN DARBAZA с горами",
      uz: "CHIMGAN DARBAZA hududining toğlar bilan panoramasi",
      en: "Panorama of CHIMGAN DARBAZA grounds with mountains",
    },
  },
  galPathway: {
    src: "/images/resort/gallery/gal-pathway.jpg",
    localSrc: "/images/resort/gallery/gal-pathway.jpg",
    position: "center",
    alt: {
      ru: "Прогулочная дорожка между топчанами",
      uz: "Topçanlar orasidagi sayr yölakçasi",
      en: "Walking path between the topchans",
    },
  },
  galTopchanSwing: {
    src: "/images/resort/gallery/gal-topchan-swing.jpg",
    localSrc: "/images/resort/gallery/gal-topchan-swing.jpg",
    position: "center",
    alt: {
      ru: "Топчан с подвесной кроватью-качелями",
      uz: "Osma karavotli topçan",
      en: "Topchan with a hanging swing bed",
    },
  },
  galTopchanInside: {
    src: "/images/resort/gallery/gal-topchan-inside.jpg",
    localSrc: "/images/resort/gallery/gal-topchan-inside.jpg",
    position: "center",
    alt: {
      ru: "Топчан с курпачами изнутри",
      uz: "Kurpaçali topçan içkaridan",
      en: "Inside a topchan with kurpacha cushions",
    },
  },
  /* ── A-frame glamping, finished & furnished (July 2026 shoot) ──
     Shot portrait (2:3); stored pre-cropped to 4:3, which is the ratio the
     room gallery uses. The room hero crops this further to ~2:1, so every
     frame here is chosen to survive that second crop.

     There is deliberately no A-frame photo here from the June shoot: both of
     those (gal-aframe-trio, gal-aframe-closeup) showed the cabins as open
     shells on bare earth, and were removed from the repo entirely rather than
     left around to be picked up by mistake. */
  aframeRoom: {
    src: "/images/resort/rooms/aframe-room.jpg",
    localSrc: "/images/resort/rooms/aframe-room.jpg",
    position: "center",
    alt: {
      ru: "Интерьер глэмпинга A-frame: кровать, панорамное окно с шторами и зона отдыха",
      uz: "A-frame glemping içki körinişi: karavot, pardali panoramali deraza va dam oliş zonasi",
      en: "A-frame glamping interior: bed, curtained panoramic window and seating area",
    },
  },
  aframeExterior: {
    src: "/images/resort/rooms/aframe-exterior.jpg",
    localSrc: "/images/resort/rooms/aframe-exterior.jpg",
    position: "center",
    alt: {
      ru: "Готовые домики A-frame среди молодых сосен",
      uz: "Yoş qarağaylar orasidagi tayyor A-frame uyçalari",
      en: "Finished A-frame cabins among young pines",
    },
  },
  /* Landscaping finished — lawn, path and grown pines. Shot after the gallery
     above, so it is the only frame that shows the grounds as they are now.
     Supplied at 896px (not the camera original), hence two purpose-built crops
     instead of one master: each is used at a size that 896px actually covers.
     A full-resolution original would let both go sharper. */
  aframeLawn: {
    src: "/images/resort/rooms/aframe-lawn.jpg",
    localSrc: "/images/resort/rooms/aframe-lawn.jpg",
    position: "center",
    alt: {
      ru: "Домики A-frame на подстриженном газоне с соснами и дорожкой",
      uz: "Qarağay va yölakli örilgan maysazordagi A-frame uyçalari",
      en: "A-frame cabins on a manicured lawn with pines and a walkway",
    },
  },
  /* Широкий баннер: узкая полоса 2200×984 на героях /about, /bron, /nomera и
     под финальной промо-лентой.
     25.08.2026 файл заменён кадром из августовской съёмки оператора — ряд
     A-frame с горами в глубине. Прежний был обрезкой газонного кадра: небо
     над ним приходилось срезать, потому что там стоял башенный кран. Кадры
     новой съёмки строительства не показывают вовсе. */
  aframeLawnBanner: {
    src: "/images/resort/hero/hero-lawn-banner.jpg",
    localSrc: "/images/resort/hero/hero-lawn-banner.jpg",
    position: "center",
    alt: {
      ru: "Готовый глэмпинг A-frame на зелёном газоне",
      uz: "Yaşil maysazordagi tayyor A-frame glemping",
      en: "Finished A-frame glamping on a green lawn",
    },
  },
  /* 3:4 — matches the emotion-strip cell natively, so no upscale here: the
     cell renders ~288px wide and the 888px source is already 3x oversampled. */
  aframeLawnTall: {
    src: "/images/resort/rooms/aframe-lawn-tall.jpg",
    localSrc: "/images/resort/rooms/aframe-lawn-tall.jpg",
    position: "center",
    alt: {
      ru: "Домики A-frame на зелёном газоне среди сосен",
      uz: "Qarağaylar orasidagi yaşil maysazorda A-frame uyçalari",
      en: "A-frame cabins on a green lawn among pines",
    },
  },
  /* ── Chalet / Шале, finished & furnished (July 2026 shoot) ──
     Same treatment as the A-frame set: portrait 2:3 sources stored at 4:3,
     each frame checked at the room-gallery ratio AND at the ~2:1 the room
     hero crops it to. Chosen to mirror the published spec — two bedrooms
     (one double, one twin), an ensuite per bedroom, kitchen-lounge with sofa. */
  // The chalet's only exterior. Every other chalet frame is an interior, so
  // the room page could show what the inside looks like but never the building
  // a guest is actually booking.
  chaletExterior: {
    src: "/images/resort/rooms/chalet-exterior.jpg",
    localSrc: "/images/resort/rooms/chalet-exterior.jpg",
    position: "center",
    alt: {
      ru: "Шале снаружи: деревянный фасад, терраса с перилами и сосны на газоне",
      uz: "Şale taşqaridan: yoğoç fasad, panjarali terrasa va maysazordagi qarağaylar",
      en: "The chalet from outside: timber façade, railed terrace and pines on the lawn",
    },
  },
  chaletLounge: {
    src: "/images/resort/rooms/chalet-lounge.jpg",
    localSrc: "/images/resort/rooms/chalet-lounge.jpg",
    position: "center",
    alt: {
      ru: "Кухня-зал шале: угловой диван, обеденный стол и деревянный свод",
      uz: "Şale oşxona-zali: burçak divan, ovqat stoli va qiya yoğoç şift",
      en: "Chalet kitchen-lounge: corner sofa, dining table and timber vault",
    },
  },
  chaletDining: {
    src: "/images/resort/rooms/chalet-dining.jpg",
    localSrc: "/images/resort/rooms/chalet-dining.jpg",
    position: "center",
    alt: {
      ru: "Обеденная зона шале с телевизором и диваном",
      uz: "Şale ovqatlaniş zonasi: televizor va divan",
      en: "Chalet dining area with TV and sofa",
    },
  },
  chaletBedroomDouble: {
    src: "/images/resort/rooms/chalet-bedroom-double.jpg",
    localSrc: "/images/resort/rooms/chalet-bedroom-double.jpg",
    position: "center",
    alt: {
      ru: "Спальня шале с двуспальной кроватью 180×200 и окном",
      uz: "Şale yotoqxonasi: 180×200 ikki kişilik karavot va deraza",
      en: "Chalet bedroom with a 180×200 double bed and window",
    },
  },
  chaletBedroomTwin: {
    src: "/images/resort/rooms/chalet-bedroom-twin.jpg",
    localSrc: "/images/resort/rooms/chalet-bedroom-twin.jpg",
    position: "center",
    alt: {
      ru: "Вторая спальня шале с двумя односпальными кроватями 90×200",
      uz: "Şalening ikkinçi yotoqxonasi: ikkita 90×200 bir kişilik karavot",
      en: "Second chalet bedroom with two 90×200 single beds",
    },
  },
  chaletBathroom: {
    src: "/images/resort/rooms/chalet-bathroom.jpg",
    localSrc: "/images/resort/rooms/chalet-bathroom.jpg",
    position: "center",
    alt: {
      ru: "Санузел шале со стеклянной душевой — свой у каждой спальни",
      uz: "Şişa duş kabinali şale hammomi — har bir yotoqxonada alohida",
      en: "Chalet bathroom with a glass shower — one per bedroom",
    },
  },
  chaletKitchen: {
    src: "/images/resort/rooms/chalet-kitchen.jpg",
    localSrc: "/images/resort/rooms/chalet-kitchen.jpg",
    position: "center",
    alt: {
      ru: "Кухонная зона шале: холодильник, минибар и посуда",
      uz: "Şale oşxona zonasi: sovutgiç, minibar va idişlar",
      en: "Chalet kitchen area: fridge, minibar and crockery",
    },
  },
  /* The ridge, wide, with nothing man-made in frame except a terrace rail.
     Added because every "mountains" image in the gallery set has a topchan or a
     tent somewhere in it, and those were illustrating page heroes. */
  /* hero-ridge.jpg itself has two red-and-white lattice pylons standing in the
     middle of the view and a blurred terrace rail across the bottom — it was
     wrong of this key to point there while heading /place, /contact and every
     legal page. This is the same frame cropped left of the pylons. */
  mountainRidge: {
    src: "/images/resort/hero/hero-ridge-clean.jpg",
    localSrc: "/images/resort/hero/hero-ridge-clean.jpg",
    position: "center",
    alt: {
      ru: "Хребет Чимгана с террасы курорта",
      uz: "Kurort terrasasidan Çimyon tizmasi",
      en: "The Chimgan ridge seen from the resort terrace",
    },
  },
  /**
   * Тот же хребет, но кадр шире и с перилами террасы внизу — видно, что снято
   * с территории, а не взято из фотобанка.
   *
   * Заведён 11.08.2026 взамен стоковых кадров: карточка «Горные прогулки»
   * показывала двух туристов с рюкзаками на фоне заснеженных пиков (снято не
   * в Чимгане и не летом), а промо-полоса — всадников в конкурной экипировке.
   */
  ridgeTerrace: {
    src: "/images/resort/hero/hero-ridge.jpg",
    localSrc: "/images/resort/hero/hero-ridge.jpg",
    position: "center",
    alt: {
      ru: "Горный хребет над территорией курорта",
      uz: "Kurort hududi tepasidagi toğ tizmasi",
      en: "The mountain ridge above the resort grounds",
    },
  },
  aframeTerraceView: {
    src: "/images/resort/rooms/aframe-terrace-view.jpg",
    localSrc: "/images/resort/rooms/aframe-terrace-view.jpg",
    position: "center",
    alt: {
      ru: "Вид на горный хребет с террасы домика",
      uz: "Uyça terrasasidan toğ tizmasiga manzara",
      en: "View of the mountain ridge from a cabin terrace",
    },
  },
  aframeBed: {
    src: "/images/resort/rooms/aframe-bed.jpg",
    localSrc: "/images/resort/rooms/aframe-bed.jpg",
    position: "center",
    alt: {
      ru: "Двуспальная кровать под деревянным сводом A-frame",
      uz: "A-frame uyçaning qiya yoğoç şifti ostidagi ikki kişilik karavot",
      en: "Double bed under the wooden A-frame vault",
    },
  },
  aframeLounge: {
    src: "/images/resort/rooms/aframe-lounge.jpg",
    localSrc: "/images/resort/rooms/aframe-lounge.jpg",
    position: "center",
    alt: {
      ru: "Зона отдыха в глэмпинге: кресла, столик и телевизор",
      uz: "Glempingdagi dam oliş zonasi: kreslolar, stolça va televizor",
      en: "Glamping seating area: armchairs, side table and TV",
    },
  },
  aframeBathroom: {
    src: "/images/resort/rooms/aframe-bathroom.jpg",
    localSrc: "/images/resort/rooms/aframe-bathroom.jpg",
    position: "center",
    alt: {
      ru: "Собственный санузел в глэмпинге с душем и раковиной",
      uz: "Glempingdagi duş va qöl yuvgiçli xususiy hammom",
      en: "Ensuite glamping bathroom with shower and washbasin",
    },
  },
  aframeMinibar: {
    src: "/images/resort/rooms/aframe-minibar.jpg",
    localSrc: "/images/resort/rooms/aframe-minibar.jpg",
    position: "center",
    alt: {
      ru: "Мини-бар с чайником, посудой и снеками в номере",
      uz: "Xonadagi çoynak, idiş va gazaklar bilan mini-bar",
      en: "In-room minibar with kettle, cups and snacks",
    },
  },

  galFoodServing: {
    src: "/images/resort/gallery/gal-food-serving.jpg",
    localSrc: "/images/resort/gallery/gal-food-serving.jpg",
    position: "center",
    alt: {
      ru: "Подача шашлыка на территории",
      uz: "Hududda şaşlik tortilişi",
      en: "Shashlik being served on the grounds",
    },
  },
  galWaiterPlov: {
    src: "/images/resort/gallery/gal-waiter-plov.jpg",
    localSrc: "/images/resort/gallery/gal-waiter-plov.jpg",
    position: "center",
    alt: {
      ru: "Официант несёт блюда гостям",
      uz: "Ofitsiant mehmonlarga taom olib bormoqda",
      en: "Waiter carrying dishes to guests",
    },
  },
  galMangalFire: {
    src: "/images/resort/gallery/gal-mangal-fire.jpg",
    localSrc: "/images/resort/gallery/gal-mangal-fire.jpg",
    position: "center",
    alt: {
      ru: "Огонь в мангале",
      uz: "Mangaldagi olov",
      en: "Fire in the mangal grill",
    },
  },
  galKazanStone: {
    src: "/images/resort/gallery/gal-kazan-stone.jpg",
    localSrc: "/images/resort/gallery/gal-kazan-stone.jpg",
    position: "center",
    alt: {
      ru: "Казаны, встроенные в каменную печь",
      uz: "Toş öçoqqa örnatilgan qozonlar",
      en: "Kazan pots built into a stone hearth",
    },
  },
  galMountainView: {
    src: "/images/resort/gallery/gal-mountain-view.jpg",
    localSrc: "/images/resort/gallery/gal-mountain-view.jpg",
    position: "center",
    alt: {
      ru: "Вид на зелёные горы с территории",
      uz: "Hududdan yaşil toğlar manzarasi",
      en: "View of green mountains from the grounds",
    },
  },
  galGreenHills: {
    src: "/images/resort/gallery/gal-green-hills.jpg",
    localSrc: "/images/resort/gallery/gal-green-hills.jpg",
    position: "center",
    alt: {
      ru: "Зелёные холмы Чимгана",
      uz: "Çimyonning yaşil tepaliklari",
      en: "Green hills of Chimgan",
    },
  },
  galKidsSwing: {
    src: "/images/resort/gallery/gal-kids-swing.jpg",
    localSrc: "/images/resort/gallery/gal-kids-swing.jpg",
    position: "center",
    alt: {
      ru: "Качели на детской площадке",
      uz: "Bolalar maydonçasidagi arğimçoq",
      en: "Swing at the kids playground",
    },
  },
  /* ── August-2026 shoot: the finished pool and the chalets ──────────────
     This block replaces the CGI render set (01–18 + pool.jpg) that used to
     live here. Twenty-eight keys pointed at renderings — the pool, the
     chalets, the entrance, the master plan — and the site sold a place with
     drawings of it. The operator retired them; these are photographs of the
     built property, shot in August 2026, and nothing on the site renders a
     computer image any more.

     Only five of those twenty-eight keys were ever referenced (pool,
     poolAerial, poolLifestyle, poolEvening, tapchanAerial). The other
     twenty-three — entrance, reception, parking, night aerials, padel,
     football, kids, nature — were dead weight pointing at pictures of things
     that either do not exist or were never shown. They are gone rather than
     repointed: a key nothing uses is a trap for the next person, who wires it
     up trusting the name.

     Filenames here say what is in the frame. The old set did not, which is the
     single cause of every image mix-up this site has had. */

  /* ── Замена бассейна на главной, 05.09.2026 ───────────────────────────
     Купальный сезон закончился, и оператор попросил убрать воду с главной:
     фотография закрытого бассейна обещает то, чего гость сейчас не получит.
     Кадры из той же августовской съёмки, только про домики. ───────────── */
  chaletRowMountains: {
    src: "/images/resort/2026-08/chalet-row-mountains.jpg",
    localSrc: "/images/resort/2026-08/chalet-row-mountains.jpg",
    position: "center",
    alt: {
      ru: "Шале на подстриженном газоне, сосны и горы",
      uz: "Örilgan maysazordagi şalelar, qarağaylar va toğlar",
      en: "Chalets on a mown lawn with pines and mountains",
    },
  },
  chaletTerraceRail: {
    src: "/images/resort/2026-08/chalet-terrace-rail.jpg",
    localSrc: "/images/resort/2026-08/chalet-terrace-rail.jpg",
    position: "center",
    alt: {
      ru: "Терраса шале с деревянными перилами",
      uz: "Yoğoç panjarali şale terrasasi",
      en: "A chalet terrace with wooden railings",
    },
  },
  chaletStreetCurve: {
    src: "/images/resort/2026-08/chalet-street-curve.jpg",
    localSrc: "/images/resort/2026-08/chalet-street-curve.jpg",
    position: "center",
    alt: {
      ru: "Шале с террасами, дорога и горы за ними",
      uz: "Terrasali şalelar, yöl va ortidagi toğlar",
      en: "Chalets with terraces, the lane and the mountains behind",
    },
  },
  aframeRowRoad: {
    src: "/images/resort/2026-08/aframe-row-road.jpg",
    localSrc: "/images/resort/2026-08/aframe-row-road.jpg",
    position: "center",
    alt: {
      ru: "Домик A-frame и горы за ним",
      uz: "A-frame uyça va ortidagi toğlar",
      en: "An A-frame cabin with the mountains behind",
    },
  },
  aframeTwoPeaks: {
    src: "/images/resort/2026-08/aframe-two-peaks.jpg",
    localSrc: "/images/resort/2026-08/aframe-two-peaks.jpg",
    position: "center",
    alt: {
      ru: "Домик A-frame крупным планом",
      uz: "A-frame uyça yaqindan",
      en: "An A-frame cabin up close",
    },
  },
  chaletBenchLawn: {
    src: "/images/resort/2026-08/chalet-bench-lawn.jpg",
    localSrc: "/images/resort/2026-08/chalet-bench-lawn.jpg",
    position: "center",
    alt: {
      ru: "Скамья на газоне у шале",
      uz: "Şale yonidagi maysazordagi örindiq",
      en: "A bench on the lawn by the chalets",
    },
  },
  chaletDuskFacade: {
    src: "/images/resort/2026-08/chalet-dusk-facade.jpg",
    localSrc: "/images/resort/2026-08/chalet-dusk-facade.jpg",
    position: "center",
    alt: {
      ru: "Фасад шале с террасой",
      uz: "Terrasali şale fasadi",
      en: "A chalet facade with its terrace",
    },
  },
  aframeVerticalPeak: {
    src: "/images/resort/2026-08/aframe-vertical-peak.jpg",
    localSrc: "/images/resort/2026-08/aframe-vertical-peak.jpg",
    position: "center",
    alt: {
      ru: "Домик A-frame и гора за ним",
      uz: "A-frame uyça va ortidagi toğ",
      en: "An A-frame cabin with the mountain behind it",
    },
  },
  chaletPathTrees: {
    src: "/images/resort/2026-08/chalet-path-trees.jpg",
    localSrc: "/images/resort/2026-08/chalet-path-trees.jpg",
    position: "center",
    alt: {
      ru: "Аллея между домиками",
      uz: "Uyçalar orasidagi xiyobon",
      en: "The walkway between the cabins",
    },
  },
  aframeLawnPines: {
    src: "/images/resort/2026-08/aframe-lawn-pines.jpg",
    localSrc: "/images/resort/2026-08/aframe-lawn-pines.jpg",
    position: "center",
    alt: {
      ru: "Домики A-frame на газоне среди сосен",
      uz: "Qarağaylar orasidagi maysazorda A-frame uyçalari",
      en: "A-frame cabins on the lawn among the pines",
    },
  },
  poolPanorama: {
    src: "/images/resort/2026-08/pool-panorama.jpg",
    localSrc: "/images/resort/2026-08/pool-panorama.jpg",
    position: "center",
    alt: {
      ru: "Бассейн с пул-баром под навесом и горы за ним",
      uz: "Soyabon ostidagi bar bilan basseyn va orqasidagi toğlar",
      en: "The pool with its shaded swim-up bar and the mountains behind",
    },
  },
  poolWideChalets: {
    src: "/images/resort/2026-08/pool-wide-chalets.jpg",
    localSrc: "/images/resort/2026-08/pool-wide-chalets.jpg",
    position: "center",
    alt: {
      ru: "Бассейн, шезлонги и ряд шале за ним",
      uz: "Basseyn, şezlonglar va orqasidagi şale qatori",
      en: "The pool, the loungers and the chalet row behind them",
    },
  },
  poolLoungers: {
    src: "/images/resort/2026-08/pool-loungers.jpg",
    localSrc: "/images/resort/2026-08/pool-loungers.jpg",
    position: "center",
    alt: {
      ru: "Шезлонги и зонты вдоль бортика бассейна",
      uz: "Basseyn çeti böylab şezlonglar va soyabonlar",
      en: "Loungers and parasols along the pool deck",
    },
  },
  poolDeckChalets: {
    src: "/images/resort/2026-08/pool-deck-chalets.jpg",
    localSrc: "/images/resort/2026-08/pool-deck-chalets.jpg",
    position: "center",
    alt: {
      ru: "Шезлонги у бассейна и деревянные шале за ними",
      uz: "Basseyn yonidagi şezlonglar va ular ortidagi yoğoç şalelar",
      en: "Poolside loungers with the wooden chalets right behind them",
    },
  },
  poolCurveTall: {
    src: "/images/resort/2026-08/pool-curve-tall.jpg",
    localSrc: "/images/resort/2026-08/pool-curve-tall.jpg",
    position: "center",
    alt: {
      ru: "Изгиб бассейна на фоне холмов",
      uz: "Tepaliklar fonida basseynning egri çiziği",
      en: "The curve of the pool against the hills",
    },
  },
  poolStepsTall: {
    src: "/images/resort/2026-08/pool-steps-tall.jpg",
    localSrc: "/images/resort/2026-08/pool-steps-tall.jpg",
    position: "center",
    alt: {
      ru: "Пологий вход в воду с поручнем и мозаикой",
      uz: "Uşlagiç va mozaikali, suvga qiya tuşiş joyi",
      en: "The shallow entry with its handrail and mosaic",
    },
  },
  poolCabanasSky: {
    src: "/images/resort/2026-08/pool-cabanas-sky.jpg",
    localSrc: "/images/resort/2026-08/pool-cabanas-sky.jpg",
    position: "center",
    alt: {
      ru: "Бунгало у воды под открытым небом",
      uz: "Oçiq osmon ostida suv böyidagi bungalolar",
      en: "Bungalows by the water under an open sky",
    },
  },
  poolCabanasValley: {
    src: "/images/resort/2026-08/pool-cabanas-valley.jpg",
    localSrc: "/images/resort/2026-08/pool-cabanas-valley.jpg",
    position: "center",
    alt: {
      ru: "Бунгало у бассейна с видом на долину",
      uz: "Vodiy manzarali basseyn yonidagi bungalolar",
      en: "Poolside bungalows looking out over the valley",
    },
  },
  poolCabanas: {
    src: "/images/resort/2026-08/pool-cabanas.jpg",
    localSrc: "/images/resort/2026-08/pool-cabanas.jpg",
    position: "center",
    alt: {
      ru: "Ряд бунгало у бассейна",
      uz: "Basseyn yonidagi bungalolar qatori",
      en: "The row of bungalows beside the pool",
    },
  },
  poolWater: {
    src: "/images/resort/2026-08/pool-water.jpg",
    localSrc: "/images/resort/2026-08/pool-water.jpg",
    position: "center",
    alt: {
      ru: "Мозаика на дне сквозь прозрачную воду, шезлонги на дальнем бортике",
      uz: "Tiniq suv orqali tubdagi mozaika, narigi çetda şezlonglar",
      en: "The floor mosaic through clear water, loungers on the far deck",
    },
  },
  poolLogoTall: {
    src: "/images/resort/2026-08/pool-logo-tall.jpg",
    localSrc: "/images/resort/2026-08/pool-logo-tall.jpg",
    position: "center",
    alt: {
      ru: "Мозаика CHIMGAN DARBAZA на дне бассейна",
      uz: "Basseyn tubidagi CHIMGAN DARBAZA mozaikasi",
      en: "The CHIMGAN DARBAZA mosaic on the floor of the pool",
    },
  },
  // chaletLawn, chaletRowTall и chaletFront убраны из библиотеки 14.12.2026:
  // владелец сказал «убрать отовсюду». Без ключа кадр не попадёт ни на сайт,
  // ни в выбор фото в панели, и сохранённая в панели галерея его тоже не покажет.
  chaletTerrace: {
    src: "/images/resort/2026-08/chalet-terrace.jpg",
    localSrc: "/images/resort/2026-08/chalet-terrace.jpg",
    position: "center",
    alt: {
      ru: "Терраса шале в вечернем свете",
      uz: "Keçki yoruğlikda şale terrasasi",
      en: "The chalet terrace in evening light",
    },
  },
  /**
   * The one licensed stock photograph on this site, and the reason is narrow.
   *
   * There is no usable picture of the kitchen: the two food frames in the June
   * shoot are a member of staff carrying a tray across a construction-era path,
   * and the restaurant building itself was photographed as a bare timber frame
   * with no walls. The card was falling back to the chalet's dining room, which
   * reads as somebody's living room with a television in it.
   *
   * It is a photograph of FOOD, deliberately, not of a room. A stock interior
   * under the heading "our kitchen" would be a picture of somebody else's
   * restaurant passed off as this one — the same substitution the CGI purge
   * just undid, only harder to spot. A plate of plov claims nothing about the
   * building; it says what the kitchen cooks.
   *
   * Source: Unsplash (photo MHt_fHi6a3M), Unsplash License — free for
   * commercial use, no attribution required. Replace it the day the operator
   * shoots the real dining room.
   */
  plovLyagan: {
    src: "/images/resort/stock/plov-lyagan.jpg",
    localSrc: "/images/resort/stock/plov-lyagan.jpg",
    position: "center",
    alt: {
      ru: "Плов на узбекском лягане с помидорами и зеленью",
      uz: "Özbek laganida palov, pomidor va kökat bilan",
      en: "Plov on a traditional Uzbek lyagan with tomatoes and herbs",
    },
  },
  chaletPeaks: {
    src: "/images/resort/2026-08/chalet-peaks.jpg",
    localSrc: "/images/resort/2026-08/chalet-peaks.jpg",
    position: "center",
    alt: {
      ru: "Шале под скальным гребнем Чимгана",
      uz: "Çimyonning qoyali tizmasi ostidagi şalelar",
      en: "Chalets beneath the Chimgan rock face",
    },
  },

  /* ── Chalet interiors, operator drop 2026-08-04 ───────────────────────────
   * The first photographs of the inside of a finished chalet that are not from
   * the June set — where the rooms were still being fitted out. All five are
   * portrait 3:4 from a 29-megapixel original; see
   * scripts/import-chalet-interiors.js.
   *
   * They arrived at the right moment: the homepage archive had just been cut
   * to seven frames because every wide exterior was already working somewhere
   * further up the page (see the note on homeGallery). These are the first
   * additions to the usable pool since that arithmetic was written.
   * ────────────────────────────────────────────────────────────────────── */
  chaletHallBeams: {
    src: "/images/resort/chalet-2026-08/chalet-hall-beams.jpg",
    localSrc: "/images/resort/chalet-2026-08/chalet-hall-beams.jpg",
    position: "center",
    alt: {
      ru: "Кухня-зал шале: сводчатый потолок с балками, диван и обеденный стол",
      uz: "Şale oşxona-zali: balkali qiya şift, divan va ovqatlaniş stoli",
      en: "The chalet kitchen-lounge: a beamed vaulted ceiling, sofa and dining table",
    },
  },
  chaletBedroomHall: {
    src: "/images/resort/chalet-2026-08/chalet-bedroom-hall.jpg",
    localSrc: "/images/resort/chalet-2026-08/chalet-bedroom-hall.jpg",
    position: "center",
    alt: {
      ru: "Коридор шале с гардеробом, ведущий в спальню с двуспальной кроватью",
      uz: "Şalening garderobli yölagi, ikki kişilik yotoqxonaga olib boradi",
      en: "The chalet hallway and wardrobe, opening onto the double bedroom",
    },
  },
  chaletBedroomTwinHall: {
    src: "/images/resort/chalet-2026-08/chalet-bedroom-twin-hall.jpg",
    localSrc: "/images/resort/chalet-2026-08/chalet-bedroom-twin-hall.jpg",
    position: "center",
    alt: {
      ru: "Вторая спальня шале с раздельными кроватями за стеной гардероба",
      uz: "Şalening alohida karavotli ikkinçi yotoqxonasi, garderob devori ortida",
      en: "The chalet's second bedroom with twin beds, past the wardrobe wall",
    },
  },
  chaletRobes: {
    src: "/images/resort/chalet-2026-08/chalet-robes.jpg",
    localSrc: "/images/resort/chalet-2026-08/chalet-robes.jpg",
    position: "center",
    alt: {
      ru: "Халаты и тапочки в гардеробе шале",
      uz: "Şale garderobidagi xalatlar va şippaklar",
      en: "Bathrobes and slippers in the chalet wardrobe",
    },
  },
  chaletLinenSafe: {
    src: "/images/resort/chalet-2026-08/chalet-linen-safe.jpg",
    localSrc: "/images/resort/chalet-2026-08/chalet-linen-safe.jpg",
    position: "center",
    alt: {
      ru: "Полотенца, вешалки и сейф в гардеробе шале",
      uz: "Şale garderobida soçiqlar, ilgiçlar va seyf",
      en: "Towels, hangers and the in-room safe in the chalet wardrobe",
    },
  },

  /* ── A-frame glamping, operator drop 2026-08-04 (second batch) ────────────
   * aframeTerraceRail and aframeGableSky are the first photographs of an
   * A-frame from outside that carry NO construction: no tower crane in the
   * sky, no geotextile on the ground. Every earlier wide exterior did — which
   * is why the glamping room gallery had to open on an interior and the bento
   * mosaic argued the A-frame with a picture of its inside. Both compromises
   * are undone here.
   * ────────────────────────────────────────────────────────────────────── */
  aframeTerraceRail: {
    src: "/images/resort/glamping-2026-08/aframe-terrace-rail.jpg",
    localSrc: "/images/resort/glamping-2026-08/aframe-terrace-rail.jpg",
    // Anchored to the top, not centred (operator, 2026-08-04: "чтобы крыша не
    // резалась"). These are 3:4 portrait frames dropped into landscape and 4:3
    // card crops, and a centre crop takes the difference off BOTH edges — which
    // on an A-frame means the apex, the one line that makes the building
    // recognisable. Anchoring to the top spends the whole crop on the grass.
    position: "top",
    alt: {
      ru: "Терраса домика A-frame с деревянными перилами и панорамной дверью",
      uz: "A-frame uyçaning yoğoç panjarali va panoramali eşikli terrasasi",
      en: "The A-frame terrace, timber railing and full-height glass doors",
    },
  },
  aframeGableSky: {
    src: "/images/resort/glamping-2026-08/aframe-gable-sky.jpg",
    localSrc: "/images/resort/glamping-2026-08/aframe-gable-sky.jpg",
    // Top-anchored for the same reason as aframeTerraceRail: this frame IS the
    // gable against the sky, and it sits in a bento cell twice as wide as it is
    // tall. Centred, the crop ate the apex and left a picture of a wall.
    position: "top",
    alt: {
      ru: "Треугольный силуэт домика A-frame на фоне неба",
      uz: "Osmon fonida A-frame uyçaning uçburçak silueti",
      en: "The A-frame's triangular silhouette against open sky",
    },
  },
  aframeChairsWindow: {
    src: "/images/resort/glamping-2026-08/aframe-chairs-window.jpg",
    localSrc: "/images/resort/glamping-2026-08/aframe-chairs-window.jpg",
    position: "center",
    alt: {
      ru: "Два кресла у панорамного окна в домике A-frame",
      uz: "A-frame uyçadagi panoramali deraza yonidagi ikkita kreslo",
      en: "Two armchairs at the panoramic window inside the A-frame",
    },
  },
  // aframeBulbs убран из библиотеки 14.12.2026 по той же причине: он оставался
  // в галерее глэмпинга, сохранённой в панели 13.10.2026.
  aframeRobes: {
    src: "/images/resort/glamping-2026-08/aframe-robes.jpg",
    localSrc: "/images/resort/glamping-2026-08/aframe-robes.jpg",
    position: "center",
    alt: {
      ru: "Халаты, полотенца и пледы в шкафу домика A-frame",
      uz: "A-frame uyça şkafida xalatlar, soçiqlar va pledlar",
      en: "Robes, towels and blankets in the A-frame wardrobe",
    },
  },
  chimganMountains: {
    src: "/images/resort/chimgan.jpg",
    localSrc: "/images/resort/chimgan.jpg",
    position: "center",
    alt: {
      ru: "Горы Чимган рядом с курортом",
      uz: "Kurort yaqinidagi Çimyon toğlari",
      en: "Chimgan mountains near the resort",
    },
  },

  /* ── Тюбинг-горка, съёмка 10 августа 2026 ─────────────────────────────────
     До этой даты фотографий трассы не существовало вовсе: страница тюбинга,
     карточка услуги и визитка показывали окружающие горы, а тексты обещали
     ровно то, что было видно на тех кадрах. Теперь есть сама горка — две
     полосы с подъёмником между ними, покрытие с орнаментом и фирменные
     зелёные тюбинги. */

  /* ── Вечерний тюбинг с подсветкой, съёмка оператора 09.09.2026 ──────────
     Первые кадры горки в темноте: до этого весь набор был дневной, и гость
     не знал, что трасса работает и вечером. Вертикали 9:16 — сняты для
     сторис, в галерее показываются столбцом. ─────────────────────────── */
  tubingDuskTrack: {
    src: "/images/resort/tubing-vecher/dusk-track-led.jpg",
    localSrc: "/images/resort/tubing-vecher/dusk-track-led.jpg",
    position: "center",
    alt: {
      ru: "Трасса тюбинга в огнях подсветки на закате",
      uz: "Quyoş botişida yoritilgan tyubing trassasi",
      en: "The tubing track lit up at sunset",
    },
  },
  tubingDuskRider: {
    src: "/images/resort/tubing-vecher/dusk-rider-lights.jpg",
    localSrc: "/images/resort/tubing-vecher/dusk-rider-lights.jpg",
    position: "center",
    alt: {
      ru: "Гость на тюбинге среди огней трассы",
      uz: "Trassa çiroqlari orasida tyubingdagi mehmon",
      en: "A guest on a tube among the track lights",
    },
  },
  tubingDuskFamily: {
    src: "/images/resort/tubing-vecher/dusk-family-run.jpg",
    localSrc: "/images/resort/tubing-vecher/dusk-family-run.jpg",
    position: "center",
    alt: {
      ru: "Компания на старте вечернего спуска",
      uz: "Keçki uçişning startida döstlar",
      en: "A group at the start of an evening run",
    },
  },
  tubingDuskRun: {
    src: "/images/resort/tubing-vecher/dusk-run-down.jpg",
    localSrc: "/images/resort/tubing-vecher/dusk-run-down.jpg",
    position: "center",
    alt: {
      ru: "Вечерний спуск вдоль подсвеченной трассы",
      uz: "Yoritilgan trassa böylab keçki uçiş",
      en: "An evening run along the lit track",
    },
  },
  tubingDuskSlope: {
    src: "/images/resort/tubing-vecher/dusk-slope-glow-v2.jpg",
    localSrc: "/images/resort/tubing-vecher/dusk-slope-glow-v2.jpg",
    position: "center",
    alt: {
      ru: "Склон и подсветка трассы на закате",
      uz: "Quyoş botişida qiyalik va trassa yoritgiçlari",
      en: "The slope and the track lights at sunset",
    },
  },
  tubingDuskMoon: {
    src: "/images/resort/tubing-vecher/dusk-moon-ridge.jpg",
    localSrc: "/images/resort/tubing-vecher/dusk-moon-ridge.jpg",
    position: "center",
    alt: {
      ru: "Молодая луна над хребтом",
      uz: "Tizma uzra yoş oy",
      en: "A new moon over the ridge",
    },
  },
  tubingDuskValley: {
    src: "/images/resort/tubing-vecher/dusk-valley-lights.jpg",
    localSrc: "/images/resort/tubing-vecher/dusk-valley-lights.jpg",
    position: "center",
    alt: {
      ru: "Огни курорта в долине после заката",
      uz: "Quyoş botgaç vodiydagi kurort çiroqlari",
      en: "The resort lights in the valley after sunset",
    },
  },
  tubingDuskCurve: {
    src: "/images/resort/tubing-vecher/dusk-track-curve.jpg",
    localSrc: "/images/resort/tubing-vecher/dusk-track-curve.jpg",
    position: "center",
    alt: {
      ru: "Изгиб трассы в вечерней подсветке",
      uz: "Keçki yoritişda trassaning burilişi",
      en: "The curve of the track in evening light",
    },
  },
  heroAframeWinter: {
    // По снимку сентября 2026 (IMG_8557): снег и вечерний свет дорисованы, 29.12.2026.
    src: "/images/resort/hero/aframe-winter.jpg",
    localSrc: "/images/resort/hero/aframe-winter.jpg",
    position: "center",
    alt: {
      ru: "Домики A-frame под заснеженным Чимганом зимним вечером",
      uz: "Qişki oqşomda qorli Çimyon ostidagi A-frame uyçalari",
      en: "A-frame cabins under snowy Chimgan on a winter evening",
    },
  },
  heroChaletEvening: {
    src: "/images/resort/hero/chalet-evening.jpg",
    localSrc: "/images/resort/hero/chalet-evening.jpg",
    position: "center",
    alt: {
      ru: "Гостиная шале вечером: диван, деревянные стены, тёплый свет",
      uz: "Keçqurun şale mehmonxonasi: divan, yoğoç devorlar, iliq yoruğlik",
      en: "A chalet living room in the evening: sofa, wooden walls, warm light",
    },
  },
  tubingDuskResort: {
    // v3 (02.12.2026): ретушью убраны провод ЛЭП через небо и логотип-водяной знак.
    src: "/images/resort/tubing-vecher/dusk-resort-night-v3.jpg",
    localSrc: "/images/resort/tubing-vecher/dusk-resort-night-v3.jpg",
    position: "center",
    alt: {
      ru: "Территория курорта ночью, вид с горки",
      uz: "Keçasi kurort hududi, tepalikdan köriniş",
      en: "The resort at night, seen from the hill",
    },
  },
  tubingTubeStart: {
    src: "/images/resort/tubing-2026-08/tube-start-valley.jpg",
    localSrc: "/images/resort/tubing-2026-08/tube-start-valley.jpg",
    position: "center",
    alt: {
      ru: "Тюбинг на старте трассы, которая уходит вниз к долине",
      uz: "Vodiyga tuşuvçi trassa boşidagi tyubing",
      en: "A tube at the top of the track, which runs down towards the valley",
    },
  },
  tubingTwoLanes: {
    src: "/images/resort/tubing-2026-08/two-lanes-wide.jpg",
    localSrc: "/images/resort/tubing-2026-08/two-lanes-wide.jpg",
    position: "center",
    alt: {
      ru: "Две полосы тюбинг-горки и подъёмник между ними",
      uz: "Tyubing tepaligining ikki yölagi va ular orasidagi kötargiç",
      en: "The two tubing lanes with the lift running between them",
    },
  },
  tubingTwoLanesValley: {
    src: "/images/resort/tubing-2026-08/two-lanes-valley.jpg",
    localSrc: "/images/resort/tubing-2026-08/two-lanes-valley.jpg",
    position: "center",
    alt: {
      ru: "Полосы трассы уходят вниз, за ними долина и горы",
      uz: "Trassa yölaklari pastga tuşadi, orqasida vodiy va toğlar",
      en: "The lanes run downhill with the valley and the mountains behind",
    },
  },
  tubingTrackTop: {
    src: "/images/resort/tubing-2026-08/track-from-top.jpg",
    localSrc: "/images/resort/tubing-2026-08/track-from-top.jpg",
    position: "center",
    alt: {
      ru: "Вид со старта вдоль трассы тюбинга",
      uz: "Tyubing trassasi böylab startdan köriniş",
      en: "The view from the start, down the length of the track",
    },
  },
  tubingTrackPattern: {
    src: "/images/resort/tubing-2026-08/track-pattern.jpg",
    localSrc: "/images/resort/tubing-2026-08/track-pattern.jpg",
    position: "center",
    alt: {
      ru: "Покрытие трассы с национальным орнаментом крупным планом",
      uz: "Milliy naqşli trassa qoplamasi yaqindan",
      en: "The patterned track surface, close up",
    },
  },
  tubingTubeMats: {
    src: "/images/resort/tubing-2026-08/tube-on-mats.jpg",
    localSrc: "/images/resort/tubing-2026-08/tube-on-mats.jpg",
    position: "center",
    alt: {
      ru: "Фирменный тюбинг на покрытии трассы",
      uz: "Trassa qoplamasidagi logotipli tyubing",
      en: "A branded tube resting on the track surface",
    },
  },
  /*
   * Зимний вечер, 30.12.2026 — в стиле первого экрана главной (владелец: «адаптируй
   * под другие страницы»). Снег, свет в окнах и техника дорисованы нейросетью по
   * настоящим снимкам курорта; домики, горка, топчан и хребет — свои. Кадры
   * шапок меняются на летние сами (lib/winter-photos.ts); фотогалереи не тронуты.
   */
  winterBuggy: {
    src: "/images/resort/winter-2026/buggy.jpg",
    localSrc: "/images/resort/winter-2026/buggy.jpg",
    position: "72% center",
    alt: {
      ru: "Багги с двумя гостями в шлемах едет по снежной трассе под Чимганом вечером",
      uz: "Şlem kiygan ikki mehmon baggida keçqurun Çimyon etagidagi qorli trassada",
      en: "A buggy with two riders in helmets on the snow track below Chimgan at dusk",
    },
  },
  winterBuggyCard: {
    src: "/images/resort/winter-2026/buggy-card.jpg",
    localSrc: "/images/resort/winter-2026/buggy-card.jpg",
    position: "center",
    alt: {
      ru: "Багги с зажжёнными фарами на снежной трассе у домиков A-frame",
      uz: "Faralari yoqilgan baggi A-frame uyçalari yonidagi qorli trassada",
      en: "A buggy with its headlights on, on the snow track by the A-frame cabins",
    },
  },
  winterSnezhok: {
    src: "/images/resort/winter-2026/snezhok.jpg",
    localSrc: "/images/resort/winter-2026/snezhok.jpg",
    position: "70% center",
    alt: {
      ru: "Гость на электро-санках «Снежок» перед домиками A-frame зимним вечером",
      uz: "Mehmon qişki oqşomda A-frame uyçalari oldida «Snejok» elektr çanasida",
      en: "A guest on the “Snezhok” electric sled in front of the A-frame cabins on a winter evening",
    },
  },
  winterSnezhokCard: {
    src: "/images/resort/winter-2026/snezhok-card.jpg",
    localSrc: "/images/resort/winter-2026/snezhok-card.jpg",
    position: "center",
    alt: {
      ru: "Электро-санки «Снежок» с зажжённой фарой на снегу",
      uz: "Farasi yoqilgan «Snejok» elektr çanasi qorda",
      en: "The “Snezhok” electric sled on the snow with its headlight on",
    },
  },
  winterSanki: {
    src: "/images/resort/winter-2026/sanki.jpg",
    localSrc: "/images/resort/winter-2026/sanki.jpg",
    position: "72% center",
    alt: {
      ru: "Взрослый с ребёнком съезжают на санках, впереди домики и заснеженный Чимган",
      uz: "Katta kişi bola bilan çanada tuşmoqda, qarşida uyçalar va qorli Çimyon",
      en: "An adult and a child on a sled, with the cabins and snowy Chimgan ahead",
    },
  },
  winterSankiCard: {
    src: "/images/resort/winter-2026/sanki-card.jpg",
    localSrc: "/images/resort/winter-2026/sanki-card.jpg",
    position: "62% center",
    alt: {
      ru: "Взрослый и ребёнок в шапках сидят на деревянных санках на снежном склоне",
      uz: "Şapkali katta kişi va bola qorli yonbağirda yoğoç çanada ötiribdi",
      en: "An adult and a child in woolly hats sitting on a wooden sled on a snowy slope",
    },
  },
  winterTopchan: {
    src: "/images/resort/winter-2026/topchan.jpg",
    localSrc: "/images/resort/winter-2026/topchan.jpg",
    position: "78% center",
    alt: {
      ru: "Крытый топчан с занавесями и тёплым светом среди снега, рядом мангал",
      uz: "Qor orasida pardali, iliq çiroqli yopiq topçan, yonida mangal",
      en: "A covered topchan with curtains and warm light in the snow, a grill beside it",
    },
  },
  winterTopchanCard: {
    src: "/images/resort/winter-2026/topchan-card.jpg",
    localSrc: "/images/resort/winter-2026/topchan-card.jpg",
    position: "60% center",
    alt: {
      ru: "Топчан с курпачами и накрытым столом зимним вечером",
      uz: "Qişki oqşomda kurpaçali va dasturxonli topçan",
      en: "A topchan with kurpacha cushions and a laid table on a winter evening",
    },
  },
  winterTubing: {
    src: "/images/resort/winter-2026/tubing.jpg",
    localSrc: "/images/resort/winter-2026/tubing.jpg",
    position: "center 70%",
    alt: {
      ru: "Две дорожки тюбинг-горки с подсветкой в снегу, вдали домики и Чимган",
      uz: "Qor orasida yoritilgan tyubing tepaligining ikki yölagi, uzoqda uyçalar va Çimyon",
      en: "The two lit lanes of the tubing hill in the snow, cabins and Chimgan beyond",
    },
  },
  winterChalets: {
    src: "/images/resort/winter-2026/chalets.jpg",
    localSrc: "/images/resort/winter-2026/chalets.jpg",
    position: "72% center",
    alt: {
      ru: "Шале со светом в окнах под снегом, за ними Чимган",
      uz: "Qor ostidagi, derazalari yoritilgan şalelar, ortida Çimyon",
      en: "Chalets with lit windows under snow, Chimgan behind them",
    },
  },
  winterAframes: {
    src: "/images/resort/winter-2026/aframes.jpg",
    localSrc: "/images/resort/winter-2026/aframes.jpg",
    position: "64% center",
    alt: {
      ru: "Домики A-frame со светом в окнах под заснеженным Чимганом",
      uz: "Qorli Çimyon etagida derazalari yoritilgan A-frame uyçalari",
      en: "A-frame cabins with lit windows below snowy Chimgan",
    },
  },
  winterAframesPeak: {
    src: "/images/resort/winter-2026/aframes-peak.jpg",
    localSrc: "/images/resort/winter-2026/aframes-peak.jpg",
    position: "52% center",
    alt: {
      ru: "Домики 108 и 109 под снежным хребтом Чимгана зимним вечером",
      uz: "Qişki oqşomda Çimyonning qorli tizmasi etagidagi 108 va 109-uyçalar",
      en: "Cabins 108 and 109 below the snowy Chimgan ridge on a winter evening",
    },
  },
  winterChimgan: {
    src: "/images/resort/winter-2026/chimgan.jpg",
    localSrc: "/images/resort/winter-2026/chimgan.jpg",
    position: "58% center",
    alt: {
      ru: "Заснеженный Чимган на закате, внизу горят окна домиков",
      uz: "Quyoş botişida qorli Çimyon, pastda uyçalar derazalari yonib turibdi",
      en: "Snowy Chimgan at sunset with cabin windows glowing below",
    },
  },
  /* ── Сцены главной (30.12.2026): вход в домики и «Один день в горах» ──
   * door-*.jpg — крупная обрезка зимних кадров aframes-peak и chalets, чтобы
   * при приближении к двери снимок не мылился. */
  doorAframeWinter: {
    src: "/images/resort/winter-2026/door-aframe.jpg",
    localSrc: "/images/resort/winter-2026/door-aframe.jpg",
    position: "center",
    alt: {
      ru: "Домик A-frame зимним вечером: свет за стеклянной дверью",
      uz: "Qişki oqşomda A-frame uyçasi: şişa eşik ortida çiroq",
      en: "An A-frame cabin on a winter evening, light behind the glass door",
    },
  },
  doorChaletWinter: {
    src: "/images/resort/winter-2026/door-chalet.jpg",
    localSrc: "/images/resort/winter-2026/door-chalet.jpg",
    position: "center",
    alt: {
      ru: "Шале под снегом: терраса и свет в окнах",
      uz: "Qor ostidagi şale: terrasa va derazalardagi çiroq",
      en: "A chalet under snow: the terrace and lit windows",
    },
  },
  tubingRide: {
    src: "/images/resort/tubing-vecher/tubing-ride.webp",
    localSrc: "/images/resort/tubing-vecher/tubing-ride.webp",
    position: "center",
    alt: {
      ru: "Спуск вдвоём по радужной трассе тюбинг-горки",
      uz: "Tyubing tepaligining kamalak trassasida ikki kişilik uçiş",
      en: "Two riders on the rainbow track of the tubing hill",
    },
  },
  restBreakfast: {
    src: "/images/restaurant/story/breakfast-hot.jpg",
    localSrc: "/images/restaurant/story/breakfast-hot.jpg",
    position: "center",
    alt: {
      ru: "Горячее на завтраке в ресторане курорта",
      uz: "Kurort restoranidagi nonuşta: issiq taomlar",
      en: "Hot dishes at breakfast in the resort restaurant",
    },
  },
  restKebab: {
    src: "/images/restaurant/story/lula-kebab.jpg",
    localSrc: "/images/restaurant/story/lula-kebab.jpg",
    position: "center",
    alt: { ru: "Люля-кебаб на лаваше", uz: "Lavaş ustida lyulya-kabob", en: "Lula kebab on lavash" },
  },
  restHall: {
    src: "/images/restaurant/story/hall-mountain-windows.jpg",
    localSrc: "/images/restaurant/story/hall-mountain-windows.jpg",
    position: "center",
    alt: {
      ru: "Зал ресторана вечером: лампы над столами и горы в окнах",
      uz: "Keçki restoran zali: stollar ustida çiroqlar, derazalarda toğlar",
      en: "The restaurant hall in the evening: lamps over the tables, mountains in the windows",
    },
  },
  tubingTubesTrack: {
    src: "/images/resort/tubing-2026-08/tubes-and-track.jpg",
    localSrc: "/images/resort/tubing-2026-08/tubes-and-track.jpg",
    position: "center",
    alt: {
      ru: "Стойка с тюбингами на старте и трасса за ней",
      uz: "Startdagi tyubinglar javoni va orqasidagi trassa",
      en: "The rack of tubes at the top, with the track behind it",
    },
  },
  tubingTubesCanopy: {
    src: "/images/resort/tubing-2026-08/tubes-canopy.jpg",
    localSrc: "/images/resort/tubing-2026-08/tubes-canopy.jpg",
    position: "center",
    alt: {
      ru: "Тюбинги под навесом на пункте выдачи",
      uz: "Tyubing beriladigan joyda soyabon ostidagi tyubinglar",
      en: "Tubes stacked under the canopy at the handout point",
    },
  },
  tubingTubesStacked: {
    src: "/images/resort/tubing-2026-08/tubes-stacked.jpg",
    localSrc: "/images/resort/tubing-2026-08/tubes-stacked.jpg",
    position: "center",
    alt: {
      ru: "Штабели тюбингов, за ними горы",
      uz: "Tyubinglar uyumi, orqasida toğlar",
      en: "Stacks of tubes with the mountains behind",
    },
  },
  cableCars: {
    src: "/images/resort/kanatnaya_doroga.jpg",
    localSrc: "/images/resort/kanatnaya_doroga.jpg",
    position: "center",
    alt: {
      ru: "Канатные дороги Чимгана",
      uz: "Çimyon kanat yöllari",
      en: "Chimgan cable cars",
    },
  },
  mountainWalks: {
    src: "/images/resort/gorniy_progulki.jpg",
    localSrc: "/images/resort/gorniy_progulki.jpg",
    position: "center",
    alt: {
      ru: "Горные прогулки от территории курорта",
      uz: "Kurort hududidan toğ sayrlari",
      en: "Mountain walks from the resort",
    },
  },
  horseRiding: {
    src: "/images/resort/konniy_progulka.webp",
    localSrc: "/images/resort/konniy_progulka.webp",
    position: "center",
    alt: {
      ru: "Конные прогулки в горах",
      uz: "Toğlarda ot miniş",
      en: "Horse riding in the mountains",
    },
  },

  /* ── Юрта, фото владельца 10.12.2026 (scripts/import-yurt.js) ─────────────
   * Двенадцать снимков с телефона, все вертикальные 9:16, все изнутри плюс
   * один вид с террасы; опубликованы десять (почему не два — в импортёре).
   * Снимка юрты СНАРУЖИ нет — когда придёт, ему место первым в карточке.
   *
   * На экране телевизора в кадрах — видео с огнём: это не камин, и в
   * подписях его камином не называть.
   *
   * position подобраны по пробным обрезкам: карточка и шапка страницы режут
   * 9:16 до 4:3 и 2:1, центр съедает то, ради чего кадр снят.
   * ────────────────────────────────────────────────────────────────────── */
  yurtBedCrown: {
    src: "/images/resort/yurt-2026-12/yurt-bed-crown.jpg",
    localSrc: "/images/resort/yurt-2026-12/yurt-bed-crown.jpg",
    // Карточка и шапка /nomera/yurt. Выше центра: низ кадра всё равно уходит
    // под затемнение с заголовком, а в верхней половине — купол и жерди,
    // то, по чему юрту узнают.
    position: "center 30%",
    alt: {
      ru: "Кровать под деревянным куполом юрты",
      uz: "Yurtaning yoğoç gumbazi ostidagi karavot",
      en: "The bed beneath the yurt's timber crown",
    },
  },
  yurtBedTerraceDoor: {
    src: "/images/resort/yurt-2026-12/yurt-bed-terrace-door.jpg",
    localSrc: "/images/resort/yurt-2026-12/yurt-bed-terrace-door.jpg",
    position: "center",
    alt: {
      ru: "Кровать и стеклянная дверь на террасу с видом на заснеженные холмы",
      uz: "Karavot va qorli tepaliklarga qaragan terrasaga çiqiladigan şişa eşik",
      en: "The bed and a glass door onto the terrace, snowy hills beyond",
    },
  },
  yurtBedCurtains: {
    src: "/images/resort/yurt-2026-12/yurt-bed-curtains.jpg",
    localSrc: "/images/resort/yurt-2026-12/yurt-bed-curtains.jpg",
    position: "center",
    alt: {
      ru: "Кровать, торшер и шторы у выхода на террасу",
      uz: "Karavot, torşer va terrasa eşigidagi pardalar",
      en: "The bed, a floor lamp and curtains over the terrace doors",
    },
  },
  yurtBedTv: {
    src: "/images/resort/yurt-2026-12/yurt-bed-tv.jpg",
    localSrc: "/images/resort/yurt-2026-12/yurt-bed-tv.jpg",
    position: "center",
    alt: {
      ru: "Кровать, телевизор и кресло у окна в юрте",
      uz: "Yurtadagi karavot, televizor va deraza yonidagi kreslo",
      en: "The bed, the wall TV and an armchair by the window",
    },
  },
  yurtArmchairsTv: {
    src: "/images/resort/yurt-2026-12/yurt-armchairs-tv.jpg",
    localSrc: "/images/resort/yurt-2026-12/yurt-armchairs-tv.jpg",
    position: "center",
    alt: {
      ru: "Зона отдыха в юрте: два кресла, столик и телевизор",
      uz: "Yurtadagi dam oliş zonasi: ikkita kreslo, stolça va televizor",
      en: "Yurt seating area: two armchairs, a side table and the TV",
    },
  },
  yurtSofaLattice: {
    src: "/images/resort/yurt-2026-12/yurt-sofa-lattice.jpg",
    localSrc: "/images/resort/yurt-2026-12/yurt-sofa-lattice.jpg",
    position: "center",
    alt: {
      ru: "Диван у решётчатой стены юрты рядом с кроватью",
      uz: "Yurtaning panjarali devori yonidagi divan va karavot",
      en: "A sofa against the yurt's lattice wall, beside the bed",
    },
  },
  yurtMinibar: {
    src: "/images/resort/yurt-2026-12/yurt-minibar.jpg",
    localSrc: "/images/resort/yurt-2026-12/yurt-minibar.jpg",
    position: "center",
    alt: {
      ru: "Мини-бар с холодильником, чайник, телефон и шкаф в юрте",
      uz: "Yurtadagi muzlatgiçli mini-bar, çoynak, telefon va şkaf",
      en: "Minibar fridge, kettle, phone and wardrobe in the yurt",
    },
  },
  yurtSinkMirror: {
    src: "/images/resort/yurt-2026-12/yurt-sink-mirror.jpg",
    localSrc: "/images/resort/yurt-2026-12/yurt-sink-mirror.jpg",
    // Чуть ниже центра — чтобы в обрезку вошла раковина, а не только зеркало.
    position: "center 55%",
    alt: {
      ru: "Раковина и зеркало с подсветкой в санузле юрты",
      uz: "Yurta hammomidagi qöl yuvgiç va yoritilgan oyna",
      en: "Washbasin and a lit mirror in the yurt's bathroom",
    },
  },
  yurtShower: {
    src: "/images/resort/yurt-2026-12/yurt-shower.jpg",
    localSrc: "/images/resort/yurt-2026-12/yurt-shower.jpg",
    // Выше центра: по центру обрезка — пустая стена, лейка душа уходит за край.
    position: "center 35%",
    alt: {
      ru: "Душ с тропической лейкой за стеклянной перегородкой",
      uz: "Şişa tösiq ortidagi tropik duş",
      en: "Rain shower behind a glass screen",
    },
  },
  yurtTerraceView: {
    src: "/images/resort/yurt-2026-12/yurt-terrace-view.jpg",
    localSrc: "/images/resort/yurt-2026-12/yurt-terrace-view.jpg",
    // Выше центра: иначе солнце и линия гор уходят за верхний край.
    position: "center 35%",
    alt: {
      ru: "Вид с террасы юрты: заснеженный луг и горы",
      uz: "Yurta terrasasidan manzara: qorli yaylov va toğlar",
      en: "The view from the yurt terrace: a snowy meadow and the mountains",
    },
  },
} satisfies Record<string, ImageAsset>;

/**
 * The full photo archive under the homepage gallery, as keys for <MediaArchive>.
 *
 * This replaces a `galleryImages` array of resolved assets that nothing had
 * imported for some time — the homepage gallery was the six-cell bento mosaic
 * and nothing else, so most of the photography on this site was reachable only
 * from a room page.
 *
 * Order alternates subject and shape deliberately: eleven pool frames in a row
 * read as one photo repeated.
 *
 * 2026-08-04 — this list is now the homepage's REMAINDER, not its superset.
 * It used to hold 31 keys and repeated all twelve frames of the photo strip
 * and six of the eight bento cells, so a guest scrolling the page met the same
 * photographs three times. The operator called it: "что в этой зоне, что в
 * этой зоне — разные фотографии, пусть чтобы дублей не было."
 *
 * So the rule for this file is now: a photo belongs to exactly ONE homepage
 * surface. The premium surfaces pick first — hero, photo strip, pool band,
 * bento mosaic, editorial frames, room and service cards, the five-frame day
 * strip — and whatever is left lands here.
 *
 * Which is why this list is short, and interiors at that. The homepage has 38
 * photo slots above this block, and the repo holds only so many frames that
 * are fit to show — the archive gets the difference. There is no arrangement
 * that fills a large archive AND keeps every frame unique; the shortfall is
 * photography, not layout.
 *
 * That is also why it grew from 7 to 12 on the same day it was written: the
 * operator sent five chalet interiors, one of which (chaletHallBeams) was good
 * enough to take the editorial block off chaletLounge, freeing that frame down
 * here as well. A shoot grows this block and nothing else has to move.
 *
 * The full split lives in `scripts/check-home-photos.js`, which fails if any
 * key ends up on two homepage surfaces.
 */
export const homeGallery = [
  "aframeTerraceRail",
  "chaletBedroomHall",
  "chaletKitchen",
  "galTopchanInside",
  "chaletRobes",
  // aframeBulbs убран владельцем 14.12.2026 («убрать отовсюду»).
  "aframeMinibar",
  "galMangalFire",
  "yurtSinkMirror",
  "galKazanStone",
  "chaletBedroomTwinHall",
  "aframeRobes",
  "chaletBathroom",
  "chaletLinenSafe",
  "aframeBathroom",
  // cableCars was here as "окрестности" filler when this list was down to seven
  // frames. Removed at the operator's request: the cable car is not theirs, and
  // an archive of the resort that ends on somebody else's lift reads as padding.
  // It stays on /place, where the section is explicitly about what is nearby.
] as const satisfies readonly (keyof typeof resortImages)[];

/*
 * Deliberately NOT in the list above, though the files exist and no homepage
 * surface has claimed them:
 *   galMountainView — a grey topchan tent on unlandscaped earth fills the left
 *                     third; it was pulled from the /services cards for that.
 *   galGreenHills   — an empty hillside with nothing of the resort in it.
 *   galKidsSwing    — a stranger on a swing looking at his phone.
 *   galFoodServing  — a hand carrying a plate over bare ground.
 *   galWaiterPlov   — a man carrying a lagman down a half-finished path, with
 *                     turned earth along the right-hand side.
 *   (aframeExterior, aframeLawn, aframeLawnTall, aframeLawnWide были в этом
 *   списке из-за башенного крана и геотекстиля под ногами. 25.08.2026 все
 *   четыре файла заменены кадрами августовской съёмки — стройки в них нет,
 *   запрет снят.)
 * Each was removed from a surface once already for a stated reason, or carries
 * construction the operator has asked us to stop showing. Adding them back here
 * would quietly undo that, so they stay out. They remain registered because the
 * room-page galleries and /place still use some of them in context.
 */
