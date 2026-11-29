import type { Locale, PreviewMessage, PreviewMessageKind } from '../types/theme';

let messageSeq = 1;

function nextId(prefix: string): string {
  messageSeq += 1;
  return `${prefix}-${Date.now()}-${messageSeq}`;
}

function nowTimeString(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

type MessageTemplate = Omit<PreviewMessage, 'id' | 'timestamp'>;

export const SAMPLE_MESSAGES: readonly PreviewMessage[] = [
  {
    id: 'init-1',
    kind: 'owner',
    authorName: 'Rizky Pratama',
    authorType: 'owner',
    avatarColor: '#F59E0B',
    avatarInitials: 'RP',
    timestamp: '20:01',
    message: 'yo welcome in guys, glad you could make it tonight',
    messageByLocale: {
      en: 'yo welcome in guys, glad you could make it tonight',
      id: 'haloo semua, makasih ya udah pada mampir malem ini',
    },
    hasEmote: true,
  },
  {
    id: 'init-2',
    kind: 'moderator',
    authorName: 'Nadia Putri',
    authorType: 'moderator',
    avatarColor: '#3B82F6',
    avatarInitials: 'NP',
    timestamp: '20:01',
    message: 'keep it chill in chat guys, have fun',
    messageByLocale: {
      en: 'keep it chill in chat guys, have fun',
      id: 'jaga ketikan ya guys biar sama-sama nyaman nontonnya',
    },
  },
  {
    id: 'init-3',
    kind: 'member',
    authorName: 'Budi Santoso',
    authorType: 'member',
    avatarColor: '#10B981',
    avatarInitials: 'BS',
    timestamp: '20:02',
    message: 'ooh new chat look? way cleaner than before ngl',
    messageByLocale: {
      en: 'ooh new chat look? way cleaner than before ngl',
      id: 'eh tampilan chat baru ya bang? cakep bgt sih ini',
    },
    hasEmote: true,
  },
  {
    id: 'init-4',
    kind: 'regular',
    authorName: 'Andi Saputra',
    authorType: '',
    avatarColor: '#8B5CF6',
    avatarInitials: 'AS',
    timestamp: '20:02',
    message: 'evening chat, mic sounds good tonight',
    messageByLocale: {
      en: 'evening chat, mic sounds good tonight',
      id: 'malem bang, suara mic udah aman jernih',
    },
  },
  {
    id: 'init-5',
    kind: 'superchat',
    authorName: 'Siti Rahma',
    authorType: 'member',
    avatarColor: '#EC4899',
    avatarInitials: 'SR',
    timestamp: '20:03',
    amountText: 'Rp 50.000',
    headerBg: '#D97706',
    bodyBg: '#F59E0B',
    message: 'go grab an iced coffee later, thanks for streaming',
    messageByLocale: {
      en: 'go grab an iced coffee later, thanks for streaming',
      id: 'buat beli es kopi bang, semangat live-nya',
    },
  },
];

const POOLS: Record<PreviewMessageKind, MessageTemplate[]> = {
  regular: [
    {
      kind: 'regular',
      authorName: 'Dimas Prasetyo',
      authorType: '',
      avatarColor: '#6366F1',
      avatarInitials: 'DP',
      message: 'just got here, what game is this?',
      messageByLocale: {
        en: 'just got here, what game is this?',
        id: 'baru dateng nih, lagi main apaan bang?',
      },
    },
    {
      kind: 'regular',
      authorName: 'Dewi Lestari',
      authorType: '',
      avatarColor: '#EC4899',
      avatarInitials: 'DL',
      message: 'heyy chat how is everyone doing',
      messageByLocale: {
        en: 'heyy chat how is everyone doing',
        id: 'malem semuaa, pada lagi ngapain nih',
      },
      hasEmote: true,
    },
    {
      kind: 'regular',
      authorName: 'KuroNeko',
      authorType: '',
      avatarColor: '#06B6D4',
      avatarInitials: 'KN',
      message: 'gg that last round was wild',
      messageByLocale: {
        en: 'gg that last round was wild',
        id: 'gg ronde tadi tegang bgt asli',
      },
      hasEmote: true,
    },
    {
      kind: 'regular',
      authorName: 'SoraPlayz',
      authorType: '',
      avatarColor: '#F97316',
      avatarInitials: 'SP',
      message: 'bro survived on 1 hp no shot',
      messageByLocale: {
        en: 'bro survived on 1 hp no shot',
        id: 'lah darah sisa 1 hp masih hidup aja wkwk',
      },
    },
    {
      kind: 'regular',
      authorName: 'Aldi_99',
      authorType: '',
      avatarColor: '#14B8A6',
      avatarInitials: 'A9',
      message: 'lmao no way',
      messageByLocale: {
        en: 'lmao no way',
        id: 'wkwkwk kocak bgt',
      },
    },
    {
      kind: 'regular',
      authorName: 'MikaChan',
      authorType: '',
      avatarColor: '#F43F5E',
      avatarInitials: 'MC',
      message: 'first time catching a live, found this on my feed',
      messageByLocale: {
        en: 'first time catching a live, found this on my feed',
        id: 'baru pertama kali nonton live-nya, lewat beranda tadi',
      },
      hasEmote: true,
    },
    {
      kind: 'regular',
      authorName: 'RakaV',
      authorType: '',
      avatarColor: '#8B5CF6',
      avatarInitials: 'RV',
      message: 'wait what mic are you using? it barely even peaked when you yelled earlier',
      messageByLocale: {
        en: 'wait what mic are you using? it barely even peaked when you yelled earlier',
        id: 'bang itu pake mic apa dah? tadi pas teriak suaranya gak pecah sama sekali',
      },
    },
    {
      kind: 'regular',
      authorName: 'TariN',
      authorType: '',
      avatarColor: '#EAB308',
      avatarInitials: 'TN',
      message: 'watching from bandung',
      messageByLocale: {
        en: 'watching from bandung',
        id: 'bandung hadir bang',
      },
    },
    {
      kind: 'regular',
      authorName: 'KevinG',
      authorType: '',
      avatarColor: '#3B82F6',
      avatarInitials: 'KG',
      message: 'LEFT LEFT behind the box',
      messageByLocale: {
        en: 'LEFT LEFT behind the box',
        id: 'KIRI BANG di belakang kotak',
      },
    },
    {
      kind: 'regular',
      authorName: 'Lia_ch',
      authorType: '',
      avatarColor: '#D946EF',
      avatarInitials: 'LC',
      message: 'bg music goes hard ngl, got a playlist link?',
      messageByLocale: {
        en: 'bg music goes hard ngl, got a playlist link?',
        id: 'lagu latarnya enak bgt, ada link playlist-nya gak?',
      },
    },
    {
      kind: 'regular',
      authorName: 'YogaP',
      authorType: '',
      avatarColor: '#22C55E',
      avatarInitials: 'YP',
      message: 'CLUTCHH',
      messageByLocale: {
        en: 'CLUTCHH',
        id: 'KELASSS CLUTCH',
      },
      hasEmote: true,
    },
    {
      kind: 'regular',
      authorName: 'Hana_S',
      authorType: '',
      avatarColor: '#0EA5E9',
      avatarInitials: 'HS',
      message: 'lurking while doing homework, thanks for the background noise',
      messageByLocale: {
        en: 'lurking while doing homework, thanks for the background noise',
        id: 'ijin nyimak sambil nugas ya bang',
      },
    },
    {
      kind: 'regular',
      authorName: 'ZakiPlay',
      authorType: '',
      avatarColor: '#EF4444',
      avatarInitials: 'ZP',
      message: 'open lobby next game?',
      messageByLocale: {
        en: 'open lobby next game?',
        id: 'habis ini mabar gak bang?',
      },
    },
    {
      kind: 'regular',
      authorName: 'Nino_id',
      authorType: '',
      avatarColor: '#A855F7',
      avatarInitials: 'NI',
      message: 'cleanest flick ive seen all week',
      messageByLocale: {
        en: 'cleanest flick ive seen all week',
        id: 'aim-nya lagi wangi bgt malem ini',
      },
      hasEmote: true,
    },
  ],
  member: [
    {
      kind: 'member',
      authorName: 'Fajar Nugroho',
      authorType: 'member',
      avatarColor: '#10B981',
      avatarInitials: 'FN',
      message: 'just got off work, perfect timing',
      messageByLocale: {
        en: 'just got off work, perfect timing',
        id: 'pas bgt baru pulang kerja langsung nemu live',
      },
      hasEmote: true,
    },
    {
      kind: 'member',
      authorName: 'Budi Santoso',
      authorType: 'member',
      avatarColor: '#059669',
      avatarInitials: 'BS',
      message: 'finally live, been waiting all week for this',
      messageByLocale: {
        en: 'finally live, been waiting all week for this',
        id: 'akhirnya live juga, ditungguin dari kemarin',
      },
      hasEmote: true,
    },
    {
      kind: 'member',
      authorName: 'Citra Ayu',
      authorType: 'member',
      avatarColor: '#14B8A6',
      avatarInitials: 'CA',
      message: 'hydrate check, go drink some water',
      messageByLocale: {
        en: 'hydrate check, go drink some water',
        id: 'minum dulu bang jangan lupa',
      },
    },
    {
      kind: 'member',
      authorName: 'Vino_M',
      authorType: 'member',
      avatarColor: '#22C55E',
      avatarInitials: 'VM',
      message: 'this new chat overlay looks so much easier to read',
      messageByLocale: {
        en: 'this new chat overlay looks so much easier to read',
        id: 'chat barunya enak dilihat, gak nutupin layar juga',
      },
      hasEmote: true,
    },
    {
      kind: 'member',
      authorName: 'Salsa_K',
      authorType: 'member',
      avatarColor: '#84CC16',
      avatarInitials: 'SK',
      message: 'late again lol what did i miss',
      messageByLocale: {
        en: 'late again lol what did i miss',
        id: 'telat lagi wkwk tadi kelewat apa aja?',
      },
    },
    {
      kind: 'member',
      authorName: 'DikaR',
      authorType: 'member',
      avatarColor: '#10B981',
      avatarInitials: 'DR',
      message: 'one more round then switch games?',
      messageByLocale: {
        en: 'one more round then switch games?',
        id: 'satu match lagi abis itu ganti game gak?',
      },
      hasEmote: true,
    },
  ],
  moderator: [
    {
      kind: 'moderator',
      authorName: 'Nadia Putri',
      authorType: 'moderator',
      avatarColor: '#3B82F6',
      avatarInitials: 'NP',
      message: 'if anyone has questions just drop them in chat',
      messageByLocale: {
        en: 'if anyone has questions just drop them in chat',
        id: 'kalau ada yang mau nanya langsung ketik aja ya',
      },
    },
    {
      kind: 'moderator',
      authorName: 'Arif_Mod',
      authorType: 'moderator',
      avatarColor: '#2563EB',
      avatarInitials: 'AM',
      message: 'no backseating or spoilers pls, let him figure it out',
      messageByLocale: {
        en: 'no backseating or spoilers pls, let him figure it out',
        id: 'jangan spoiler ya guys, biarin dia nebak sendiri dulu',
      },
    },
    {
      kind: 'moderator',
      authorName: 'Nadia Putri',
      authorType: 'moderator',
      avatarColor: '#3B82F6',
      avatarInitials: 'NP',
      message: 'next stream is friday 8pm btw',
      messageByLocale: {
        en: 'next stream is friday 8pm btw',
        id: 'info jadwal, live lagi hari jumat jam 8 malem ya',
      },
    },
    {
      kind: 'moderator',
      authorName: 'Arif_Mod',
      authorType: 'moderator',
      avatarColor: '#2563EB',
      avatarInitials: 'AM',
      message: 'welcome in everyone, drop a like if youre enjoying the stream',
      messageByLocale: {
        en: 'welcome in everyone, drop a like if youre enjoying the stream',
        id: 'selamat datang yang baru gabung, bantu like-nya juga ya',
      },
    },
  ],
  owner: [
    {
      kind: 'owner',
      authorName: 'Rizky Pratama',
      authorType: 'owner',
      avatarColor: '#F59E0B',
      avatarInitials: 'RP',
      message: 'appreciate you guys so much for hanging out today',
      messageByLocale: {
        en: 'appreciate you guys so much for hanging out today',
        id: 'makasih banyak ya udah pada nemenin hari ini',
      },
    },
    {
      kind: 'owner',
      authorName: 'Rizky Pratama',
      authorType: 'owner',
      avatarColor: '#F59E0B',
      avatarInitials: 'RP',
      message: 'sec guys, ill read chat right after this round',
      messageByLocale: {
        en: 'sec guys, ill read chat right after this round',
        id: 'bentar ya, abis ronde ini aku bacain semua chat-nya',
      },
      hasEmote: true,
    },
    {
      kind: 'owner',
      authorName: 'Rizky Pratama',
      authorType: 'owner',
      avatarColor: '#F59E0B',
      avatarInitials: 'RP',
      message: 'if we actually win this im buying chat virtual pizza',
      messageByLocale: {
        en: 'if we actually win this im buying chat virtual pizza',
        id: 'kalau ronde ini beneran menang gokil sih',
      },
    },
    {
      kind: 'owner',
      authorName: 'Rizky Pratama',
      authorType: 'owner',
      avatarColor: '#F59E0B',
      avatarInitials: 'RP',
      message: 'my bad missed that shot completely lol',
      messageByLocale: {
        en: 'my bad missed that shot completely lol',
        id: 'maaf guys tadi meleset parah wkwk',
      },
      hasEmote: true,
    },
  ],
  superchat: [
    {
      kind: 'superchat',
      authorName: 'Ilham F',
      authorType: '',
      avatarColor: '#2563EB',
      avatarInitials: 'IF',
      amountText: 'Rp 10.000',
      headerBg: '#1D4ED8',
      bodyBg: '#2563EB',
      message: 'iced coffee fund, keep it going',
      messageByLocale: {
        en: 'iced coffee fund, keep it going',
        id: 'buat jajan es kopi bang, gas terus',
      },
    },
    {
      kind: 'superchat',
      authorName: 'Reza Maulana',
      authorType: 'member',
      avatarColor: '#0284C7',
      avatarInitials: 'RM',
      amountText: 'Rp 25.000',
      headerBg: '#0284C7',
      bodyBg: '#0EA5E9',
      message: 'chill stream tonight, needed this after a long day',
      messageByLocale: {
        en: 'chill stream tonight, needed this after a long day',
        id: 'enak bgt vibes live malem ini, pas buat pelepas capek',
      },
    },
    {
      kind: 'superchat',
      authorName: 'Dina K',
      authorType: 'member',
      avatarColor: '#059669',
      avatarInitials: 'DK',
      amountText: 'Rp 50.000',
      headerBg: '#047857',
      bodyBg: '#10B981',
      message: 'new chat looks super clean on my phone too',
      messageByLocale: {
        en: 'new chat looks super clean on my phone too',
        id: 'chat barunya kelihatan jelas bgt padahal nonton di HP',
      },
    },
    {
      kind: 'superchat',
      authorName: 'Siti Rahma',
      authorType: 'member',
      avatarColor: '#D97706',
      avatarInitials: 'SR',
      amountText: 'Rp 100.000',
      headerBg: '#D97706',
      bodyBg: '#F59E0B',
      message: 'that clutch was crazy, go order some food later',
      messageByLocale: {
        en: 'that clutch was crazy, go order some food later',
        id: 'clutch tadi gila sih, buat pesan makan nanti ya bang',
      },
    },
    {
      kind: 'superchat',
      authorName: 'Gita P',
      authorType: '',
      avatarColor: '#C026D3',
      avatarInitials: 'GP',
      amountText: 'Rp 250.000',
      headerBg: '#A21CAF',
      bodyBg: '#D946EF',
      message: 'best stream all week, take care of yourself!',
      messageByLocale: {
        en: 'best stream all week, take care of yourself!',
        id: 'live paling seru minggu ini, jangan lupa istirahat juga bang',
      },
    },
    {
      kind: 'superchat',
      authorName: 'Rina Oktaviani',
      authorType: '',
      avatarColor: '#E11D48',
      avatarInitials: 'RO',
      amountText: 'Rp 500.000',
      headerBg: '#BE123C',
      bodyBg: '#E11D48',
      message: 'had a blast tonight, catch you on the next stream',
      messageByLocale: {
        en: 'had a blast tonight, catch you on the next stream',
        id: 'seru bgt malem ini, ditunggu live selanjutnya ya',
      },
    },
  ],
  supersticker: [
    {
      kind: 'supersticker',
      authorName: 'Ayu Kartika',
      authorType: 'member',
      avatarColor: '#A855F7',
      avatarInitials: 'AK',
      amountText: 'Rp 20.000',
      headerBg: '#7E22CE',
      bodyBg: '#9333EA',
      stickerLabel: 'CHEERS!',
      stickerLabelByLocale: {
        en: 'CHEERS!',
        id: 'SEMANGAT!',
      },
      message: '',
    },
    {
      kind: 'supersticker',
      authorName: 'Bima S',
      authorType: '',
      avatarColor: '#0284C7',
      avatarInitials: 'BS',
      amountText: 'Rp 15.000',
      headerBg: '#0369A1',
      bodyBg: '#0EA5E9',
      stickerLabel: 'GGWP!',
      stickerLabelByLocale: {
        en: 'GGWP!',
        id: 'GGWP!',
      },
      message: '',
    },
    {
      kind: 'supersticker',
      authorName: 'Naila R',
      authorType: 'member',
      avatarColor: '#EA580C',
      avatarInitials: 'NR',
      amountText: 'Rp 50.000',
      headerBg: '#C2410C',
      bodyBg: '#F97316',
      stickerLabel: 'HYPE!',
      stickerLabelByLocale: {
        en: 'HYPE!',
        id: 'GOKIL!',
      },
      message: '',
    },
    {
      kind: 'supersticker',
      authorName: 'TobyW',
      authorType: '',
      avatarColor: '#DB2777',
      avatarInitials: 'TW',
      amountText: 'Rp 30.000',
      headerBg: '#BE185D',
      bodyBg: '#EC4899',
      stickerLabel: 'NICE!',
      stickerLabelByLocale: {
        en: 'NICE!',
        id: 'MANTAP!',
      },
      message: '',
    },
  ],
  membership: [
    {
      kind: 'membership',
      authorName: 'Tama Wijaya',
      authorType: 'member',
      avatarColor: '#16A34A',
      avatarInitials: 'TW',
      subtext: 'New Member',
      subtextByLocale: {
        en: 'New Member',
        id: 'Member Baru',
      },
      headerBg: '#15803D',
      bodyBg: '#16A34A',
      message: 'finally joined membership, been lurking for months lol',
      messageByLocale: {
        en: 'finally joined membership, been lurking for months lol',
        id: 'akhirnya join member juga setelah berbulan-bulan nyimak doang wkwk',
      },
    },
    {
      kind: 'membership',
      authorName: 'Rendi H',
      authorType: 'member',
      avatarColor: '#059669',
      avatarInitials: 'RH',
      subtext: 'Member for 3 months',
      subtextByLocale: {
        en: 'Member for 3 months',
        id: 'Member 3 bulan',
      },
      headerBg: '#047857',
      bodyBg: '#10B981',
      message: '3 months already, time flies',
      messageByLocale: {
        en: '3 months already, time flies',
        id: 'gak kerasa udah 3 bulan aja nih',
      },
    },
    {
      kind: 'membership',
      authorName: 'Putri M',
      authorType: 'member',
      avatarColor: '#15803D',
      avatarInitials: 'PM',
      subtext: 'Member for 6 months',
      subtextByLocale: {
        en: 'Member for 6 months',
        id: 'Member 6 bulan',
      },
      headerBg: '#166534',
      bodyBg: '#16A34A',
      message: '6 month badge unlocked lets goo',
      messageByLocale: {
        en: '6 month badge unlocked lets goo',
        id: 'akhirnya dapet badge 6 bulan juga gas',
      },
    },
    {
      kind: 'membership',
      authorName: 'Farhan A',
      authorType: 'member',
      avatarColor: '#0D9488',
      avatarInitials: 'FA',
      subtext: 'Member for 1 year',
      subtextByLocale: {
        en: 'Member for 1 year',
        id: 'Member 1 tahun',
      },
      headerBg: '#0F766E',
      bodyBg: '#14B8A6',
      message: '1 whole year here, thanks for all the streams',
      messageByLocale: {
        en: '1 whole year here, thanks for all the streams',
        id: 'udah setahun aja nemenin live, sehat terus bang',
      },
    },
  ],
  gift: [
    {
      kind: 'gift',
      authorName: 'Bagas Kurniawan',
      authorType: '',
      avatarColor: '#9333EA',
      avatarInitials: 'BK',
      message: 'sent a heart gift',
      messageByLocale: {
        en: 'sent a heart gift',
        id: 'mengirim hadiah hati',
      },
    },
    {
      kind: 'gift',
      authorName: 'Maya S',
      authorType: 'member',
      avatarColor: '#EC4899',
      avatarInitials: 'MS',
      message: 'sent a star gift',
      messageByLocale: {
        en: 'sent a star gift',
        id: 'mengirim hadiah bintang',
      },
    },
    {
      kind: 'gift',
      authorName: 'Rizal T',
      authorType: '',
      avatarColor: '#F59E0B',
      avatarInitials: 'RT',
      message: 'sent a crown gift',
      messageByLocale: {
        en: 'sent a crown gift',
        id: 'mengirim hadiah mahkota',
      },
    },
    {
      kind: 'gift',
      authorName: 'Keiko_Y',
      authorType: 'member',
      avatarColor: '#EF4444',
      avatarInitials: 'KY',
      message: 'sent a fire gift',
      messageByLocale: {
        en: 'sent a fire gift',
        id: 'mengirim hadiah api',
      },
    },
  ],
};

const RAID_POOL: MessageTemplate[] = [
  {
    kind: 'regular',
    authorName: 'KuroNeko',
    authorType: '',
    avatarColor: '#F97316',
    avatarInitials: 'KN',
    message: 'RAIDDD coming in from next door',
    messageByLocale: {
      en: 'RAIDDD coming in from next door',
      id: 'RAAIIDD salam dari live sebelah',
    },
    hasEmote: true,
  },
  {
    kind: 'regular',
    authorName: 'SoraPlayz',
    authorType: '',
    avatarColor: '#EC4899',
    avatarInitials: 'SP',
    message: 'raid hype!! hey everyone',
    messageByLocale: {
      en: 'raid hype!! hey everyone',
      id: 'pasukan raid meluncur, halo semuaa',
    },
    hasEmote: true,
  },
  {
    kind: 'member',
    authorName: 'Vino_M',
    authorType: 'member',
    avatarColor: '#10B981',
    avatarInitials: 'VM',
    message: 'ayoo welcome raiders!!',
    messageByLocale: {
      en: 'ayoo welcome raiders!!',
      id: 'weyy selamat datang tim raid!!',
    },
    hasEmote: true,
  },
  {
    kind: 'regular',
    authorName: 'Aldi_99',
    authorType: '',
    avatarColor: '#8B5CF6',
    avatarInitials: 'A9',
    message: 'whoa chat just exploded',
    messageByLocale: {
      en: 'whoa chat just exploded',
      id: 'anjir langsung rame bgt chat-nya',
    },
  },
  {
    kind: 'regular',
    authorName: 'MikaChan',
    authorType: '',
    avatarColor: '#06B6D4',
    avatarInitials: 'MC',
    message: 'raid gang here, whats going on',
    messageByLocale: {
      en: 'raid gang here, whats going on',
      id: 'hadir dari raid nih, lagi main apaan',
    },
    hasEmote: true,
  },
  {
    kind: 'moderator',
    authorName: 'Nadia Putri',
    authorType: 'moderator',
    avatarColor: '#3B82F6',
    avatarInitials: 'NP',
    message: 'welcome in raiders, thanks for stopping by!',
    messageByLocale: {
      en: 'welcome in raiders, thanks for stopping by!',
      id: 'selamat datang pasukan raid, makasih udah mampir!',
    },
  },
  {
    kind: 'owner',
    authorName: 'Rizky Pratama',
    authorType: 'owner',
    avatarColor: '#F59E0B',
    avatarInitials: 'RP',
    message: 'yooo huge raid, thanks so much guys!!',
    messageByLocale: {
      en: 'yooo huge raid, thanks so much guys!!',
      id: 'yooo makasih banyak raid-nya guys, gokil!!',
    },
    hasEmote: true,
  },
  {
    kind: 'regular',
    authorName: 'YogaP',
    authorType: '',
    avatarColor: '#EF4444',
    avatarInitials: 'YP',
    message: 'chat is flying nobody can read this lmao',
    messageByLocale: {
      en: 'chat is flying nobody can read this lmao',
      id: 'chat ngebut bgt gak kebaca wkwk',
    },
  },
];

const lastPickedIndex: Record<string, number> = {};

function pickNoRepeat(poolKey: string, list: readonly MessageTemplate[]): MessageTemplate {
  if (list.length <= 1) return list[0];
  const prev = lastPickedIndex[poolKey] ?? -1;
  let idx = Math.floor(Math.random() * list.length);
  if (idx === prev) {
    idx = (idx + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
  }
  lastPickedIndex[poolKey] = idx;
  return list[idx];
}

export function localizePreviewMessage(msg: PreviewMessage, locale: Locale): PreviewMessage {
  return {
    ...msg,
    message: msg.messageByLocale?.[locale] ?? msg.message,
    subtext: msg.subtextByLocale?.[locale] ?? msg.subtext,
    stickerLabel: msg.stickerLabelByLocale?.[locale] ?? msg.stickerLabel,
  };
}

export function createSampleMessage(
  kind: PreviewMessageKind,
  options?: { raid?: boolean }
): PreviewMessage {
  const useRaidPool =
    Boolean(options?.raid) &&
    (kind === 'regular' || kind === 'member') &&
    Math.random() < 0.65;

  const template = useRaidPool
    ? pickNoRepeat('raid', RAID_POOL)
    : pickNoRepeat(kind, POOLS[kind]);

  return {
    ...template,
    id: nextId(template.kind),
    timestamp: nowTimeString(),
  };
}

const STRESS_TEST_POOL: MessageTemplate[] = [
  {
    kind: 'member',
    authorName: 'SuperUltraMegaLongViewerHandle_Official99',
    authorType: 'member',
    avatarColor: '#10B981',
    avatarInitials: 'SU',
    message: 'testing a super long username with member badge to check wrapping',
    messageByLocale: {
      en: 'testing a super long username with member badge to check wrapping',
      id: 'tes username super panjang pakai badge member biar kelihatan wrap-nya',
    },
  },
  {
    kind: 'regular',
    authorName: 'OverflowTest',
    authorType: '',
    avatarColor: '#F97316',
    avatarInitials: 'OT',
    message:
      'wkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwkwk https://youtube.com/watch?v=chatcraft_overflow_stress_test_1234567890',
  },
  {
    kind: 'regular',
    authorName: 'EmojiFlood',
    authorType: '',
    avatarColor: '#EC4899',
    avatarInitials: 'EF',
    message: '🔥🔥🔥😂😂😂💀💀💀🚀🚀🚀💯💯💯🎉🎉🎉',
    hasEmote: true,
  },
  {
    kind: 'regular',
    authorName: 'ユキ_KR',
    authorType: '',
    avatarColor: '#3B82F6',
    avatarInitials: 'YK',
    message: '配信お疲れ様です！チャットめっちゃ見やすい！오늘 방송 너무 재밌어요! 今天直播太棒了！',
  },
  {
    kind: 'regular',
    authorName: 'Tariq_Live',
    authorType: '',
    avatarColor: '#14B8A6',
    avatarInitials: 'TL',
    message: 'السلام عليكم everyone! 10/10 stream ما شاء الله',
  },
  {
    kind: 'regular',
    authorName: 'CAPS_LOCK_GUY',
    authorType: '',
    avatarColor: '#EF4444',
    avatarInitials: 'CL',
    message: 'WWWWWWWWWWWWWWWWWWWWWWWWWWWW!!!!!!????????',
  },
  {
    kind: 'superchat',
    authorName: 'DonaturPanjang',
    authorType: 'member',
    avatarColor: '#D97706',
    avatarInitials: 'DP',
    amountText: 'Rp 100.000',
    headerBg: '#D97706',
    bodyBg: '#F59E0B',
    message:
      'just wanted to drop a long super chat message here to see how three or four lines of text wrap inside the card with custom padding, border radius, and shimmer turned on!',
    messageByLocale: {
      en: 'just wanted to drop a long super chat message here to see how three or four lines of text wrap inside the card with custom padding, border radius, and shimmer turned on!',
      id: 'tes super chat curhat panjang 3 sampai 4 baris biar kelihatan gimana padding, border radius, sama efek shimmer-nya pas kartunya tinggi banget kayak gini!',
    },
  },
  {
    kind: 'regular',
    authorName: 'w',
    authorType: '',
    avatarColor: '#6366F1',
    avatarInitials: 'W',
    message: '?',
  },
  {
    kind: 'regular',
    authorName: 'KaomojiFan',
    authorType: '',
    avatarColor: '#A855F7',
    avatarInitials: 'KF',
    message: '(╯°□°）╯︵ ┻━┻  ★彡[GGWP]彡★  ʕ•ᴥ•ʔ',
  },
  {
    kind: 'moderator',
    authorName: 'ModAnnouncement',
    authorType: 'moderator',
    avatarColor: '#2563EB',
    avatarInitials: 'MA',
    message:
      '@everyone quick reminder: open lobby starts at 21:00 | room code is pinned in Discord | please keep links and spam out of chat so everyone can read!',
    messageByLocale: {
      en: '@everyone quick reminder: open lobby starts at 21:00 | room code is pinned in Discord | please keep links and spam out of chat so everyone can read!',
      id: '@everyone info mabar: room dibuka jam 21.00 WIB | kode room ada di pin Discord | tolong jangan spam link di chat biar semua kebaca ya!',
    },
  },
];

export function createStressTestBatch(count = 5): PreviewMessage[] {
  const ts = nowTimeString();
  const shuffled = [...STRESS_TEST_POOL];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, Math.min(count, shuffled.length)).map((template) => ({
    ...template,
    id: nextId('stress'),
    timestamp: ts,
  }));
}

export function createAllSuperChatTiers(): PreviewMessage[] {
  const ts = nowTimeString();
  return POOLS.superchat.map((template) => ({
    ...template,
    id: nextId('superchat-tier'),
    timestamp: ts,
  }));
}
