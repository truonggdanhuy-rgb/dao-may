import { getLocalDateKey } from '../quests/dailyQuests';

export type VillagerSpecies =
  | 'cat'
  | 'fox'
  | 'panda'
  | 'squirrel'
  | 'beaver'
  | 'duck'
  | 'bunny'
  | 'deer'
  | 'otter'
  | 'red_panda';

export type VillagerHeadwear =
  | 'beret'
  | 'scarf'
  | 'bamboo_hat'
  | 'flower_clip'
  | 'leaf_cap'
  | 'sailor_hat'
  | 'glasses'
  | 'straw_ribbon';

export interface VillagerPlotSpec {
  plateau: 'lower' | 'upper';
  houseX: number;
  houseZ: number;
  houseRotY: number;
  roofColor: string;
  wallColor: string;
  trimColor: string;
  doorColor: string;
  flowerColor: string;
  patrolWaypoints: [number, number][];
}

export interface VillagerSpec {
  id: string;
  name: string;
  species: VillagerSpecies;
  speciesLabel: string;
  personality: string;
  catchphrase: string;
  hobby: string;
  areaLabel: string;
  bio: string;
  accentColor: string;
  furColor: string;
  secondaryColor: string;
  outfitColor: string;
  headwear: VillagerHeadwear;
  favoriteGiftIds: string[];
  favoriteHint: string;
  greetings: string[];
  idleLines: string[];
  lovedGiftLine: string;
  likedGiftLine: string;
  plot: VillagerPlotSpec;
}

export interface VillagerFriendshipEntry {
  points: number; // 0..100 (each 20 pts = 1 heart, max 5 hearts)
  lastTalkDate: string | null;
  lastGiftDate: string | null;
  giftsGivenCount: number;
}

/**
 * 10 distinct animal villagers living in cozy cottages across Sky Island (Lower + Upper).
 * Every cottage plot is placed strictly clear of water, roads, plazas, West Park & Bamboo Onsen.
 */
export const VILLAGER_CATALOG: VillagerSpec[] = [
  {
    id: 'v_meo_muop',
    name: 'Mèo Mướp Mun',
    species: 'cat',
    speciesLabel: 'Mèo Mướp',
    personality: 'Thư thái & hay mơ mộng',
    catchphrase: 'mlem~',
    hobby: 'Ngủ trưa bên cửa sổ & đếm mây trôi',
    areaLabel: 'Đồng Cỏ Đông (Đảo Dưới)',
    bio: 'Chú mèo mướp vằn nâu thích nằm phơi nắng bên suối đảo dưới, luôn pha sẵn ấm trà hoa cúc chờ khách ghé chơi.',
    accentColor: '#D97706',
    furColor: '#E8A55C',
    secondaryColor: '#FFF3E0',
    outfitColor: '#3B7A6C',
    headwear: 'scarf',
    favoriteGiftIds: ['ing_milk', 'ing_strawberry', 'dish_berry_crepe'],
    favoriteHint: 'Thích Sữa tươi, Dâu tây hoặc Bánh Crepe Quả Mọng',
    greetings: [
      'Meow~ Hôm nay gió đảo dưới mát rượi quá bạn ơi, mlem~!',
      'Mình vừa ngắm mấy chú vịt bơi dưới suối xong nè, mlem~',
    ],
    idleLines: [
      'Cỏ ở đồng phía Đông mềm êm như đệm bông ấy. Có rảnh nhớ sang trò chuyện với mình nhé!',
      'Nghe đồn đường lát hoa anh đào ở Thung Lũng nhìn từ trên mây xuống đẹp lắm đó, mlem~',
    ],
    lovedGiftLine: 'Ui chao!! Đúng món tủ của mình luôn rồi, thơm ngậy quá đi mất, mlem~!!',
    likedGiftLine: 'Cảm ơn bạn dễ thương nha, mình sẽ cất cẩn thận trong bếp nhỏ!',
    plot: {
      plateau: 'lower',
      houseX: 7.4,
      houseZ: -0.2,
      houseRotY: -1.45,
      roofColor: '#D97B4A',
      wallColor: '#FFF8EB',
      trimColor: '#8B5A3C',
      doorColor: '#4A8975',
      flowerColor: '#FBBF24',
      patrolWaypoints: [
        [5.5, 0.2],
        [6.1, 2.2],
        [3.8, 2.5],
        [4.8, -0.4],
      ],
    },
  },
  {
    id: 'v_cao_bac',
    name: 'Cáo Bạc Tuyết',
    species: 'fox',
    speciesLabel: 'Cáo Bạc',
    personality: 'Điềm đạm & tinh tế',
    catchphrase: 'hừm hừm~',
    hobby: 'Ghi chép sao đêm & vẽ bản đồ gió',
    areaLabel: 'Bờ Suối Tây Nam (Thung Lũng Trên)',
    bio: 'Nàng cáo bạc thanh lịch thích nghe tiếng suối chảy gần cầu gỗ tầng trên và sưu tập đá khoáng lấp lánh.',
    accentColor: '#6366F1',
    furColor: '#CBD5E1',
    secondaryColor: '#F8FAFC',
    outfitColor: '#4338CA',
    headwear: 'glasses',
    favoriteGiftIds: ['ing_berry', 'ing_tulip_white', 'dish_jam_tea_set'],
    favoriteHint: 'Thích Quả mọng rừng, Tulip Trắng hoặc Set Trà Mứt',
    greetings: [
      'Chào bạn lữ hành, bầu trời hôm nay trong vắt để ngắm cảnh đấy, hừm hừm~',
      'Tiếng thác đổ ngay bên nhà nghe rất dịu tâm trí, bạn có thấy vậy không?',
    ],
    idleLines: [
      'Mình hay dạo gần cầu gỗ để cảm nhận luồng gió mây từ Công Viên Tây thổi sang.',
      'Nếu bạn thích decor, đừng quên thử thay đổi mẫu cầu gỗ bên Thung Lũng nhé!',
    ],
    lovedGiftLine: 'Tuyệt tác thật sự! Quả đúng người có gu thẩm mỹ tinh tế, hừm hừm~!',
    likedGiftLine: 'Thật chu đáo, món quà này khiến buổi chiều của ta rạng rỡ hẳn lên.',
    plot: {
      plateau: 'upper',
      houseX: -8.4,
      houseZ: -18.8,
      houseRotY: 0.72,
      roofColor: '#5B67B2',
      wallColor: '#F4F6FC',
      trimColor: '#475569',
      doorColor: '#7C3AED',
      flowerColor: '#A78BFA',
      patrolWaypoints: [
        [-6.6, -18.6],
        [-7.2, -21.2],
        [-9.2, -21.5],
        [-8.0, -16.8],
      ],
    },
  },
  {
    id: 'v_gau_truc',
    name: 'Gấu Trúc Măng Non',
    species: 'panda',
    speciesLabel: 'Gấu Trúc',
    personality: 'Hiền lành & mê ẩm thực',
    catchphrase: 'rộp rộp~',
    hobby: 'Gặm măng non & ngâm mình suối Onsen',
    areaLabel: 'Cận Rừng Tre Đỉnh Mây',
    bio: 'Chú gấu trúc tròn xoe chuyển đến sát Rừng Tre để sáng nào cũng hít thở mùi trúc xanh và thưởng thức trà nóng.',
    accentColor: '#16A34A',
    furColor: '#F8FAFC',
    secondaryColor: '#1E293B',
    outfitColor: '#4D7C0F',
    headwear: 'bamboo_hat',
    favoriteGiftIds: ['mat_bamboo_shoot', 'mat_bamboo', 'dish_honey_pancake'],
    favoriteHint: 'Thích Măng tươi, Tre xanh hoặc Bánh Kếp Mật Ong',
    greetings: [
      'Chào người bạn tốt! Mới sáng mình đã đi nhặt được mấy búp măng tươi nè, rộp rộp~',
      'Lên đỉnh Onsen ngâm nước ấm hồi cả Thể lực lẫn Vui vẻ thích lắm luôn á!',
    ],
    idleLines: [
      'Tre ở rừng phía Đông Bắc có mùi thơm dịu lắm, dùng chế tạo nội thất Nhật cực đẹp!',
      'Hôm nào mệt quá cứ chạy lên suối nước nóng nghỉ ngơi với mình nha, rộp rộp~',
    ],
    lovedGiftLine: 'Ối giồi ôi!! Măng tre ngon nhức nách luôn bạn ơi, rộp rộp~!!',
    likedGiftLine: 'Hihi cảm ơn bạn nhiều nha, bụng mình lại thấy ấm áp rồi!',
    plot: {
      plateau: 'upper',
      houseX: 7.2,
      houseZ: -47.2,
      houseRotY: -0.38,
      roofColor: '#4E8C54',
      wallColor: '#FAF7ED',
      trimColor: '#5C4033',
      doorColor: '#65A30D',
      flowerColor: '#84CC16',
      patrolWaypoints: [
        [6.8, -44.6],
        [9.2, -45.5],
        [9.8, -48.6],
        [5.4, -48.8],
      ],
    },
  },
  {
    id: 'v_soc_do',
    name: 'Sóc Đỏ Hạt Dẻ',
    species: 'squirrel',
    speciesLabel: 'Sóc Đỏ',
    personality: 'Năng động & thích sưu tầm',
    catchphrase: 'chít chít!',
    hobby: 'Leo cây hái táo & xếp gọn kho hạt',
    areaLabel: 'Vườn Bắc Đồi Anh Đào',
    bio: 'Cô bạn sóc đỏ nhanh nhẹn nhất đảo! Luôn tất bật gom táo đỏ, mật ong và kể chuyện phiêu lưu khắp cánh đồng.',
    accentColor: '#EA580C',
    furColor: '#C2592B',
    secondaryColor: '#FDE6CC',
    outfitColor: '#D97706',
    headwear: 'leaf_cap',
    favoriteGiftIds: ['ing_apple', 'ing_honey', 'ing_carrot'],
    favoriteHint: 'Thích Táo đỏ, Mật ong hoặc Cà rốt',
    greetings: [
      'Chít chít! Bạn đi thu hoạch được nhiều thứ hay ho không nè?',
      'Hôm nay mình chạy bộ tận 3 vòng quanh đồng cỏ luôn đó, chít chít!',
    ],
    idleLines: [
      'Gần đây có nhiều bụi hoa đẹp lắm, ong bướm bay rợp trời luôn!',
      'Mỗi khi buồn ngủ, chỉ cần cắn một miếng táo giòn là tỉnh táo tức thì!',
    ],
    lovedGiftLine: 'Woa woa!! Món này ngon xuất sắc, mình nhảy tưng tưng luôn nè, chít chít!!',
    likedGiftLine: 'Cảm ơn bạn nha! Tớ cất ngay vào rương kho báu mùa thu đây!',
    plot: {
      plateau: 'upper',
      houseX: 2.6,
      houseZ: -42.2,
      houseRotY: 0.25,
      roofColor: '#D46032',
      wallColor: '#FFF5E6',
      trimColor: '#7C4321',
      doorColor: '#EA580C',
      flowerColor: '#FB923C',
      patrolWaypoints: [
        [2.2, -39.5],
        [4.8, -40.2],
        [4.4, -43.5],
        [0.8, -41.5],
      ],
    },
  },
  {
    id: 'v_hai_ly',
    name: 'Hải Ly Gỗ Sồi',
    species: 'beaver',
    speciesLabel: 'Hải Ly',
    personality: 'Cần cù & khéo tay',
    catchphrase: 'cộp cộp!',
    hobby: 'Đóng cầu gỗ & lát đường sân vườn',
    areaLabel: 'Ngã Ba Suối Trên',
    bio: 'Kỹ sư cầu đường nghiệp dư của Đảo Mây. Anh chàng hải ly mê mẩn việc thiết kế các mẫu cầu gỗ và lối đi bộ xinh xắn.',
    accentColor: '#9A5B32',
    furColor: '#8B5A3C',
    secondaryColor: '#EBD4BA',
    outfitColor: '#0F766E',
    headwear: 'straw_ribbon',
    favoriteGiftIds: ['mat_wood', 'mat_stone', 'dish_pumpkin_soup'],
    favoriteHint: 'Thích Gỗ thông mây, Đá khoáng hoặc Súp bí ngô',
    greetings: [
      'Cộp cộp! Kết cấu cầu gỗ ở Thung Lũng chắc chắn lắm, bạn thử qua đổi kiểu xem!',
      'Đường đất hay đá cuội nối từ nhà ra vườn sẽ giúp bước chân gọn gàng hơn nhiều.',
    ],
    idleLines: [
      'Bí quyết làm cầu đẹp là độ cong vừa phải và thanh vịn thật mịn tay, cộp cộp!',
      'Nếu thiếu gỗ đá, cứ vác rìu với cuốc quanh đồi một vòng là có ngay!',
    ],
    lovedGiftLine: 'Ái chà! Nguyên liệu hạng nhất đây rồi, tớ đóng thêm chục cây cầu nữa cũng được!',
    likedGiftLine: 'Cảm ơn người anh em! Rất hữu ích cho xưởng mộc nhỏ của tớ!',
    plot: {
      plateau: 'upper',
      houseX: -2.6,
      houseZ: -29.2,
      houseRotY: 0.55,
      roofColor: '#8C5835',
      wallColor: '#F8EFE0',
      trimColor: '#4A3222',
      doorColor: '#0D9488',
      flowerColor: '#F59E0B',
      patrolWaypoints: [
        [-2.8, -26.4],
        [-0.8, -27.2],
        [-1.0, -31.5],
        [-4.2, -30.5],
      ],
    },
  },
  {
    id: 'v_vit_trang',
    name: 'Vịt Trắng Mũ Thủy Thủ',
    species: 'duck',
    speciesLabel: 'Vịt Trắng',
    personality: 'Vui tính & hay hát nghêu ngao',
    catchphrase: 'cạp cạp!',
    hobby: 'Bơi lội đón gió biển & sưu tầm vỏ sò',
    areaLabel: 'Mặt Tiền Nam Thị Trấn',
    bio: 'Bé vịt trắng tinh đội mũ thủy thủ, thích đứng gần lối lên dây leo để đón những cơn gió mát lành từ biển mây.',
    accentColor: '#0284C7',
    furColor: '#FFFFFF',
    secondaryColor: '#F59E0B',
    outfitColor: '#1D4ED8',
    headwear: 'sailor_hat',
    favoriteGiftIds: ['ing_coconut', 'dish_coconut_ice_cream', 'dish_coconut_jelly'],
    favoriteHint: 'Thích Dừa tươi, Kem Dừa hoặc Thạch Dừa',
    greetings: [
      'Cạp cạp! Gió hôm nay thổi từ Đảo San Hô về mát rười rượi luôn!',
      'Bạn có hay đi thuyền mây sang Đảo San Hô bắt sao biển không thế, cạp cạp?',
    ],
    idleLines: [
      'Mình đang tập bài hát mới về những đám mây bồng bềnh nè, nghe thử không?',
      'Nhà mình sát lối lên dây leo nên lúc nào cũng nhộn nhịp tiếng cười nói!',
    ],
    lovedGiftLine: 'Cạp cạp cạp!! Mát lạnh sảng khoái quá chừng, cảm ơn bạn yêu nhất trên đời!!',
    likedGiftLine: 'Oa cảm ơn nha! Bạn thật biết chiều lòng vịt con đó, cạp cạp!',
    plot: {
      plateau: 'upper',
      houseX: 1.2,
      houseZ: -16.2,
      houseRotY: 0.12,
      roofColor: '#3B82C4',
      wallColor: '#FFFFFF',
      trimColor: '#1E40AF',
      doorColor: '#F59E0B',
      flowerColor: '#38BDF8',
      patrolWaypoints: [
        [2.5, -14.2],
        [4.2, -16.4],
        [0.4, -18.8],
        [-0.8, -15.6],
      ],
    },
  },
  {
    id: 'v_tho_xam',
    name: 'Thỏ Xám Bông',
    species: 'bunny',
    speciesLabel: 'Thỏ Xám',
    personality: 'Dịu dàng & yêu hoa cỏ',
    catchphrase: 'phập phồng~',
    hobby: 'Trồng hoa tulip & pha trà hoa nhài',
    areaLabel: 'Cổng Nam Quảng Trường',
    bio: 'Cô thỏ lông xám tro mềm mượt, mê những khóm hoa pastel và thích ngồi trò chuyện gần quán ăn thơm lừng.',
    accentColor: '#EC4899',
    furColor: '#C4C9D4',
    secondaryColor: '#FBCFE8',
    outfitColor: '#DB2777',
    headwear: 'flower_clip',
    favoriteGiftIds: ['ing_tulip_red', 'ing_rose_red', 'ing_strawberry'],
    favoriteHint: 'Thích Tulip Đỏ, Hồng Đỏ hoặc Dâu tây',
    greetings: [
      'Chào bạn nè, bông hoa trên tai mình hôm nay nở xinh không, phập phồng~',
      'Mùi bánh mì từ tiệm Coco bay sang thơm cả khu vườn luôn ấy!',
    ],
    idleLines: [
      'Đường hoa anh đào mà lát dọc theo lối vào nhà thì lãng mạn biết mấy nhỉ!',
      'Tặng hoa cho hàng xóm là cách dễ nhất để mọi người thân nhau hơn đó~',
    ],
    lovedGiftLine: 'Ôi xinh xắn ngọt ngào quá đi mất! Tim mình rung rinh luôn rồi, phập phồng~!!',
    likedGiftLine: 'Hihi cảm ơn bạn nhiều lắm, mình sẽ cắm vào chiếc bình đẹp nhất!',
    plot: {
      plateau: 'upper',
      houseX: 8.6,
      houseZ: -15.6,
      houseRotY: -0.15,
      roofColor: '#E07AA2',
      wallColor: '#FFF7FA',
      trimColor: '#9D4E6C',
      doorColor: '#EC4899',
      flowerColor: '#F472B6',
      patrolWaypoints: [
        [7.2, -13.6],
        [10.8, -13.8],
        [10.6, -17.4],
        [6.8, -16.8],
      ],
    },
  },
  {
    id: 'v_nai_sao',
    name: 'Nai Sao Mùa Thu',
    species: 'deer',
    speciesLabel: 'Nai Sao',
    personality: 'Nghệ sĩ & trầm lắng',
    catchphrase: 'rì rào~',
    hobby: 'Vẽ tranh màu nước & ngắm thung lũng anh đào',
    areaLabel: 'Thảo Nguyên Tây Bắc',
    bio: 'Chú nai có đốm sao trắng sống gần Triển lãm Mây và đồi hoa anh đào, thường mang theo cọ vẽ ghi lại sắc trời.',
    accentColor: '#B45309',
    furColor: '#C6844E',
    secondaryColor: '#FFF5E1',
    outfitColor: '#78350F',
    headwear: 'beret',
    favoriteGiftIds: ['ing_tulip_yellow', 'ing_pumpkin', 'mushroom_golden_trumpet'],
    favoriteHint: 'Thích Tulip Vàng, Bí ngô hoặc Nấm Kèn Vàng',
    greetings: [
      'Chào người bạn nghệ sĩ, sắc nắng chiều nay hợp để vẽ tranh lắm đấy, rì rào~',
      'Đứng trên đồi hoa anh đào nhìn xuống cả thị trấn trông như một bức bưu thiếp!',
    ],
    idleLines: [
      'Gần đây có Triển Lãm Mây và Trung Tâm Hóa Thạch rất nhiều điều thú vị.',
      'Mỗi mùa gió đi qua lại mang tới một bảng màu mới cho khu rừng tây bắc.',
    ],
    lovedGiftLine: 'Nguồn cảm hứng vô tận đây rồi! Cảm ơn bạn đã mang ánh nắng tới cho tôi, rì rào~',
    likedGiftLine: 'Một món quà đầy chất thơ. Tôi rất trân trọng tấm lòng của bạn.',
    plot: {
      plateau: 'upper',
      houseX: -23.2,
      houseZ: -48.0,
      houseRotY: 0.55,
      roofColor: '#B85D3B',
      wallColor: '#FAF3E6',
      trimColor: '#6E3B23',
      doorColor: '#B45309',
      flowerColor: '#FBBF24',
      patrolWaypoints: [
        [-21.2, -46.8],
        [-24.2, -45.5],
        [-25.4, -49.5],
        [-20.8, -50.2],
      ],
    },
  },
  {
    id: 'v_rai_ca',
    name: 'Rái Cá Sóng Nhỏ',
    species: 'otter',
    speciesLabel: 'Rái Cá',
    personality: 'Hòa đồng & tò mò',
    catchphrase: 'tõm tõm~',
    hobby: 'Tìm đá cuội tròn & câu cá sông mây',
    areaLabel: 'Bãi Cỏ Rìa Đông Nam',
    bio: 'Anh bạn rái cá vui vẻ thích sưu tầm từng viên sỏi nhẵn thín và cổ vũ bạn mỗi lần câu được cá hiếm.',
    accentColor: '#0D9488',
    furColor: '#7C5E48',
    secondaryColor: '#EDE0CE',
    outfitColor: '#0E7490',
    headwear: 'scarf',
    favoriteGiftIds: ['ing_tomato', 'ing_milk', 'dish_tomato_egg'],
    favoriteHint: 'Thích Cà chua, Sữa tươi hoặc Trứng Chưng Cà Chua',
    greetings: [
      'Tõm tõm~ Hôm nay đi câu được cá bự nào chưa bạn ơi?',
      'Mình lúc nào cũng giắt theo viên đá cuội may mắn trong túi áo nè!',
    ],
    idleLines: [
      'Ở gần tiệm Tạp Hóa và Phụ Kiện lúc nào cũng thơm mùi kẹo ngọt với len mới.',
      'Nếu bạn lát đường đá cuội ngoài trang trại, chắc nhìn giống thị trấn ven biển lắm đó!',
    ],
    lovedGiftLine: 'Ồ yeah!! Đúng thứ mình tìm kiếm cả tuần nay, sung sướng quá, tõm tõm~!!',
    likedGiftLine: 'Hehe cảm ơn bạn chí cốt nha! Nào rảnh đi dạo cùng mình tiếp nhé!',
    plot: {
      plateau: 'upper',
      houseX: 13.2,
      houseZ: -15.6,
      houseRotY: -0.35,
      roofColor: '#2B8E82',
      wallColor: '#F4FBF9',
      trimColor: '#3B5E5A',
      doorColor: '#0284C7',
      flowerColor: '#2DD4BF',
      patrolWaypoints: [
        [12.0, -13.6],
        [14.8, -14.0],
        [14.8, -17.4],
        [11.4, -17.0],
      ],
    },
  },
  {
    id: 'v_gau_do',
    name: 'Gấu Đỏ Hạt Thông',
    species: 'red_panda',
    speciesLabel: 'Gấu Trúc Đỏ',
    personality: 'Ấm áp & chu đáo',
    catchphrase: 'khò khò~',
    hobby: 'Ủ trà thảo mộc & chăm sóc sinh vật bé',
    areaLabel: 'Bãi Cỏ Cổng Rừng Tre Đông',
    bio: 'Bé gấu trúc đỏ có chiếc đuôi sọc bông xù, sống gần tiệm Trứng Sinh Vật để sáng nào cũng chào hỏi các bé thú mới nở.',
    accentColor: '#E11D48',
    furColor: '#C84B2A',
    secondaryColor: '#FFF1E0',
    outfitColor: '#9F1239',
    headwear: 'beret',
    favoriteGiftIds: ['ing_honey', 'ing_flour', 'dish_apple_pie'],
    favoriteHint: 'Thích Mật ong, Bột mì hoặc Bánh Táo Nướng',
    greetings: [
      'Chào buổi sáng ấm áp nhé~ Bạn đã cho mấy bé trứng sinh vật ăn chưa nè, khò khò~',
      'Chiếc đuôi xù của mình mùa gió mát ôm sướng lắm luôn đó!',
    ],
    idleLines: [
      'Từ nhà mình đi bộ lên Suối Nước Nóng chỉ mất vài bước chân thôi à.',
      'Chúc bạn có một ngày thật bình yên và thu hoạch bội thu trên Đảo Mây nhé!',
    ],
    lovedGiftLine: 'Trời ơi ấm lòng quá đi!! Ngon ngọt tan chảy luôn bạn ơi, khò khò~!!',
    likedGiftLine: 'Cảm ơn bạn thật nhiều! Chúc bạn luôn gặp nhiều may mắn nha!',
    plot: {
      plateau: 'upper',
      houseX: 26.4,
      houseZ: -42.8,
      houseRotY: -0.68,
      roofColor: '#C4455B',
      wallColor: '#FFF6F0',
      trimColor: '#6D2E3B',
      doorColor: '#E11D48',
      flowerColor: '#FB7185',
      patrolWaypoints: [
        [24.4, -41.5],
        [27.8, -42.2],
        [26.5, -45.6],
        [23.5, -44.2],
      ],
    },
  },
];

export const VILLAGER_BY_ID: Record<string, VillagerSpec> = Object.fromEntries(
  VILLAGER_CATALOG.map((v) => [v.id, v]),
);

export function getVillagerById(id: string | null | undefined): VillagerSpec | undefined {
  if (!id) return undefined;
  return VILLAGER_BY_ID[id];
}

export function getVillagerHearts(points: number): number {
  return Math.max(0, Math.min(5, Math.floor(Math.max(0, points) / 20)));
}

export function getDefaultVillagerFriendship(): VillagerFriendshipEntry {
  return {
    points: 10,
    lastTalkDate: null,
    lastGiftDate: null,
    giftsGivenCount: 0,
  };
}

export function evaluateVillagerGift(
  villager: VillagerSpec,
  itemId: string,
): { loved: boolean; pointsGain: number; xuBonus: number; reaction: string } {
  const loved = villager.favoriteGiftIds.includes(itemId);
  return {
    loved,
    pointsGain: loved ? 25 : 12,
    xuBonus: loved ? 12 : 5,
    reaction: loved ? villager.lovedGiftLine : villager.likedGiftLine,
  };
}

export function pickVillagerDialogue(
  villager: VillagerSpec,
  entry: VillagerFriendshipEntry,
  seed: number,
): string {
  const today = getLocalDateKey();
  const pool =
    entry.lastTalkDate !== today
      ? villager.greetings
      : [...villager.greetings, ...villager.idleLines];
  const idx = Math.abs(Math.floor(seed)) % pool.length;
  return pool[idx];
}
