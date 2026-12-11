/* 样例数据：全部为虚构内容，仅用于 S1-PROTO-014 可点击原型演示。 */
(function () {
  "use strict";

  window.MOCK_NOW_ISO = "2026-12-11T20:00:00+08:00";
  window.RULE_MOCK = {
    privateQuotaMax: 80,
    returnLockDays: 7,
    firstFollowHours: 24,
    recycleProtectDays: 15
  };

  window.PRIVATE_LEADS = [
    { id: "P01", name: "星澜文创（虚构）", kind: "企业", source: "官网申请", spaceType: "整层", area: 860, stage: "报价中", owner: "林岸", createdAt: "2026-11-18", lastFollowAt: "2026-12-09T14:20:00+08:00" },
    { id: "P02", name: "青禾设计（虚构）", kind: "企业", source: "转介绍", spaceType: "独立办公室", area: 220, stage: "已带看", owner: "林岸", createdAt: "2026-11-21", lastFollowAt: "2026-12-08T10:05:00+08:00" },
    { id: "P03", name: "远岫智能（虚构）", kind: "企业", source: "官网申请", spaceType: "整层", area: 1200, stage: "已联系", owner: "林岸", createdAt: "2026-11-25", lastFollowAt: "2026-12-10T09:40:00+08:00" },
    { id: "P04", name: "拾光文化（虚构）", kind: "企业", source: "活动收集", spaceType: "工位", area: 45, stage: "新线索", owner: "林岸", createdAt: "2026-12-02", lastFollowAt: "2026-12-07T16:30:00+08:00" },
    { id: "P05", name: "南屿贸易（虚构）", kind: "企业", source: "电话进线", spaceType: "独立办公室", area: 180, stage: "报价中", owner: "林岸", createdAt: "2026-11-19", lastFollowAt: "2026-12-04T11:00:00+08:00" },
    { id: "P06", name: "澜川生物（虚构）", kind: "企业", source: "官网申请", spaceType: "整层", area: 950, stage: "已签约", owner: "林岸", createdAt: "2026-10-28", lastFollowAt: "2026-12-01T15:20:00+08:00" },
    { id: "P07", name: "栖梧空间（虚构）", kind: "企业", source: "地推", spaceType: "工位", area: 60, stage: "已联系", owner: "林岸", createdAt: "2026-11-30", lastFollowAt: "2026-12-09T18:10:00+08:00" },
    { id: "P08", name: "北辰数据（虚构）", kind: "企业", source: "转介绍", spaceType: "独立办公室", area: 300, stage: "已带看", owner: "林岸", createdAt: "2026-11-12", lastFollowAt: "2026-12-06T13:45:00+08:00" },
    { id: "P09", name: "沁园餐饮（虚构）", kind: "企业", source: "活动收集", spaceType: "工位", area: 30, stage: "新线索", owner: "林岸", createdAt: "2026-12-08", lastFollowAt: "2026-12-10T14:20:00+08:00" },
    { id: "P10", name: "云帆物流（虚构）", kind: "企业", source: "电话进线", spaceType: "独立办公室", area: 260, stage: "已联系", owner: "林岸", createdAt: "2026-11-15", lastFollowAt: "2026-12-05T09:30:00+08:00" },
    { id: "P11", name: "知微咨询（虚构）", kind: "企业", source: "官网申请", spaceType: "工位", area: 55, stage: "报价中", owner: "林岸", createdAt: "2026-11-23", lastFollowAt: "2026-12-08T17:00:00+08:00" },
    { id: "P12", name: "新岸教育（虚构）", kind: "企业", source: "转介绍", spaceType: "整层", area: 700, stage: "已带看", owner: "林岸", createdAt: "2026-11-09", lastFollowAt: "2026-12-07T10:20:00+08:00" },
    { id: "P13", name: "临江制造（虚构）", kind: "企业", source: "地推", spaceType: "整层", area: 1500, stage: "无效", owner: "林岸", createdAt: "2026-10-20", lastFollowAt: "2026-11-28T10:00:00+08:00" },
    { id: "P14", name: "松间民宿（虚构）", kind: "企业", source: "活动收集", spaceType: "独立办公室", area: 160, stage: "已签约", owner: "林岸", createdAt: "2026-10-15", lastFollowAt: "2026-12-02T14:10:00+08:00" },
    { id: "P15", name: "焰石能源（虚构）", kind: "企业", source: "官网申请", spaceType: "整层", area: 1100, stage: "已联系", owner: "林岸", createdAt: "2026-12-10", lastFollowAt: null },
    { id: "P16", name: "陈先生（虚构）", kind: "个人", source: "电话进线", spaceType: "工位", area: 20, stage: "新线索", owner: "林岸", createdAt: "2026-12-03", lastFollowAt: "2026-12-09T11:05:00+08:00" },
    { id: "P17", name: "许女士（虚构）", kind: "个人", source: "地推", spaceType: "独立办公室", area: 120, stage: "已带看", owner: "王芳", createdAt: "2026-11-14", lastFollowAt: "2026-12-05T16:40:00+08:00" },
    { id: "P18", name: "周先生（虚构）", kind: "个人", source: "官网申请", spaceType: "工位", area: 18, stage: "已联系", owner: "王芳", createdAt: "2026-12-01", lastFollowAt: "2026-12-10T10:15:00+08:00" },
    { id: "P19", name: "白鹭文旅（虚构）", kind: "企业", source: "活动收集", spaceType: "整层", area: 640, stage: "报价中", owner: "王芳", createdAt: "2026-11-16", lastFollowAt: "2026-12-06T09:25:00+08:00" },
    { id: "P20", name: "弦歌影业（虚构）", kind: "企业", source: "转介绍", spaceType: "独立办公室", area: 340, stage: "无效", owner: "王芳", createdAt: "2026-10-25", lastFollowAt: "2026-11-30T15:00:00+08:00" },
    { id: "P21", name: "禾风农业（虚构）", kind: "企业", source: "地推", spaceType: "工位", area: 70, stage: "新线索", owner: "周野", createdAt: "2026-12-09", lastFollowAt: "2026-12-11T09:10:00+08:00" },
    { id: "P22", name: "拓野机器人（虚构）", kind: "企业", source: "官网申请", spaceType: "整层", area: 980, stage: "已联系", owner: "周野", createdAt: "2026-11-13", lastFollowAt: "2026-12-03T10:30:00+08:00" },
    { id: "P23", name: "序章游戏（虚构）", kind: "企业", source: "转介绍", spaceType: "独立办公室", area: 280, stage: "已带看", owner: "陈默", createdAt: "2026-11-20", lastFollowAt: "2026-12-08T15:50:00+08:00" },
    { id: "P24", name: "澜庭装饰（虚构）", kind: "企业", source: "电话进线", spaceType: "工位", area: 40, stage: "已签约", owner: "陈默", createdAt: "2026-10-30", lastFollowAt: "2026-12-04T10:40:00+08:00" }
  ];

  window.PUBLIC_LEADS = [
    { id: "G01", name: "云崖科技（虚构）", kind: "企业", source: "电话进线", spaceType: "独立办公室", area: 240, reason: "超期未跟进", reasonCode: "overdue", enteredAt: "2026-12-04T10:12:00+08:00", followers: 2, returnedBy: null, returnedAt: null },
    { id: "G02", name: "素问健康（虚构）", kind: "企业", source: "活动收集", spaceType: "工位", area: 60, reason: "主动退回", reasonCode: "voluntary", enteredAt: "2026-12-01T15:40:00+08:00", followers: 3, returnedBy: "王芳", returnedAt: "2026-12-01T15:40:00+08:00" },
    { id: "G03", name: "陈先生（虚构）", kind: "个人", source: "地推", spaceType: "工位", area: 25, reason: "离职回收", reasonCode: "offboard", enteredAt: "2026-12-07T09:20:00+08:00", followers: 5, returnedBy: null, returnedAt: null },
    { id: "G04", name: "澄明医疗（虚构）", kind: "企业", source: "官网申请", spaceType: "整层", area: 900, reason: "主动退回", reasonCode: "voluntary", enteredAt: "2026-12-09T19:00:00+08:00", followers: 2, returnedBy: "林岸", returnedAt: "2026-12-09T19:00:00+08:00" },
    { id: "G05", name: "星野机器人（虚构）", kind: "企业", source: "转介绍", spaceType: "整层", area: 1050, reason: "超期未跟进", reasonCode: "overdue", enteredAt: "2026-12-10T16:30:00+08:00", followers: 1, returnedBy: null, returnedAt: null },
    { id: "G06", name: "顾女士（虚构）", kind: "个人", source: "电话进线", spaceType: "独立办公室", area: 150, reason: "主动退回", reasonCode: "voluntary", enteredAt: "2026-12-08T10:05:00+08:00", followers: 4, returnedBy: "周野", returnedAt: "2026-12-08T10:05:00+08:00" }
  ];
})();
