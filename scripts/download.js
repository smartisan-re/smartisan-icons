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
 * 
 */

const fs = require('fs');
const crypto = require('crypto');



(async () => {
    /* result */
    let icons = JSON.parse(fs.readFileSync('icons.json', 'utf8'));
    let app_info = JSON.parse(fs.readFileSync('.database/app_info.json'));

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

            error: 0,
        };

        let cache = {
            api: JSON.parse(fs.readFileSync('.cache/api.json')),
            api_legacy: JSON.parse(fs.readFileSync('.cache/api_legacy.json')),
        };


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
            if (smartisan_icon_index[id.toLowerCase()]) {
                id = smartisan_icon_index[id.toLowerCase()];
                result[id] = smartisan_icons[id];

                statistics['metadata_matched']++;
            } else if (cache.api[id.toLowerCase()]) {
                continue;
            } else {
                app_list_unfound.push(id);
            }
        }

        if (app_list_unfound.length === 0) {
            console.log('所有应用图标都已找到，跳过 API 查询');
        } else {
            console.log(app_list_unfound.length, '个应用未找到图标，正在从 API 获取...');

            let response = await fetch('http://setting.smartisan.com/app/icon/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(app_list_unfound.map( id => ({ package: id }) )),
            });
            if (response.ok) {
                let json = await response.json();

                if (json.head['code']) {
                    console.error('API Error:', json.head['code'], json.head['message']);
                }

                for (let app_id in json.body['app_icon']) {
                    result[app_id] = json.body['app_icon'][app_id];
                }

                // 忘记了为什么写这句了
                // if (Array.isArray(json.body['app_icon'])) {
                    app_list_unfound = app_list_unfound.map( id => id.toLowerCase() );
                    let app_list_200 = Object.keys(json.body['app_icon']).map( id => id.toLowerCase() );
                    let app_list_404 = app_list_unfound.filter( id => !app_list_200.includes(id) );
                    app_list_404.forEach( id => cache.api[id] = 404 );
                // }
            }

            for (let app_id in result) {

                if (!smartisan_icons[app_id]) {
                    smartisan_icons[app_id] = result[app_id];
                    statistics['metadata_fetched']++;
                }

                if (icons[app_id]) {
                    if (icons[app_id].icons.filter( i => i.from !== 'api_legacy' ).length == result[app_id].length) {
                        continue;
                    }
                }

                // 忘记什么时候会出现这种情况了
                if (!result[app_id]) {
                    console.log(app_id, 'not found in result.');
                    continue;
                }

                for (let j = 0; j < result[app_id].length; j++) {
                    let icon = result[app_id][j];
                    let metadata;
            
                    try {
                        let response = await fetch(icon['md5'])
                        if (response.ok) {
                            let xml = await response.text();
                            metadata =  {
                                // package: xml.match(/<package>(.*?)<\/package>/)[1],
                                // file: xml.match(/<file>(.*?)<\/file>/)[1],
                                md5: xml.match(/<md5>(.*?)<\/md5>/)[1],
                                last_update_time: xml.match(/<last_update_time>(.*?)<\/last_update_time>/)[1],
                            }
                
                            if (!icons[app_id]) {
                                icons[app_id] = {
                                    name: app_info.find( i => i.id === app_id )?.name ?? '',
                                    icons: [],
                                }
                            }

                            if (!icons[app_id].icons.find( i => i.md5 === metadata.md5 )) {
                                icons[app_id].icons.push(metadata);
                            }
                        }
            
                    } catch (e) {
                        fs.appendFileSync('.log', `${app_id}\t${icon['md5']}\t${e}\n`);
                        statistics['error']++;
                        continue;
                    }
                    
                    
                    if (!fs.existsSync(`icons/${metadata.md5}.png`)) {
                        
                        try {
                            fs.createWriteStream(`icons/${metadata.md5}.png`).write(Buffer.from(await (await fetch(icon['logo'])).arrayBuffer()));
                            statistics['icon_downloaded']++;
                            delay && await sleep(200);
                        } catch (e) {
                            fs.appendFileSync('.build.log', `error in logo fetch: ${id} ${icon['md5']} ${icon['logo']}\n`);
                            error++;
                            continue;
                        }
                    } else {
                        statistics['icon_matched']++;
                    }
            
            
                }

            }

        }

        

        // legacy API
        for (let id of app_list) {
            let id_lowercase = id.toLowerCase();
            let legacy_found = false;
            let metadata;

            // legacy API: metadata
            if (!smartisan_icon_index_legacy[id.toLowerCase()]) {
                try {
                    if (cache.api_legacy[id_lowercase]) {
                        continue;
                    }
                    let url = `http://icon.smartisan.com/info/${ id }/icon_provided_by_smartisan.xml`
                    let response = await fetch(url);
                    if (response.ok) {
                        let xml = await response.text();
                        metadata = {
                            package: xml.match(/<package>(.*?)<\/package>/)[1],
                            file: xml.match(/<file>(.*?)<\/file>/)[1],
                            md5: xml.match(/<md5>(.*?)<\/md5>/)[1],
                            last_update_time: xml.match(/<last_update_time>(.*?)<\/last_update_time>/)[1],
                        };
                        smartisan_icons_legacy[id] = metadata;

                        if (!icons[id]) {
                            icons[id] = {
                                name: app_info.find( i => i.id === app_id )?.name ?? '',
                                icons: [],
                            }
                        }
                        if (!icons[id].icons.find( i => i.md5 === metadata.md5 )) {
                            icons[id].icons.push({
                                md5: metadata.md5,
                                last_update_time: metadata.last_update_time,
                                from: 'api_legacy',
                            });
                        }

                        statistics['legacy_metadata_fetched']++;
                        legacy_found = true;
                    }
                    response.status == 404 && (cache['api_legacy'][id_lowercase] = 404);
                    fs.appendFileSync('.log', `${id}\t${url}\t${response.status}\n`);
                } catch (e) {
                    fs.appendFileSync('.log', `${id}\t${url}\t${e}\n`);
                    statistics['error']++;
                }
            } else {
                id = smartisan_icon_index_legacy[id_lowercase];
                metadata = smartisan_icons_legacy[id];

                statistics['legacy_metadata_matched']++;
                legacy_found = true;
            }

            // legacy API: icon
            if (legacy_found) {
                if (!fs.existsSync(`icons/${metadata.md5}.png`)) {
                    try {
                        debug && console.log(id, 'legacy API', 'downloading icon');
                        fs.createWriteStream(`icons/${metadata.md5}.png`).write(Buffer.from(await (await fetch(`https://icon.smartisan.com/drawable/${id}/icon_provided_by_smartisan.png`)).arrayBuffer()));
                        statistics['legacy_icon_downloaded']++;
                        delay && await sleep(200);
                    } catch (e) {
                        fs.appendFileSync('.log', `${id}\t${metadata.package}\t${metadata.file}\t${e}\n`);
                        statistics['error']++;
                    }
                } else {
                    statistics['legacy_icon_matched']++;
                }
            }

        }

        console.log(statistics);


        if (statistics['legacy_metadata_fetched'] > 0) {
            fs.writeFileSync('smartisan_icons_from_legacy_api.json', JSON.stringify(smartisan_icons_legacy, null, 4));
        }

        if (statistics['metadata_fetched'] > 0) {
            fs.writeFileSync('smartisan_icons.json', JSON.stringify(smartisan_icons, null, 4));
        }

        fs.writeFileSync('.cache/api.json', JSON.stringify(cache.api, null, 4));
        fs.writeFileSync('.cache/api_legacy.json', JSON.stringify(cache.api_legacy, null, 4));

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
        icons[app_id]['icons'].sort((a, b) => {
            return new Date(b.last_update_time) - new Date(a.last_update_time);
        });

        icons[app_id]['name'] = app_info.find( i => i.id === app_id )?.name ?? '';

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
    
    fs.writeFileSync('icons.json', JSON.stringify(icons, null, 4), 'utf8');
    
    console.log('statistics', statistics);
    
})()

function sleep (time) {
    return new Promise((resolve) => setTimeout(resolve, time));
}
