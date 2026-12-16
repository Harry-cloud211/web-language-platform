import { db, all, count, one, run } from './index.js';
import { PERMISSIONS, ROLES, ROLE_PERMISSIONS } from './rbac.js';
import { hashPassword } from '../utils/auth.js';
import { now, toSummary } from '../utils/helper.js';

const pwd123 = () => hashPassword('123456');

function seedRbac() {
  const created = now();
  PERMISSIONS.forEach((p) =>
    run(
      'INSERT INTO permissions (code, name, module, type, sort) VALUES (?, ?, ?, ?, ?)',
      p.code,
      p.name,
      p.module,
      p.type,
      p.sort,
    ),
  );
  ROLES.forEach((r) => {
    const id = run(
      'INSERT INTO roles (code, name, description, built_in, created_at) VALUES (?, ?, ?, 1, ?)',
      r.code,
      r.name,
      r.description,
      created,
    ).id;
    ROLE_PERMISSIONS[r.code].forEach((code) => {
      const p = one('SELECT id FROM permissions WHERE code = ?', code);
      if (p) run('INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)', id, p.id);
    });
  });
}

function roleId(code) {
  return Number(one('SELECT id FROM roles WHERE code = ?', code).id);
}

function createUser(data) {
  const created = data.created_at || now();
  const id = run(
    `INSERT INTO users (username, password, nickname, email, phone, avatar, bio, gender, language, level,
                        accept_consult, consult_intro, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    data.username,
    data.password || pwd123(),
    data.nickname,
    data.email || `${data.username}@langhub.edu.cn`,
    data.phone || '',
    data.bio || '',
    data.gender || 'unknown',
    data.language || '英语',
    data.level || '初级',
    data.accept_consult || 0,
    data.consult_intro || '',
    created,
    created,
  ).id;
  run('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', id, roleId(data.role));
  return id;
}

function seedUsers() {
  const adminId = createUser({
    username: 'admin',
    password: hashPassword('admin123'),
    nickname: '内容管理员',
    role: 'admin',
    bio: '负责平台用户、权限与内容审核，欢迎反馈问题。',
    language: '英语',
    level: '高级',
    created_at: now(-30),
  });

  const teacher1 = createUser({
    username: 'teacher1',
    nickname: '王雅琳老师',
    role: 'teacher',
    bio: '英语专业讲师，研究方向：二语习得与口语教学。',
    language: '英语',
    level: '高级',
    accept_consult: 1,
    consult_intro: '工作日 19:00-21:00 在线，欢迎咨询四六级备考与口语训练。',
    created_at: now(-28),
  });
  const teacher2 = createUser({
    username: 'teacher2',
    nickname: '佐藤健太老师',
    role: 'teacher',
    bio: '日语外教，JLPT N3-N1 语法与口语教学 8 年。',
    language: '日语',
    level: '高级',
    accept_consult: 1,
    consult_intro: '擅长日语语法辨析与口语提分，可帮忙修改作文。',
    created_at: now(-26),
  });
  const teacher3 = createUser({
    username: 'teacher3',
    nickname: '金志勋老师',
    role: 'teacher',
    bio: '韩语讲师，主授 TOPIK 中级写作与口语。',
    language: '韩语',
    level: '高级',
    accept_consult: 0,
    created_at: now(-24),
  });

  const students = [
    ['student1', '陈一诺', '英语', '中级', '大二，目标是六级 500+，正在强化听力。', -22],
    ['student2', '林小雨', '日语', '初级', '自学日语一年，准备 N3。', -20],
    ['student3', '赵子昂', '英语', '高级', '英语专业大三，准备雅思 6.5。', -18],
    ['student4', '周可欣', '法语', '初级', '法语零基础，刚开始学语音。', -12],
    ['student5', '孙浩然', '韩语', '中级', '喜欢韩综，想练口语。', -8],
    ['student6', '吴梦琪', '英语', '初级', '大一新生，先解决语法和词汇。', -4],
  ].map(([username, nickname, language, level, bio, offset]) =>
    createUser({ username, nickname, language, level, bio, role: 'student', created_at: now(offset) }),
  );

  return { adminId, teacher1, teacher2, teacher3, students };
}

function seedTags() {
  const list = [
    ['英语口语', '#409eff', '口语表达与发音训练'],
    ['听力训练', '#67c23a', '精听、泛听与影子跟读'],
    ['语法', '#e6a23c', '时态、语态、从句等语法点'],
    ['词汇', '#f56c6c', '背单词方法与词根词缀'],
    ['写作', '#909399', '作文模板与批改'],
    ['日语学习', '#8e44ad', '日语语法、五十音与JLPT'],
    ['韩语学习', '#16a085', '韩语发音与TOPIK'],
    ['四六级', '#d35400', '大学英语四六级备考'],
    ['雅思托福', '#2c3e50', '出国考试备考经验'],
    ['学习方法', '#00a2ae', '学习计划与工具'],
  ];
  const map = {};
  list.forEach(([name, color, description], i) => {
    map[name] = run(
      'INSERT INTO tags (name, color, description, created_at) VALUES (?, ?, ?, ?)',
      name,
      color,
      description,
      now(-20 + i),
    ).id;
  });
  return map;
}

const P = (text) => `<p>${text}</p>`;

function seedPosts(users, tags) {
  const posts = [
    {
      author: users.students[0],
      title: '分享一个坚持 90 天的精听方法（附具体步骤）',
      language: '英语',
      category: 'experience',
      days: 12,
      tags: ['听力训练', '学习方法'],
      content:
        P('很多同学问听力怎么练，我用下面这套方法从四级听力 15 分提高到 24 分，分享一下完整流程。') +
        P('<strong>材料选择：</strong>长度 30 秒到 1 分钟、难度略高于当前水平的音频，我用的是 BBC 6 Minute English。') +
        P('<strong>四步法：</strong>') +
        '<ol><li>盲听两遍，只记关键词，不暂停；</li><li>看文本精听，划出听不出的地方（多为连读、弱读）；</li><li>影子跟读三遍，模仿语调与重音；</li><li>第二天复听，检验是否还能听懂。</li></ol>' +
        P('关键不是听多少材料，而是同一段材料听透。每天 20 分钟，坚持比时长更重要。'),
    },
    {
      author: users.students[1],
      title: '求助：日语「は」和「が」到底怎么区分？',
      language: '日语',
      category: 'question',
      days: 9,
      tags: ['日语学习', '语法'],
      content:
        P('做 N4 阅读时经常被「は」和「が」卡住，网上说法太多，有没有比较好记的判别方法？附两个我的例句：') +
        P('① 私は学生です。② 誰が来ましたか。') +
        P('感觉第二个必须用「が」，但说不清原理，希望老师或学长学姐解答。'),
    },
    {
      author: users.teacher1,
      title: '四六级写作：三个万能开头 + 两个结尾（附批改要点）',
      language: '英语',
      category: 'resource',
      days: 8,
      tags: ['写作', '四六级'],
      content:
        P('阅卷老师平均 30 秒看完一篇作文，第一段决定印象分。下面三个开头句式请务必背熟并改写：') +
        P('1) Nowadays, whether ... has aroused heated discussion among college students.') +
        P('2) When it comes to ..., opinions vary from person to person.') +
        P('3) As is shown in the chart, the number of ... increased steadily from ... to ....') +
        P('结尾推荐：In conclusion, it is high time that we took effective measures to ....') +
        P('批改时我最常扣分的三点：主谓不一致、时态混乱、冠词缺失。写完请按这三项自查一遍。'),
    },
    {
      author: users.students[2],
      title: '雅思口语 Part 2 从 6 分到 7 分，我改掉的三件事',
      language: '英语',
      category: 'experience',
      days: 6,
      tags: ['英语口语', '雅思托福'],
      content:
        P('第一次考口语 6 分，第二次 7 分。回头看，真正起作用的是三个改变：') +
        P('<strong>1. 停止背答案。</strong>考官一听就能听出模板腔，改成记关键词 + 自己的故事。') +
        P('<strong>2. 每天录音。</strong>用手机录 1 分钟独白，回听时标出停顿和重复的地方。') +
        P('<strong>3. 练连接词。</strong>To be honest / What’s more / Having said that，让语言更自然。') +
        P('另外一定要练“不会的题怎么接话”，比如考官问到你完全不熟的领域，用 Well, I’m not an expert, but ... 过渡。'),
    },
    {
      author: users.students[5],
      title: '大一新生：背单词总是忘，是我方法不对吗？',
      language: '英语',
      category: 'question',
      days: 5,
      tags: ['词汇', '学习方法'],
      content:
        P('用 App 背了两个月，感觉记住的不到三成，第二天就想不起来。是不是我记忆力有问题？') +
        P('目前做法是每天 50 个新词，只记中文意思。想请教一下更科学的方式。'),
    },
    {
      author: users.teacher2,
      title: '日语 N3 语法重点：这 6 组句型一定要区分清楚',
      language: '日语',
      category: 'resource',
      days: 4,
      tags: ['日语学习', '语法'],
      content:
        P('N3 考试最爱出的就是“意思相近但接续不同”的句型，下面 6 组必须掌握：') +
        P('① ～ながら / ～つつ：前者接ます形词干，后者更书面。') +
        P('② ～ために / ～ように：前者接意志性动作，后者接可能形或非意志动作。') +
        P('③ ～らしい / ～そうだ / ～ようだ：传闻与样态的差别要分清。') +
        P('建议每个句型造 3 个自己的句子，比只背中文释义有效得多。课后练习在班级资料里，同学们可以下载。'),
    },
    {
      author: users.students[3],
      title: '法语零基础第一周：语音阶段踩过的坑',
      language: '法语',
      category: 'discussion',
      days: 3,
      tags: ['学习方法'],
      content:
        P('刚开始学法语，记录一下第一周的真实体验：') +
        P('• 鼻化音真的很难，建议对着镜子看口型；') +
        P('• 联诵（liaison）规则先记最常见的几种，不要一次背全；') +
        P('• 字母组合 -eau、-ou、-oi 发音要先固化，否则后面读词全乱。') +
        P('有没有同学一起组个学习小组？每天互相读 10 个单词。'),
    },
    {
      author: users.students[0],
      title: '整理了一份六级高频词根清单，欢迎补充',
      language: '英语',
      category: 'resource',
      days: 2,
      tags: ['词汇', '四六级'],
      content:
        P('按词根整理了一批六级高频词，方便成串记忆：') +
        P('<strong>-spect（看）</strong>：inspect、respect、prospect、spectator') +
        P('<strong>-port（搬运）</strong>：import、export、transport、portable') +
        P('<strong>-dict（说）</strong>：predict、dictate、contradict、verdict') +
        P('心得：一个词根带 4-6 个词，比孤立背单词效率高很多。欢迎大家补充同一词根的词。'),
    },
    {
      author: users.students[4],
      title: '看韩综学韩语真的有用吗？我的一个月实验',
      language: '韩语',
      category: 'experience',
      days: 1,
      tags: ['韩语学习', '学习方法'],
      content:
        P('做了一个月实验：每天看 40 分钟无字幕韩综，记录能听懂的句子数。') +
        P('结果：第 1 周几乎 0 句；第 4 周平均能听懂 8-10 句日常对话。') +
        P('结论：<strong>有用，但只能当泛听</strong>。真正提升还是要精听 + 跟读，否则会习惯性“听不懂就跳过”。') +
        P('推荐组合：无字幕泛听 20 分钟 + 有字幕精听 20 分钟，效果最好。'),
    },
    {
      author: users.teacher1,
      title: '关于“影子跟读”的常见误区（含示范音频获取方式）',
      language: '英语',
      category: 'discussion',
      days: 0,
      tags: ['英语口语', '听力训练'],
      content:
        P('很多同学做影子跟读时只是“跟着念”，这样效果有限。正确做法是：') +
        P('1. 耳朵先于嘴巴：先确定听到的音，再开口；') +
        P('2. 模仿语调曲线，而不是逐个单词；') +
        P('3. 每次只练 30 秒，练到几乎同步。') +
        P('示范音频我已上传到《英语口语实训》班级资料区，同学们可以下载对照练习。'),
    },
    {
      author: users.students[2],
      title: '雅思小作文流程图怎么写？求思路',
      language: '英语',
      category: 'question',
      days: 2,
      tags: ['写作', '雅思托福'],
      content:
        P('流程图总感觉没话说，写完只有 100 词。想请教一下结构应该怎么安排，是否需要写原因？') +
        P('以“玻璃瓶回收流程”为例，我目前只会按顺序罗列步骤。'),
    },
    {
      author: users.students[1],
      title: '分享我的日语五十音记忆卡（可复用模板）',
      language: '日语',
      category: 'resource',
      days: 7,
      tags: ['日语学习', '学习方法'],
      content:
        P('把五十音做成 4 组卡片，每组 12 张，正面假名、背面罗马音 + 一个例词。') +
        P('每天抽 10 分钟过一遍，一周就能默写。') +
        P('小技巧：把容易混的 シ/ツ、ソ/ン 单独成组，集中攻克。'),
    },
  ];

  const ids = posts.map((p) => {
    const created = now(-p.days);
    const id = run(
      `INSERT INTO posts (title, content, summary, cover, author_id, language, category, status, is_top, is_featured,
                          view_count, like_count, comment_count, favorite_count, created_at, updated_at)
       VALUES (?, ?, ?, '', ?, ?, ?, 'published', 0, 0, 0, 0, 0, 0, ?, ?)`,
      p.title,
      p.content,
      toSummary(p.content),
      p.author,
      p.language,
      p.category,
      created,
      created,
    ).id;
    (p.tags || []).forEach((name) => {
      if (tags[name]) run('INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)', id, tags[name]);
    });
    return id;
  });

  // 置顶/精华
  run('UPDATE posts SET is_top = 1 WHERE id = ?', ids[2]);
  run('UPDATE posts SET is_featured = 1 WHERE id IN (?, ?, ?)', ids[0], ids[3], ids[7]);

  return ids;
}

function seedComments(postIds, users) {
  const rows = [
    { post: 0, user: users.students[5], content: '太实用了！我一直是听完就过，从来没有复听环节，明天开始试。', days: 11, status: 'approved' },
    { post: 0, user: users.teacher1, content: '补充一点：精听时先别急着查词，把不确定的读音记下来，整段听完再核对，效果更好。', days: 11, status: 'approved' },
    { post: 0, user: users.students[3], content: '请问材料难度怎么判断“略高于当前水平”？', days: 10, status: 'approved' },
    { post: 1, user: users.teacher2, content: '简单记：提示主题用「は」，提示新信息或回答“谁”用「が」。你的第二个例句在回答“谁来了”，所以必须用「が」。', days: 9, status: 'approved' },
    { post: 1, user: users.students[4], content: '老师解释得很清楚，我也卡在这里很久了。', days: 8, status: 'approved' },
    { post: 2, user: users.students[0], content: '开头句式整理得很好，能不能再出一期图表作文的描述句？', days: 7, status: 'approved' },
    { post: 3, user: users.students[1], content: '“不会的题怎么接话”这段太有用了，我之前只会沉默。', days: 5, status: 'approved' },
    { post: 4, user: users.teacher1, content: '不是记忆力问题，是复现次数不够。把 50 个新词改成 20 个，并在第 1、2、4、7 天各复习一次。', days: 5, status: 'approved' },
    { post: 4, user: users.students[2], content: '推荐 Anki，间隔重复真的有效。', days: 4, status: 'approved' },
    { post: 5, user: users.students[1], content: '老师，请问「ために」和「ように」接意志性动词的判断有更简单的标准吗？', days: 3, status: 'approved' },
    { post: 6, user: users.students[5], content: '法语鼻化音我也练了很久，一起加油！', days: 2, status: 'approved' },
    { post: 7, user: users.teacher1, content: '很棒的整理，建议再补 -tract（拉）、-mit（送）两组，六级出现频率也高。', days: 1, status: 'approved' },
    // 待审核评论（命中敏感词，用于演示管理员审核）
    { post: 2, user: users.students[4], content: '同学作文可以找我代写，加微信详聊，价格便宜。', days: 1, status: 'pending' },
    { post: 8, user: users.students[2], content: '这里有免费的网课资源，加微信发你，绝对有效。', days: 0, status: 'pending' },
    { post: 9, user: users.students[5], content: '老师讲得很好，请问还有别的示范音频吗？', days: 0, status: 'approved' },
  ];
  rows.forEach((r) => {
    run(
      'INSERT INTO comments (post_id, user_id, parent_id, content, status, created_at) VALUES (?, ?, NULL, ?, ?, ?)',
      postIds[r.post],
      r.user,
      r.content,
      r.status,
      now(-r.days),
    );
  });
  // 二级回复
  const firstComment = one('SELECT id, post_id FROM comments ORDER BY id LIMIT 1');
  const replied = one('SELECT id FROM comments WHERE post_id = ? ORDER BY id LIMIT 1 OFFSET 2', postIds[0]);
  if (replied) {
    run(
      'INSERT INTO comments (post_id, user_id, parent_id, content, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      postIds[0],
      users.students[0],
      firstComment.id,
      '谢谢老师的补充，我试试先把整段听完再核对。',
      'approved',
      now(-10),
    );
  }
}

function seedViewsAndLikes(postIds, users) {
  const studentIds = users.students;
  const allUsers = [users.adminId, users.teacher1, users.teacher2, ...studentIds];
  let rnd = 20261216;
  const random = () => {
    rnd = (rnd * 1103515245 + 12345) % 2147483648;
    return rnd / 2147483648;
  };
  // 近 14 天的浏览记录，用于统计图表
  postIds.forEach((postId) => {
    for (let d = 13; d >= 0; d -= 1) {
      const times = Math.floor(random() * 9) + 2 + (13 - d) * 0.4;
      for (let i = 0; i < times; i += 1) {
        const uid = random() > 0.25 ? allUsers[Math.floor(random() * allUsers.length)] : null;
        const ts = now(-d);
        run('INSERT INTO post_views (post_id, user_id, ip, created_at) VALUES (?, ?, ?, ?)', postId, uid, '127.0.0.1', ts);
      }
    }
  });
  // 点赞与收藏
  postIds.forEach((postId, idx) => {
    studentIds.forEach((uid, i) => {
      if ((idx + i) % 3 === 0) run('INSERT OR IGNORE INTO post_likes (user_id, post_id, created_at) VALUES (?, ?, ?)', uid, postId, now(-3));
      if ((idx + i) % 5 === 0) run('INSERT OR IGNORE INTO favorites (user_id, post_id, created_at) VALUES (?, ?, ?)', uid, postId, now(-2));
    });
  });
  db.exec(`
    UPDATE posts SET
      view_count = (SELECT COUNT(*) FROM post_views v WHERE v.post_id = posts.id),
      like_count = (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = posts.id),
      favorite_count = (SELECT COUNT(*) FROM favorites f WHERE f.post_id = posts.id),
      comment_count = (SELECT COUNT(*) FROM comments c WHERE c.post_id = posts.id AND c.status = 'approved');
    UPDATE tags SET post_count = (SELECT COUNT(*) FROM post_tags pt JOIN posts p ON p.id = pt.post_id WHERE pt.tag_id = tags.id AND p.status = 'published');
  `);
}

function seedTeaching(users) {
  const c1 = run(
    'INSERT INTO classes (name, code, description, language, teacher_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    '英语口语实训班',
    'ENG2026',
    '每周一次线上口语角，重点训练四级口语与日常表达。',
    '英语',
    users.teacher1,
    now(-20),
  ).id;
  const c2 = run(
    'INSERT INTO classes (name, code, description, language, teacher_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    '日语 N3 冲刺班',
    'JPN2026',
    '针对 12 月 JLPT N3，语法专项 + 真题精讲。',
    '日语',
    users.teacher2,
    now(-16),
  ).id;

  [users.students[0], users.students[2], users.students[5]].forEach((uid) =>
    run('INSERT INTO class_members (class_id, user_id, joined_at) VALUES (?, ?, ?)', c1, uid, now(-10)),
  );
  [users.students[1], users.students[4]].forEach((uid) =>
    run('INSERT INTO class_members (class_id, user_id, joined_at) VALUES (?, ?, ?)', c2, uid, now(-8)),
  );

  const materials = [
    [users.teacher1, '四级听力真题高频场景词（PDF讲义）', '按机场、餐厅、租房、选课四大场景整理，含音频脚本。', 'document', '听力', '英语', '/uploads/demo/cet4-listening.pdf', 'cet4-listening.pdf', '', null, 46, -18],
    [users.teacher1, 'BBC 6 Minute English：影子跟读素材', '外部音频素材，配合本周课上的影子跟读训练使用。', 'link', '口语', '英语', '', '', 'https://www.bbc.co.uk/learningenglish/english/features/6-minute-english', c1, 32, -6],
    [users.teacher1, '六级写作模板与批改范例', '含 5 篇学生习作与逐句批改说明。', 'document', '写作', '英语', '/uploads/demo/cet6-writing.pdf', 'cet6-writing.pdf', '', c1, 27, -3],
    [users.teacher2, '日语 N3 语法 6 组易混句型练习', '配套课堂讲解的练习题与答案。', 'exercise', '语法', '日语', '/uploads/demo/jlpt-n3-grammar.pdf', 'jlpt-n3-grammar.pdf', '', c2, 21, -4],
    [users.teacher2, 'NHK Easy News 精读方法（公开课链接）', '外部公开课，讲如何用简易新闻练阅读。', 'link', '阅读', '日语', '', '', 'https://www3.nhk.or.jp/news/easy/', null, 12, -2],
  ];
  materials.forEach(([teacher, title, desc, type, category, language, fileUrl, fileName, linkUrl, classId, downloads, days]) =>
    run(
      `INSERT INTO materials (title, description, type, category, language, file_url, file_name, link_url, class_id, teacher_id, download_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      title,
      desc,
      type,
      category,
      language,
      fileUrl,
      fileName,
      type === 'link' ? linkUrl : '',
      classId,
      teacher,
      downloads,
      now(days),
      now(days),
    ),
  );
}

function seedAnnouncements(users) {
  const items = [
    ['平台正式上线：欢迎加入外语学习交流社区', '<p>同学们好！平台现已开放注册，支持发帖交流、班级学习、资料下载与 AI 学习助手。</p><p>请在个人资料中选择你正在学习的语种，方便教师为你推荐内容。</p>', 'published', 1, -20, 486],
    ['关于期末“学习成果帖”评选的通知', '<p>本学期将评选 10 篇优质学习成果帖，要求：</p><ul><li>包含具体方法与可验证的学习过程；</li><li>附至少 1 个可复用的资料或清单；</li><li>内容原创，禁止抄袭。</li></ul><p>评选结果将于月底公布，优秀作者可获得学习资料包。</p>', 'published', 0, -6, 233],
    ['评论审核规则说明', '<p>为避免广告与不当内容，含推广、代写等关键词的评论会自动进入人工审核队列，审核通过后公开展示。</p><p>如你的评论被误判，可私信教师或管理员说明。</p>', 'published', 0, -2, 97],
    ['（草稿）寒假多语种打卡活动方案', '<p>拟开展 21 天多语种打卡活动，每日发布一句翻译练习……</p>', 'draft', 0, -1, 0],
  ];
  items.forEach(([title, content, status, isTop, days, views]) =>
    run(
      `INSERT INTO announcements (title, content, summary, author_id, status, is_top, view_count, published_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      title,
      content,
      toSummary(content, 80),
      users.adminId,
      status,
      isTop,
      views,
      status === 'published' ? now(days) : null,
      now(days),
      now(days),
    ),
  );
}

function seedMessagesAndNotifications(users) {
  const conv = [
    [users.students[0], users.teacher1, '老师好，我六级听力总是错在 Section B 的长对话，有没有针对性的训练建议？', -3, 1],
    [users.teacher1, users.students[0], '长对话的关键是抓住“转折和结论”，建议你先做题干定位训练，每天 2 篇，把转折词 all but, actually 标出来。', -3, 1],
    [users.students[0], users.teacher1, '好的，我今天就开始练，谢谢老师！', -2, 1],
    [users.students[1], users.teacher2, '佐藤老师，N3 语法练习第 4 题不太理解，可以帮我讲讲吗？', -1, 0],
    [users.students[3], users.teacher1, '老师，法语语音阶段需要注意什么？我刚开始自学。', 0, 0],
  ];
  conv.forEach(([from, to, content, days, read]) =>
    run('INSERT INTO messages (from_id, to_id, content, is_read, created_at) VALUES (?, ?, ?, ?, ?)', from, to, content, read, now(days)),
  );

  const notes = [
    [users.students[0], 'comment', '收到新的评论', '王雅琳老师评论了你的帖子《分享一个坚持 90 天的精听方法》', '/post/1', -11, 1],
    [users.students[0], 'audit', '评论审核通过', '你的评论已公开展示', '/post/1', -10, 0],
    [users.teacher1, 'class', '有新同学加入班级', '吴梦琪 加入了班级《英语口语实训班》', '/classes/1', -5, 0],
    [users.students[1], 'reply', '收到新的回复', '金志勋老师回复了你的评论：简单记：提示主题用「は」…', '/post/2', -8, 1],
  ];
  notes.forEach(([uid, type, title, content, link, days, read]) =>
    run(
      'INSERT INTO notifications (user_id, type, title, content, link, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      uid,
      type,
      title,
      content,
      link,
      read,
      now(days),
    ),
  );
}

export function seedAll() {
  seedRbac();
  const users = seedUsers();
  const tags = seedTags();
  const postIds = seedPosts(users, tags);
  seedComments(postIds, users);
  seedViewsAndLikes(postIds, users);
  seedTeaching(users);
  seedAnnouncements(users);
  seedMessagesAndNotifications(users);
  return { users: count('SELECT COUNT(*) FROM users'), posts: count('SELECT COUNT(*) FROM posts') };
}

export function ensureSeed() {
  // permissions 必须在 roles 之前导入，这里单独保证基础数据完整
  if (count('SELECT COUNT(*) FROM permissions') === 0) {
    PERMISSIONS.forEach((p) =>
      run(
        'INSERT INTO permissions (code, name, module, type, sort) VALUES (?, ?, ?, ?, ?)',
        p.code,
        p.name,
        p.module,
        p.type,
        p.sort,
      ),
    );
  }
  if (count('SELECT COUNT(*) FROM users') > 0) return false;
  const result = seedAll();
  console.log(`[seed] 演示数据初始化完成：用户 ${result.users} 个，帖子 ${result.posts} 篇`);
  return true;
}

const isCli = process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('db/seed.js');
if (isCli) {
  if (process.argv.includes('--force')) {
    db.exec(`
      DELETE FROM ai_messages; DELETE FROM ai_conversations;
      DELETE FROM notifications; DELETE FROM messages;
      DELETE FROM class_members; DELETE FROM classes; DELETE FROM materials;
      DELETE FROM announcements; DELETE FROM post_views; DELETE FROM post_likes;
      DELETE FROM comment_likes; DELETE FROM favorites; DELETE FROM comments;
      DELETE FROM post_tags; DELETE FROM posts; DELETE FROM tags;
      DELETE FROM role_permissions; DELETE FROM user_roles; DELETE FROM users;
      DELETE FROM roles; DELETE FROM permissions;
    `);
    console.log('[seed] 旧数据已清空');
  }
  if (count('SELECT COUNT(*) FROM users') === 0) {
    const r = seedAll();
    console.log(`[seed] 完成：用户 ${r.users} 个，帖子 ${r.posts} 篇`);
    console.log('[seed] 账号：admin/admin123、teacher1/123456、student1/123456');
  } else {
    console.log('[seed] 数据库已有数据，跳过（如需重建请加 --force）');
  }
}
