
const { pinyin } = require("./pinyin-pro@3.24.0.min.js");

const fs = require('fs');

const output = [
`<?xml version="1.0" encoding="utf-8"?>
<resources>\n\n`,
];


const drawable = [ 
`<?xml version="1.0" encoding="utf-8"?>
<resources>

    <version>1</version>
\n`]

const icons   = JSON.parse(fs.readFileSync('icons.json', 'utf8'));
const appInfos = JSON.parse(fs.readFileSync('.database/app_info.json', 'utf8'));


for (let id in icons) {
    const app = appInfos.find(dbApp => dbApp.id.toLowerCase() === id.toLocaleLowerCase());

    if (!app) {
        console.error(`not found: ${id}`);
        continue
    }

    // const stringName = app.name.replaceAll(/[\s'",:;_|\\/!?&]/g, "").toLowerCase();
    const stringPinyin = pinyin(app.name, { toneType: "none", type: "array", v: true }).join('').replaceAll(/[^0-9a-zA-Z]/g,"").toLowerCase();
    const stringPackage = id.replaceAll("_", "__").replaceAll(".", "_").toLowerCase();
    const iconFilenameBasic = ['icon', stringPinyin, stringPackage].join('_');


    const componentList = [];

    componentList.push(`<!-- ${app.name} -->\n`);


    let iconIndex = 1;
    for (let i = icons[id].icons.length - 1; i >= 0; i--) {
        
        const icon = icons[id].icons[i];
        if (icon.duplicated) {
            continue;
        }
        const iconFilename = (iconIndex == 1 ? iconFilenameBasic : `${iconFilenameBasic}_${iconIndex}`);
    
        const sourFilePath = `./${icon.filename}`;
        const destFilePath = `./.export/android/drawable-nodpi/${iconFilename}.png`;


        drawable.push(
            `    <item drawable="${iconFilename}" />\n`
        )

        if (!fs.existsSync(destFilePath)) {
            fs.copyFileSync(sourFilePath, destFilePath);
        }


        if (app.activity) {
            for (const activity of app.activity) {
                componentList.push(`<item component="ComponentInfo{${id}/${activity}}" drawable="${iconFilename}" />\n`);
            }
        } else {
            componentList.push(`<item component="ComponentInfo{${id}}" drawable="${iconFilename}" />\n`);

        }
        componentList.push('\n');

        iconIndex++;
    }

    output.push(
        ...componentList,
        '\n'
    )
}

output.push('</resources>');
drawable.push('</resources>');

fs.writeFileSync('.export/android/appfilter.xml', output.join(''));
fs.writeFileSync('.export/android/drawable.xml', drawable.join(''));

