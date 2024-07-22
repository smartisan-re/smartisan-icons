/**
 * 这个脚本用来从appfilter.xml和drawable.xml中提取出所有的Activity
 */


const fs = require('fs');



[

].forEach((appfilterPath, index) => {
    console.log(index);
    const DB = {};

    const appfilter = fs.readFileSync(appfilterPath, 'utf8');
    // const drawable = fs.readFileSync(drawablePath, 'utf8');

    const appfilterLines = appfilter.split('\n');
    appfilterLines.forEach(line => {
        if (/ComponentInfo{([^\/]+)\/([^\/]+)" drawable="([^"]+)"/.test(line)) {
            try {

            
                let [item, id, activity, drawable] = line.match(/ComponentInfo{([^\/]+)\/([^\/]+)}" drawable="([^"]+)"/);
                idLower = id.toLowerCase();
                if (idLower) {
                    DB[idLower] || (DB[idLower] = {
                        id: id,
                        drawable: drawable,
                        activity: []
                    });
                    DB[idLower].activity.push(activity);
                }
            } catch (error) {
                console.error('error', line);
            }
        }
    });


/* 
    const drawableLines = drawable.split('\n');
    drawableLines.forEach(line => {
        if (/item name="([\s\S]+)" drawable="([\s\S]+)"/.test(line)) {
            const [item, name, drawable] = line.match(/item name="([\s\S]+)" drawable="([\s\S]+)"/);
            const indexInDb = Object.values(DB).findIndex((item) => item.drawable === drawable);
            const idLoawer  = Object.keys(DB)[indexInDb];
            if (idLoawer) {
                DB[idLoawer].name = name;
            } else {
                console.error('not found', drawable);
            }
        }
    });
 */


    const DB_PRODUCTION = JSON.parse(fs.readFileSync(".database/app_info.json", 'utf8'));
    Object.values(DB).forEach((item) => {
        let indexInDb = DB_PRODUCTION.findIndex((item2) => item2.id.toLowerCase() === item.id.toLowerCase());
        
        // if (indexInDb === -1) {
        //     indexInDb = DB_PRODUCTION.push({
        //         id: item.id,
        //     });
        // }
    
        if (indexInDb >= 0) {

            DB_PRODUCTION[indexInDb].activity || (DB_PRODUCTION[indexInDb].activity = []);

            DB_PRODUCTION[indexInDb].activity.push(...item.activity);

            DB_PRODUCTION[indexInDb].activity = Array.from(new Set(DB_PRODUCTION[indexInDb].activity));


        }
        
    });

    fs.writeFileSync(".database/app_info.json", JSON.stringify(DB_PRODUCTION, null, 4));

});