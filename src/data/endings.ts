import { BossQuest, EndingDef, SessionTurnLog } from '../types'

/**
 * 《16 大社死与封神结局图鉴》
 * 游戏化精髓：翻车比通关更好笑！收集控为了集齐所有爆笑 Bad Ending 会主动重玩并疯狂截屏发群
 */
export const ENDING_DEFS: EndingDef[] = [
  // ========== 8 大爆笑社死 Bad Ending ==========
  {
    id: 'bad_red_bang',
    kind: 'bad',
    emoji: '❗',
    code: 'BE-01',
    title: '喜提微信红色感叹号',
    subtitle: '消息已发出，但被对方拒收了',
    story: '你自信满满按下发送键，三秒后屏幕左边弹出一颗鲜红的感叹号。恭喜解锁当代社交最高礼遇：单向好友。',
    shareRoast: '刚才一句神操作，喜提微信红色感叹号，屏幕都快结霜了！',
    triggerHint: '在任意对话中踩中 0~1 分雷区触发对方拒收/拉黑',
    accentHex: '#DC2626',
  },
  {
    id: 'bad_ex_double_kill',
    kind: 'bad',
    emoji: '🌉',
    code: 'BE-02',
    title: '前任现任双杀 · 喜提睡天桥',
    subtitle: '亲密关系终极翻车现场',
    story: '想端水结果两头翻船：前任觉得你没担当，现任收拾行李连夜拉黑，只有楼下 24 小时便利店和天桥收留了你。',
    shareRoast: '挑战《前任深夜诈尸×现任在旁边》翻车，喜提隐藏结局《净身出户睡天桥》！',
    triggerHint: '在《前任深夜诈尸 × 现任在旁边》副本挑战受挫或触发低分雷区',
    accentHex: '#BE123C',
  },
  {
    id: 'bad_landlord_scam',
    kind: 'bad',
    emoji: '💸',
    code: 'BE-03',
    title: '白送 2500 押金 · 都市大冤种',
    subtitle: '办了 Tony 3000 卡，还被房东拉黑',
    story: '理发店总监夸你发质尊贵让你刷了三千块，回头退租房东收走钥匙把你拉黑。今天给都市消费主义交了双倍学费。',
    shareRoast: '挑战《理发店办卡×房东扣押金》喜提结局《都市顶级大冤种》！',
    triggerHint: '在《理发店办卡 × 房东扣押金》或合租维权场景踩雷',
    accentHex: '#EA580C',
  },
  {
    id: 'bad_boss_pie',
    kind: 'bad',
    emoji: '🥟',
    code: 'BE-04',
    title: '吃撑老老板三年大饼',
    subtitle: '新 offer 飞了，旧老板还不涨薪',
    story: '被 HR 压薪 20% 忍了，提离职又心软吃下老板“下季度提拔”的回头饼——三个月后新招来的替补坐上了你的工位。',
    shareRoast: '挑战《HR压薪×老东家画饼》惨遭拿捏，解锁结局《三年大饼吃到撑》！',
    triggerHint: '在《HR 压薪 20% × 老东家画饼》或面试离职场景踩雷',
    accentHex: '#B45309',
  },
  {
    id: 'bad_voice_torture',
    kind: 'bad',
    emoji: '🎧',
    code: 'BE-05',
    title: '60 秒语音酷刑 · 耳膜阵亡',
    subtitle: '深度 i 人电量彻底归零',
    story: '早上六点被特种兵旅伴拖去暴走三万步，垫了一千八不敢要，晚上还被迫贴着听筒听完 12 条带口音的 60 秒语音。',
    shareRoast: '深度 i 人副本阵亡！喜提《60秒语音酷刑耳膜穿孔》社死卡！',
    triggerHint: '在《特种兵旅伴 × 60秒语音轰炸》或深度i人场景踩雷',
    accentHex: '#047857',
  },
  {
    id: 'bad_ice_age',
    kind: 'bad',
    emoji: '🧊',
    code: 'BE-06',
    title: '人类冰河世纪制造者',
    subtitle: '一句回复把全场聊到零下 30 度',
    story: '你用极致的直球、说教和敷衍，成功让微信群里 80 个人集体进入长达三小时的庄严默哀。',
    shareRoast: '单局均分跌破 5 分，解锁社死结局《人类冰河世纪制造者》！',
    triggerHint: '单局（≥3题）平均分低于 5.0 分',
    accentHex: '#0284C7',
  },
  {
    id: 'bad_soft_doormat',
    kind: 'bad',
    emoji: '🧸',
    code: 'BE-07',
    title: '委屈系老好人荣誉勋章',
    subtitle: '嘴上“好吧没事”，被窝里气到凌晨三点',
    story: '周末加班接了、顺风车免费拉了、手办送熊孩子了——全世界的白嫖怪已经把你设为置顶联系人。',
    shareRoast: '连续触发“老好人妥协”踩雷，喜提《全国最佳冤大头》认证！',
    triggerHint: '在一局中踩中“妥协/讨好/白嫖/硬撑”类型雷区',
    accentHex: '#D97706',
  },
  {
    id: 'bad_battery_dead',
    kind: 'bad',
    emoji: '🪫',
    code: 'BE-08',
    title: '社交电量归零 · 脚趾抠出三室一厅',
    subtitle: '还没撑到最后一回合就原地升天',
    story: '连吃三记社死暴击，你的社交血条彻底清零，连夜拉黑地球村申请搬去火星独居。',
    shareRoast: '社交电量直接被打成 0%，解锁《脚趾抠出三室一厅》结局！',
    triggerHint: '单局社交电量 3 格全部扣光归零',
    accentHex: '#7C3AED',
  },

  // ========== 6 大封神 True Ending ==========
  {
    id: 'true_ex_god',
    kind: 'true',
    emoji: '👑',
    code: 'TE-01',
    title: '端水封神 · 现任直呼教科书',
    subtitle: '把前任修罗场变成爱情升温名场面',
    story: '当面透明断联前任、把偏爱拉满到天花板，现任眼眶微红直接抱紧你——危机公关界的绝对天花板！',
    shareRoast: '完美击破《前任深夜诈尸×现任在旁边》，解锁封神结局《端水教科书》！',
    triggerHint: '通关《前任深夜诈尸 × 现任在旁边》Boss 副本',
    accentHex: '#E11D48',
  },
  {
    id: 'true_rights_king',
    kind: 'true',
    emoji: '⚖️',
    code: 'TE-02',
    title: '都市维权战神 · 一分钱没亏',
    subtitle: '不骂脏字让黑心房东 30 秒秒转押金',
    story: '外派话术秒拒 Tony 办卡，验房视频+租赁备案核查精准拿捏黑心房东，优雅体面守住每一分血汗钱！',
    shareRoast: '零脏话秒杀 Tony 与黑心房东，喜提《都市维权战神》封神卡！',
    triggerHint: '通关《理发店办卡 × 房东扣押金》Boss 副本',
    accentHex: '#EA580C',
  },
  {
    id: 'true_offer_master',
    kind: 'true',
    emoji: '💰',
    code: 'TE-03',
    title: '谈薪反杀天花板 · 涨薪 20% 落袋',
    subtitle: '拿特批、拒画饼、当天带走离职证明',
    story: '给足 HR 特批弹药多谈出一年四五万，温情堵死老老板回头饼，冷静普法当天盖章走人——打工人之光！',
    shareRoast: '通关《HR压薪×老东家画饼》副本，拿下《谈薪反杀天花板》封神结局！',
    triggerHint: '通关《HR 压薪 20% × 老东家画饼》Boss 副本',
    accentHex: '#4338CA',
  },
  {
    id: 'true_deep_i_zen',
    kind: 'true',
    emoji: '🔋',
    code: 'TE-04',
    title: '低耗能反杀宗师 · 满电躺平',
    subtitle: '守住自然醒、秒清 AA、驯服长语音怪',
    story: '白天慢游晚上合体炫火锅、微笑甩账单秒收款、幽默驯服 60 秒语音怪——你证明了 i 人也能优雅掌控全场！',
    shareRoast: '满电通关深度 i 人地狱副本，解锁封神结局《低耗能反杀宗师》！',
    triggerHint: '通关《特种兵旅伴 × 60秒语音轰炸》Boss 副本',
    accentHex: '#059669',
  },
  {
    id: 'true_perfect_sweep',
    kind: 'true',
    emoji: '💎',
    code: 'TE-05',
    title: '零伤全对 · 嘴上开过光的神',
    subtitle: '整场零失误，每句都是 10 分绝杀',
    story: '面对高压连环陷阱纹丝不动，每一发回复都精准踩在对方的情绪爽点与边界底线上，全网不到 8% 的人能做到。',
    shareRoast: '整局零失误 100% 全对，解锁稀有封神结局《嘴上开过光的神》！',
    triggerHint: '单局（≥5题）达成 100% 全对零失误',
    accentHex: '#07C160',
  },
  {
    id: 'true_boss_slayer',
    kind: 'true',
    emoji: '⚔️',
    code: 'TE-06',
    title: '全修罗场制霸 · 社交大满贯',
    subtitle: '已经击破 4 个以上 3 回合 Boss 副本',
    story: '从酒局饭桌到职场修罗场，从春节圆桌到亲密深水区，没有你控不住的局——建议直接开班收徒！',
    shareRoast: '累计击破 4+ 场 3 回合剧情 Boss 副本，解锁传奇结局《社交大满贯》！',
    triggerHint: '累计通关任意 4 场以上 3 回合 Boss 副本',
    accentHex: '#D97706',
  },

  // ========== 2 大隐藏 Secret Ending ==========
  {
    id: 'secret_pk_crusher',
    kind: 'secret',
    emoji: '🔥',
    code: 'SE-01',
    title: '同题暴打好友 · 绝杀翻盘王',
    subtitle: '在好友发来的同题 PK 战书中正面胜出',
    story: '朋友兴冲冲甩来战书想秀战绩，结果你用同一套 5 道题正面碾压高分绝杀，直接把战书反手拍回对方脸上！',
    shareRoast: '在好友同题 PK 战书中正面碾压胜出，解锁隐藏结局《绝杀翻盘王》！',
    triggerHint: '点开好友 PK 战书链接并得分超过挑战者',
    accentHex: '#EA580C',
  },
  {
    id: 'secret_daily_legend',
    kind: 'secret',
    emoji: '📅',
    code: 'SE-02',
    title: '今日全网考卷 · 满绿通关王',
    subtitle: '🟩🟩🟩🟩🟩 零翻车登顶今日统一卷',
    story: '今天全网所有人做的都是这套反剧透高能地狱卷，而你五发全绿无伤通关，快把 🟩🟩🟩🟩🟩 战绩甩进微信群验收膜拜！',
    shareRoast: '今日全网统一考卷 🟩🟩🟩🟩🟩 全绿满分！解锁隐藏结局《今日考卷登顶王》！',
    triggerHint: '在「每日全网统一考卷」达成 5/5 全绿通关',
    accentHex: '#059669',
  },
]

export function getEndingById(id: string): EndingDef | undefined {
  return ENDING_DEFS.find((e) => e.id === id)
}

/** 根据本局作答结果自动判定触发的结局（优先返回最具节目效果的主结局 + 全部新解锁结局） */
export function evaluateSessionEndings(params: {
  logs: SessionTurnLog[]
  bossQuest?: BossQuest
  bossVictory?: boolean
  hpRemaining: number
  isDailyGlobal?: boolean
  pkWon?: boolean
  clearedBossCountAfter: number
}): { primaryEnding: EndingDef | null; triggeredIds: string[] } {
  const { logs, bossQuest, bossVictory, hpRemaining, isDailyGlobal, pkWon, clearedBossCountAfter } =
    params
  if (logs.length === 0) return { primaryEnding: null, triggeredIds: [] }

  const ids: string[] = []
  const add = (id: string) => {
    if (!ids.includes(id)) ids.push(id)
  }

  const avgScore = logs.reduce((s, l) => s + l.selectedOption.score, 0) / logs.length
  const allCorrect = logs.every((l) => l.isCorrect)
  const wrongTypes = logs
    .filter((l) => !l.isCorrect)
    .map((l) => l.selectedOption.type)
    .join(' ')
  const hitRedBang = logs.some(
    (l) => l.selectedOption.dramaticEffect === 'red_bang' || l.selectedOption.score === 0
  )

  // 1. PK 隐藏结局
  if (pkWon) add('secret_pk_crusher')

  // 2. 每日全网考卷满绿隐藏结局
  if (isDailyGlobal && logs.length >= 5 && allCorrect) add('secret_daily_legend')

  // 3. Boss 副本专属 True / Bad 结局
  if (bossQuest) {
    if (bossVictory) {
      if (bossQuest.id === 'boss_ex_partner') add('true_ex_god')
      if (bossQuest.id === 'boss_rent_tony') add('true_rights_king')
      if (bossQuest.id === 'boss_hr_offer') add('true_offer_master')
      if (bossQuest.id === 'boss_deep_i') add('true_deep_i_zen')
    } else {
      if (bossQuest.id === 'boss_ex_partner') add('bad_ex_double_kill')
      if (bossQuest.id === 'boss_rent_tony') add('bad_landlord_scam')
      if (bossQuest.id === 'boss_hr_offer') add('bad_boss_pie')
      if (bossQuest.id === 'boss_deep_i') add('bad_voice_torture')
    }
  } else {
    // 非 Boss 局按深度域翻车也可解锁对应爆笑 Bad End
    const failedDomains = new Set(logs.filter((l) => l.selectedOption.score <= 2).map((l) => l.question.domain))
    if (failedDomains.has('合租与维权')) add('bad_landlord_scam')
    if (failedDomains.has('面试与离职')) add('bad_boss_pie')
    if (failedDomains.has('深度i人')) add('bad_voice_torture')
    if (failedDomains.has('亲密关系') && avgScore < 5.5) add('bad_ex_double_kill')
  }

  // 4. 通用高光与爆笑社死结局
  if (logs.length >= 5 && allCorrect) add('true_perfect_sweep')
  if (clearedBossCountAfter >= 4) add('true_boss_slayer')
  if (hpRemaining === 0) add('bad_battery_dead')
  if (hitRedBang) add('bad_red_bang')
  if (logs.length >= 3 && avgScore < 5.0) add('bad_ice_age')
  if (/妥协|讨好|卑微|白嫖|硬撑|哑巴亏|老好人|冤大头|吸血/.test(wrongTypes)) {
    add('bad_soft_doormat')
  }

  const primaryEnding = ids.length > 0 ? getEndingById(ids[0]) ?? null : null
  return { primaryEnding, triggeredIds: ids }
}
