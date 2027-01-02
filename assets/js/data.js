/* =========================================================
   JISOO ARCHIVE — 内容数据
   更新动态 / 作品时，优先修改本文件即可。
   信息核对至 2026.12.24（北京时间）。
   核对来源：JISOO 官网 jisoo.io、BLISSOO 官方 X、JISOO 官方 YouTube、Apple Music 等。
   ========================================================= */
window.JISOO_DATA = {
  dates: {
    blurRelease: "2027-04-02T00:00:00+09:00",
    sbsStart: "2026-12-25T17:30:00+09:00",
    sbsEnd: "2026-12-25T22:00:00+09:00",
    chugether: "2027-01-03T13:03:00+09:00"
  },

  /* ---------------- 首页「近期焦点」事件配置 ----------------
     统一在这里新增 / 修改 / 下架活动，首页卡片与倒计时自动跟随：
       main: true 为当前主焦点（大卡片），其余为次要事件（小卡片）
       precision: "datetime" 官方已公布具体时刻；"date" 仅公布日期（不虚构时刻，倒计时以 KST 当日 00:00 为界）
       endOfDay: true 表示以 KST 当日 23:59 作为结束（用于未公布结束时间的活动）
       status: upcoming 未开始 / before 进行中（如预售中）/ today 当日 / live 进行中 / after 已结束
       links: 官方来源、收听、活动页；calendar: 是否提供 .ics 日历下载 */
  events: [
    {
      id: "blur",
      main: true,
      kind: "album",
      title: "blur",
      scriptTitle: true,
      kicker: "首张个人正规专辑",
      label: "UPCOMING ALBUM",
      date: "2027-04-02",
      precision: "date",
      presaleFrom: "2026-12-24T00:00:00+09:00",
      status: { upcoming: "即将开始", before: "预售中", today: "今日发行", after: "已发行" },
      statusNote: "预售中 · 2026.12.24 开启",
      albumId: "blur",
      note: "Weverse Shop 预购进行中（至 2027.04.01 23:59 KST）· 曲目列表待官方公布",
      links: [
        { label: "官网预购 BLUR", url: "https://blissoo.lnk.to/blur", primary: true },
        { label: "BLISSOO 官方", url: "https://blissoo.co.kr" }
      ],
      listen: { label: "立即收听", url: "https://music.apple.com/us/artist/jisoo/1540724508" },
      source: { label: "BLISSOO 官方公告", url: "https://blissoo.co.kr", type: "official" },
      calendar: true
    },
    {
      id: "birthday",
      main: false,
      kind: "birthday",
      title: "Jisoo Day",
      kicker: "金智秀 · 每年 1 月 3 日",
      label: "HAPPY JISOO DAY",
      precision: "date",
      month: 1,
      day: 3,
      since: 1995,
      status: { before: "即将开始", today: "今日活动", after: "已结束" },
      note: "1995 · 果川市",
      links: [{ label: "JISOO 官网", url: "https://www.jisoo.io/", primary: true }],
      source: { label: "JISOO 官网", url: "https://www.jisoo.io/", type: "official" },
      calendar: true
    },
    {
      id: "party",
      main: false,
      kind: "event",
      title: "CHU-GETHER Party",
      kicker: "2027 生日特别活动",
      label: "BIRTHDAY EVENT",
      date: "2027-01-03T13:03:00+09:00",
      precision: "datetime",
      endOfDay: true,
      status: { before: "即将开始", today: "今日活动", live: "进行中", after: "已结束" },
      place: "BLUE SQUARE, SEOUL",
      note: "着装主题 STARDUST（深紫与银色）· 详情见官方 App",
      links: [{ label: "官方活动页", url: "https://link.jisoo.app/event/77", primary: true }],
      source: { label: "BLISSOO 官方", url: "https://link.jisoo.app/event/77", type: "official" },
      calendar: true
    }
  ],

  /* ---------------- 首屏节日标签（按 KST 日期生效，过期自动回落到默认） ---------------- */
  seasonTags: [
    { id: "christmas", label: "✿ Merry Jisoomas · 12.24", from: "12-18", to: "12-26" },
    { id: "birthday", label: "✿ HAPPY JISOO DAY · 01.03", from: "12-30", to: "01-03" },
    { id: "debut", label: "✿ DEBUT ANNIVERSARY · 08.08", from: "08-01", to: "08-08" }
  ],
  defaultSeasonTag: "✿ JISOO ARCHIVE · SINCE 2016",

  /* ---------------- 音乐作品 ---------------- */
  music: [
    {
      id: "blur",
      title: "blur",
      type: "首张正规专辑",
      date: "2027.04.02",
      year: "2027",
      status: "预售中",
      cover: "blur",
      tags: ["Studio Album", "即将发行"],
      tagline: "当所有模糊的心绪慢慢对焦，属于 JISOO 的第一张完整故事终于要来了。",
      desc: "2026 年 12 月 24 日，BLISSOO 官宣 JISOO 首张个人正规专辑《blur》将于 2027 年 4 月 2 日发行，官方站点 jisoo.io 与预售同步上线。专辑配置已公开：写真册、CD、小卡（4 款随机 2 张）、明信片 4 张、拍立得 1 张、海报 1 张、贴纸套装 1 套。在《CLICK》与《ADDICTED》两支风格迥异的先行曲之后，这张专辑将把不同面向的金智秀收进同一个完整篇章。曲目列表尚未公布，以官方最终发布为准。",
      tracks: [],
      trackNote: "曲目列表待官方公布",
      links: [
        { label: "官网预购 BLUR", url: "https://blissoo.lnk.to/blur" },
        { label: "官方站点 jisoo.io", url: "https://www.jisoo.io/" },
        { label: "Apple Music 艺人页", url: "https://music.apple.com/us/artist/jisoo/1540724508" }
      ]
    },
    {
      id: "click",
      title: "CLICK",
      type: "先行单曲",
      date: "2026.09.04",
      year: "2026",
      status: "已发行",
      cover: "assets/img/cover-click.webp",
      tags: ["Dance Pop", "先行曲"],
      tagline: "一场梦核游乐园里的机器人童话，也是正规专辑的第一声心跳。",
      desc: "《CLICK》是 JISOO 首张个人正规专辑的第一支先行单曲，2026 年 9 月 4 日 13:00（KST）发行。歌曲以合成器与贝斯为核心，JISOO 参与作词与编曲。MV 由 Joseph Kahn 执导，在泰国曼谷郊外取景：她饰演废弃游乐园中拥有“最后情感”的机器人，与机械熊 CLICK Bear 相遇，在梦核、科幻与暗黑童话之间，讲了一个关于吸引与成为人类的故事。",
      tracks: [{ no: 1, name: "CLICK", len: "2:39", audio: "assets/audio/click.mp3" }],
      links: [
        { label: "Apple Music", url: "https://music.apple.com/us/album/click-single/6805983708" },
        { label: "YouTube MV", url: "https://www.youtube.com/watch?v=sf02ugzPFE4" },
        { label: "Bilibili 舞台合集", url: "https://search.bilibili.com/all?keyword=JISOO%20CLICK" }
      ]
    },
    {
      id: "addicted",
      title: "ADDICTED",
      type: "先行单曲",
      date: "2026.10.30",
      year: "2026",
      status: "已发行",
      cover: "assets/img/cover-addicted.webp",
      tags: ["先行曲", "低音 Rap"],
      tagline: "更浓烈、更危险的心动，在水下与闪光之间失控。",
      desc: "作为正规专辑的第二支先行曲，《ADDICTED》于 2026 年 10 月 30 日发行。相比《CLICK》的沉静，这首歌以更低沉的声音、低音 Rap 段落与水下舞蹈的视觉，展现了 JISOO 更具攻击性与舞台掌控力的一面。两首先行曲一静一烈，拼出正规专辑的第一块版图。",
      tracks: [{ no: 1, name: "ADDICTED", len: "2:59", audio: "assets/audio/addicted.mp3" }],
      links: [
        { label: "Apple Music", url: "https://music.apple.com/us/album/addicted-single/6827293080" },
        { label: "YouTube MV", url: "https://www.youtube.com/watch?v=Pksr9T8m_aA" },
        { label: "Bilibili 舞台合集", url: "https://search.bilibili.com/all?keyword=JISOO%20ADDICTED" }
      ]
    },
    {
      id: "eyes-closed",
      title: "EYES CLOSED",
      aka: ["ZAYN", "合作单曲", "对唱"],
      type: "合作单曲",
      date: "2025.10.10",
      year: "2025",
      status: "已发行",
      cover: "assets/img/cover-eyesclosed.webp",
      tags: ["with ZAYN", "R&B"],
      tagline: "闭上眼去爱，不追问过去，也不害怕不完美。",
      desc: "JISOO 与 ZAYN 的首次合作，2025 年 10 月 10 日全球上线。流畅的 R&B 对唱里，JISOO 细腻的低音与 ZAYN 的磁性声线相互缠绕；MV 以深蓝与暗红为主色，两人像在宇宙中漫游。JISOO 参与了作词，这也是她首次与国际歌手合作单曲。",
      tracks: [{ no: 1, name: "EYES CLOSED", len: "3:01", audio: "assets/audio/eyes-closed.mp3" }],
      links: [
        { label: "Apple Music", url: "https://music.apple.com/us/album/eyes-closed-single/1843531061" }
      ]
    },
    {
      id: "amortage",
      title: "AMORTAGE",
      type: "首张迷你专辑",
      date: "2025.02.14",
      year: "2025",
      status: "已发行",
      cover: "assets/img/cover-amortage.webp",
      tags: ["Mini Album", "4 Tracks"],
      tagline: "爱情的碎片，被剪辑成一部完整的电影。",
      desc: "AMORTAGE 由“AMOR（爱）”与“MONTAGE（蒙太奇）”合成，是 JISOO 成立 BLISSOO 后的首张个人迷你专辑，2025 年 2 月 14 日发行。四首歌按爱情的发展顺序铺陈：从《earthquake》的悸动，到《Your Love》的幸福、《TEARS》的逞强，再到《Hugs & Kisses》的释怀。JISOO 参与了全部四首歌曲的创作。",
      tracks: [
        { no: 1, name: "earthquake", len: "3:11", audio: "assets/audio/earthquake.mp3" },
        { no: 2, name: "Your Love", len: "2:53", audio: "assets/audio/your-love.mp3" },
        { no: 3, name: "TEARS", len: "3:02", audio: "assets/audio/tears.mp3" },
        { no: 4, name: "Hugs & Kisses", len: "3:10", audio: "assets/audio/hugs-and-kisses.mp3" }
      ],
      links: [
        { label: "Apple Music", url: "https://music.apple.com/us/album/amortage-ep/1794049581" },
        { label: "YouTube MV · earthquake", url: "https://www.youtube.com/watch?v=2V6lvCUPT8I" }
      ]
    },
    {
      id: "me",
      title: "ME",
      aka: ["꽃", "꽃 (FLOWER)", "FLOWER"],
      type: "首张单曲专辑",
      date: "2023.03.31",
      year: "2023",
      status: "已发行",
      cover: "assets/img/cover-me.webp",
      tags: ["Single Album", "FLOWER"],
      tagline: "一朵红色的花，让所有人记住了 JISOO 的名字。",
      desc: "JISOO 的首张个人单曲专辑，2023 年 3 月 31 日发行，收录《FLOWER》与《All Eyes On Me》两首歌。主打曲《FLOWER》以极具辨识度的旋律与“红与黑”的视觉席卷全球，也让 JISOO 拿下 2023 MAMA 最佳女艺人、最佳舞蹈表演（女 solo）等奖项。这是她个人篇章的起点。",
      tracks: [
        { no: 1, name: "FLOWER", aka: ["꽃", "꽃 (FLOWER)"], len: "2:53", audio: "assets/audio/flower.mp3" },
        { no: 2, name: "All Eyes On Me", len: "2:44", audio: "assets/audio/all-eyes-on-me.mp3" }
      ],
      links: [
        { label: "Apple Music", url: "https://music.apple.com/us/album/me-single/1679414586" }
      ]
    }
  ],

  /* 额外曲目：不在专辑列表中，但本地有音频，可在播放器中播放 */
  extraTracks: [
    {
      id: "clarity",
      name: "Clarity",
      aka: ["翻唱", "Cover", "Solo Stage"],
      album: "Solo Stage Cover",
      albumNote: "特别舞台翻唱 · 演唱会 Solo 舞台",
      len: "4:13",
      audio: "assets/audio/clarity.mp3",
      cover: "assets/img/p01.webp"
    }
  ],

  ost: {
    id: "sun-showers",
    title: "Sun Showers",
    aka: ["愤怒的小鸟 3", "The Angry Birds Movie 3", "主题曲"],
    type: "影视原声 · OST",
    date: "2026.11.20",
    year: "2026",
    status: "已发行",
    cover: "assets/img/cover-sunshowers.webp",
    tags: ["OST", "The Angry Birds Movie 3"],
    tagline: "雨后的阳光，是她声音里少见的明亮表情。",
    desc: "为动画电影《愤怒的小鸟 3》献唱的主题曲，JISOO 参与作词。雨后的阳光，也是她声音里少见的明亮表情。",
    tracks: [{ no: 1, name: "Sun Showers", aka: ["愤怒的小鸟 3"], len: "2:52", audio: "assets/audio/sun-showers.mp3" }],
    links: [{ label: "Apple Music", url: "https://music.apple.com/us/album/sun-showers-from-the-angry-birds-movie-3-single/6829004089" }],
    link: "https://music.apple.com/us/album/sun-showers-from-the-angry-birds-movie-3-single/6829004089"
  },

  /* MV 影像档案：站内自托管 MP4，仅供粉丝站内欣赏，不提供下载；播放量由 Supabase mv_views 统计 */
  mvs: [
    { id: "sun-showers", youtube: "REUpBcmDbTE", title: "SUN SHOWERS", sub: "《愤怒的小鸟 3》主题曲 · Official MV", date: "2026.11.20", duration: "2:52", size: "71.1 MB", albumId: "sun-showers", cover: "assets/img/mv/sun-showers.webp", file: "assets/video/sun-showers.mp4", desc: "《愤怒的小鸟 3》主题曲官方 MV：雨后的阳光落在镜头里，JISOO 少见地以明亮轻快的表情出镜。" },
    { id: "addicted", youtube: "Pksr9T8m_aA", title: "ADDICTED", sub: "先行单曲 · Official MV", date: "2026.10.30", duration: "2:59", size: "63.2 MB", albumId: "addicted", cover: "assets/img/mv/addicted.webp", file: "assets/video/addicted.mp4", desc: "第二支先行曲 MV：更低沉的声音、低音 Rap 与水下舞蹈，把“上瘾”的危险与浓烈拍成一帧帧闪光。" },
    { id: "click", youtube: "sf02ugzPFE4", title: "CLICK", sub: "先行单曲 · Official MV", date: "2026.09.04", duration: "2:49", size: "36.4 MB", albumId: "click", cover: "assets/img/mv/click.webp", file: "assets/video/click.mp4", desc: "首支先行单曲 MV，由 Joseph Kahn 执导，在曼谷郊外的废弃游乐园里，讲述拥有“最后情感”的机器人与机械熊 CLICK Bear 的梦核童话。" },
    { id: "eyes-closed", youtube: "EN1tMeXQii0", title: "EYES CLOSED", sub: "with ZAYN · Official MV", date: "2025.10.10", duration: "3:12", size: "34.6 MB", albumId: "eyes-closed", cover: "assets/img/mv/eyes-closed.webp", file: "assets/video/eyes-closed.mp4", desc: "与 ZAYN 的首次合作 MV：深蓝与暗红之间，两个人在宇宙里漫游，闭上眼去爱。" },
    { id: "your-love", youtube: "6y70hwfVeVU", title: "Your Love", sub: "Special Video · Rainforest Wild ASIA, Singapore", date: "2025.08.12", duration: "2:54", size: "57.9 MB", albumId: "amortage", cover: "assets/img/mv/your-love.webp", file: "assets/video/your-love.mp4", desc: "《AMORTAGE》收录曲《Your Love》特别版影像，取景新加坡万态亚洲雨林探险园（Rainforest Wild ASIA）。" },
    { id: "earthquake", youtube: "2V6lvCUPT8I", title: "earthquake", sub: "首张迷你专辑《AMORTAGE》· Official MV", date: "2025.02.14", duration: "4:25", size: "66.4 MB", albumId: "amortage", cover: "assets/img/mv/earthquake.webp", file: "assets/video/earthquake.mp4", desc: "《AMORTAGE》主打曲 MV：爱情的悸动从第一帧开始摇晃，也是 BLISSOO 成立后的第一支个人 MV。" },
    { id: "flower", youtube: "YudHcBIxlYw", title: "FLOWER", sub: "《ME》· Official MV", date: "2023.03.31", duration: "3:05", size: "54.9 MB", albumId: "me", cover: "assets/img/mv/flower.webp", file: "assets/video/flower.mp4", desc: "首张个人单曲专辑《ME》主打曲《꽃 (FLOWER)》MV：红与黑成为那年最鲜明的记忆。" }
  ],

  /* ---------------- 影视作品 ---------------- */
  dramas: [
    {
      id: "monthly",
      title: "订阅男友",
      en: "Boyfriend on Demand",
      alias: "又译《月刊男友》",
      aka: ["月刊男友", "월간남친", "Monthly Boyfriend", "Netflix"],
      platform: "Netflix",
      date: "2026.03.06",
      dateRange: "2026.03.06 首播",
      episodes: "10 集",
      genre: "浪漫喜剧",
      role: "徐未来",
      director: "金正植",
      writer: "南宫导煐",
      coStar: "徐仁国",
      poster: "assets/img/acting/monthly-card.webp",
      posterPos: "center",
      fullPoster: "assets/img/acting/monthly-poster.webp",
      posterCredit: "主卡：BLISSOO 官方剧照；详情海报：Netflix 官方主海报",
      posterSources: [{ label: "BLISSOO 官方剧照", url: "https://www.blissoo.co.kr/en/news/view/?lang=en&name=jisoo-drama-boyfriendondemand" }, { label: "Netflix 官方海报", url: "https://about.netflix.com/en/news/boyfriend-on-demand-main-trailer" }],
      tagline: "如果恋爱可以订阅，你会选择哪一种心动？",
      desc: "被截稿追着跑的网漫 PD 徐未来，在疲惫的单身生活里意外得到一台“订阅男友”设备。她进入虚拟世界，体验各种无风险的完美恋爱，也在这个过程中重新唤醒沉睡已久的恋爱细胞。JISOO 与徐仁国共同主演，把当代人的疲惫、幻想与心动演得轻巧又真实。",
      highlights: ["导演 金正植 · 编剧 南宫导煐 · 共同主演 徐仁国", "2026.03.09–15 Netflix 全球非英语剧集周榜第一（480 万观看次数）", "2026 首尔国际电视剧大赏 亚洲明星奖"],
      watchUrl: "https://www.netflix.com/sg-zh/title/82007623",
      watchLabel: "Netflix 正版观看 / 官方预告",
      watchNote: "链接按地区可用性提供，不自动播放；版权归 Netflix 及原权利方所有。",
      where: "Netflix 全集上线"
    },
    {
      id: "newtopia",
      title: "新乌托邦",
      en: "Newtopia",
      alias: "뉴토피아",
      aka: ["Newtopia", "流感"],
      platform: "Coupang Play",
      date: "2025.02.07",
      dateRange: "2025.02.07–03.21",
      episodes: "8 集",
      genre: "丧尸 · 黑色喜剧",
      role: "姜英珠",
      director: "尹成贤",
      coStar: "朴正民",
      adaption: "改编自韩相云小说《流感》，并非同名作品",
      poster: "assets/img/acting/newtopia-card.webp",
      posterPos: "center 38%",
      fullPoster: "assets/img/acting/newtopia-poster.webp",
      posterCredit: "主卡：Amazon 官方剧照；详情海报：BLISSOO / Coupang 官方个人角色海报",
      posterSources: [{ label: "Amazon 官方剧照", url: "https://www.aboutamazon.com/news/entertainment/korean-dramas-amazon-prime-video" }, { label: "BLISSOO 官方角色海报", url: "https://blissoo.co.kr/en/news/view/?lang=en&name=jisoo-Newtopia25" }],
      tagline: "世界末日了，可我还没搞清楚我们为什么分手。",
      desc: "改编自韩相云小说《流感》（并非同名作品）。刚步入职场的工程系女神姜英珠，还没来得及和军人男友厘清感情裂痕，丧尸疫情便席卷首尔。一个被困在防空部队所在的高楼，一个穿行在丧尸横行的街头——他们在废墟里各自求生，也拼命向彼此奔去。",
      highlights: ["导演 尹成贤 · 共同主演 朴正民 · 2025.02.07–03.21", "2025 首尔国际电视剧大赏 亚洲明星奖", "改编自韩相云小说《流感》（非同名）"],
      watchUrl: "https://www.primevideo.com/detail/0K0HG6D7M5NDA4A232WIOJGTTJ",
      watchLabel: "Prime Video 正版观看 / 官方预告",
      watchNote: "链接按地区可用性提供，不自动播放；版权归 Prime Video 及原权利方所有。",
      where: "Coupang Play / Prime Video"
    },
    {
      id: "snowdrop",
      title: "雪滴花",
      en: "Snowdrop",
      alias: "설강화",
      aka: ["雪降花", "Snowdrop", "Snow Drop", "殷英路", "Young-ro"],
      platform: "JTBC",
      date: "2021.12.18",
      dateRange: "2021.12.18–2022.01.30",
      episodes: "16 集",
      genre: "时代 · 爱情 · 悬疑",
      role: "殷英路",
      director: "赵贤卓",
      writer: "俞贤美",
      coStar: "郑海寅",
      poster: "assets/img/acting/snowdrop-card.webp",
      posterPos: "center 32%",
      fullPoster: "assets/img/acting/snowdrop-poster.webp",
      posterCredit: "主卡：Disney 官方单人横图（中心 4:3 裁剪）；详情海报：Disney+ 日本官方主海报",
      posterSources: [{ label: "Disney 官方剧照", url: "https://press.disneyplus.com/disney-plus/snowdrop/images" }, { label: "Disney+ 日本主海报", url: "https://www.disneyplus.com/ja-jp/explore/snowdrop" }],
      tagline: "1987 年的首尔，一场始于误会的相遇，改写了一群人的命运。",
      desc: "JISOO 首次主演电视剧（非首次演戏，此前已有 MV 与电视剧客串）。1987 年首尔，大学生殷英路在宿舍里藏起了满身是血的秀浩——她以为他是一名参与运动的学生，却不知道他真正的身份。在时代的风暴与宿舍里短暂的日常之间，英路从一个被保护着的女孩，慢慢长成敢于做出选择的人。",
      highlights: ["导演 赵贤卓 · 编剧 俞贤美 · 共同主演 郑海寅 · 2021.12.18–2022.01.30", "JISOO 首次主演电视剧", "2022 首尔国际电视剧大赏 韩流电视剧女子演技奖"],
      watchUrl: "https://www.disneyplus.com/zh-hk/browse/entity-50b3f486-2300-42bc-a66f-5f41ecf697bb",
      watchLabel: "Disney+ 正版观看 / 官方预告",
      watchNote: "链接按地区可用性提供，不自动播放；版权归 Disney+ 及原权利方所有。",
      where: "JTBC 原播 · Disney+ 上线"
    }
  ],

  film: {
    title: "全知读者视角",
    en: "Omniscient Reader: The Prophecy",
    aka: ["全知读者", "Omniscient Reader", "전지적 독자 시점", "李智慧"],
    date: "2025.07.23",
    role: "电影出演·饰李智慧",
    poster: "assets/img/acting/omniscient-still.webp",
    posterCredit: "片方官方剧照",
    source: "https://omniscientreader.capelightpictures.com/",
    posterSource: "https://omniscientreader.capelightpictures.com/omniscient-reader_72dpi_05.jpg",
    desc: "在末日小说成为现实的世界里，她是紧随刘众赫的高中生战斗者——脑子转得快、行动力超强，也有着不愿被提起的心魔。"
  },

  /* 电影特别客串（按上映时间排序） */
  filmCameos: [
    {
      id: "dr-cheon",
      title: "千博士驱魔研究所：雪景的秘密",
      en: "Dr. Cheon and the Lost Talisman",
      ko: "천박사 퇴마 연구소: 설경의 비밀",
      aka: ["千博士驱魔研究所", "千博士和失落的护身符", "Dr. Cheon", "仙女", "Fairy"],
      date: "2023.09.27",
      role: "仙女（特别客串）",
      poster: "assets/img/acting/dr-cheon-poster.webp",
      posterCredit: "片方 Well Go USA 官方海报",
      source: "https://wellgousa.com/films/dr-cheon-lost-talisman",
      desc: "在姜栋元主演的奇幻驱魔电影中特别客串「仙女」一角，戏份不多，却是她第一次出现在大银幕上。"
    }
  ],

  /* 早期电视剧客串（按播出时间排序） */
  tvCameos: [
    {
      id: "producer",
      title: "制作人",
      en: "The Producer",
      date: "2015.05.23",
      episode: "第 4 集",
      role: "特别出演 · 饰演《两天一夜》新人艺人",
      desc: "KBS2 电视剧《制作人》第 4 集特别出演，饰演剧中虚构综艺《两天一夜》的新人艺人。",
      source: "https://yg-life.com/archives/51520?lang=en"
    },
    {
      id: "arthdal",
      title: "阿斯达年代记",
      en: "Arthdal Chronicles",
      date: "2019.06.22",
      episode: "第 7 集",
      role: "特别出演 · 饰赛娜莱",
      desc: "tvN 剧集《阿斯达年代记》第 7 集客串饰演赛娜莱。",
      source: "https://blissoo.com/en/filmography/"
    }
  ],

  /* ---------------- 画报与瞬间 ---------------- */
  gallery: [
    { id: "p01", img: "assets/img/p01.webp", cat: "stage", catLabel: "舞台", title: "舞台之后 · 一杯咖啡", sub: "2026.12 · NPOP 后台", credit: "Instagram @sooyaaa__ · 官方", ratio: "4 / 5", pos: "center" },
    { id: "p02", img: "assets/img/p02.webp", cat: "stage", catLabel: "舞台", title: "NPOP Limited Edition · 侧台", sub: "2026.12.21 · 特别舞台", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "9 / 16", pos: "center" },
    { id: "p03", img: "assets/img/p03.webp", cat: "stage", catLabel: "舞台", title: "水晶麦克风与双麻花辫", sub: "2026.12.23 · 音乐舞台", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "4 / 3", pos: "center" },
    { id: "p04", img: "assets/img/p04.webp", cat: "editorial", catLabel: "画报", title: "Golden · 香槟金礼服", sub: "2026.12.16 · 品牌活动", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "4 / 5", pos: "center" },
    { id: "p05", img: "assets/img/p05.webp", cat: "editorial", catLabel: "画报", title: "Golden · 回眸", sub: "2026.12.16 · 品牌活动", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "1 / 1", pos: "center" },
    { id: "p06", img: "assets/img/p06.webp", cat: "editorial", catLabel: "画报", title: "Golden · 侧影", sub: "2026.12.16 · 品牌活动", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "4 / 3", pos: "center" },
    { id: "p07", img: "assets/img/p07.webp", cat: "editorial", catLabel: "画报", title: "Cartier 之夜", sub: "2026.12 · Cartier 活动", credit: "Instagram @sooyaaa__ · 官方", ratio: "4 / 5", pos: "center" },
    { id: "p08", img: "assets/img/p08.webp", cat: "editorial", catLabel: "画报", title: "夜色里的橙光", sub: "2026.12.14 · Cartier 活动", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "4 / 5", pos: "center" },
    { id: "p09", img: "assets/img/p09.webp", cat: "editorial", catLabel: "画报", title: "珠宝与黑裙 · 特写", sub: "2026.12.10 · 珠宝画报", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "1 / 1", pos: "center" },
    { id: "p10", img: "assets/img/p10.webp", cat: "editorial", catLabel: "画报", title: "白色羽衣", sub: "2026.12.10 · 珠宝画报", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "4 / 5", pos: "center" },
    { id: "p11", img: "assets/img/p11.webp", cat: "editorial", catLabel: "画报", title: "黑色吊带裙", sub: "2026.12.10 · 珠宝画报", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "4 / 5", pos: "center" },
    { id: "p13", img: "assets/img/p13.webp", cat: "editorial", catLabel: "画报", title: "粉色褶皱", sub: "2026.12.10 · 珠宝画报", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "4 / 5", pos: "center" },
    { id: "p14", img: "assets/img/p14.webp", cat: "editorial", catLabel: "画报", title: "灰调针织与蓝宝石", sub: "2026.12 · Cartier × ELLE Japan", credit: "Instagram @sooyaaa__ · 官方", ratio: "4 / 5", pos: "center" },
    { id: "p15", img: "assets/img/p15.webp", cat: "editorial", catLabel: "画报", title: "白裙与蓝宝石项链", sub: "2026.12.14 · Cartier 活动", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "4 / 5", pos: "center" },
    { id: "p16", img: "assets/img/p16.webp", cat: "editorial", catLabel: "画报", title: "黑发侧颜", sub: "2026.12.10 · 珠宝画报", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "4 / 5", pos: "center" },
    { id: "p18", img: "assets/img/p18.webp", cat: "daily", catLabel: "日常", title: "电梯里的一瞬", sub: "2026.12 · 日常", credit: "Instagram @sooyaaa__ · 官方", ratio: "4 / 5", pos: "center" },
    { id: "p19", img: "assets/img/p19.webp", cat: "daily", catLabel: "日常", title: "黑色冷帽", sub: "2026.12.10 · 日常", credit: "Instagram @sooyaaa__ · 官方", ratio: "4 / 5", pos: "center" },
    { id: "p20", img: "assets/img/p20.webp", cat: "daily", catLabel: "日常", title: "紫色针织 · 午后", sub: "2026.12.10 · 日常", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "4 / 5", pos: "center" },
    { id: "p21", img: "assets/img/p21.webp", cat: "daily", catLabel: "日常", title: "一个人的甜点时间", sub: "2026.12.10 · 日常", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "4 / 5", pos: "center" },
    { id: "p23", img: "assets/img/p23.webp", cat: "daily", catLabel: "日常", title: "Cartier 之夜 · 自拍", sub: "2026.12.14 · Cartier 活动", credit: "微博 @ilovemyself_forJISOO · 原图", ratio: "4 / 5", pos: "center" }
  ],


  /* ---------------- 最新动态 ---------------- */
  newsFeatured: {
    date: "2026.12.24",
    cat: "音乐",
    badge: "重磅",
    title: "首张正规专辑《blur》官宣：2027 年 4 月 2 日发行",
    body: "就在平安夜，BLISSOO 公布了 JISOO 首张个人正规专辑《blur》的发行计划——2027 年 4 月 2 日，官方站点 jisoo.io 与预售同步上线，专辑配置（写真册、CD、小卡、明信片、拍立得、海报、贴纸套装）一并公开。从《CLICK》的梦核游乐园，到《ADDICTED》的水下失控，两支先行曲已经让我们看见她不同的切面。这一次，完整的故事终于要来了。",
    img: "blur"
  },

  news: [
    {
      id: "n-tvn-bogum-magical2-ep6-2027", date: "2026.12.27", cat: "综艺",
      title: "智秀客串《보검 매직컬2》（宝剑魔法师2）第6集，1月3日播出",
      body: "tvN官方预告显示，智秀将以临时店员身份登场。第6集预计于2027年1月3日北京时间18:45（韩国时间19:45）在韩国tvN播出。",
      img: null, pos: "center", thumbTitle: "보검 매직컬2", thumbSub: "tvN · 2027.01.03",
      verify: "official", tier: "A", sourceName: "tvN 官方节目页", eventAt: "2027-01-03T10:45:00Z",
      links: [{ label: "tvN 官方节目页", url: "https://tvn.cjenm.com/ko/The-Village-Barber2/" }, { label: "tvN Joy 官方预告（2026-12-27）", url: "https://www.youtube.com/watch?v=LeCUX0IfLB8" }]
    },
    {
      id: "n-birth-1995", date: "1995.01.03", cat: "公开行程",
      title: "金智秀出生",
      body: "出生于韩国京畿道军浦市。成长时期受父亲影响，喜欢电影和表演，学生时期参加戏剧社，并曾考虑学习戏剧电影专业；初中时期绘制了后来成为 SHUMON（小灰尘）的形象。",
      img: null, pos: "center", thumbTitle: "1995.01.03", thumbSub: "金智秀出生",
      links: [{ label: "YG 生日", url: "https://www.ygfamily.com/en/artists/jisoo/profile" }, { label: "出生地", url: "https://www.scmp.com/lifestyle/entertainment/article/3087692/jisoo-blackpink-mystery-girl-global-sensation-her-story-so" }, { label: "Vogue 访谈", url: "https://www.vogue.co.kr/2018/08/01/핑크-펑크/" }, { label: "SHUMON 访谈", url: "https://www.vogue.com/article/in-the-bag-jisoo" }]
    },
    {
      id: "n-yg-trainee-2011", date: "2011.07", cat: "公开行程",
      title: "加入YG，开启练习生生涯",
      body: "参加 YG 试镜，演唱李恩美《我有爱人了》，通过选拔后开始约五年的训练，后来选择专注训练。入社时间确认为 2011 年 7 月。",
      img: null, pos: "center", thumbTitle: "2011.07", thumbSub: "加入 YG · 练习生",
      links: [{ label: "YG 资料", url: "https://yg-life.com/archives/169186?lang=en" }, { label: "本人回顾", url: "https://news.sbs.co.kr/news/endPagePrintPopup.do?news_id=N1007966149" }]
    },
    {
      id: "n-mystery-girl-2012", date: "2012.05.04", cat: "公开行程",
      title: "神秘少女首次亮相",
      body: "YG 公开其匿名黑白预告照，以 Mystery Girl 身份进入公众视野，当时尚未公布姓名；2013 年同期媒体确认身份。",
      img: null, pos: "center", thumbTitle: "MYSTERY GIRL", thumbSub: "2012.05.04",
      links: [{ label: "YG 原帖", url: "https://yg-life.com/archives/12644?lang=ko" }, { label: "身份确认", url: "https://www.starnewskorea.com/music/2013/01/15/2013011508045117104" }]
    },
    {
      id: "n-kimjisoo-2013", date: "2013.01.15", cat: "公开行程",
      title: "首次实名公开",
      body: "YG 首次以 KIM JISOO 本名公开个人预告照，1 月 19 日再次公开。此时为出道筹备期。",
      img: null, pos: "center", thumbTitle: "KIM JISOO", thumbSub: "2013.01.15",
      links: [{ label: "原帖", url: "https://yg-life.com/archives/14467?lang=ko" }, { label: "第二组照片", url: "https://yg-life.com/archives/14476?lang=ko" }]
    },
    {
      id: "n-preview2-2013", date: "2013.01.19", cat: "公开行程",
      title: "第二组个人预告照公开",
      body: "YG LIFE 发布第二组金智秀个人照片。",
      img: null, pos: "center", thumbTitle: "PREVIEW 02", thumbSub: "2013.01.19",
      links: [{ label: "YG", url: "https://yg-life.com/archives/14476?lang=ko" }]
    },
    {
      id: "n-epik-mv-2014", date: "2014.10.21", cat: "影视",
      title: "首次出演音乐录影带",
      body: "出演 EPIK HIGH《SPOILER + HAPPEN ENDING》双曲合拍剧情 MV，以剧情表演获得关注，非演唱者。韩国当地 10 月 21 日零点（北京 10 月 20 日 23 点）。",
      img: null, pos: "center", thumbTitle: "EPIK HIGH MV", thumbSub: "2014.10.21",
      links: [{ label: "YG 原帖", url: "https://yg-life.com/archives/40106?lang=ko" }, { label: "同期报道", url: "https://sports.khan.co.kr/article/201410211444013" }]
    },
    {
      id: "n-hisuhyun-mv-2014", date: "2014.11.18", cat: "影视",
      title: "出演 HI SUHYUN《I’M DIFFERENT》MV",
      body: "剧情中饰演 BOBBY 的女友，非参与献唱。11 月 18 日为 MV 发布日，11 月 11 日为单曲发行日。",
      img: null, pos: "center", thumbTitle: "HI SUHYUN MV", thumbSub: "2014.11.18",
      links: [{ label: "YG 原帖", url: "https://yg-life.com/archives/42904?lang=en" }]
    },
    {
      id: "n-samsonite-2015", date: "2015.01.16", cat: "时尚",
      title: "开启广告模特活动",
      body: "与李敏镐共同出演 Samsonite RED 2015 春夏广告；后来还参与 2015 秋冬画报。以广告模特身份展开活动。",
      img: null, pos: "center", thumbTitle: "SAMSONITE RED", thumbSub: "2015.01.16",
      links: [{ label: "韩联社", url: "https://www.yna.co.kr/amp/view/AKR20150116133600005" }]
    },
    {
      id: "n-nikon-2015", date: "2015.04.02", cat: "时尚",
      title: "Nikon 1 J5 广告模特",
      body: "尼康韩国发布 Nikon 1 J5 相机，并宣布其广告模特身份。",
      img: null, pos: "center", thumbTitle: "NIKON 1 J5", thumbSub: "2015.04.02",
      links: [{ label: "同期报道", url: "https://www.ajunews.com/view/20150402140614899" }]
    },
    {
      id: "n-producer-2015", date: "2015.05.23", cat: "影视",
      title: "首次客串电视剧",
      body: "KBS2 电视剧《制作人》第 4 集特别出演，饰演剧中虚构综艺《两天一夜》的新人艺人。",
      img: null, pos: "center", thumbTitle: "PRODUCER", thumbSub: "KBS2 · 2015.05.23",
      links: [{ label: "YG 报道", url: "https://yg-life.com/archives/51520?lang=en" }]
    },
    {
      id: "n-angelstone-2015", date: "2015.08.07", cat: "影视",
      title: "出演《Angel Stone》电视广告",
      body: "NAVER 与 Fincon 游戏首篇电视广告开播；同期专业媒体确认金智秀为广告模特。",
      img: null, pos: "center", thumbTitle: "ANGEL STONE", thumbSub: "2015.08.07",
      links: [{ label: "NAVER 原公告", url: "https://www.navercorp.com/media/pressReleasesDetail?seq=29156" }, { label: "同期身份确认", url: "https://game.donga.com/80971/" }]
    },
    {
      id: "n-smart-2015", date: "2015.08.26", cat: "时尚",
      title: "SMART 学生服广告模特",
      body: "与 iKON 共同入选 SMART 学生服广告模特，9 月开始宣传活动。",
      img: null, pos: "center", thumbTitle: "SMART", thumbSub: "2015.08.26",
      links: [{ label: "同期报道", url: "https://www.ajunews.com/view/20150826133728638" }]
    },
    {
      id: "n-lg-2016", date: "2016.03.18", cat: "影视",
      title: "出演 LG 手机广告《I Love It》",
      body: "出演 LG 手机广告微电影女主，第一篇对应 Stylus 2，其后为 X Screen / X Cam；正式签约广告模特为 iKON。",
      img: null, pos: "center", thumbTitle: "LG I LOVE IT", thumbSub: "2016.03.18",
      links: [{ label: "YG 报道", url: "https://yg-life.com/archives/73028?lang=en" }]
    },
    {
      id: "n-debut-poster-2016", date: "2016.08.06", cat: "公开行程",
      title: "个人出道倒数两日海报",
      body: "YG 发布 JISOO 个人海报。",
      img: null, pos: "center", thumbTitle: "D-2 POSTER", thumbSub: "2016.08.06",
      links: [{ label: "YG 原帖", url: "https://yg-life.com/archives/78627?lang=en" }]
    },
    {
      id: "n-pokemon-2026", date: "2026.02.09", cat: "时尚",
      title: "宝可梦30周年全球宣传大使",
      body: "参加宝可梦 30 周年全球宣传活动《What's Your Favorite?》，以自己喜欢的伊布（Eevee）为主题出演广告。活动于美国当地 2026 年 2 月 8 日超级碗期间推出（亚洲 2 月 9 日）；官方公告确认全球活动合作，负责首尔拍摄的 Ace Production 称其为 global ambassador。",
      img: null, pos: "center", thumbTitle: "POKÉMON 30", thumbSub: "2026.02.09",
      links: [{ label: "宝可梦官方公告", url: "https://press.pokemon.com/en/releases/Pokemon-30th-Celebration-Unveil" }, { label: "官方图集", url: "https://30.pokemon.com/en-us/whats-your-favorite/" }, { label: "制作方资料", url: "https://www.acepro.kr/work/pokemon-whats-your-favorite-jisoo/" }]
    },
    {
      id: "n-sbs-daejeon-day2-2026", date: "2026.12.26", cat: "舞台",
      title: "SBS 歌谣大战 30 周年 DAY 2：JISOO 与申惟、云鹤搭档主持，连唱《CLICK》《FLOWER》《ADDICTED》",
      body: "12 月 25 日，2026 SBS 歌谣大战 30 周年第二天在日山 KINTEX 举行。JISOO 与 TWS 申惟、BOYNEXTDOOR 云鹤共同担任 MC，三人还合作翻唱了 Justin Bieber 的《Mistletoe》。JISOO 当晚带来《CLICK》《FLOWER》《ADDICTED》三曲舞台；韩媒报道歌谣大战连续两天拿下 2049 收视率第一，JISOO 相关片段播放量破百万。",
      img: null, pos: "center", thumbTitle: "SBS GAYO DAEJEON", thumbSub: "DAY 2 · 2026.12.25",
      links: [{ label: "Soompi 红毯图集", url: "https://www.soompi.com/article/1900423wpp/stars-celebrate-christmas-on-the-red-carpet-at-2026-sbs-gayo-daejeon-day-2" }]
    },
    {
      id: "n-jisoo-redcarpet-look-2026", date: "2026.12.26", cat: "时尚",
      title: "红毯造型刷屏：JISOO 全黑挂脖高开衩长裙亮相 SBS 歌谣大战",
      body: "12 月 25 日下午，JISOO 亮相 2026 SBS 歌谣大战 30 周年 DAY 2 红毯（日山 KINTEX 第 1 展馆）。她身穿全黑长裙：深 V 挂脖设计、胸前水滴形镂空、背部金色链条、丝绒束腰与高开衩褶皱裙摆，搭配黑色尖头细高跟与金色饰品。OSEN、朝鲜日报、Chosunbiz 等多家韩媒跟进报道；中文媒体称礼服来自 Schiaparelli、珠宝来自 Cartier，尚待官方确认。",
      img: null, pos: "center", thumbTitle: "RED CARPET", thumbSub: "SBS GAYO DAEJEON · 2026.12.25",
      links: [{ label: "OSEN 报道", url: "http://www.osen.co.kr/article/G1112928094" }, { label: "Soompi 红毯图集", url: "https://www.soompi.com/article/1900423wpp/stars-celebrate-christmas-on-the-red-carpet-at-2026-sbs-gayo-daejeon-day-2" }]
    },
    {
      id: "n0", date: "2026.12.24", cat: "活动",
      title: "2027 HAPPY JISOO DAY：生日活动「CHU-GETHER PARTY」定档 1 月 3 日",
      body: "BLISSOO 公布 2027 年 JISOO 生日特别活动「CHU-GETHER PARTY」：2027 年 1 月 3 日（周日）13:03（KST）在首尔 BLUE SQUARE Woori WON Banking Hall 举行，着装主题为「STARDUST」——深紫与银色。活动详情与入场方式以官方 App 页面为准。",
      img: null, pos: "center", thumbTitle: "CHU-GETHER", thumbSub: "JISOO DAY · 2027",
      links: [{ label: "官方活动页", url: "https://link.jisoo.app/event/77" }]
    },
    {
      id: "n1", date: "2026.12.24", cat: "舞台",
      title: "SBS 歌谣大战 30 周年：JISOO 任 12.25 MC，搭档金云鹤、申惟带来开场舞台",
      body: "2026 SBS 歌谣大战首次连续两天在 KINTEX 举行。12 月 25 日 17:30（KST）开演，JISOO 时隔多年重回 SBS 歌谣大战主持台，并与 BOYNEXTDOOR 金云鹤、TWS 申惟共同带来 MC 开场表演。",
      img: "assets/img/g-stage-sbs2.webp", pos: "center 40%"
    },
    {
      id: "n1b", date: "2026.12.21", cat: "音乐",
      title: "《CLICK》NFC PINK BEAR 特别版开启预售",
      body: "12 月 21 日起，单曲专辑《CLICK》NFC PINK BEAR 版开启预售，配置包含 OUTBOX、明信片 6 张、拍立得（2 款随机 1 张）与小卡。同一天，官方 YouTube 还上线了《CLICK》NPOP Limited Edition Side A 现场版。",
      img: "assets/img/cover-click.webp", pos: "center 35%",
      links: [
        { label: "官方预购", url: "https://lnk.to/clickpinkbear" },
        { label: "YouTube 现场版", url: "https://www.youtube.com/watch?v=V2HdYJVmepg" }
      ]
    },
    {
      id: "n2", date: "2026.12.21", cat: "舞台",
      title: "NPOP 特别舞台《CLICK》上线：暗夜圆台里的粉色童话",
      body: "NPOP LIMITED EDITION SIDE A 上线。复古麻花辫、粉色蕾丝流苏裙，在荒废游乐园的圆台与花瓣雨里，她重新演绎了《CLICK》。",
      img: "assets/img/g-stage-bunny.webp", pos: "center 50%",
      links: [{ label: "YouTube 官方", url: "https://www.youtube.com/watch?v=V2HdYJVmepg" }]
    },
    {
      id: "n3", date: "2026.11.20", cat: "音乐",
      title: "为《愤怒的小鸟 3》献唱主题曲《Sun Showers》",
      body: "JISOO 参与作词的英文主题曲随电影原声上线，雨后的阳光成为她声音里少见的明亮表情。影片中国内地定档 12 月 31 日。",
      img: "assets/img/cover-sunshowers.webp", pos: "center 40%"
    },
    {
      id: "n-wme", date: "2026.11.06", cat: "活动",
      title: "签约 WME：个人全球经纪事务交由好莱坞经纪巨头",
      body: "在第二支先行曲《ADDICTED》发行一周后，JISOO 与 WME 签约，由这家好莱坞经纪公司负责她的全球经纪事务。从音乐、影视到时尚，个人事业的版图再一次向外延伸。",
      img: null, pos: "center", thumbTitle: "WME", thumbSub: "GLOBAL REP · 2026"
    },
    {
      id: "n4", date: "2026.10.30", cat: "音乐",
      title: "第二支先行曲《ADDICTED》发行：更浓烈、更危险的心动",
      body: "继《CLICK》之后，JISOO 以更低沉的声音、低音 Rap 段落与水下舞蹈，展现全新面向。正规专辑的版图再落一子。",
      img: "assets/img/g-addicted.webp", pos: "center 35%",
      links: [{ label: "YouTube MV", url: "https://www.youtube.com/watch?v=Pksr9T8m_aA" }]
    },
    {
      id: "n5", date: "2026.10.08", cat: "荣誉",
      title: "凭《订阅男友》获首尔国际电视剧大赏亚洲明星奖",
      body: "第 21 届首尔国际电视剧大赏国际邀约部门亚洲明星奖。徐未来这个角色，让更多人看见了 JISOO 作为演员的轻盈与准确。",
      img: null, pos: "center"
    },
    {
      id: "n6", date: "2026.09.04", cat: "音乐",
      title: "先行单曲《CLICK》发行：一场梦核游乐园的机器人童话",
      body: "由 Joseph Kahn 执导 MV，在泰国曼谷取景。JISOO 参与作词与编曲，以 Dance Pop 为正规专辑按下播放键。",
      img: "assets/img/cover-click.webp", pos: "center 35%",
      links: [{ label: "YouTube MV", url: "https://www.youtube.com/watch?v=sf02ugzPFE4" }]
    },
    {
      id: "n-salomon", date: "2026.05.28", cat: "活动",
      title: "成为 Salomon 全球品牌大使：从舞台走进山野",
      body: "户外运动品牌 Salomon 官宣 JISOO 加入成为全球品牌大使，首波形象以 XT-Whisper GTX 等鞋款出镜，开启她「运动机能」风格的新章节。",
      img: "assets/img/ig/ig69872090449883.webp", pos: "center 30%"
    },
    {
      id: "n-metgala", date: "2026.05.04", cat: "活动",
      title: "首度登上 Met Gala 红毯：Dior 特别定制礼裙亮相纽约",
      body: "2026 年 Met Gala 以「Costume Art」为题，JISOO 首次踏上大都会艺术博物馆的阶梯。她身穿 Dior 特别定制的粉色亮片礼裙、搭配 Cartier 古董项链，像一朵温柔绽放的花。",
      img: "assets/img/ig/ig35466496879027.webp", pos: "center 25%"
    },
    {
      id: "n7", date: "2026.04.23", cat: "荣誉",
      title: "戛纳国际电视剧节 Madame Figaro 新星奖",
      body: "JISOO 成为该奖项首位亚洲及韩国得主。从偶像到演员，这座奖杯是国际影视圈给她的专业认证。",
      img: "assets/img/g-editorial-vogue.webp", pos: "center 28%"
    },
    {
      id: "n8", date: "2026.03.06", cat: "影视",
      title: "Netflix《订阅男友》全集上线：徐未来的虚拟恋爱实验",
      body: "又译《月刊男友》。JISOO 饰演被截稿追着跑的网漫 PD 徐未来，与徐仁国合作。上线后登顶 Netflix 全球非英语剧集榜，并进入 47 个国家或地区的 TOP 10。",
      img: null, pos: "center", thumbTitle: "徐未来", thumbSub: "NETFLIX · 2026"
    },
    {
      id: "n-eyesclosed", date: "2025.10.10", cat: "音乐",
      title: "与 ZAYN 合作《EYES CLOSED》：首次与国际歌手对唱",
      body: "JISOO 与 ZAYN 的首次合作，一首关于闭上眼去爱的 R&B 对唱。JISOO 参与作词，单曲进入 Billboard Hot 100——至此 BLACKPINK 每位成员都以个人身份登上过该榜。",
      img: "assets/img/cover-eyesclosed.webp", pos: "center 35%",
      links: [{ label: "Apple Music", url: "https://music.apple.com/us/album/eyes-closed-single/1843531061" }]
    },
    {
      id: "n-sda2025", date: "2025.10.02", cat: "荣誉",
      title: "凭《新乌托邦》获 2025 首尔国际电视剧大赏亚洲明星奖",
      body: "第 20 届首尔国际电视剧大赏国际邀约部门亚洲明星奖。姜英珠这个角色，让她在丧尸围城的废墟里展现出不一样的韧劲。",
      img: "assets/img/g-drama-newtopia-2.webp", pos: "center 30%"
    },
    {
      id: "n-omniscient", date: "2025.07.23", cat: "影视",
      title: "电影《全知读者视角》上映：电影出演·饰李智慧",
      body: "改编自热门网络小说，JISOO 电影出演、饰李智慧；继 2023 年《千博士驱魔研究所：雪景的秘密》特别客串后，再度登上大银幕。",
      img: null, pos: "center", thumbTitle: "李智慧", thumbSub: "OMNISCIENT READER · 2025"
    },
    {
      id: "n-amortage", date: "2025.02.14", cat: "音乐",
      title: "首张迷你专辑《AMORTAGE》发行：四首歌拼出爱情的蒙太奇",
      body: "「AMOR（爱）」与「MONTAGE（蒙太奇）」的合成词，也是 BLISSOO 成立后的第一张个人专辑。主打《earthquake》拿下美国 Billboard 世界数字歌曲销量榜第一。",
      img: "assets/img/cover-amortage.webp", pos: "center 35%",
      links: [{ label: "Apple Music", url: "https://music.apple.com/us/album/amortage-ep/1794049581" }]
    },
    {
      id: "n-newtopia", date: "2025.02.07", cat: "影视",
      title: "《新乌托邦》上线：姜英珠的丧尸围城生存记",
      body: "与朴正民合作，饰演工程系女神姜英珠。在首尔被丧尸占领的末日里，她一边逃生，一边守住自己的倔强。",
      img: "assets/img/g-drama-newtopia.webp", pos: "center 28%"
    },
    {
      id: "n-fanmeeting", date: "2025.02.04", cat: "活动",
      title: "官宣个人世界粉丝见面会「LIGHTS, LOVE, ACTION!」",
      body: "个人世界粉丝见面会正式官宣，场次涵盖马尼拉、曼谷、东京、澳门、台北、香港与河内。",
      img: null, pos: "center", thumbTitle: "LIGHTS, LOVE, ACTION!", thumbSub: "FANMEETING · 2025"
    },
    {
      id: "n-warner", date: "2025.01.29", cat: "音乐",
      title: "与美国华纳唱片签约：个人美国活动交由 Warner Records",
      body: "在首张迷你专辑发行前半个月，JISOO 宣布与美国华纳唱片（Warner Records）签约，由对方负责她在美国的个人音乐活动。",
      img: null, pos: "center", thumbTitle: "Warner Records", thumbSub: "US LABEL · 2025"
    },
    {
      id: "n-blissoo", date: "2024.02.21", cat: "活动",
      title: "成立个人厂牌 BLISSOO：从此自己掌舵",
      body: "JISOO 成立并全资拥有自己的经纪公司 BLISSOO，开启个人事业的新阶段。",
      img: null, pos: "center", thumbTitle: "BLISSOO", thumbSub: "EST. 2024"
    },
    {
      id: "n-gda2024", date: "2024.01.06", cat: "荣誉",
      title: "第 38 届金唱片奖：凭《FLOWER》拿下最佳数字音源与人气奖",
      body: "《FLOWER》发行不到一年，就在第 38 届金唱片奖拿下最佳数字音源与人气奖两项。",
      img: "assets/img/cover-me.webp", pos: "center 35%"
    },
    {
      id: "n-mama2023", date: "2023.11.29", cat: "荣誉",
      title: "2023 MAMA 一次拿下三座奖杯：最佳女艺人、最佳舞蹈表演、最佳音乐视频",
      body: "凭《FLOWER》与个人舞台，JISOO 在 2023 MAMA 大奖获得最佳女艺人、最佳女子个人舞蹈表演、最佳音乐视频三项大奖。",
      img: "assets/img/p01.webp", pos: "center 30%"
    },
    {
      id: "n-me", date: "2023.03.31", cat: "音乐",
      title: "首张个人单曲专辑《ME》发行：《FLOWER》的红与黑席卷全球",
      body: "作为 BLACKPINK 最后一位 solo 出道的成员，JISOO 以《FLOWER》与《All Eyes On Me》开启个人篇章。",
      img: "assets/img/cover-me.webp", pos: "center 35%",
      links: [{ label: "Apple Music", url: "https://music.apple.com/us/album/me-single/1679414586" }]
    },
    {
      id: "n-youtube", date: "2023.01.03", cat: "活动",
      title: "开设个人 YouTube 频道「행복지수 103%」：收益全数捐作公益",
      body: "频道名取自与「智秀」同音的韩文「指数」，她宣布频道收益将全数捐赠做公益。",
      img: null, pos: "center", thumbTitle: "행복지수 103%", thumbSub: "YOUTUBE · 2023"
    },
    {
      id: "n-sda2022", date: "2022.09", cat: "荣誉",
      title: "凭《雪滴花》获首尔国际电视节女子演员赏：第一座演技奖杯",
      body: "在首尔国际电视节拿下韩流电视剧部门女子演员赏，这是 JISOO 演员生涯的第一座演技奖。",
      img: "assets/img/g-drama-snowdrop-2.webp", pos: "center 30%"
    },
    {
      id: "n-cartier", date: "2022.05.25", cat: "活动",
      title: "成为 Cartier 全球品牌大使",
      body: "从 2019 年第一次为 Cartier 拍摄杂志封面，到 2022 年 5 月成为全球品牌大使，珠宝与她的名字从此紧紧相连。",
      img: "assets/img/p07.webp", pos: "center 30%"
    },
    {
      id: "n-snowdrop", date: "2021.12.18", cat: "影视",
      title: "《雪滴花》开播：首次主演电视剧，饰殷英路",
      body: "JTBC 剧集《雪滴花》首播（2021.12.18–2022.01.30），与郑海寅合作，共 16 集；这是她首次主演电视剧，并非首次演戏（此前已有 MV 与电视剧客串）。",
      img: "assets/img/g-drama-snowdrop-2.webp", pos: "center 30%"
    },
    {
      id: "n-dior", date: "2021.03.06", cat: "活动",
      title: "成为 Dior 时装与美妆双线全球大使",
      body: "Dior 官方宣布 JISOO 成为品牌时装与美妆双线全球大使，从此开始出现在全球的杂志与广告牌上。",
      img: "assets/img/g-editorial-vogue.webp", pos: "center 28%"
    },
    {
      id: "n-snowdrop-cast", date: "2020.08", cat: "影视",
      title: "确定出演《雪滴花》女主角：与郑海寅合作",
      body: "JISOO 确定出演赵贤卓执导的 JTBC 剧集《雪滴花》，饰演大学生殷英路；这是她首次主演电视剧。",
      img: null, pos: "center", thumbTitle: "殷英路", thumbSub: "JTBC · 2020"
    },
    {
      id: "n-dior-muse", date: "2020.07", cat: "活动",
      title: "被 Dior 称为品牌缪斯",
      body: "Dior 公开称 JISOO 为品牌缪斯；同年 9 月，她与 Cartier 拍下第一个合作广告「Panthère de Cartier」。",
      img: null, pos: "center", thumbTitle: "Dior Muse", thumbSub: "2020"
    },
    {
      id: "n-diorbeauty", date: "2019.12", cat: "活动",
      title: "成为 Dior Beauty 韩国大使",
      body: "出任 Dior 美妆（Dior Beauty）韩国大使，美妆线的合作正式落定。",
      img: null, pos: "center", thumbTitle: "Dior Beauty", thumbSub: "KOREA · 2019"
    },
    {
      id: "n-burberry", date: "2019.09.17", cat: "活动",
      title: "Burberry 伦敦时装周：被安排在前排看秀",
      body: "出席 Burberry 伦敦时装周大秀，被品牌安排在前排看秀。",
      img: null, pos: "center", thumbTitle: "BURBERRY", thumbSub: "LONDON · 2019"
    },
    {
      id: "n-dior-popup", date: "2019.08.19", cat: "活动",
      title: "第一次接触 Dior：出席首尔 Pop-up Store 开幕",
      body: "受邀出席 Dior 首尔 Pop-up Store 开幕活动，这是她与 Dior 的第一次正式碰面。",
      img: null, pos: "center", thumbTitle: "Dior", thumbSub: "SEOUL POP-UP · 2019"
    },
    {
      id: "n-arthdal", date: "2019.06.22", cat: "影视",
      title: "客串《阿斯达年代记》第 7 集：饰演赛娜莱",
      body: "在 tvN 剧集《阿斯达年代记》第 7 集中特别客串饰演赛娜莱。",
      img: null, pos: "center", thumbTitle: "赛娜莱", thumbSub: "tvN · 2019"
    },
    {
      id: "n-cartier-cover", date: "2019.06", cat: "活动",
      title: "首次为 Cartier 拍摄杂志封面",
      body: "第一次与 Cartier 合作拍摄杂志封面，珠宝品牌的长期合作由此开始。",
      img: null, pos: "center", thumbTitle: "Cartier", thumbSub: "MAGAZINE COVER · 2019"
    },
    {
      id: "n-coach", date: "2018.09.18", cat: "活动",
      title: "与 Coach 合作：出席纽约时装周，12 月再赴上海",
      body: "现身 Coach 纽约时装周秀场，12 月又飞往上海出席品牌大秀——时尚版图从这一年开始铺开。",
      img: null, pos: "center", thumbTitle: "COACH", thumbSub: "NYFW · 2018"
    },
    {
      id: "n-quiz", date: "2018.07.14", cat: "活动",
      title: "出演《意外的Q》：透露面试曲目是李恩美《我有爱人了》",
      body: "作为嘉宾出演《意外的Q》，她透露自己面试的曲目是李恩美的抒情歌《我有爱人了》，还自己跟制作单位洽谈了出席。",
      img: null, pos: "center", thumbTitle: "意外的Q", thumbSub: "2018"
    },
    {
      id: "n-mc-out", date: "2018.02.04", cat: "舞台",
      title: "从《人气歌谣》主持下车：与珍荣、道英的「珍JI道」一周年",
      body: "与 GOT7 珍荣、NCT 道英一起结束一年的固定主持，在「珍JI道」一周年纪念日向观众告别。",
      img: null, pos: "center", thumbTitle: "人气歌谣", thumbSub: "珍JI道 · 2018"
    },
    {
      id: "n-parttime", date: "2017.11.27", cat: "影视",
      title: "客串 Netflix《非正规职偶像》",
      body: "在 Netflix 剧集《非正规职偶像》中客串出演「人气歌谣 MC」的自己。",
      img: null, pos: "center", thumbTitle: "非正规职偶像", thumbSub: "NETFLIX · 2017"
    },
    {
      id: "n-superconcert", date: "2017.10.01", cat: "舞台",
      title: "主持 SBS K-POP Super Concert",
      body: "与 BTS V、GOT7 珍荣共同主持 SBS K-POP Super Concert（SF Music Festival）。",
      img: null, pos: "center", thumbTitle: "K-POP Super Concert", thumbSub: "SBS · 2017"
    },
    {
      id: "n-mc-fixed", date: "2017.02.05", cat: "舞台",
      title: "成为《人气歌谣》固定 MC：与珍荣、道英搭档",
      body: "与 GOT7 珍荣、NCT 道英搭档，成为 SBS《人气歌谣》固定主持人，一直主持到 2018 年 2 月 4 日。",
      img: null, pos: "center", thumbTitle: "人气歌谣", thumbSub: "FIXED MC · 2017"
    },
    {
      id: "n-mc-first", date: "2016.09.04", cat: "舞台",
      title: "首次主持《人气歌谣》：为定延代班",
      body: "为 TWICE 定延代班，与孔昇延、金玟锡搭档主持 SBS《人气歌谣》，第一次拿起音乐节目的主持棒。",
      img: null, pos: "center", thumbTitle: "人气歌谣", thumbSub: "FIRST MC · 2016"
    }
  ],

  /* ---------------- 时间线 ---------------- */
  timeline: [
    /* ---------- 1995–2015 出道前 ---------- */
    { cat: "life", ms: true, year: "1995", date: "01.03", title: "金智秀出生", text: "出生于韩国京畿道军浦市。成长时期受父亲影响，喜欢电影和表演，学生时期参加戏剧社，并曾考虑学习戏剧电影专业；初中时期绘制了后来成为 SHUMON（小灰尘）的形象。", sources: [{ label: "YG 生日", url: "https://www.ygfamily.com/en/artists/jisoo/profile" }, { label: "出生地", url: "https://www.scmp.com/lifestyle/entertainment/article/3087692/jisoo-blackpink-mystery-girl-global-sensation-her-story-so" }, { label: "Vogue 访谈", url: "https://www.vogue.co.kr/2018/08/01/핑크-펑크/" }, { label: "SHUMON 访谈", url: "https://www.vogue.com/article/in-the-bag-jisoo" }] },
    { cat: "life", ms: true, year: "2011", date: "07", title: "加入YG，开启练习生生涯", text: "参加 YG 试镜，演唱李恩美《我有爱人了》，通过选拔后开始约五年的训练，后来选择专注训练。入社时间确认为 2011 年 7 月。", sources: [{ label: "YG 资料", url: "https://yg-life.com/archives/169186?lang=en" }, { label: "本人回顾", url: "https://news.sbs.co.kr/news/endPagePrintPopup.do?news_id=N1007966149" }] },
    { cat: "life", ms: true, year: "2012", date: "05.04", title: "神秘少女首次亮相", text: "YG 公开其匿名黑白预告照，以 Mystery Girl 身份进入公众视野，当时尚未公布姓名；2013 年同期媒体确认身份。", sources: [{ label: "YG 原帖", url: "https://yg-life.com/archives/12644?lang=ko" }, { label: "身份确认", url: "https://www.starnewskorea.com/music/2013/01/15/2013011508045117104" }] },
    { cat: "life", ms: true, year: "2013", date: "01.15", title: "首次实名公开", text: "YG 首次以 KIM JISOO 本名公开个人预告照，1 月 19 日再次公开。此时为出道筹备期。", sources: [{ label: "原帖", url: "https://yg-life.com/archives/14467?lang=ko" }, { label: "第二组照片", url: "https://yg-life.com/archives/14476?lang=ko" }] },
    { cat: "life", year: "2013", date: "01.19", title: "第二组个人预告照公开", text: "YG LIFE 发布第二组金智秀个人照片。", sources: [{ label: "YG", url: "https://yg-life.com/archives/14476?lang=ko" }] },
    { cat: "acting", ms: true, year: "2014", date: "10.21", title: "首次出演音乐录影带", text: "出演 EPIK HIGH《SPOILER + HAPPEN ENDING》双曲合拍剧情 MV，以剧情表演获得关注，非演唱者。韩国当地 10 月 21 日零点（北京 10 月 20 日 23 点）。", sources: [{ label: "YG 原帖", url: "https://yg-life.com/archives/40106?lang=ko" }, { label: "同期报道", url: "https://sports.khan.co.kr/article/201410211444013" }] },
    { cat: "acting", year: "2014", date: "11.18", title: "出演 HI SUHYUN《I’M DIFFERENT》MV", text: "剧情中饰演 BOBBY 的女友，非参与献唱。11 月 18 日为 MV 发布日，11 月 11 日为单曲发行日。", sources: [{ label: "YG 原帖", url: "https://yg-life.com/archives/42904?lang=en" }] },
    { cat: "fashion", ms: true, year: "2015", date: "01.16", title: "开启广告模特活动", text: "与李敏镐共同出演 Samsonite RED 2015 春夏广告；后来还参与 2015 秋冬画报。以广告模特身份展开活动。", sources: [{ label: "韩联社", url: "https://www.yna.co.kr/amp/view/AKR20150116133600005" }] },
    { cat: "fashion", year: "2015", date: "04.02", title: "Nikon 1 J5 广告模特", text: "尼康韩国发布 Nikon 1 J5 相机，并宣布其广告模特身份。", sources: [{ label: "同期报道", url: "https://www.ajunews.com/view/20150402140614899" }] },
    { cat: "acting", ms: true, year: "2015", date: "05.23", title: "首次客串电视剧", text: "KBS2 电视剧《制作人》第 4 集特别出演，饰演剧中虚构综艺《两天一夜》的新人艺人。", sources: [{ label: "YG 报道", url: "https://yg-life.com/archives/51520?lang=en" }] },
    { cat: "acting", year: "2015", date: "08.07", title: "出演《Angel Stone》电视广告", text: "NAVER 与 Fincon 游戏首篇电视广告开播；同期专业媒体确认金智秀为广告模特。", sources: [{ label: "NAVER 原公告", url: "https://www.navercorp.com/media/pressReleasesDetail?seq=29156" }, { label: "同期身份确认", url: "https://game.donga.com/80971/" }] },
    { cat: "fashion", year: "2015", date: "08.26", title: "SMART 学生服广告模特", text: "与 iKON 共同入选 SMART 学生服广告模特，9 月开始宣传活动。", sources: [{ label: "同期报道", url: "https://www.ajunews.com/view/20150826133728638" }] },
    /* ---------- 2016 ---------- */
    { cat: "acting", year: "2016", date: "03.18", title: "出演 LG 手机广告《I Love It》", text: "出演 LG 手机广告微电影女主，第一篇对应 Stylus 2，其后为 X Screen / X Cam；正式签约广告模特为 iKON。", sources: [{ label: "YG 报道", url: "https://yg-life.com/archives/73028?lang=en" }] },
    { cat: "life", ms: true, year: "2016", date: "06.15", title: "成为 BLACKPINK 第三位公开成员", text: "YG 娱乐公开 JISOO 为 BLACKPINK 第三位成员（继 Jennie、Lisa 之后），距离正式出道还有不到两个月。" },
    { cat: "life", year: "2016", date: "08.06", title: "个人出道倒数两日海报", text: "YG 发布 JISOO 个人海报。", sources: [{ label: "YG 原帖", url: "https://yg-life.com/archives/78627?lang=en" }] },
    { cat: "life", ms: true, year: "2016", date: "08.08", title: "以 BLACKPINK 成员身份出道", text: "首张单曲专辑《SQUARE ONE》发行，双主打《WHISTLE》与《BOOMBAYAH》；她以队内门面与领唱的身份正式站上舞台。" },
    { cat: "awards", ms: true, year: "2016", date: "08.21", title: "出道后第一个音乐节目一位", text: "凭《WHISTLE》在 SBS《人气歌谣》拿下一位——距离出道仅 13 天，创下当时女团最快一位纪录。" },
    { cat: "host", year: "2016", date: "09.04", title: "首次主持《人气歌谣》", text: "为 TWICE 定延代班，与孔昇延、金玟锡搭档主持 SBS《人气歌谣》，第一次拿起音乐节目的主持棒。" },
    { cat: "music", year: "2016", date: "11.01", title: "第二张单曲专辑《SQUARE TWO》", text: "收录《PLAYING WITH FIRE》与《STAY》，主打《PLAYING WITH FIRE》，出道三个月后的第二次回归。" },
    { cat: "host", year: "2016", date: "11.10", title: "特别主持《M! Countdown》", text: "与队友 Jennie 一同担任 Mnet《M! Countdown》特别 MC。" },
    { cat: "awards", year: "2016", date: "12.02", title: "随 BLACKPINK 获 2016 MAMA 两奖", text: "在 2016 Mnet 亚洲音乐大奖拿下 Best of Next 与最佳音乐视频奖，出道第一年就站上了年末颁奖礼的领奖台。" },
    /* ---------- 2017 ---------- */
    { cat: "host", year: "2017", date: "02.05", title: "成为《人气歌谣》固定 MC", text: "与 GOT7 珍荣、NCT 道英搭档，成为 SBS《人气歌谣》固定主持人，一直主持到 2018 年 2 月 4 日。" },
    { cat: "music", year: "2017", date: "06.22", title: "单曲《As If It's Your Last》", text: "BLACKPINK 发行《As If It's Your Last（마지막처럼）》，MV 上线 16 小时播放量破千万。" },
    { cat: "music", year: "2017", date: "07.20", title: "日本武道馆首场海外 Showcase", text: "随 BLACKPINK 在日本武道馆举行首场海外 Showcase，为日本出道预热。" },
    { cat: "music", year: "2017", date: "08.30", title: "随 BLACKPINK 在日本出道", text: "日语出道专辑《BLACKPINK》发行，正式进军日本市场。" },
    { cat: "host", year: "2017", date: "10.01", title: "主持 SBS K-POP Super Concert", text: "与 BTS V、GOT7 珍荣共同主持 SBS K-POP Super Concert（SF Music Festival）。" },
    { cat: "acting", year: "2017", date: "11.27", title: "客串《非正规职偶像》", text: "在 Netflix 剧集《非正规职偶像》中客串出演「人气歌谣 MC」的自己。" },
    /* ---------- 2018 ---------- */
    { cat: "host", year: "2018", date: "02.04", title: "从《人气歌谣》主持下车", text: "与珍荣、道英一起结束一年的固定主持，在「珍JI道」一周年纪念日向观众告别。" },
    { cat: "music", year: "2018", date: "06.15", title: "首张迷你专辑《SQUARE UP》", text: "主打《DDU-DU DDU-DU》；BLACKPINK 首次进入 Billboard 200 主榜（第 40 位），刷新 K-pop 女团纪录。" },
    { cat: "host", year: "2018", date: "07.14", title: "出演《意外的Q》", text: "作为嘉宾出演《意外的Q》，透露自己面试的曲目是李恩美的抒情歌《我有爱人了》。" },
    { cat: "fashion", year: "2018", date: "09.18", title: "与 Coach 合作，出席纽约时装周", text: "现身 Coach 纽约时装周秀场，12 月又飞往上海出席品牌大秀——时尚版图从这一年开始铺开。" },
    /* ---------- 2019 ---------- */
    { cat: "music", year: "2019", date: "04.05", title: "迷你专辑《KILL THIS LOVE》", text: "BLACKPINK 发行《KILL THIS LOVE》，主打同名曲，进一步打开欧美市场。" },
    { cat: "music", ms: true, year: "2019", date: "04.12", title: "首个登上 Coachella 的 K-pop 女团", text: "随 BLACKPINK 登上美国 Coachella 音乐节，成为首个出演该音乐节的 K-pop 女团。" },
    { cat: "fashion", year: "2019", date: "06", title: "首次为 Cartier 拍摄杂志封面", text: "第一次与 Cartier 合作拍摄杂志封面，珠宝品牌的长期合作由此开始。" },
    { cat: "acting", year: "2019", date: "06.22", title: "客串《阿斯达年代记》第 7 集", text: "在 tvN 剧集《阿斯达年代记》第 7 集中特别客串饰演赛娜莱。" },
    { cat: "fashion", year: "2019", date: "08.19", title: "第一次接触 Dior", text: "受邀出席 Dior 首尔 Pop-up Store 开幕活动，这是她与 Dior 的第一次正式碰面。" },
    { cat: "fashion", year: "2019", date: "09.17", title: "Burberry 伦敦时装周前排", text: "出席 Burberry 伦敦时装周大秀，被安排在前排看秀。" },
    { cat: "fashion", year: "2019", date: "12", title: "成为 Dior Beauty 韩国大使", text: "出任 Dior 美妆（Dior Beauty）韩国大使，美妆线的合作正式落定。" },
    /* ---------- 2020 ---------- */
    { cat: "music", year: "2020", date: "06.26", title: "先行曲《How You Like That》", text: "BLACKPINK 首张正规专辑的先行曲发行，回归序幕由此拉开。" },
    { cat: "fashion", year: "2020", date: "07", title: "被 Dior 称为品牌缪斯", text: "Dior 公开称 JISOO 为品牌缪斯；同年 9 月，她与 Cartier 拍下第一个合作广告「Panthère de Cartier」。" },
    { cat: "acting", year: "2020", date: "08", title: "确定出演《雪滴花》女主角", text: "确定出演 JTBC 剧集《雪滴花》，饰演大学生殷英路，与郑海寅合作。" },
    { cat: "music", year: "2020", date: "08.28", title: "与 Selena Gomez 合作《Ice Cream》", text: "BLACKPINK 与 Selena Gomez 的合作单曲《Ice Cream》发行。" },
    { cat: "music", year: "2020", date: "10.02", title: "首张正规专辑《THE ALBUM》", text: "BLACKPINK 发行首张正规专辑《THE ALBUM》，JISOO 参与主打歌《Lovesick Girls》作词。" },
    { cat: "acting", year: "2020", date: "10.14", title: "Netflix 纪录片《Light Up the Sky》", text: "记录出道四年幕后故事的纪录片《BLACKPINK: Light Up the Sky》上线。" },
    /* ---------- 2021 ---------- */
    { cat: "music", year: "2021", date: "01.31", title: "首场线上演唱会《THE SHOW》", text: "BLACKPINK 举行首场线上演唱会「YG PALM STAGE - 2021 BLACKPINK: THE SHOW」。" },
    { cat: "fashion", ms: true, year: "2021", date: "03.06", title: "成为 Dior 时装与美妆全球大使", text: "Dior 官方宣布 JISOO 成为品牌时装与美妆双线全球大使，开始出现在全球的杂志与广告牌上。" },
    { cat: "acting", ms: true, year: "2021", date: "12.18", title: "《雪滴花》开播，首次主演电视剧", text: "JTBC《雪滴花》首播（2021.12.18–2022.01.30），与郑海寅合作，共 16 集；这是她首次主演电视剧，并非首次演戏。" },
    /* ---------- 2022 ---------- */
    { cat: "fashion", year: "2022", date: "05.25", title: "成为 Cartier 全球品牌大使", text: "Cartier 公开 JISOO 为最新一位全球品牌大使——从 2019 年第一次拍封面，到站上品牌全球代言的位置。" },
    { cat: "awards", year: "2022", date: "09", title: "凭《雪滴花》获首尔国际电视节演技奖", text: "在首尔国际电视节拿下韩流电视剧部门女子演员赏，这是她演员生涯的第一座演技奖杯。" },
    { cat: "music", year: "2022", date: "09.16", title: "BLACKPINK 正规二辑《BORN PINK》", text: "第二张正规专辑发行，登顶 Billboard 200 主榜，成为首个拿下该榜冠军的 K-pop 女团。" },
    { cat: "music", year: "2022", date: "10.15", title: "BORN PINK 世界巡演启程", text: "巡演首站在首尔开唱，随后走过北美、欧洲、亚洲与澳洲的体育场。" },
    /* ---------- 2023 ---------- */
    { cat: "life", year: "2023", date: "01.03", title: "开设个人 YouTube 频道「행복지수 103%」", text: "频道名取自与「智秀」同音的韩文「指数」，她宣布频道收益将全数捐作公益。" },
    { cat: "music", ms: true, year: "2023", date: "03.31", title: "首张个人单曲专辑《ME》", text: "主打曲《FLOWER》发行，红与黑成为这一年最鲜明的记忆；她也是 BLACKPINK 中最后一位 solo 出道的成员。" },
    { cat: "music", ms: true, year: "2023", date: "04.15", title: "领衔 Coachella 音乐节", text: "随 BLACKPINK 压轴登上 Coachella 主舞台，成为首个领衔该音乐节的 K-pop 团体。" },
    { cat: "acting", year: "2023", date: "09.27", title: "客串电影《千博士驱魔研究所：雪景的秘密》", text: "在姜栋元主演的奇幻驱魔电影中特别客串「仙女」一角——戏份不多，却是她第一次出现在大银幕上。" },
    { cat: "awards", year: "2023", date: "11.29", title: "2023 MAMA 一次拿下三座奖杯", text: "凭《FLOWER》与个人舞台获得最佳女艺人、最佳女子个人舞蹈表演、最佳音乐视频三项大奖。" },
    { cat: "life", year: "2023", date: "12.06", title: "与 YG 续签 BLACKPINK 团体合约", text: "BLACKPINK 全员与 YG 续签团体合约；个人合约则不再续约，为之后的个人厂牌埋下伏笔。" },
    /* ---------- 2024 ---------- */
    { cat: "awards", year: "2024", date: "01.06", title: "第 38 届金唱片奖两奖", text: "凭《FLOWER》拿下最佳数字音源与人气奖。" },
    { cat: "life", ms: true, year: "2024", date: "02.21", title: "成立个人厂牌 BLISSOO", text: "JISOO 成立并全资拥有自己的经纪公司，开启个人事业新阶段。" },
    /* ---------- 2025 ---------- */
    { cat: "life", year: "2025", date: "01.29", title: "与美国华纳唱片签约", text: "与 Warner Records 签约，由对方负责美国地区的个人活动。" },
    { cat: "life", year: "2025", date: "02.04", title: "宣布个人世界粉丝见面会", text: "「LIGHTS, LOVE, ACTION!」粉丝见面会巡回马尼拉、曼谷、东京、澳门、台北、香港与河内。" },
    { cat: "acting", year: "2025", date: "02.07", title: "《新乌托邦》上线（02.07–03.21）", text: "改编自韩相云小说《流感》（非同名），导演尹成贤；与朴正民合作，饰演工程系女神姜英珠。" },
    { cat: "music", ms: true, year: "2025", date: "02.14", title: "首张迷你专辑《AMORTAGE》", text: "成立 BLISSOO 后的首张个人专辑，四首歌拼出爱情的完整蒙太奇；主打《earthquake》拿下美国 Billboard 世界数字歌曲销量榜第一。" },
    { cat: "acting", year: "2025", date: "07.23", title: "电影《全知读者视角》上映", text: "电影出演·饰李智慧；继 2023 年《千博士驱魔研究所》客串后，再度登上大银幕。" },
    { cat: "awards", year: "2025", date: "10.02", title: "获 2025 首尔国际电视剧大赏亚洲明星奖", text: "凭《新乌托邦》的姜英珠，在第 20 届首尔国际电视剧大赏拿下亚洲明星奖。" },
    { cat: "music", year: "2025", date: "10.10", title: "与 ZAYN 合作《EYES CLOSED》", text: "首次与国际歌手合作，一首关于闭上眼去爱的 R&B 对唱；单曲进入 Billboard Hot 100，让 BLACKPINK 每位成员都以个人身份登上该榜。" },
    /* ---------- 2026 ---------- */
    { cat: "fashion", ms: true, year: "2026", date: "02.09", title: "宝可梦30周年全球宣传大使", text: "参加宝可梦 30 周年全球宣传活动《What's Your Favorite?》，以自己喜欢的伊布（Eevee）为主题出演广告。活动于美国当地 2026 年 2 月 8 日超级碗期间推出（亚洲 2 月 9 日）；官方公告确认全球活动合作，负责首尔拍摄的 Ace Production 称其为 global ambassador。", sources: [{ label: "宝可梦官方公告", url: "https://press.pokemon.com/en/releases/Pokemon-30th-Celebration-Unveil" }, { label: "官方图集", url: "https://30.pokemon.com/en-us/whats-your-favorite/" }, { label: "制作方资料", url: "https://www.acepro.kr/work/pokemon-whats-your-favorite-jisoo/" }] },
    { cat: "acting", year: "2026", date: "03.06", title: "Netflix《订阅男友》上线", text: "饰演徐未来，首次挑战浪漫喜剧，上线后登顶 Netflix 全球非英语剧集榜。" },
    { cat: "awards", ms: true, year: "2026", date: "04.23", title: "获戛纳国际电视剧节新星奖", text: "Madame Figaro 新星奖首位亚洲及韩国得主。" },
    { cat: "fashion", ms: true, year: "2026", date: "05.04", title: "首次出席 Met Gala", text: "以 Dior 造型登上纽约大都会艺术博物馆的阶梯，完成 Met Gala 首秀。" },
    { cat: "fashion", year: "2026", date: "05.28", title: "成为 Salomon 全球品牌大使", text: "运动机能品牌 Salomon 官宣 JISOO 加入，以 XT-Whisper GTX 等鞋款出镜。" },
    { cat: "music", year: "2026", date: "09.04", title: "先行曲《CLICK》发行", text: "首张正规专辑的第一支先行单曲，MV 由 Joseph Kahn 执导。" },
    { cat: "awards", year: "2026", date: "10.08", title: "获 2026 首尔国际电视剧大赏亚洲明星奖", text: "凭《订阅男友》的徐未来，再次拿下首尔国际电视剧大赏亚洲明星奖。" },
    { cat: "music", year: "2026", date: "10.30", title: "先行曲《ADDICTED》发行", text: "第二支先行曲，以低音 Rap 与水下舞蹈展现更浓烈的面向。" },
    { cat: "life", year: "2026", date: "11.06", title: "签约 WME", text: "与全球经纪公司 WME 签约，由其负责个人全球经纪事务。" },
    { cat: "music", year: "2026", date: "11.20", title: "献唱《愤怒的小鸟 3》主题曲《Sun Showers》", text: "为动画电影《愤怒的小鸟 3》演唱主题曲，并参与作词。" },
    { cat: "music", year: "2026", date: "12.24", title: "首张正规专辑《blur》预售开启", text: "官方站点 jisoo.io 同步上线，专辑配置与预购渠道一并公开。" },
    { cat: "host", year: "2026", date: "12.25", title: "2026 SBS 歌谣大战 MC", text: "与 TWS 申惟、BOYNEXTDOOR 云鹤共同主持 2026 SBS 歌谣大战 30 周年 DAY 2；带来《CLICK》《FLOWER》《ADDICTED》三曲舞台，三人还合唱了《Mistletoe》。" },
    /* ---------- 2027 ---------- */
    { cat: "life", year: "2027", date: "01.03", title: "2027 HAPPY JISOO DAY · CHU-GETHER PARTY", text: "生日特别活动在首尔 BLUE SQUARE 举行，着装主题 STARDUST。", future: true },
    { cat: "music", ms: true, year: "2027", date: "04.02", title: "首张正规专辑《blur》", text: "所有模糊的心绪慢慢对焦，第一张完整故事即将发行。", future: true }
  ],

  /* ---------------- 官方与平台链接 ---------------- */
  links: [
    { label: "Instagram", handle: "@sooyaaa__", url: "https://www.instagram.com/sooyaaa__/", icon: "IG" },
    { label: "YouTube", handle: "@sooyaaa__", url: "https://www.youtube.com/@sooyaaa__", icon: "YT" },
    { label: "X", handle: "@officialBLISSOO", url: "https://x.com/officialBLISSOO", icon: "X" },
    { label: "官网", handle: "jisoo.io", url: "https://www.jisoo.io/", icon: "官" },
    { label: "BLISSOO", handle: "官方厂牌", url: "https://blissoo.co.kr", icon: "B" },
    { label: "微博超话", handle: "#kimjisoo#", url: "https://s.weibo.com/weibo?q=%23kimjisoo%23", icon: "微" },
    { label: "Bilibili", handle: "JISOO 内容", url: "https://search.bilibili.com/all?keyword=JISOO", icon: "B站" }
  ],

  /* ---------------- 留言墙种子 ---------------- */
  seedNotes: [
    { id: "s1", name: "小四月", text: "从《WHISTLE》到《CLICK》，谢谢你把每一个阶段都活得这么漂亮。", stamp: "🌸", date: "2026.12.24", likes: 12 },
    { id: "s2", name: "春日来信", text: "《FLOWER》的红，是我整个 2023 年的背景色。", stamp: "🌹", date: "2026.12.23", likes: 9 },
    { id: "s3", name: "雪滴花读者", text: "英路啊，愿你永远被温柔以待。", stamp: "🌷", date: "2026.12.22", likes: 7 },
    { id: "s4", name: "Blink_0402", text: "2027.04.02，我们不见不散。", stamp: "🪷", date: "2026.12.24", likes: 15 },
    { id: "s5", name: "首尔夜风", text: "舞台上的你，永远比灯还亮。", stamp: "✿", date: "2026.12.21", likes: 6 },
    { id: "s6", name: "圣诞夜", text: "欢迎回来，MC Jisoo。12.25 见！", stamp: "🎄", date: "2026.12.24", likes: 11 }
  ]
};
