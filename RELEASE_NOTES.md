## 0.1.11

- The reflection workspace checks your current session when you return and stops using it if access is withdrawn.

## 0.1.10

- Open Nimi Center from a reflection to choose a local text model without leaving the draft.
- Inscape settings keep profile consent, private records and deletion controls together.

## 0.1.9 · Shared managed-web desktop carrier & bilingual storefront

- Migrated Desktop distribution to the shared Nimi Managed Web Desktop Carrier (`managed-web-pnpm-vite`, `desktop-universal`) on App Tools `^0.16.0-rc.13`, removing the standalone Electron binary and local SQLite host.
- Unified Desktop and Web persistence on Nimi-mediated private app storage (`nimi-mediated-default`, `RuntimeStoragePersistenceAdapter`) with adult attestation and quarantine fail-closed enforcement (pre-0.1.9 local SQLite files are not automatically imported).
- Adopted published Nimi SDK 0.24 (`^0.24.0-rc.10`) and Kit 0.24 (`^0.24.0-rc.16`) with local-only `text.generate` AI config enforcement.
- Added bilingual (`en` / `zh`) storefront presentation (`metadata.storefront`), localized user guides (`NIMI_APP.md` and `NIMI_APP.zh.md`), category (`lifestyle`), highlights, tags, and static real-UI cover & gallery media.

## 0.1.8 · Published platform dependencies

Uses public npm SDK 0.21.0, Kit/native 0.19.3, App Tools 0.12.1 and nimi-coding 0.6.5 with frozen registry lockfiles. Local Nimi tarball overrides are removed; Desktop-supervised development and installed Apps use the same published carrier.

# Inscape 0.1.7

本版本仍为未发布候选。2026-09-30 源码修复与迭代：

- 画像预览与提交共用有界贡献计算；无法准确实现的提案整份拒绝，单条手记不得更新 A_T。
- 年龄文字先确认人物与当前年龄，支持语境误判纠正；仅在确认未成年后隔离。补本人停止分析、隔离失败恢复与重开恢复。
- 本地数据格式硬切到版本 3；旧开发数据保留，不自动迁移。版本错误提供说明与确认清除入口。
- 加入生产 CSP、严格开发 URL 校验和关系外键；清理空实现、死代码和旧文案，扩展 TypeScript 文案检查。
- 采用与 Nimi Desktop 源码开发环境匹配的 SDK 0.19.0 / Kit 0.16.0 / App Tools 0.11.4 完整本地 npm 包，保留保守的 AI 标注声明。60 题首测独立迭代，独立观察和长期趋势目标继续保留。

- 补充准确版本绑定的发布者声明：面向成年人，文字 AI 交互，沟通草稿可复制；当前提示与输出标识未在所有路径统一提供。
- 声明随正常打包生成到应用信息，不代表 Nimi 安全认证。
- 采用 Desktop Host profile 载体；SQLite 使用独立、已披露的应用数据目录。开发空间按注册隔离，旧文件不自动转换。

此版本尚未发布或获得 Registry 准入。

## 0.1.6

本次候选版本扩展日常探索与本地记录管理：

- 重新设计「今天」「关系」和「关于自己」，加入感受探索与八个认知功能视角的内心圆桌。
- 保存 AI 解读、原文、共鸣反馈和拒答历史；支持逐条编辑、删除和复看记录。
- 保存失败时可重试或返回编辑；切换页面保留未保存的解读。
- 画像微调由用户主动请求并单独采纳，每条手记的单项变化上限为 0.10；支持撤回，过期建议会被拒绝。

本地数据格式已更新，不兼容此前的开发数据。应用会保留旧文件并明确提示无法读取，不自动转换。

同时接入 Nimi App v2 发行信息协议：

- 随安装包提供应用图标、简介、使用说明、版本说明和许可证。
- 携带应用已声明的 App Access、能力需求与存储方式。
- 提供与包内同字节的信息资产，供 Nimi 在安装前展示应用信息。

此文件是当前源码候选的版本说明；正式发布与 Registry 审核是独立步骤。
