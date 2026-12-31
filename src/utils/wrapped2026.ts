import type { ChatSession } from '../types';

export interface WrappedTopic {
  id: 'builder' | 'mobility' | 'explorer' | 'creator' | 'strategist';
  label: string;
  pct: number;
  count: number;
  color: string;
  accent: string;
}

export interface WrappedArchetype {
  id: string;
  title: string;
  badge: string;
  tagline: string;
  description: string;
  traits: [string, string, string];
  powerMove: string;
  prediction2027: string;
  gradientFrom: string;
  gradientMid: string;
  gradientTo: string;
}

export interface WrappedMindAxis {
  label: string;
  pct: number;
  color: string;
}

export interface Wrapped2026Report {
  hasRealHistory: boolean;
  displayName: string;
  totalChats: number;
  totalMessages: number;
  userMessages: number;
  assistantMessages: number;
  totalWordsAsked: number;
  avgWordsPerPrompt: number;
  longestPromptWords: number;
  activeDays: number;
  imagesCreated: number;
  tripsPlanned: number;
  sourcesExplored: number;
  peakHour: number;
  peakHourLabel: string;
  timeVibeTitle: string;
  timeVibeDesc: string;
  favoriteDay: string;
  topTopics: WrappedTopic[];
  topKeywords: string[];
  mindSignature: WrappedMindAxis[];
  archetype: WrappedArchetype;
  topChatTitle: string | null;
  activeModelName: string;
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'you', 'your', 'from', 'have',
  'not', 'are', 'was', 'were', 'will', 'can', 'could', 'would', 'should',
  'what', 'when', 'where', 'which', 'who', 'why', 'how', 'make', 'made',
  'just', 'like', 'more', 'some', 'into', 'about', 'only', 'also', 'very',
  'much', 'many', 'then', 'than', 'them', 'they', 'their', 'there', 'here',
  'please', 'help', 'want', 'need', 'give', 'tell', 'know', 'think', 'good',
  'best', 'time', 'all', 'its', 'one', 'two', 'out', 'but', 'any', 'our',
  'been', 'does', 'did', 'add', 'fix', 'get', 'set', 'use', 'new', 'now',
  'him', 'his', 'her', 'she', 'him', 'its', 'yeah', 'yes', 'nope', 'hey',
  'hello', 'thanks', 'thank', 'really', 'thing', 'things', 'look', 'looks',
  'even', 'keep', 'same', 'chat', 'app', 'rabbit', 'zynxos', 'mode',
  'في', 'من', 'على', 'إلى', 'عن', 'أن', 'هذا', 'هذه', 'ما', 'هل', 'لا', 'نعم', 'مع', 'كان', 'كل', 'أنا', 'انت',
]);

const TOPIC_KEYWORDS: Record<
  WrappedTopic['id'],
  { label: string; color: string; accent: string; words: string[] }
> = {
  builder: {
    label: 'Building & Code',
    color: '#60a5fa',
    accent: 'from-sky-400 to-blue-600',
    words: [
      'code', 'api', 'react', 'server', 'build', 'bug', 'error', 'fix', 'html',
      'css', 'typescript', 'javascript', 'python', 'website', 'web', 'ui',
      'component', 'firebase', 'database', 'deploy', 'vercel', 'git', 'github',
      'function', 'script', 'apk', 'android', 'ios', 'pwa', 'system', 'version',
      'update', 'debug', 'install', 'npm', 'node', 'backend', 'frontend', 'speed',
    ],
  },
  creator: {
    label: 'Design & Magic',
    color: '#fb7185',
    accent: 'from-rose-400 to-fuchsia-500',
    words: [
      'animation', 'animations', 'animate', 'logo', 'image', 'photo', 'pic',
      'draw', 'design', 'style', 'color', 'gradient', 'transparent', 'sound',
      'music', 'celebration', 'fireworks', 'wrapped', 'impress', 'beautiful',
      'smooth', 'glow', 'video', 'art', 'creative', 'theme', 'dark', 'blur',
      'glass', 'font', 'name', 'story', 'write', 'poem', 'cool', 'epic', '2027',
    ],
  },
  mobility: {
    label: 'Mobility & Routes',
    color: '#34d399',
    accent: 'from-emerald-400 to-teal-500',
    words: [
      'scooter', 'mobility', 'trip', 'route', 'map', 'maps', 'km', 'distance',
      'battery', 'charge', 'charging', 'egp', 'fare', 'cost', 'ride', 'riding',
      'alexandria', 'cairo', 'station', 'location', 'gps', 'speed', 'pro',
      'ultra', 'co2', 'energy', 'range', 'minute', 'minutes', 'street', 'travel',
    ],
  },
  explorer: {
    label: 'Curiosity & Search',
    color: '#fde68a',
    accent: 'from-amber-300 to-orange-400',
    words: [
      'search', 'google', 'instagram', 'facebook', 'youtube', 'reddit', 'news',
      'world', 'cup', 'football', 'history', 'science', 'space', 'country',
      'fact', 'verify', 'verified', 'real', 'info', 'information', 'who',
      'where', 'why', 'explain', 'meaning', 'learn', 'deep', 'research', 'check',
      'answer', 'source', 'owner', 'people', 'today', 'latest', 'carbon',
    ],
  },
  strategist: {
    label: 'Math & Strategy',
    color: '#c084fc',
    accent: 'from-purple-400 to-indigo-500',
    words: [
      'calculate', 'calculation', 'math', 'percent', 'percentage', 'price',
      'money', 'budget', 'plan', 'compare', 'strategy', 'business', 'idea',
      'goal', 'schedule', 'list', 'summary', 'total', 'average', 'rate',
      'number', 'numbers', 'profit', 'growth', 'best', 'better', 'top', 'rank',
      'score', 'policy', 'secret', 'secure', 'protect', 'check', 'exact',
    ],
  },
};

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function formatHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return '12 AM';
  if (h === 12) return '12 PM';
  return h < 12 ? `${h} AM` : `${h - 12} PM`;
}

function getTimeVibe(hour: number): { title: string; desc: string } {
  if (hour >= 0 && hour < 5) {
    return {
      title: 'Midnight Icon',
      desc: 'While the world sleeps, your mind hits peak brilliance. Late-night sparks turn into your boldest breakthroughs.',
    };
  }
  if (hour >= 5 && hour < 11) {
    return {
      title: 'Morning Catalyst',
      desc: 'You set the pace early. Sharp questions, clean momentum, and clear thinking before noon even arrives.',
    };
  }
  if (hour >= 11 && hour < 17) {
    return {
      title: 'Daylight Architect',
      desc: 'Focused, relentless, and razor-sharp in the middle of the action. You turn ideas into real results fast.',
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      title: 'Golden Hour Visionary',
      desc: 'Your best energy lands as the sky turns warm. Thoughtful, ambitious, and always pushing one level higher.',
    };
  }
  return {
    title: 'After-Hours Creator',
    desc: 'Evenings are your studio. That is when you dream bigger, refine every detail, and refuse to settle for ordinary.',
  };
}

function pickArchetype(
  hasRealHistory: boolean,
  topTopicId: WrappedTopic['id'],
  peakHour: number,
  userMessages: number,
  avgWords: number,
  displayName: string,
): WrappedArchetype {
  const namePrefix = displayName ? `${displayName}, ` : '';

  if (!hasRealHistory) {
    return {
      id: 'pioneer',
      title: 'The Fresh-Start Pioneer',
      badge: 'Chapter 01 · Unwritten',
      tagline: 'Every legend starts with a single spark.',
      description: `${namePrefix}you are stepping into 2027 with a clean canvas and limitless curiosity. The best ideas, boldest creations, and unforgettable conversations are still waiting for your very first message.`,
      traits: ['Clean Canvas', 'High Potential', 'Ready for 2027'],
      powerMove: 'Turning a blank screen into something extraordinary.',
      prediction2027: 'Your first big breakthrough is closer than you think.',
      gradientFrom: '#38bdf8',
      gradientMid: '#c084fc',
      gradientTo: '#fde68a',
    };
  }

  if (topTopicId === 'creator') {
    return {
      id: 'creative_spark',
      title: 'The Visual Alchemist',
      badge: 'Top 1% Taste & Polish',
      tagline: 'You don’t just want it to work — you want it to stun.',
      description: `${namePrefix}you have an unmistakable eye for motion, mood, and detail. When something feels flat, you push until it glows. You treat every screen like a stage and every interaction like magic.`,
      traits: ['Obsessed With Craft', 'High-Energy Taste', 'Motion Thinker'],
      powerMove: 'Spotting the exact detail that elevates good into unforgettable.',
      prediction2027: 'In 2027, your ideas won’t just impress — they’ll set the standard.',
      gradientFrom: '#fb7185',
      gradientMid: '#fde68a',
      gradientTo: '#60a5fa',
    };
  }

  if (topTopicId === 'builder' && (peakHour >= 21 || peakHour < 5)) {
    return {
      id: 'midnight_architect',
      title: 'The Midnight Architect',
      badge: 'Rare Builder Energy',
      tagline: 'Quiet hours. Relentless shipping.',
      description: `${namePrefix}you think in systems, chase clean fixes, and keep pushing when everyone else calls it a night. You blend ambition with execution — turning raw prompts into polished, living creations.`,
      traits: ['Unstoppable Drive', 'Systems Mind', 'Late-Night Focus'],
      powerMove: 'Turning complex problems into effortless experiences.',
      prediction2027: 'Everything you build in 2027 will punch way above its weight.',
      gradientFrom: '#60a5fa',
      gradientMid: '#818cf8',
      gradientTo: '#34d399',
    };
  }

  if (topTopicId === 'builder') {
    return {
      id: 'master_builder',
      title: 'The Momentum Builder',
      badge: 'Relentless Finisher',
      tagline: 'Ideas are cheap. You actually make them real.',
      description: `${namePrefix}you move fast, iterate fearlessly, and refuse to accept broken corners. Every question you ask has a purpose: tighten it, sharpen it, ship it better than yesterday.`,
      traits: ['Action First', 'Sharp Standards', 'Fearless Iteration'],
      powerMove: 'Spotting a flaw in seconds and upgrading the whole thing.',
      prediction2027: '2027 is the year your vision becomes impossible to ignore.',
      gradientFrom: '#38bdf8',
      gradientMid: '#34d399',
      gradientTo: '#fde68a',
    };
  }

  if (topTopicId === 'mobility') {
    return {
      id: 'city_navigator',
      title: 'The City Navigator',
      badge: 'Smart Movement Energy',
      tagline: 'Always mapping the fastest, smartest way forward.',
      description: `${namePrefix}you think in distance, efficiency, and momentum. Whether optimizing a real-world ride or planning your next move, you like clear numbers, honest routes, and zero wasted energy.`,
      traits: ['Efficient Mind', 'Route Strategist', 'Always Moving'],
      powerMove: 'Knowing the real cost, range, and smartest path before moving.',
      prediction2027: 'Every mile in 2027 takes you further on less effort.',
      gradientFrom: '#34d399',
      gradientMid: '#2dd4bf',
      gradientTo: '#60a5fa',
    };
  }

  if (topTopicId === 'strategist' || avgWords >= 18) {
    return {
      id: 'precision_thinker',
      title: 'The Precision Strategist',
      badge: 'Sharpest Signal',
      tagline: 'Zero guessing. 100% verified clarity.',
      description: `${namePrefix}you hold high standards for truth and exactness. You challenge weak answers, double-check the math, and expect depth that actually holds up under pressure.`,
      traits: ['Truth Seeker', 'Calculated Move', 'Zero Compromise'],
      powerMove: 'Cutting straight through noise to the real verified answer.',
      prediction2027: 'Your high standards become your biggest unfair advantage.',
      gradientFrom: '#c084fc',
      gradientMid: '#60a5fa',
      gradientTo: '#fde68a',
    };
  }

  if (userMessages >= 20) {
    return {
      id: 'polymath',
      title: 'The Curious Polymath',
      badge: 'Unmatched Curiosity',
      tagline: 'Too many interests to fit inside one box.',
      description: `${namePrefix}you dart effortlessly between deep facts, wild ideas, and practical questions. Every conversation opens a new door — and you are never afraid to ask what’s behind it.`,
      traits: ['Restless Mind', 'Deep Explorer', 'Fast Learner'],
      powerMove: 'Connecting dots that most people never even notice.',
      prediction2027: 'Stay curious — one unexpected question will spark your best year yet.',
      gradientFrom: '#fde68a',
      gradientMid: '#fb7185',
      gradientTo: '#a855f7',
    };
  }

  return {
    id: 'spark_explorer',
    title: 'The Bold Explorer',
    badge: 'Rising Original',
    tagline: 'Direct, curious, and always reaching higher.',
    description: `${namePrefix}you ask sharp questions and expect real brilliance back. No fluff, no boring templates — just fast, genuine sparks that push every idea forward.`,
    traits: ['Direct Energy', 'High Standards', 'Original Voice'],
    powerMove: 'Asking the exact question that changes the direction of a project.',
    prediction2027: '2027 belongs to people who keep asking for more.',
    gradientFrom: '#fde68a',
    gradientMid: '#34d399',
    gradientTo: '#60a5fa',
  };
}

export function buildWrapped2026Report(
  sessions: ChatSession[],
  activeModelName: string,
  userName?: string | null,
): Wrapped2026Report {
  const firstName = (userName || '').trim().split(/\s+/)[0] || '';
  const allMessages = sessions.flatMap((s) => s.messages || []);
  const userMsgs = allMessages.filter((m) => m.role === 'user');
  const assistantMsgs = allMessages.filter((m) => m.role === 'assistant');

  const hasRealHistory = userMsgs.length > 0;
  let totalWordsAsked = 0;
  let longestPromptWords = 0;
  const activeDaySet = new Set<string>();
  const hourCounts = new Array<number>(24).fill(0);
  const weekdayCounts = new Array<number>(7).fill(0);
  const keywordCounts = new Map<string, number>();

  const topicHits: Record<WrappedTopic['id'], number> = {
    builder: 0,
    creator: 0,
    mobility: 0,
    explorer: 0,
    strategist: 0,
  };

  for (const m of userMsgs) {
    const text = (m.content || '').trim();
    const words = text ? text.split(/\s+/).filter(Boolean) : [];
    totalWordsAsked += words.length;
    if (words.length > longestPromptWords) {
      longestPromptWords = words.length;
    }

    const d = new Date(m.createdAt || Date.now());
    if (!Number.isNaN(d.getTime())) {
      activeDaySet.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
      hourCounts[d.getHours()] += 1;
      weekdayCounts[d.getDay()] += 1;
    }

    const lower = text.toLowerCase();
    for (const [topicId, meta] of Object.entries(TOPIC_KEYWORDS) as Array<
      [WrappedTopic['id'], (typeof TOPIC_KEYWORDS)[WrappedTopic['id']]]
    >) {
      for (const kw of meta.words) {
        if (lower.includes(kw)) {
          topicHits[topicId] += 1;
        }
      }
    }

    const tokens = lower.match(/[a-zA-Z\u0600-\u06FF]{4,}/g) || [];
    for (const tok of tokens) {
      if (STOPWORDS.has(tok)) continue;
      keywordCounts.set(tok, (keywordCounts.get(tok) || 0) + 1);
    }
  }

  let imagesCreated = 0;
  let tripsPlanned = 0;
  let sourcesExplored = 0;
  for (const m of assistantMsgs) {
    if (m.generatedImages && m.generatedImages.length > 0) {
      imagesCreated += m.generatedImages.length;
    }
    if (m.receipt) {
      tripsPlanned += 1;
    }
    if (m.sources && m.sources.length > 0) {
      sourcesExplored += m.sources.length;
    }
    if (m.connectedSources && m.connectedSources.length > 0) {
      sourcesExplored += m.connectedSources.length;
    }
  }

  // Boost topic scores cleanly from real generated assets/receipts
  if (imagesCreated > 0) topicHits.creator += imagesCreated * 2;
  if (tripsPlanned > 0) topicHits.mobility += tripsPlanned * 3;
  if (sourcesExplored > 0) topicHits.explorer += Math.min(8, Math.ceil(sourcesExplored / 2));

  let peakHour = 21;
  let peakHourVal = -1;
  hourCounts.forEach((c, h) => {
    if (c > peakHourVal) {
      peakHourVal = c;
      peakHour = h;
    }
  });
  if (!hasRealHistory) peakHour = 21;

  let favDayIdx = 5;
  let favDayVal = -1;
  weekdayCounts.forEach((c, idx) => {
    if (c > favDayVal) {
      favDayVal = c;
      favDayIdx = idx;
    }
  });

  const totalTopicHits = Object.values(topicHits).reduce((a, b) => a + b, 0);
  const topTopics: WrappedTopic[] = (Object.keys(TOPIC_KEYWORDS) as Array<WrappedTopic['id']>)
    .map((id) => {
      const meta = TOPIC_KEYWORDS[id];
      const count = topicHits[id];
      const pct =
        totalTopicHits > 0
          ? Math.max(count > 0 ? 8 : 0, Math.round((count / totalTopicHits) * 100))
          : 0;
      return {
        id,
        label: meta.label,
        count,
        pct,
        color: meta.color,
        accent: meta.accent,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const normalizedTopics: WrappedTopic[] = hasRealHistory && totalTopicHits > 0
    ? topTopics.filter((t) => t.count > 0).length > 0
      ? topTopics.filter((t) => t.count > 0)
      : [topTopics[0]]
    : [
        { id: 'creator', label: 'Design & Magic', pct: 38, count: 0, color: '#fb7185', accent: 'from-rose-400 to-fuchsia-500' },
        { id: 'builder', label: 'Building & Code', pct: 28, count: 0, color: '#60a5fa', accent: 'from-sky-400 to-blue-600' },
        { id: 'explorer', label: 'Curiosity & Search', pct: 20, count: 0, color: '#fde68a', accent: 'from-amber-300 to-orange-400' },
        { id: 'strategist', label: 'Math & Strategy', pct: 14, count: 0, color: '#c084fc', accent: 'from-purple-400 to-indigo-500' },
      ];

  const sumPct = normalizedTopics.reduce((acc, t) => acc + t.pct, 0) || 1;
  if (hasRealHistory && totalTopicHits > 0 && normalizedTopics.length > 1) {
    normalizedTopics.forEach((t, i) => {
      if (i === normalizedTopics.length - 1) {
        const prev = normalizedTopics.slice(0, i).reduce((a, x) => a + x.pct, 0);
        t.pct = Math.max(4, Math.min(100, 100 - prev));
      } else {
        t.pct = Math.max(6, Math.round((t.pct / sumPct) * 100));
      }
    });
  }

  const topKeywords = Array.from(keywordCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word]) => word);

  const avgWordsPerPrompt =
    userMsgs.length > 0 ? Math.max(1, Math.round(totalWordsAsked / userMsgs.length)) : 0;

  const topTopicId = normalizedTopics[0]?.id || 'explorer';
  const vibe = getTimeVibe(peakHour);

  // Mind signature 4-axis balance (vivid, readable percentages)
  const rawBuilder = topicHits.builder + 2;
  const rawCreator = topicHits.creator + 2;
  const rawExplorer = topicHits.explorer + 2;
  const rawAnalyst = topicHits.strategist + topicHits.mobility + 2;
  const axisTotal = rawBuilder + rawCreator + rawExplorer + rawAnalyst;
  const scaleAxis = (v: number) =>
    hasRealHistory ? Math.min(98, Math.max(24, Math.round((v / axisTotal) * 210))) : 50;

  const mindSignature: WrappedMindAxis[] = hasRealHistory
    ? [
        { label: 'Creator', pct: scaleAxis(rawCreator), color: '#fb7185' },
        { label: 'Builder', pct: scaleAxis(rawBuilder), color: '#60a5fa' },
        { label: 'Explorer', pct: scaleAxis(rawExplorer), color: '#fde68a' },
        { label: 'Analyst', pct: scaleAxis(rawAnalyst), color: '#34d399' },
      ]
    : [
        { label: 'Creator', pct: 84, color: '#fb7185' },
        { label: 'Builder', pct: 76, color: '#60a5fa' },
        { label: 'Explorer', pct: 90, color: '#fde68a' },
        { label: 'Analyst', pct: 72, color: '#34d399' },
      ];

  const nonDefaultChat = [...sessions]
    .filter((s) => s.title && !/^new chat$/i.test(s.title.trim()))
    .sort((a, b) => (b.messages?.length || 0) - (a.messages?.length || 0))[0];

  const archetype = pickArchetype(
    hasRealHistory,
    topTopicId,
    peakHour,
    userMsgs.length,
    avgWordsPerPrompt,
    firstName,
  );

  return {
    hasRealHistory,
    displayName: firstName,
    totalChats: sessions.length,
    totalMessages: allMessages.length,
    userMessages: userMsgs.length,
    assistantMessages: assistantMsgs.length,
    totalWordsAsked,
    avgWordsPerPrompt,
    longestPromptWords,
    activeDays: Math.max(hasRealHistory ? 1 : 0, activeDaySet.size),
    imagesCreated,
    tripsPlanned,
    sourcesExplored,
    peakHour,
    peakHourLabel: formatHour(peakHour),
    timeVibeTitle: vibe.title,
    timeVibeDesc: vibe.desc,
    favoriteDay: DAY_NAMES[favDayIdx] || 'Friday',
    topTopics: normalizedTopics,
    topKeywords,
    mindSignature,
    archetype,
    topChatTitle: nonDefaultChat?.title || null,
    activeModelName,
  };
}
