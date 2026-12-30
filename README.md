# Korean Academy

[开始学习](https://doublename02.github.io/KoreanAcademy/) · [设置与备份](https://doublename02.github.io/KoreanAcademy/#/settings)

面向已有韩文字母基础的中文学习者。直接从语序开始，保留收音、连音、音变、词形和语法。七个阶段共 42 节起步课，覆盖 209 个不同词条。课程分级是学习建议，不能推算考试分数或保证达到 TOPIK 6 级。

## 学习流程

1. 在首页进入推荐课程，读中文讲解，听例句并跟读。若朗读不可用，请在设备上安装韩语语音或使用原文。
2. 每课含 1 道用法题、1 道听辨题和 5 道词汇题。完成后重做错题，全部答对并点击“完成课程”才计入进度。中途刷新会保留已写入的答题记录，当前练习从头开始。
3. 词汇掌握由自己标记。答错的题进入错题复习，之后答对即可移出。首页学习日按本机日期统计，进入课程、答题、标记词汇或保存作文都算学习。
4. TOPIK I、II 各有 3 道阅读和 3 道听力短文题，另有两道 TOPIK II 议论文训练和自评参考。均为原创练习。没有官方真题、正式模考或自动写作评分，不模拟纸笔 PBT 和机考 IBT 的题量或计时。

## 在 GitHub 保存进度

网站源码和教材公开。学习记录默认存放在当前浏览器的 IndexedDB。同步功能仅使用 GitHub 仓库 API，不需要额外服务器。网站发布不会自动获得私人数据访问权限。

1. 已为项目创建单独的私有仓库 `doublename02/KoreanAcademy-Progress`。保持其私有，不启用 Pages。其他用户可以自行创建带 README 的私有仓库并在设置中修改仓库名。
2. 在 GitHub [创建细粒度令牌](https://github.com/settings/personal-access-tokens/new?name=KoreanAcademy-Sync&contents=write)。选择合适的有效期，使用 **Only select repositories**，仅选择私有进度仓库。确认 **Contents** 为 **Read and write**，保留自动附带的 Metadata 读取权限。不要授权公开的网站仓库。
3. 在网站设置内输入令牌并点击“连接并同步”。令牌仅保存在当前页面的内存中，请自行妥善保管，勿发到聊天、提交、工单或 URL。刷新、关页或断开后需要重新连接。切勿在不信任的页面输入。
4. 连接时先拉取、合并，再写入 `korean-academy-progress.json`。每次本机记录变更后等待约 3.5 秒同步。切换设备前检查同步状态，另一台设备连接同一仓库或点“立即同步”。没有持续轮询。同步失败时本机可继续使用，恢复连接后再合并。
5. 设置支持 JSON 导入和导出。清除浏览器数据、换设备或换域名前请备份。同步包含作文历史，私有 Git 提交也会保留旧版本。超过 1 MB 的同步文件会暂停同步，可继续本地学习并导出备份。深浅主题仅存本地。

## 开发与部署

使用 Node.js 22.12 及以上版本与 npm。运行以下命令启动本地开发。

```sh
npm ci
npm run dev
```

打开终端中带 `/KoreanAcademy/` 路径的网址。运行 `npm test` 检查内容和进度逻辑，`npm run check` 检查类型，`npm run build` 输出到 dist，`npm run preview` 查看构建结果。

- `content/level-*.json` 每课含两个中韩例句、五个单词、用法对比、易错点与解析。选择题第一个选项是正确答案，界面显示前会随机打乱。保持课号和单词顺序稳定，避免影响历史题目 ID。
- `content/passages.json` 提供独立阅读与听力材料，关联课程必须存在。课程由 `src/course.ts` 使用 Zod 校验。
- `src/progress.ts` 管理版本 1 备份和按 UUID 合并的记录。按时间计算最新状态，版本未知或同 ID 内容不一致时拒绝合并。版本冲突重新拉取一次。修改格式前应加入旧版本迁移和测试。
- React、TypeScript、Vite、Tailwind CSS、React Router、Dexie 和 Vitest。使用哈希路由支持 GitHub Pages 刷新。修改仓库名时同步更新 `vite.config.ts` 的 base。
- Pages 的发布来源为 GitHub Actions。推送到 main 后，`.github/workflows/deploy.yml` 测试、构建并发布 dist。首次发布的 gh-pages 分支仅保留为初始快照，后续不要手动更新它。
- 页面字体 Nunito、Noto Sans KR 使用随项目发布的授权文件。
