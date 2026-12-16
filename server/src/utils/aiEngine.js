/** 外语学习知识引擎：词库 + 语法库 + 句型库 + 学习计划，可被大模型替换/增强 */

export const SUGGESTIONS = [
  '一般现在时和现在进行时有什么区别？',
  '帮我分析一下这个句子：The book was written by a young teacher.',
  'recommend 这个单词怎么用？',
  '写英语作文时开头段有哪些好用的句式？',
  '我是大二学生，想过四级，帮我排一个30天计划',
  '英语口语发音总是不准，有什么训练方法？',
];

const WORD_BANK = [
  { word: 'recommend', phonetic: '/ˌrekəˈmend/', pos: 'v.', cn: '推荐；建议', ex: 'I recommend reading this article twice.', exCn: '我建议把这篇文章读两遍。', tips: 'recommend doing sth / recommend sb to do sth，后接 that 从句要用 (should) + 动词原形。' },
  { word: 'acquire', phonetic: '/əˈkwaɪə(r)/', pos: 'v.', cn: '获得；习得（语言、技能）', ex: 'Children acquire language through interaction.', exCn: '儿童通过互动习得语言。', tips: '语言学习常用 acquire a language，比 learn 更强调自然习得过程。' },
  { word: 'progress', phonetic: '/ˈprəʊɡres/', pos: 'n./v.', cn: '进步；进展', ex: 'She has made great progress in speaking.', exCn: '她的口语有了很大进步。', tips: 'make progress 是不可数名词搭配，不加 a，也不能用 progresses。' },
  { word: 'opportunity', phonetic: '/ˌɒpəˈtjuːnəti/', pos: 'n.', cn: '机会', ex: 'This platform gives us the opportunity to practise English.', exCn: '这个平台给了我们练习英语的机会。', tips: 'opportunity to do sth / of doing sth；chance 更口语。' },
  { word: 'confident', phonetic: '/ˈkɒnfɪdənt/', pos: 'adj.', cn: '自信的', ex: 'I feel more confident when speaking Japanese now.', exCn: '我现在说日语更有自信了。', tips: 'be confident of/about sth；名词 confidence，注意与 confidential（机密的）区分。' },
  { word: 'vocabulary', phonetic: '/vəˈkæbjələri/', pos: 'n.', cn: '词汇；词汇量', ex: 'Reading widely enlarges your vocabulary.', exCn: '大量阅读能扩大词汇量。', tips: 'vocabulary 通常不可数；表示“一个单词”用 word。' },
  { word: 'grammar', phonetic: '/ˈɡræmə(r)/', pos: 'n.', cn: '语法', ex: 'Grammar helps you express ideas clearly.', exCn: '语法能帮助你清晰表达想法。', tips: '常见搭配：grammar rules / grammar mistakes / grammar point。' },
  { word: 'translate', phonetic: '/trænsˈleɪt/', pos: 'v.', cn: '翻译', ex: 'Could you translate this sentence into Chinese?', exCn: '你能把这句话翻译成中文吗？', tips: 'translate A into B；名词 translation，译者 translator。' },
  { word: 'fluent', phonetic: '/ˈfluːənt/', pos: 'adj.', cn: '流利的', ex: 'He is fluent in three languages.', exCn: '他能流利使用三种语言。', tips: 'be fluent in + 语言；副词 fluently 修饰动词。' },
  { word: 'motivate', phonetic: '/ˈməʊtɪveɪt/', pos: 'v.', cn: '激励；成为…的动机', ex: 'Good teachers motivate students to speak up.', exCn: '好老师会激励学生开口说。', tips: 'motivate sb to do sth；名词 motivation。' },
  { word: 'challenge', phonetic: '/ˈtʃælɪndʒ/', pos: 'n./v.', cn: '挑战；质疑', ex: 'Pronunciation is the biggest challenge for me.', exCn: '发音对我来说是最大的挑战。', tips: '作动词时意为“向…挑战/质疑”，challenge sb to do sth。' },
  { word: 'efficient', phonetic: '/ɪˈfɪʃnt/', pos: 'adj.', cn: '高效的', ex: 'Shadowing is an efficient way to improve listening.', exCn: '影子跟读是提高听力的高效方法。', tips: 'efficient 指“效率高”，effective 指“有效果”，注意区分。' },
  { word: 'environment', phonetic: '/ɪnˈvaɪrənmənt/', pos: 'n.', cn: '环境', ex: 'A language environment matters a lot.', exCn: '语言环境非常重要。', tips: '拼写易错：n 在 m 之前；形容词 environmental。' },
  { word: 'communicate', phonetic: '/kəˈmjuːnɪkeɪt/', pos: 'v.', cn: '交流；传达', ex: 'We communicate with each other in English.', exCn: '我们用英语交流。', tips: 'communicate with sb；名词 communication（不可数）。' },
  { word: 'attitude', phonetic: '/ˈætɪtjuːd/', pos: 'n.', cn: '态度', ex: 'A positive attitude makes learning easier.', exCn: '积极的态度让学习更轻松。', tips: 'attitude towards/to sth，介词常用 towards。' },
  { word: 'deadline', phonetic: '/ˈdedlaɪn/', pos: 'n.', cn: '截止日期', ex: 'The deadline for the essay is Friday.', exCn: '论文的截止日期是周五。', tips: 'meet / miss a deadline 是固定搭配。' },
  { word: 'revise', phonetic: '/rɪˈvaɪz/', pos: 'v.', cn: '复习；修改', ex: 'I revise new words before going to bed.', exCn: '我睡前复习新单词。', tips: '英式英语中 revise = 复习，美式常用 review。' },
  { word: 'pronunciation', phonetic: '/prəˌnʌnsiˈeɪʃn/', pos: 'n.', cn: '发音', ex: 'Your pronunciation is getting better.', exCn: '你的发音越来越好了。', tips: '动词是 pronounce，注意中间是 noun 不是 nun。' },
  { word: 'cooperate', phonetic: '/kəʊˈɒpəreɪt/', pos: 'v.', cn: '合作', ex: 'Group members should cooperate closely.', exCn: '小组成员应该紧密合作。', tips: 'cooperate with sb on sth；名词 cooperation。' },
  { word: 'essential', phonetic: '/ɪˈsenʃl/', pos: 'adj.', cn: '必不可少的', ex: 'Daily practice is essential for language learning.', exCn: '每日练习对语言学习必不可少。', tips: 'It is essential that sb (should) do，用虚拟语气。' },
];

const PHRASE_BANK = [
  { en: 'How are you doing?', cn: '你最近怎么样？' },
  { en: 'Nice to meet you.', cn: '很高兴认识你。' },
  { en: 'Could you say that again, please?', cn: '能请你再说一遍吗？' },
  { en: 'I am not sure I understand. Could you explain it?', cn: '我不太确定自己理解了，你能解释一下吗？' },
  { en: 'In my opinion, practice is more important than talent.', cn: '在我看来，练习比天赋更重要。' },
  { en: 'I would like to improve my speaking skills.', cn: '我想提高我的口语能力。' },
  { en: 'What does this word mean?', cn: '这个单词是什么意思？' },
  { en: 'How do you pronounce this word?', cn: '这个单词怎么读？' },
  { en: 'Thank you for your help.', cn: '谢谢你的帮助。' },
  { en: 'I am looking forward to your reply.', cn: '期待你的回复。' },
  { en: 'Practice makes perfect.', cn: '熟能生巧。' },
  { en: 'It is never too late to learn.', cn: '学习永远不嫌晚。' },
  { en: 'What do you think of this topic?', cn: '你对这个话题怎么看？' },
  { en: 'I totally agree with you.', cn: '我完全同意你的看法。' },
  { en: 'Sorry, I have to go now.', cn: '抱歉，我得走了。' },
  { en: 'お元気ですか。', cn: '你好吗？（日语）' },
  { en: 'はじめまして、よろしくお願いします。', cn: '初次见面，请多关照。（日语）' },
  { en: '안녕하세요, 만나서 반갑습니다.', cn: '你好，很高兴见到你。（韩语）' },
  { en: 'Bonjour, comment allez-vous ?', cn: '你好，你最近好吗？（法语）' },
  { en: 'Mucho gusto en conocerte.', cn: '很高兴认识你。（西班牙语）' },
];

const GRAMMAR = [
  {
    key: ['一般现在时', '现在进行时', 'present', '进行时'],
    title: '一般现在时 vs 现在进行时',
    body: [
      '一、核心区别',
      '• 一般现在时（do/does）：表示习惯、规律、客观事实。',
      '  例：I read English every morning.（习惯）',
      '• 现在进行时（am/is/are doing）：表示此刻正在发生或现阶段持续的动作。',
      '  例：I am reading an English novel these days.（现阶段持续）',
      '二、常见误区',
      '✗ I am knowing the answer.',
      '✓ I know the answer.（know 是状态动词，一般不用进行时）',
      '• 状态动词 think/believe/want/like/own 等通常不用进行时；',
      '  但表示“正在考虑”时例外：I am thinking about your idea.',
      '三、时间标志词',
      '• 一般现在时：every day、usually、often、on Sundays',
      '• 现在进行时：now、at the moment、these days、Look! Listen!',
      '四、小练习',
      '1) She ____ (study) Japanese every evening. → studies（第三人称单数）',
      '2) Be quiet! The students ____ (take) an exam. → are taking',
    ].join('\n'),
  },
  {
    key: ['被动', 'passive'],
    title: '被动语态（be + 过去分词）',
    body: [
      '一、构成：be + 过去分词，时态体现在 be 上。',
      '• 一般现在：English is spoken in many countries.',
      '• 一般过去：The song was written in 1998.',
      '• 现在完成：The report has been finished.',
      '二、用法',
      '• 强调动作承受者，或不必 / 不知道执行者：',
      '  The classroom is cleaned every day.',
      '• 需要说明执行者时用 by：',
      '  The novel was written by Mo Yan.',
      '三、易错点',
      '✗ The accident was happened yesterday.',
      '✓ The accident happened yesterday.（happen 是不及物动词，无被动）',
      '• 类似的还有 appear、belong、remain、take place 等。',
      '四、小练习',
      '1) The bridge ____ (build) in 2010. → was built',
      '2) New words should ____ (review) daily. → be reviewed（情态动词后接 be + 过去分词）',
    ].join('\n'),
  },
  {
    key: ['现在完成', '完成时', 'perfect'],
    title: '现在完成时（have/has + 过去分词）',
    body: [
      '一、两种含义',
      '• 过去的动作对现在造成影响：I have lost my key.（所以现在进不去）',
      '• 从过去持续到现在：I have studied English for six years.',
      '二、与一般过去时的区别',
      '• 现在完成时不与明确过去时间连用：',
      '  ✗ I have seen him yesterday.  ✓ I saw him yesterday.',
      '• 常见搭配：already、yet、ever、never、since、for、so far、recently、these days。',
      '三、since / for',
      '• since + 时间点：since 2020、since last week',
      '• for + 时间段：for three years',
      '四、小练习',
      '1) I ____ (live) here since 2018. → have lived',
      '2) ____ you ever ____ (be) to Japan? → Have, been',
    ].join('\n'),
  },
  {
    key: ['定语从句', '从句', 'relative', 'which', 'who'],
    title: '定语从句：关系代词怎么选',
    body: [
      '一、先看先行词指人还是指物，再看在从句中作什么成分',
      '• 指人：who（主语/宾语）、whom（宾语，正式）、whose（所属）',
      '• 指物：which（主语/宾语）、whose（所属）、that（主语/宾语，通用）',
      '• 地点：where；时间：when；原因：why',
      '二、例句',
      '• The teacher who helped me is from Canada.（who 作主语）',
      '• This is the book which/that I recommend.（which 作宾语，可省略）',
      '• I still remember the day when we first met.（when = on which）',
      '三、只能用 that 的情况',
      '• 先行词被 all、every、only、序数词、最高级修饰时；',
      '• 先行词既有人又有物时：the people and things that he mentioned。',
      '四、非限制性定语从句',
      '• 用逗号隔开，不能用 that：My teacher, who is from Canada, speaks fluent Chinese.',
      '五、小练习',
      '1) The girl ____ is singing is my sister. → who/that',
      '2) This is the city ____ I was born. → where',
    ].join('\n'),
  },
  {
    key: ['虚拟语气', 'subjunctive'],
    title: '虚拟语气：与事实相反的假设',
    body: [
      '一、与现在事实相反：if + 过去时（were），主句 would/could + 动词原形',
      '• If I were you, I would join the class.',
      '二、与过去事实相反：if + had done，主句 would have done',
      '• If I had practised more, I would have passed the exam.',
      '三、与将来事实相反：if + were to do / should do，主句 would do',
      '• If it should rain tomorrow, we would stay in.',
      '四、常见句型（用 (should) + 动词原形）',
      '• It is important/necessary that he (should) attend.',
      '• I suggest that she (should) read it again.',
      '• wish 从句：I wish I could speak Japanese fluently.',
      '五、小练习',
      '1) If he ____ (know) the answer, he would tell us. → knew',
      '2) I wish I ____ (not, miss) the lecture yesterday. → had not missed',
    ].join('\n'),
  },
  {
    key: ['非谓语', '动名词', '不定式', '分词', 'infinitive', 'gerund'],
    title: '非谓语动词：to do / doing / done 怎么选',
    body: [
      '一、基本含义',
      '• to do：目的、将来、一次具体动作 → I want to improve my listening.',
      '• doing：主动、进行、习惯性动作 → Reading aloud helps a lot.',
      '• done：被动、完成 → Written in simple English, the book is easy to read.',
      '二、常接 doing 的动词',
      'enjoy、mind、practise、avoid、finish、suggest、consider、look forward to（to 是介词）',
      '• I look forward to hearing from you.',
      '三、常接 to do 的动词',
      'want、hope、decide、plan、manage、refuse、afford、learn',
      '四、意思不同的高频考点',
      '• remember to do（记得要做） / remember doing（记得做过）',
      '• stop to do（停下来去做另一件事） / stop doing（停止正在做的事）',
      '五、小练习',
      '1) I practise ____ (speak) English every day. → speaking',
      '2) He decided ____ (join) the debate club. → to join',
    ].join('\n'),
  },
  {
    key: ['冠词', 'a an the'],
    title: '冠词：a / an / the / 零冠词',
    body: [
      '一、a / an：泛指“一个”，an 用于元音音素前',
      '• a university（/juː/ 是辅音音素） / an hour（h 不发音）',
      '二、the：特指、独一无二、上文提过',
      '• the sun、the same、the first、the book I bought yesterday',
      '三、零冠词',
      '• 泛指的复数或不可数名词：Languages are bridges.',
      '• 固定搭配：go to school（上学）、at home、by bus',
      '四、易错点',
      '✗ I like the English.  ✓ I like English.（语言名不加冠词）',
      '✗ He plays the football.  ✓ He plays football.（球类运动零冠词）',
    ].join('\n'),
  },
  {
    key: ['介词', 'preposition', 'in on at'],
    title: '时间介词 in / on / at',
    body: [
      '• at：具体时刻、节日点 → at 7 o’clock、at noon、at night',
      '• on：具体某天、星期、日期 → on Monday、on May 1st、on the morning of May 1st',
      '• in：较长时段 → in May、in 2026、in the morning、in winter',
      '• 记忆口诀：at 点、on 天、in 段（时间由小到大）',
      '• 小练习：We will meet ____ Friday morning. → on',
    ].join('\n'),
  },
];

const WRITING = {
  title: '英语作文常用句式模板',
  body: [
    '一、开头段（引出话题）',
    '• Nowadays, ... has become a hot topic among college students.',
    '• When it comes to ..., opinions vary from person to person.',
    '• As is shown in the chart, ... increased steadily from ... to ....',
    '二、主体段（论证）',
    '• First and foremost, ... plays an essential role in ....',
    '• What’s more, ... not only ... but also ....',
    '• Take ... as an example: ....',
    '• According to a recent survey, ... percent of students ....',
    '三、结尾段（总结/建议）',
    '• In conclusion, ... is of great significance to ....',
    '• It is high time that we took effective measures to ....',
    '• Only in this way can we ....',
    '四、提分小技巧',
    '• 段落开头用连接词（First / Moreover / However / Therefore）；',
    '• 每段 1 个观点 + 1 个例子，避免空话堆砌；',
    '• 结尾句用倒装或强调句提升句式多样性；',
    '• 完成后检查三件事：主谓一致、时态统一、冠词与单复数。',
  ].join('\n'),
};

const PLANS = {
  cet4: {
    title: '30 天四级冲刺计划（每天 90 分钟）',
    body: [
      '第 1 周｜打基础',
      '• 每天 40 个核心词（艾宾浩斯复习），20 分钟',
      '• 精听 1 段真题听力，做影子跟读 15 分钟',
      '• 语法薄弱点每天 1 个（时态 → 从句 → 非谓语）',
      '第 2 周｜题型突破',
      '• 阅读：每天 2 篇真题，限时 8 分钟/篇，精读错题句',
      '• 翻译：每天 1 句长句拆解，积累 5 个固定搭配',
      '• 听力：真题整套 1 遍，整理同义替换词',
      '第 3 周｜套题训练',
      '• 隔天 1 套真题（严格计时），另一天精析',
      '• 作文：背 3 个模板，写 4 篇并自评（结构/连接词/语法）',
      '第 4 周｜查漏补缺',
      '• 高频错词表过 3 遍；错题重做',
      '• 考前 2 天只做轻量复习，保证睡眠',
      '每日固定动作：单词 15′ + 听力 20′ + 阅读 30′ + 输出（写/说）15′ + 复盘 10′',
      '提示：计划要可执行——把每天任务写在便签上，完成即打勾。',
    ].join('\n'),
  },
  ielts: {
    title: '雅思 6.5 分 60 天规划',
    body: [
      '阶段一（1-20 天）：听力 + 阅读基础',
      '• 每天 1 个听力 section 精听，整理拼写易错词',
      '• 阅读每种题型各练 5 题，建立题干-原文同义替换表',
      '阶段二（21-40 天）：口语 + 写作',
      '• 口语 Part 1 每天 3 个话题各说 40 秒并录音',
      '• 写作小作文 4 种图表各写 3 篇，大作文积累 6 类话题素材',
      '阶段三（41-60 天）：全真模考',
      '• 每周 2 次全真模考，模考后当天复盘',
      '• 口语找同伴对练，重点纠正流利度与语调',
      '评分关键：流利度 > 词汇复杂度；写作 Task Response 优先于华丽句式。',
    ].join('\n'),
  },
  general: {
    title: '通用语言学习 4 周启动计划',
    body: [
      '第 1 周：建立输入习惯',
      '• 每天 20 分钟可理解输入（分级读物 / 慢速新闻 / 剧集片段）',
      '• 每天 10 个新词，配 1 个自己的例句',
      '第 2 周：加入输出',
      '• 每天写 3 句日记，用当周新词',
      '• 每周在平台发 1 篇学习帖，接收同伴反馈',
      '第 3 周：刻意练习弱项',
      '• 找出最薄弱的 1 项（听力/口语/语法），每天专项 15 分钟',
      '第 4 周：复盘与固化',
      '• 复习全部生词，整理错题本',
      '• 定下个月目标（可量化，如“能连续说 2 分钟不停顿”）',
      '核心原则：少量高频 > 突击长时间；输出倒逼输入。',
    ].join('\n'),
  },
};

const SPEAKING = {
  title: '口语与发音训练方法',
  body: [
    '一、影子跟读（Shadowing）',
    '• 材料：30 秒～1 分钟、难度略高于当前水平的音频',
    '• 步骤：盲听 → 看文本跟读 → 丢文本跟读 → 录音对比',
    '• 每天 10 分钟，重点模仿重音、连读、语调',
    '二、最小对立对训练（辨音）',
    '• ship / sheep、bit / beat、think / sink 等成对练习，先辨音再发音',
    '三、常见中式发音问题',
    '• /θ/ /ð/ 用舌尖轻触上齿，不要读成 s / z',
    '• 词尾辅音不要加“呃”：good 不是 gooder',
    '• 注意句子重音：I never said she stole my money.（重音位置不同，意思不同）',
    '四、输出练习',
    '• 每天用手机录 1 分钟独白（今日所学/观点表达）',
    '• 在平台发帖或私信老师，请对方指出 1 个改进点',
    '五、坚持标准',
    '先求“能听懂”，再求“好听”；流利度比完美发音更影响交流。',
  ].join('\n'),
};

export const RESOURCES = [
  { name: 'BBC Learning English', desc: '6 Minute English 系列适合每天精听，词汇与语法点讲解清晰', tag: '英语·听力' },
  { name: 'TED-Ed', desc: '短片配字幕，适合做影子跟读与学术表达积累', tag: '英语·口语' },
  { name: 'NHK Easy News', desc: '日语简易新闻，带假名标注，适合 N4-N3 过渡', tag: '日语·阅读' },
  { name: 'Talk to Me in Korean', desc: '韩语语法体系化讲解，配套音频练习发音', tag: '韩语·综合' },
  { name: 'Anki', desc: '间隔重复记忆卡工具，适合长期维护词汇与句型', tag: '工具' },
  { name: '本平台学习资料区', desc: '教师上传的讲义、习题与公开课链接，可按班级筛选', tag: '平台资源' },
];

function findWord(text) {
  const lower = String(text).toLowerCase();
  return WORD_BANK.find((w) => new RegExp(`\\b${w.word}\\b`, 'i').test(lower)) || WORD_BANK.find((w) => lower.includes(w.word));
}

function findGrammar(text) {
  const lower = String(text).toLowerCase();
  return GRAMMAR.find((g) => g.key.some((k) => lower.includes(k.toLowerCase())));
}

function findPhrase(text) {
  const lower = String(text).toLowerCase().trim();
  return PHRASE_BANK.find((p) => lower.includes(p.en.toLowerCase().slice(0, 12)) || p.en.toLowerCase().includes(lower));
}

function analyzeSentence(sentence) {
  const s = String(sentence).trim().replace(/[。！？!?]+$/, '');
  const words = s.split(/\s+/).filter(Boolean);
  const lines = [];
  lines.push(`句子：${s}`);
  lines.push(`词数：${words.length} 个`);
  const passive = /\b(be|is|am|are|was|were|been|being)\s+(\w+ed|written|spoken|made|done|given|taken|built)\b/i.test(s);
  const clause = /\b(which|who|that|whose|where|when)\b/i.test(s);
  const perfect = /\b(have|has|had)\s+\w+(ed|en)\b/i.test(s);
  const modal = /\b(can|could|should|would|must|may|might)\b/i.test(s);
  lines.push('');
  lines.push('结构分析：');
  if (passive) lines.push('• 含被动语态 be + 过去分词，动作承受者作主语，执行者可能由 by 引出。');
  if (clause) lines.push('• 含从句引导词（which/who/that 等），注意从句必须有完整的主谓结构。');
  if (perfect) lines.push('• 含完成时结构，强调对现在的影响或持续到现在。');
  if (modal) lines.push('• 含情态动词，后面接动词原形，可表达推测、能力或建议。');
  const firstVerb = words.findIndex((w) => /(ed|ing|s)$/i.test(w) && w.length > 3);
  if (firstVerb > 0) {
    lines.push(`• 谓语动词疑似出现在第 ${firstVerb + 1} 个词：${words[firstVerb]}，检查主谓是否一致。`);
  }
  lines.push('• 拆句建议：先找主干（谁 + 做什么），再把介词短语、从句、非谓语逐个挂回主干。');
  lines.push('');
  lines.push('你可以把这句话发到平台提问区，或私信老师获得逐词批改。');
  return lines.join('\n');
}

function detectIntent(text) {
  const t = String(text).toLowerCase();
  if (/翻译|translate|怎么译|英文怎么说|中文怎么说/.test(t)) return 'translate';
  if (/语法|时态|从句|被动|虚拟|冠词|介词|非谓语|grammar|tense/.test(t)) return 'grammar';
  if (/单词|词汇|什么意思|怎么用|用法|vocabulary|meaning|phrase/.test(t)) return 'word';
  if (/作文|写作|write|writing|模板|essay/.test(t)) return 'writing';
  if (/口语|发音|口音|pronounce|speaking|跟读/.test(t)) return 'speaking';
  if (/计划|规划|备考|怎么学|如何学|考级|四级|六级|雅思|托福|日语|韩语/.test(t)) return 'plan';
  if (/推荐|资料|资源|材料|书|网站/.test(t)) return 'resource';
  if (/句子|分析|成分|主干/.test(t)) return 'sentence';
  return 'general';
}

function localAnswer(text, user) {
  const intent = detectIntent(text);
  const lang = user?.language || '英语';
  const tail = '\n\n——以上由平台内置语言学习知识引擎生成，可在“AI 助手”中继续追问，或私信老师获得人工批改。';

  if (intent === 'grammar') {
    const g = findGrammar(text);
    if (g) return `${g.title}\n\n${g.body}${tail}`;
    return [
      '语法问题可以从三个层面拆解：形式、意义、使用场景。',
      '',
      '• 形式：这句话该用哪个时态/语态/句型？',
      '• 意义：这个结构表达的是“习惯”“影响”还是“假设”？',
      '• 使用场景：书面语还是口语，正式还是随意？',
      '',
      '告诉我具体句子或语法点（如“现在完成时”“定语从句”“被动语态”），我可以给出规则、例句与常见错误对比。',
      tail,
    ].join('\n');
  }

  if (intent === 'word') {
    const w = findWord(text);
    if (w) {
      return [
        `${w.word} ${w.phonetic} ${w.pos} ${w.cn}`,
        '',
        `例句：${w.ex}`,
        `译文：${w.exCn}`,
        '',
        `用法提示：${w.tips}`,
        '',
        '记忆建议：把这个词放进你自己的句子（与你的专业、生活相关），比背释义更牢固。',
        tail,
      ].join('\n');
    }
    return [
      '内置词库暂未收录这个词，给你一个可复用的拆词方法：',
      '',
      '1. 查词根词缀：如 re-（再）+ commend（托付）→ recommend（推荐）',
      '2. 看搭配：记动词时连介词一起记（depend on、consist of、result in）',
      '3. 造句：用这个词写一句与你生活相关的句子',
      '4. 复现：今天、明天、第 4 天、第 7 天各回顾一次（间隔重复）',
      '',
      '你也可以把单词发到提问区，让老师和同学一起补充例句。',
      tail,
    ].join('\n');
  }

  if (intent === 'translate') {
    const phrase = findPhrase(text);
    if (phrase) {
      return [`原文：${phrase.en}`, `译文：${phrase.cn}`, '', '提示：口语场景可连读，注意句尾语调。', tail].join('\n');
    }
    return [
      '翻译建议分三步走，能显著减少“中式表达”：',
      '',
      '1. 先抓主干：谁 + 做什么 + 对谁（把修饰成分先剥离）',
      '2. 再定结构：中文多短句并列，英文常用从句/非谓语整合',
      '3. 最后润色：检查时态、单复数、冠词、介词搭配',
      '',
      '如果你把需要翻译的中文或英文发给我，我可以先帮你做结构拆解与搭配建议；',
      '平台管理员配置大模型密钥后，这里会直接返回高质量译文。',
      tail,
    ].join('\n');
  }

  if (intent === 'writing') {
    return `${WRITING.title}\n\n${WRITING.body}\n\n提示：把你写好的段落发出来，我可以按“结构—连接词—语法”三项给出修改建议。${tail}`;
  }

  if (intent === 'speaking') {
    return `${SPEAKING.title}\n\n${SPEAKING.body}${tail}`;
  }

  if (intent === 'plan') {
    const t = String(text).toLowerCase();
    const plan = /四级|cet4|cet-4/.test(t) ? PLANS.cet4 : /雅思|ielts|托福|toefl/.test(t) ? PLANS.ielts : PLANS.general;
    return `${plan.title}\n\n${plan.body}${tail}`;
  }

  if (intent === 'resource') {
    return [
      '推荐几类适合长期使用的资源（按用途区分）：',
      '',
      ...RESOURCES.map((r) => `• ${r.name}（${r.tag}）：${r.desc}`),
      '',
      '使用建议：输入类资源每天固定 20 分钟，输出类每天至少 1 次（发帖、录音、口语对练）。',
      tail,
    ].join('\n');
  }

  if (intent === 'sentence') {
    const m = String(text).match(/[A-Za-z][^。！？\n]{8,}/);
    if (m) return `${analyzeSentence(m[0])}${tail}`;
    return `把英文句子贴出来（例如：The book was written by a young teacher.），我会分析主干、语态与从句结构。${tail}`;
  }

  return [
    `你好${user?.nickname ? `，${user.nickname}` : ''}！我是平台的${lang}学习助手，可以帮你做这些事：`,
    '',
    '• 语法讲解：时态、语态、从句、非谓语、冠词与介词',
    '• 词汇用法：搭配、例句、记忆方法',
    '• 句子分析：主干拆解、成分判断',
    '• 写作与口语：模板句式、发音训练方法',
    '• 学习规划：四六级、雅思托福或通用 4 周计划',
    '',
    '直接说出你的问题即可，例如“现在完成时和一般过去时怎么区分？”。',
    tail,
  ].join('\n');
}

/** 可选：调用外部 OpenAI 兼容大模型 */
async function remoteAnswer(text, history, user) {
  const { baseUrl, apiKey, model } = (await import('../config.js')).config.ai;
  if (!baseUrl || !apiKey || !model) return null;
  const messages = [
    {
      role: 'system',
      content: `你是“外语学习交流平台”的AI学习助手，面向中国大学生，语言方向：${user?.language || '英语'}。回答要分点、给例句、指出常见错误，中文解释，控制在 400 字以内。`,
    },
    ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: text },
  ];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const resp = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages, temperature: 0.6 }),
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateAnswer(text, history = [], user) {
  const remote = await remoteAnswer(text, history, user);
  if (remote) return { answer: remote, source: 'llm' };
  return { answer: localAnswer(text, user), source: 'local' };
}
