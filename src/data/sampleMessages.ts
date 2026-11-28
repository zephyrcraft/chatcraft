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

export const SAMPLE_MESSAGES: readonly PreviewMessage[] = [
  {
    id: 'init-1',
    kind: 'owner',
    authorName: 'Rizky Pratama',
    authorType: 'owner',
    avatarColor: '#F59E0B',
    avatarInitials: 'RP',
    timestamp: '20:01',
    message: "Welcome everyone! Thanks for hanging out on tonight's stream.",
    messageByLocale: {
      en: "Welcome everyone! Thanks for hanging out on tonight's stream.",
      id: 'Selamat datang semuanya! Makasih udah mampir di live malam ini.',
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
    message: 'Hi everyone, please keep the chat friendly and have fun!',
    messageByLocale: {
      en: 'Hi everyone, please keep the chat friendly and have fun!',
      id: 'Halo semuanya, tetap jaga obrolan biar nyaman dan seru ya!',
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
    message: 'The chat display looks really neat and easy to read.',
    messageByLocale: {
      en: 'The chat display looks really neat and easy to read.',
      id: 'Tampilan chat-nya rapi banget dan enak dibaca.',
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
    message: 'Evening! Audio and video are super clear tonight.',
    messageByLocale: {
      en: 'Evening! Audio and video are super clear tonight.',
      id: 'Malam semuanya! Suara sama gambarnya jernih banget malam ini.',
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
    message: 'Keep up the great work! Grab yourself a coffee.',
    messageByLocale: {
      en: 'Keep up the great work! Grab yourself a coffee.',
      id: 'Semangat terus live-nya! Buat beli kopi malam ini ya.',
    },
  },
];

const POOLS: Record<PreviewMessageKind, Array<Omit<PreviewMessage, 'id' | 'timestamp'>>> = {
  regular: [
    {
      kind: 'regular',
      authorName: 'Dimas Prasetyo',
      authorType: '',
      avatarColor: '#6366F1',
      avatarInitials: 'DP',
      message: 'Just joined in, what are we playing today?',
      messageByLocale: {
        en: 'Just joined in, what are we playing today?',
        id: 'Baru gabung nih, hari ini lagi main apa?',
      },
    },
    {
      kind: 'regular',
      authorName: 'Dewi Lestari',
      authorType: '',
      avatarColor: '#EC4899',
      avatarInitials: 'DL',
      message: 'Hope everyone is having a relaxing evening!',
      messageByLocale: {
        en: 'Hope everyone is having a relaxing evening!',
        id: 'Semoga malam ini pada santai dan sehat semua ya!',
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
      message: 'Checking in! Always fun watching the stream after work.',
      messageByLocale: {
        en: 'Checking in! Always fun watching the stream after work.',
        id: 'Hadir! Selalu seru nonton live sambil istirahat.',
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
      message: 'Feel free to ask questions in chat anytime.',
      messageByLocale: {
        en: 'Feel free to ask questions in chat anytime.',
        id: 'Kalau ada yang mau ditanya, langsung tulis di chat aja ya.',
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
      message: 'Thanks for all the support today, really appreciate it!',
      messageByLocale: {
        en: 'Thanks for all the support today, really appreciate it!',
        id: 'Makasih banyak buat dukungannya hari ini, keren banget kalian!',
      },
    },
  ],
  superchat: [
    {
      kind: 'superchat',
      authorName: 'Reza Maulana',
      authorType: 'member',
      avatarColor: '#EF4444',
      avatarInitials: 'RM',
      amountText: 'Rp 25.000',
      headerBg: '#0284C7',
      bodyBg: '#0EA5E9',
      message: 'Really enjoying the chill vibes tonight!',
      messageByLocale: {
        en: 'Really enjoying the chill vibes tonight!',
        id: 'Asik banget suasananya malam ini, betah nontonnya!',
      },
    },
    {
      kind: 'superchat',
      authorName: 'Rina Oktaviani',
      authorType: '',
      avatarColor: '#F43F5E',
      avatarInitials: 'RO',
      amountText: 'Rp 100.000',
      headerBg: '#BE123C',
      bodyBg: '#E11D48',
      message: 'Thanks for the fun stream, see you on the next one!',
      messageByLocale: {
        en: 'Thanks for the fun stream, see you on the next one!',
        id: 'Makasih live-nya seru banget, ditunggu live berikutnya!',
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
  ],
  membership: [
    {
      kind: 'membership',
      authorName: 'Tama Wijaya',
      authorType: 'member',
      avatarColor: '#16A34A',
      avatarInitials: 'TW',
      subtext: 'Welcome to Channel Membership!',
      subtextByLocale: {
        en: 'Welcome to Channel Membership!',
        id: 'Selamat datang di Membership Channel!',
      },
      headerBg: '#15803D',
      bodyBg: '#16A34A',
      message: 'Happy to finally join as a member!',
      messageByLocale: {
        en: 'Happy to finally join as a member!',
        id: 'Akhirnya ikut gabung jadi member juga!',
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
        id: 'mengirimkan hadiah hati',
      },
    },
  ],
};

let poolCursor = 0;

export function localizePreviewMessage(msg: PreviewMessage, locale: Locale): PreviewMessage {
  return {
    ...msg,
    message: msg.messageByLocale?.[locale] ?? msg.message,
    subtext: msg.subtextByLocale?.[locale] ?? msg.subtext,
    stickerLabel: msg.stickerLabelByLocale?.[locale] ?? msg.stickerLabel,
  };
}

export function createSampleMessage(kind: PreviewMessageKind): PreviewMessage {
  const list = POOLS[kind];
  const template = list[poolCursor % list.length];
  poolCursor += 1;
  return {
    ...template,
    id: nextId(kind),
    timestamp: nowTimeString(),
  };
}
