# Smartisan 图标

[English](.readme/README.en.md) | 简体中文

本项目旨在尽可能完整地收集 Smartisan OS 的图标，包括系统应用图标、为第三方应用重绘的图标，以及系统通用图标。

## 统计

- 系统应用图标 104 枚，包含 2016 年复活节作为彩蛋出现的复古图标
- 第三方应用重绘图标 2,759 枚
- 系统通用图标 161 枚

## 我如何收集这些图标

1. 第三方应用重绘图标

   在早期的 Smartisan OS 中（≤ 1.3.2），所有的重绘图标均储存于系统固件中，我下载了此时期每一个正式版系统固件，留下了其中出现变化的版本（对应本仓库中的 `icons_0.6.3` /`icons_0.9.2`/`icons_0.9.9.3`/`icons_t1-1.1.0-2014092818`/`icons_t1-1.3.2-2014123015`）

   在 Smartisan OS 1.3.2 之后，重绘图标被迁移到了 Smartisan 的服务器，系统在安装软件时，会向服务器获取软件的重绘图标，但这个接口也经历过一次迭代，第一个版本的 API 如下：

    ```javascript
    fetch(`http://icon.smartisan.com/info/${ 应用包ID }/icon_provided_by_smartisan.xml`, {
        method: 'GET',
    })
    
    ```

   第二个版本的 API 如下：

    ```javascript
    fetch('http://setting.smartisan.com/app/icon/', {
        method: 'POST',
        headers: {
     	      'Content-Type': 'application/json',
     	  },
     	  body: JSON.stringify(app_id_list.map( id => ({ package: id }) )),
    });
    
    ```

   相比于前者，后者除了能同时查询多个软件的重绘图标，还将为同一个软件返回所有历史版本的重绘图标。原因很好理解，毕竟图标会随着软件迭代而更新。

   关于这两个接口，后者应该是被设计为替代前者的，所以我本以为返回的图标是一样的，可我实际测试发现，老接口可以查到新接口没有的图标，所以，我想最准确地知道一个图标有没有被 Smartisan 团队重绘，就需要同时检索新、旧两个接口。

   如上，收集的所有图标信息汇总于本仓库的 `icons` 文件夹、 `icons_` 开头的文件夹和 `icons.json` 文件。

2. 系统图标

   随着 Smartisan OS 的迭代，系统内置应用的图标也随着变化，我下载了绝大多数版本的 Smartisan OS 系统固件，从中提取了各个系统应用的图标，放在了本仓库的 `os_icons` 文件夹和 `os_icons.json` 中，不同手机型号特供的图标以型号名为后缀标记在文件名后。

   Smartisan OS 正式开放下载之前，宣传图中曾出现过一套与正式版截然不同的系统图标。2016 年 3 月 27 日，这套图标又以复活节彩蛋的形式出现在系统中。我在当时的 Smartisan OS 2.5.8 固件中找到了它们。

3. 去重

   对于早期留在系统固件中的图标，我使用文件的 MD5 值 来检查文件的一致性，根据系统版本排序，将新系统里出现的旧图标标记为重复。

   对于从接口中获取的图标，出现了很多图片内容相同，但文件的 MD5 值并不一致的情况，我认为是这些图片在 Smartisan 团队数次调整、整理、上传后使得图片文件发生了改变，我不得不以肉眼判断重复图片，时间上靠后出现的被我标记为重复。

4. 排序

   尽管来自接口的图标都返回了该图标的更新时间，但我发现了几处明显的错误，较早的图标反而被标注了更晚的更新时间，我手动调整了这些图标在最终数据库中的顺序。

5. 系统通用图标

   对了，还有系统通用图标，用了一点办法，发现这些图标来自下面这个接口，我下载后将其放在了本仓库的 `os_common_icon` 文件夹和 `os_common_icon.json`。

    ```text
    http://icon.smartisan.com/cate_logo.json
    ```

6. 尚未收集到的图标

   还是有一些图标没有找到：

   机型特供的、随版本迭代的系统软件图标仍然不齐全，如“一步”的图标有过多次变化。

## 其他项目

Smartisan Replay 包含一系列锤子科技复刻、归档计划。除了本项目，还有：

- [Smartisan Replay ↗](https://github.com/smartisan-re/smartisan-replay)，锤子手机 TNT 操作系统的网页版复刻，也是本系列锤子科技归档计划的入口，或[在线浏览](https://www.tntos.com)
  ![Smartisan Replay 网页版](./.readme/assets/social-preview.jpg)

- [iOS 越狱主题 ↗](https://github.com/smartisan-re/smartisan-replay-ios-jailbreak)，包含图标主题和锁屏样式
  ![Smartisan Replay iOS 越狱主题](./.readme/assets/smartisan-replay-for-jailbreak-cn.webp)

## 版权声明

本项目旨在收集、整理和保存 Smartisan OS 的图标。

所收录图标的版权及其他相关权利归各自权利人所有。本项目不对这些图标授予任何许可。
