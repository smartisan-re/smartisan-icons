# Smartisan Icons

English | [简体中文](../README.md)

This project aims to build the most complete collection possible of Smartisan OS icons, including system app icons, custom icons designed by Smartisan for third-party apps, and generic app icons.

## The Collection

- 104 system app icons, including the retro designs hidden in Smartisan OS as a special surprise for Easter 2016
- 2,760 custom icons for third-party apps
- 161 generic app icons

## How I Collected the Icons

### 1. Third-Party App Icons

In Smartisan OS 1.3.2 and earlier, all custom icons for third-party apps were bundled with the system firmware. I downloaded every official firmware release from that period and kept the versions where the icons changed. You’ll find them in `icons_0.6.3`, `icons_0.9.2`, `icons_0.9.9.3`, `icons_t1-1.1.0-2014092818`, and `icons_t1-1.3.2-2014123015`.

After version 1.3.2, Smartisan moved these icons to its servers. Whenever you installed an app, the system would request its custom icon from Smartisan’s servers. There were two versions of this API.

The first took a single app’s package ID.

```javascript
fetch(`http://icon.smartisan.com/info/${packageId}/icon_provided_by_smartisan.xml`, {
  method: "GET",
});
```

The second accepted a list of package IDs.

```javascript
fetch("http://setting.smartisan.com/app/icon/", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify(app_id_list.map((id) => ({ package: id }))),
});
```

The second API let me look up several apps at once. It also returned every version of each app’s icon. That made sense, since icons often changed as apps evolved.

I assumed the newer API was meant to replace the older one, so I expected both to return the same icons. When I tried them, though, I found icons through the old API that the new one missed. The only way to know for sure whether Smartisan had ever redesigned an app’s icon was to check both APIs.

The images are in `icons` and the folders whose names begin with `icons_`. Their metadata is in `icons.json`.

### 2. System App Icons

The icons for built-in apps changed as Smartisan OS evolved. I downloaded firmware for most releases and extracted the system app icons from each one. The images are in `os_icons`, and their metadata is in `os_icons.json`. For icons exclusive to a particular phone model, I added the model name to the end of the filename.

Before Smartisan OS was available to download, promotional images showed a set of system icons that looked completely different from the ones that shipped. On Easter Sunday, March 27, 2016, those early designs resurfaced as an Easter egg. I found them in the firmware for Smartisan OS 2.5.8.

### 3. Identifying Duplicates

For icons from the early firmware releases, I sorted the files by OS version and compared their MD5 hashes. Whenever an identical file appeared in a later release, I marked the later copy as a duplicate.

Many icons I retrieved through the APIs looked identical but had different MD5 hashes. My guess is that the files changed as the Smartisan team revised, reorganized, and reuploaded them over the years. I had to compare those icons by eye and mark the later copies as duplicates.

### 4. Sorting the Icons

The APIs returned a last-updated timestamp for every icon. I spotted a few cases where an older design had a later timestamp than a newer one, so I corrected the order of those icons by hand in the final database.

### 5. Generic App Icons

There’s one more set of icons. After a bit of digging, I found the endpoint Smartisan used for its generic app icons.

```text
http://icon.smartisan.com/cate_logo.json
```

I downloaded the icons to `os_common_icon` and saved their metadata in `os_common_icon.json`.

### 6. Icons I’m Still Looking For

I’m still missing some system app icons that were exclusive to particular phone models or only appeared in certain releases. The One Step icon, for example, went through several redesigns.

## Other Projects

Smartisan Replay is a series of projects dedicated to recreating and preserving Smartisan’s work.

- [Smartisan Replay ↗](https://github.com/smartisan-re/smartisan-replay) is a web-based recreation of TNT, Smartisan’s desktop operating system. It also serves as a gateway to the rest of the archive. [Try it online ↗](https://www.tntos.com)
  ![Smartisan Replay in a web browser](./assets/social-preview.jpg)

- [Smartisan Replay for Jailbroken iOS ↗](https://github.com/smartisan-re/smartisan-replay-ios-jailbreak) brings Smartisan icons and Lock Screen styles to jailbroken iOS devices.
  ![Smartisan Replay icon theme and Lock Screen styles for jailbroken iOS](./assets/smartisan-replay-for-jailbreak-en.webp)

## Copyright Notice

This project aims to collect, organize, and preserve Smartisan OS icons.

Copyright and other rights in the collected icons remain with their respective owners. This project grants no license to use these icons.
