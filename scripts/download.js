/**
 * 获取图标的顺序：
 * 1. 早期的图标来自于 ROM，这里有未收录在后来 icon 服务器中的图标
 * 2. 从旧 API 中获取的图标，这里有未收录在新 API 中的图标
 * 3. 从新 API 中获取的图标
 * 4. 通用图标
 * 
 * - 图标通过 MD5 值来去重，相同 MD5 值记录最早的时间
 * - 这里有一个问题是，新旧 API 中的图标可能有重叠，而且同一个图标可能在两边API的时间也不一样，理想情况下应该是以新 API 中
 * 
 * - smartisan_icons.json 保存了从新 API 中获取的数据
 * - smartisan_icons_from_legacy_api.json 保存了从旧 API 中获取的数据
 * - --refresh 忽略包名和 XML 缓存，重新检查服务器上的图标
 * 
 */

const fs = require('fs');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

// 新旧 API 都有这两张图标的元数据，但图片地址返回 404。
const missingIcons = new Map([
    ['com.smartisan.mms', 'a4804890825504e99e746b07b7be3769'],
    ['com.smartisan.contacts', '64be6316341139804c4601d33ed44958'],
]);

(async () => {
    const refresh = process.argv.includes('--refresh');
    let cache;
    const completed_xml = new Map();

    /* result */
    let icons = JSON.parse(fs.readFileSync('icons.json', 'utf8'));

    let app_id_index = {}; // id 索引，键名为应用包名小写，值为应用包名
    let md5s = {}; // md5 索引，键名为 md5 值，值为应用包名数组
    


    /** 1. 分析 ROM 中的图标 */
    
    console.log('1：分析 ROM 中的图标...');
    
    const rom_icons_folders = {
        "icons_0.6.3": {
            get_app_id: (filename) => filename.replace('_icon.png', '').replaceAll('_', '.'),
            get_icon_filename: filename => 'icons_0.6.3' + '/' + filename,
            "from": "rom_0.6.3",
            "last_update_time": "2013-11-27 13:00:00",
        },
        "icons_0.9.2": {
            get_app_id: (filename) => filename.replace('_icon.png', '').replaceAll('_', '.'),
            get_icon_filename: filename => 'icons_0.9.2' + '/' + filename,
            "from": "rom_0.9.2",
            "last_update_time": "2014-01-02 14:00:00",
        },
        "icons_0.9.9.3": {
            get_app_id: (filename) => filename.replace('_icon.png', '').replaceAll('_', '.'),
            get_icon_filename: filename => 'icons_0.9.9.3' + '/' + filename,
            "from": "rom_0.9.9.3",
            "last_update_time": "2014-03-12 22:00:00",
        },
        "icons_t1-1.1.0-2014092818": {
            get_app_id: (filename) => filename.replace('_icon.png', '').replaceAll('_', '.'),
            get_icon_filename: filename => 'icons_t1-1.1.0-2014092818' + '/' + filename,
            "from": "rom_t1-1.1.0-2014092818",
            "last_update_time": "2014-09-28 18:00:00",
        },
        "icons_t1-1.3.2-2014123015": {
            get_app_id: (filename) => filename.replace('_icon.png', '').replaceAll('_', '.'),
            get_icon_filename: filename => 'icons_t1-1.3.2-2014123015' + '/' + filename,
            "from": "rom_t1-1.3.2-2014123015",
            "last_update_time": "2014-12-30 15:00:00",
        },
    };

    for (let app_id in icons) {
        app_id_index[app_id.toLowerCase()] = app_id;

        for (let icon of icons[app_id]['icons']) {
            if (!md5s[icon.md5]) {
                md5s[icon.md5] = [];
            }
            if (md5s[icon.md5].indexOf(app_id) === -1) {
                md5s[icon.md5].push(app_id);
            }
        }
    }

    for (let icons_folder in rom_icons_folders) {
        let statistics = {
            new_icons_count: 0,
            changed_icons_count: 0,
        }

        fs.readdirSync(icons_folder).forEach(file => {
            const buffer = fs.readFileSync(icons_folder + '/' + file);
            const hash = crypto.createHash('md5');
            hash.update(buffer, 'utf8');
            const md5 = hash.digest('hex');
            
            let flag_new_app = false, flag_new_icon = false;
            let app_id, icon_index, app, icon;

            let app_id_matched = app_id_index[rom_icons_folders[icons_folder].get_app_id(file).toLowerCase()];
            // 后面两个条件意思是查到了这个 md5 但是没有查到这个包名，说明这个图标还对应了一个没见过的包名
            if (!app_id_matched || (md5s[md5] && !icons[app_id_matched])) {
                flag_new_app = true;
            } else {
                app_id = app_id_matched;
            }

            icon_index = (app_id_matched && icons[app_id_matched]) ? icons[app_id_matched].icons.findIndex(icon => icon.md5 === md5) : -1;
            if (icon_index === -1) {
                flag_new_icon = true;
            }

            if (flag_new_app) {
                if (!app_id_matched) {
                    app_id = rom_icons_folders[icons_folder].get_app_id(file);
                    app_id_index[app_id.toLowerCase()] = app_id;
                } else {
                    app_id = app_id_matched;
                }

                md5s[md5]     || (md5s[md5] = []);

                icons[app_id] || (icons[app_id] = {
                    name: "",
                    icons: [],
                });
            }

            if (flag_new_icon) {
                md5s[md5]     || (md5s[md5] = []);
                md5s[md5].push(app_id);

                icon_index = icons[app_id].icons.push({
                    filename: rom_icons_folders[icons_folder].get_icon_filename(file),
                    md5: md5,
                    last_update_time: rom_icons_folders[icons_folder].last_update_time,
                    from: rom_icons_folders[icons_folder].from,
                }) - 1;
            } else {
                icon = icons[app_id].icons[icon_index];

                if (new Date(rom_icons_folders[icons_folder].last_update_time) < new Date(icon.last_update_time)) {
                    icon['filename'] = rom_icons_folders[icons_folder].get_icon_filename(file);
                    icon['last_update_time'] = rom_icons_folders[icons_folder].last_update_time;
                    icon['from'] = rom_icons_folders[icons_folder].from;
                }
            }
          
        });
        console.log(icons_folder, statistics);
    }



    /** 2. 如果有提供 APK id 列表文件，先后从旧、新 API 查询图标 */

    console.log('2：从 API 查询图标...');
        
    const delay = true;
    const debug = true;

    const enhance = false;

    if (!process.argv[2]) {
        console.log('没有提供 APK id 列表文件，跳过该步骤');
    } else if (!fs.existsSync(process.argv[2])) {
        console.log('APK id 列表文件不存在:', process.argv[2], '跳过该步骤');
    } else {

        let filename = process.argv[2];
        let app_list = [];

        switch (process.argv[2].split('.').pop()) {
            case 'txt':
                app_list = fs.readFileSync(process.argv[2], 'utf8').split('\n').map( item => item.trim() ).filter( item => item );
                break;
            case 'json':
                let json = JSON.parse(fs.readFileSync(process.argv[2]));
                if (Array.isArray(json))
                    app_list = json;
                else
                    app_list = Object.keys(json);
                break;
            case 'xml':
                let xml = fs.readFileSync(process.argv[2], 'utf8');
                app_list = xml.match(/\{.+?\}/g).map( item => {
                        let match = item.match(/(?<=\{).+?(?=\/)/);
                        return match ? match[0] : null;
                } );
                break;
            default:
                console.log('不支持的文件类型:', process.argv[2].split('.').pop());
                return;
        }

        if (enhance) {
            for (let i = 0; i < app_list.length; i++) {
                let temp = app_list[i].split('.');
                for (let i = 2; i < temp.length; i++) {
                    app_list.push(temp.filter((j, index) => index < i).join('.'));
                }
            }
        }


        app_list = Array.from(new Set(app_list));
        app_list = app_list.filter( id => id );
        console.log(app_list.length, 'apps in list after deduplication.');
        fs.writeFileSync('.log', JSON.stringify(app_list, null, 4));
        fs.writeFileSync('.log', '\n\n', { flag: 'a' });



        let statistics = {
            legacy_metadata_matched: 0,
            legacy_icon_matched: 0,
            metadata_matched: 0,
            icon_matched: 0,

            legacy_metadata_fetched: 0,
            legacy_icon_downloaded: 0,
            metadata_fetched: 0,
            icon_downloaded: 0,

            xml_skipped: 0,
            error: 0,
        };

        cache = new DatabaseSync('.cache/cache.sqlite');
        const cached = cache.prepare('SELECT 1 FROM not_found WHERE api = ? AND package = ?');
        const remember = cache.prepare('INSERT OR IGNORE INTO not_found (api, package) VALUES (?, ?)');
        const forget = cache.prepare('DELETE FROM not_found WHERE api = ? AND package = ?');
        const processed = cache.prepare('SELECT md5 FROM processed_xml WHERE url = ?');

        let smartisan_icons = JSON.parse(fs.readFileSync('smartisan_icons.json'));
        let smartisan_icon_index = {};
        // let smartisan_icon_ids = Object.keys(smartisan_icons);
        // smartisan_icon_ids.map( id => id.toLowerCase() );

        for (let apk_id in smartisan_icons) {
            smartisan_icon_index[apk_id.toLowerCase()] = apk_id;
        }

        let smartisan_icons_legacy = JSON.parse(fs.readFileSync('smartisan_icons_from_legacy_api.json'));
        let smartisan_icon_index_legacy = {};
        for (let apk_id in smartisan_icons_legacy) {
            smartisan_icon_index_legacy[apk_id.toLowerCase()] = apk_id;
        }

        // let smartisan_icon_ids_legacy = Object.keys(smartisan_icons_legacy);
        // let smartisan_icon_ids_index_legacy = smartisan_icon_ids_legacy.map( id => id.toLowerCase() );


        
        console.log('Looking for icons ...');


        // new API
        let result = {}
        let app_list_unfound = [];
        for (let id of app_list) {
            if (!refresh && smartisan_icon_index[id.toLowerCase()]) {
                id = smartisan_icon_index[id.toLowerCase()];
                result[id] = smartisan_icons[id];

                statistics['metadata_matched']++;
            } else if (!refresh && cached.get('api', id.toLowerCase())) {
                continue;
            } else {
                app_list_unfound.push(id);
            }
        }

        if (app_list_unfound.length === 0) {
            console.log('没有待查询的包名，使用已有新 API 记录');
        } else {
            console.log(app_list_unfound.length, '个应用未找到图标，正在从 API 获取...');

            const batch_size = 500;
            const batch_count = Math.ceil(app_list_unfound.length / batch_size);
            for (let offset = 0; offset < app_list_unfound.length; offset += batch_size) {
                const batch = app_list_unfound.slice(offset, offset + batch_size);
                const batch_number = Math.floor(offset / batch_size) + 1;
                const label = `新 API 批次 ${batch_number}/${batch_count}（${batch.length} 个包名）`;
                console.log(label);

                await sleep(500);
                const response = await fetch('http://setting.smartisan.com/app/icon/', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(batch.map(id => ({ package: id }))),
                });
                if (!response.ok) throw new Error(`${label}: HTTP ${response.status}`);

                const json = await response.json();
                if (json.head.code) throw new Error(`${label}: ${json.head.message}`);
                const app_icons = json.body.app_icon;
                const found = new Set(Object.keys(app_icons).map(id => id.toLowerCase()));
                Object.assign(result, app_icons);

                cache.exec('BEGIN');
                for (const id of batch) {
                    if (found.has(id.toLowerCase())) forget.run('api', id.toLowerCase());
                    else remember.run('api', id.toLowerCase());
                }
                cache.exec('COMMIT');
            }

        }

        let xml_index = 0;
        const xml_total = Object.values(result).reduce((total, entries) => total + entries.length, 0);
        console.log(`检查新 API 图标：${xml_total} 条 XML 记录`);
        for (const app_id in result) {
            if (!smartisan_icons[app_id] || refresh) {
                smartisan_icons[app_id] = result[app_id];
                statistics['metadata_fetched']++;
            }

            for (const icon of result[app_id]) {
                xml_index++;
                if (xml_index % 100 === 0 || xml_index === xml_total) {
                    console.log(`新 API 图标 ${xml_index}/${xml_total}`);
                }
                const saved = processed.get(icon.md5);
                if (!refresh && saved && fs.existsSync(`icons/${saved.md5}.png`) &&
                    icons[app_id]?.icons.some(item => item.md5 === saved.md5)) {
                    statistics['xml_skipped']++;
                    continue;
                }

                await sleep(500);
                const response = await fetch(icon.md5);
                if (!response.ok) throw new Error(`HTTP ${response.status}: ${icon.md5}`);
                const xml = await response.text();
                const metadata = {
                    md5: xml.match(/<md5>(.*?)<\/md5>/)[1],
                    last_update_time: xml.match(/<last_update_time>(.*?)<\/last_update_time>/)[1],
                };
                if (missingIcons.get(app_id.toLowerCase()) === metadata.md5) continue;
                if (!fs.existsSync(`icons/${metadata.md5}.png`)) {
                    await download(icon.logo, `icons/${metadata.md5}.png`);
                    statistics['icon_downloaded']++;
                    delay && await sleep(200);
                } else {
                    statistics['icon_matched']++;
                }

                if (!icons[app_id]) {
                    icons[app_id] = { name: '', icons: [] };
                }
                if (!icons[app_id].icons.some(item => item.md5 === metadata.md5)) {
                    icons[app_id].icons.push(metadata);
                }
                completed_xml.set(icon.md5, metadata.md5);
            }
        }

        // legacy API
        for (let id of app_list) {
            let id_lowercase = id.toLowerCase();
            let legacy_found = false;
            let metadata;

            // legacy API: metadata
            if (refresh || !smartisan_icon_index_legacy[id_lowercase]) {
                if (!refresh && cached.get('api_legacy', id_lowercase)) continue;

                const url = `http://icon.smartisan.com/info/${id}/icon_provided_by_smartisan.xml`;
                await sleep(700);
                const response = await fetch(url);
                fs.appendFileSync('.log', `${id}\t${url}\t${response.status}\n`);
                if (response.status === 404) {
                    remember.run('api_legacy', id_lowercase);
                    continue;
                }
                if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);

                const xml = await response.text();
                metadata = {
                    package: xml.match(/<package>(.*?)<\/package>/)[1],
                    file: xml.match(/<file>(.*?)<\/file>/)[1],
                    md5: xml.match(/<md5>(.*?)<\/md5>/)[1],
                    last_update_time: xml.match(/<last_update_time>(.*?)<\/last_update_time>/)[1],
                };
                smartisan_icons_legacy[id] = metadata;
                forget.run('api_legacy', id_lowercase);

                statistics['legacy_metadata_fetched']++;
                legacy_found = true;
            } else {
                id = smartisan_icon_index_legacy[id_lowercase];
                metadata = smartisan_icons_legacy[id];

                statistics['legacy_metadata_matched']++;
                legacy_found = true;
            }

            // legacy API: icon
            if (legacy_found) {
                if (missingIcons.get(id_lowercase) === metadata.md5) continue;
                if (!icons[id]) {
                    icons[id] = {
                        name: '',
                        icons: [],
                    };
                }
                if (!icons[id].icons.find(i => i.md5 === metadata.md5)) {
                    icons[id].icons.push({
                        md5: metadata.md5,
                        last_update_time: metadata.last_update_time,
                        from: 'api_legacy',
                    });
                }

                if (!fs.existsSync(`icons/${metadata.md5}.png`)) {
                    debug && console.log(id, 'legacy API', 'downloading icon');
                    await download(`https://icon.smartisan.com/drawable/${id}/icon_provided_by_smartisan.png`, `icons/${metadata.md5}.png`);
                    statistics['legacy_icon_downloaded']++;
                    delay && await sleep(200);
                } else {
                    statistics['legacy_icon_matched']++;
                }
                completed_xml.set(`http://icon.smartisan.com/info/${id}/icon_provided_by_smartisan.xml`, metadata.md5);
            }
        }

        console.log(statistics);


        if (statistics['legacy_metadata_fetched'] > 0) {
            saveJSON('smartisan_icons_from_legacy_api.json', smartisan_icons_legacy);
        }

        if (statistics['metadata_fetched'] > 0) {
            saveJSON('smartisan_icons.json', smartisan_icons);
        }


    }



    /* 3. 下载通用图标 */

    console.log('3：下载通用图标...');
        
    const api = 'http://icon.smartisan.com/cate_logo.json';
    const download_dir = 'os_common_icon';

    try {
        let json = await (await fetch(api)).json();

        fs.writeFileSync(download_dir + '.json', JSON.stringify(json));

        for (let cate_id in json) {
            for (let logo_url of json[cate_id]['logo']) {
                let filename = logo_url.split('/').pop();
                let filepath = `${download_dir}/${filename}`;
                if (!fs.existsSync(filepath)) {
                    fs.createWriteStream(filepath).write(Buffer.from(await (await fetch(logo_url)).arrayBuffer()));
                }
            }
        }   

    } catch (err) {
        console.error(err);
    }




    /* 4. 检查、保存结果 */

    console.log('4：检查、保存结果...');

    let statistics = {
        icons_sum: 0,

        apps_noname: [],
    };

    for (let app_id in icons) {
        icons[app_id]['name'] || statistics.apps_noname.push(app_id);

        for (let icon of icons[app_id]['icons']) {
            if (icons[app_id]['icons'].filter(icon2 => icon2.md5 === icon.md5).length > 1) {
                console.warn('重复的图标', app_id);
            }

            statistics.icons_sum++;

            if (!icon['from']) {
                icon['from'] = 'api';
                icon['filename'] = 'icons/' + icon.md5 + '.png';
            } else if (icon['from'] == 'api_legacy') {
                icon['filename'] = 'icons/' + icon.md5 + '.png';
            }

            icon = {
                filename: icon.filename,
                md5: icon.md5,
                last_update_time: icon.last_update_time,
                from: icon.from,
            }
        }
    }
    
    saveJSON('icons.json', icons);
    if (cache) {
        // 图片与 JSON 均已保存，才登记已处理的 XML。
        const mark = cache.prepare('INSERT OR REPLACE INTO processed_xml (url, md5) VALUES (?, ?)');
        cache.exec('BEGIN');
        for (const [url, md5] of completed_xml) mark.run(url, md5);
        cache.exec('COMMIT');
        cache.close();
    }
    
    console.log('statistics', statistics);
    
})()

function sleep (time) {
    return new Promise((resolve) => setTimeout(resolve, time));
}

function saveJSON(path, data) {
    fs.writeFileSync(path + '.tmp', JSON.stringify(data, null, 4));
    fs.renameSync(path + '.tmp', path);
}

async function download(url, path) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
    fs.writeFileSync(path + '.tmp', Buffer.from(await response.arrayBuffer()));
    fs.renameSync(path + '.tmp', path);
}
