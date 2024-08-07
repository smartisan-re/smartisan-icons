/**
 * 这个脚本用来从appfilter.xml和drawable.xml中提取出所有的Activity
 */


const fs = require('fs');


fetch('https://apptracker-api.cn2.tiers.top/api/appInfo?per=2147483647&page=1')
    .then(response => response.json())
    .then(({items: DATA}) => {


            const DB_PRODUCTION = JSON.parse(fs.readFileSync(".database/app_info.json", 'utf8'));

            Object.values(DB_PRODUCTION).forEach((dbItem) => {
                let appInfo = DATA.find((item2) => item2.packageName.toLowerCase() === dbItem.id.toLowerCase());

                if (appInfo) {
                    if (appInfo.packageName !== dbItem.id) {
                        console.log(appInfo.packageName, dbItem.id);
                    }


                    dbItem.activity || (dbItem.activity = []);
                    dbItem.activity.push(appInfo.activityName);
                    dbItem.activity = Array.from(new Set(dbItem.activity));

                }
                
        
            });
        
            fs.writeFileSync(".database/app_info.json", JSON.stringify(DB_PRODUCTION, null, 4));


    })
