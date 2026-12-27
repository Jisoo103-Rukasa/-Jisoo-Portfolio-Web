/* =========================================================
   JISOO ARCHIVE · 杂志档案数据（assets/js/magazine-data.js）
   ---------------------------------------------------------
   由站长筛选后维护；「杂志」页面（magazine.html）读取 window.JISOO_MAGAZINE 渲染。

   数据结构：
   window.JISOO_MAGAZINE = {
     updatedAt: '2026-12-27',
     items: [
       {
         id: 'vogue-2026-11',
         magazine: 'VOGUE',                    // 杂志名（筛选胶囊按它分组）
         issue: '2026 年 11 月号',              // 期号（可选）
         date: '2026-11-10',                    // 发布日期（可选）
         title: 'JISOO 首登 VOGUE 封面 · 烟熏妆大片',
         text: '一句话简介（可选）',
         credit: '微博 @Perisoo_小球 · VOGUE 服饰与美容', // 图源署名（灯箱显示）
         sourceUrl: 'https://weibo.com/7823397282/...',   // 原微博链接（可选）
         cover: 'assets/img/magazine/vogue-2026-11/01.webp', // 封面（不填则用 images[0]）
         images: [
           { img: 'assets/img/magazine/vogue-2026-11/01.webp', w: 2000, h: 2500 }
         ]
       }
     ]
   };
   ========================================================= */
window.JISOO_MAGAZINE = {
  updatedAt: '2026-12-27',
  items: []
};
