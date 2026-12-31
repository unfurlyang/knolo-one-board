const words = {
  en:{
    how:'How it works', lang:'中文', record:'Recording', select:'Select a reading', evidence:'Inspect the evidence',
    scope:'This page recomputes the scores from saved records. Run npm run check in the repository to verify the queries against the image. A receipt covers the retrieval. The score requires a separate calculation.',
    credit:'Fictional records · Created by unfurlyang with AI assistance',
    labels:['One take','After a cut','Logged cut','Same sum','Missing log','Cut back'],
    questions:['Could this be ','Could this be ','Can we confirm ','Can we confirm ','Can we confirm ','Could this be '],
    why:[
      'All three darts share one camera setting. A gives 77 and B gives 129. Getting 117 would require a switch that never happened.',
      'There was a cut after the first dart. Using A, then B, gives 117. Three other readings fit the same recording.',
      'The camera log places the first dart on A and the next two on B. Only one reading fits. The score is 7 + 60 + 50.',
      'The first two darts trade twelve points when the board moves. Both readings give 81, even though neither individual score is settled.',
      'The second recording has lost its camera log. We cannot assume either setting was available. Retrieve the missing record before scoring.',
      'The last shot returns to the first take. Darts 1 and 3 share one setting even with a cut in between. Their scores still rule out 117.'
    ],
    verdict:{EXCLUDED:'Ruled out',UNRESOLVED:'Still possible',SUPPORTED:'Confirmed',INCOMPLETE:'Missing evidence'},
    cols:['Preset','Dart 1','Dart 2','Dart 3','Sum'],
    markers:['I','II','III'], titleEnd:'?', take:'Record', origin:'Centre', throw:'Dart', point:'pts',
    next:'Next dart',prev:'Previous dart', board:'Dartboard shown with camera preset ', lost:'No known preset',
    warning:'Invalid mix.', mixed:'The × row mixes presets within a take. Select it to see which darts were combined.',
    locked:'Every letter is one dart’s preset. Repeated takes must retain their preset.',
    selected:'Preset sequence', connected:'Same take', wrong:'Those throws share a take but use different settings here. This sum cannot be certified.',
    withheld:'The positions remain on file. The missing registration prevents a score for the full round.',
    view:'Focus dart', input:'Source', receipt:'Query receipt', outputs:'Verify and cite output', script:'Source code',
    names:{scorebook:'Scoring rules',register:'Camera register'}, lookup:'Query',
    help:[
      'The question is whether three recorded dart tips could add up to the displayed score. Each tip is a pixel in a 384 × 384 frame.',
      'The board can sit at A (192, 192) or B (186, 196). Its centre shifts six pixels left and four down. The tips stay fixed. A tiny shift can turn a single into a triple.',
      'Select a row, then a numbered dart. The diagram shows the registration for that dart. Each take gets one setting, even when we cut away and come back. A row marked × breaks this rule.',
      'The six recordings use invented data. The evidence drawer links each source to its query receipt. Run the local checks to reproduce the decisions.'
    ]
  },
  zh:{
    how:'如何复核',lang:'EN',record:'录像样本',select:'选择一组判读',evidence:'查看原始材料和凭证',
    scope:'此页根据已保存的记录重新计算分数。在仓库运行 npm run check 可以核对检索凭证。凭证只能核实检索过程，分数需另行计算。',
    credit:'使用虚构记录 · unfurlyang 在 AI 辅助下制作',
    labels:['一镜到底','中途切镜','机位已知','总分相同','记录缺失','切回原镜头'],
    questions:['有可能是 ','有可能是 ','能确认是 ','能确认是 ','能确认是 ','有可能是 '],
    why:[
      '三镖在同一个镜头里，必须共用一种校准。按 A 算是 77 分，按 B 算是 129 分。只有中途切换校准，才能凑出 117 分。',
      '第一镖之后切换了镜头。先用 A 再用 B 确实是 117 分，但还有另外三种判读也符合录像。',
      '机位记录显示第一镖使用 A，后两镖使用 B。唯一符合记录的总分是 7 + 60 + 50。',
      '切换校准后，第一镖多了 12 分，第二镖恰好少了 12 分。单镖分数有分歧，两种算法的总分都是 81。',
      '第二段录像缺少机位记录，无法确认它允许哪些校准方式。找回记录前，整轮暂时无法判分。',
      '第三镖切回了原镜头。即使中间插入另一段录像，第一镖和第三镖仍需共用校准，无法得到 117 分。'
    ],
    verdict:{EXCLUDED:'排除该分数',UNRESOLVED:'有可能，待确认',SUPPORTED:'可以确认',INCOMPLETE:'缺少记录'},
    cols:['校准','第一镖','第二镖','第三镖','合计'],
    markers:['一','二','三'],titleEnd:' 分吗？',take:'样本',origin:'靶心',throw:'第',point:'分',
    next:'下一镖',prev:'上一镖',board:'靶面使用校准 ',lost:'机位未知',
    warning:'无效组合。',mixed:'标 × 的一行在同一镜头里混用校准。点开它可以检查哪些分数被拼到了一起。',
    locked:'每个字母代表一镖采用的校准。同一镜头中的各镖必须使用同一校准。',
    selected:'校准顺序',connected:'同一镜头',wrong:'这些飞镖来自同一镜头，却用了不同的校准，不能据此认定总分。',
    withheld:'落点位置仍然可以查看。缺少校准记录，暂不计算整轮成绩。',
    view:'查看落点',input:'原始材料',receipt:'检索凭证',outputs:'验证与引用结果',script:'项目源码',
    names:{scorebook:'计分规则',register:'机位规则'},lookup:'检索词',
    help:[
      '每一镖的落点都是 384 × 384 画面里的一个像素。我们想知道，三个已记录的落点能否支持记分牌上的数字。',
      'A 的靶心在 (192, 192)，B 的靶心在 (186, 196)。靶面向左移六个像素、向下移四个像素，落点不变，单倍区就可能变成三倍区。',
      '先选表格中的一行，再选落点编号。图中会显示该镖的校准方式。切回原镜头时必须沿用同一种校准，标 × 的行违反了这一点。',
      '六组资料均为虚构。展开下方材料可查看每条记录对应的检索凭证。在本地运行核验命令可以复算结果。'
    ]
  }
};
