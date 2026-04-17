// scripts/json2sketch.js
const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');

const zip = new JSZip();

// 简单的 UUID 生成器
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16).toUpperCase();
    });
}

// 1. 读取 design.json
const designPath = path.join(__dirname, '../design.json');

try {
    if (!fs.existsSync(designPath)) {
        throw new Error('design.json 文件不存在');
    }

    const rawDesign = fs.readFileSync(designPath);
    const design = JSON.parse(rawDesign);

    // 2. 构造 Sketch 文件结构
    const pageId = generateUUID();
    const documentId = generateUUID();
    
    // 如果 design 是一个 layer，则作为 Page 的 layers 之一
    // 如果 html2sketch 生成的顶层是一个 group，就直接放进 page 的 layers
    
    const pageJson = {
        "_class": "page",
        "do_objectID": pageId,
        "booleanOperation": -1,
        "clippingMaskMode": 0,
        "exportOptions": {
            "_class": "exportOptions",
            "exportFormats": [],
            "includedLayerIds": [],
            "layerOptions": 0,
            "shouldTrim": false
        },
        "frame": {
            "_class": "rect",
            "constrainProportions": false,
            "height": 0,
            "width": 0,
            "x": 0,
            "y": 0
        },
        "hasClickThrough": true,
        "hasClippingMask": false,
        "isFixedToViewport": false,
        "isFlippedHorizontal": false,
        "isFlippedVertical": false,
        "isLocked": false,
        "isVisible": true,
        "layerListExpandedType": 0,
        "layers": [ design ], // 把 design.json 放进去
        "name": "Page 1",
        "nameIsFixed": false,
        "resizingConstraint": 63,
        "resizingType": 0,
        "rotation": 0,
        "shouldBreakMaskChain": false,
        "style": {
            "_class": "style",
            "endMarkerType": 0,
            "miterLimit": 10,
            "startMarkerType": 0,
            "windingRule": 1
        },
        "verticalRulerData": {
            "_class": "rulerData",
            "base": 0,
            "guides": []
        }
    };

    const documentJson = {
        "_class": "document",
        "do_objectID": documentId,
        "assets": {
            "_class": "assetCollection",
            "colorAssets": [],
            "gradientAssets": [],
            "imageCollections": [],
            "images": [],
            "colors": [],
            "gradients": []
        },
        "colorSpace": 0,
        "currentPageIndex": 0,
        "foreignLayerStyles": [],
        "foreignSymbols": [],
        "foreignTextStyles": [],
        "layerStyles": {
            "_class": "sharedStyleContainer",
            "objects": []
        },
        "layerTextStyles": {
            "_class": "sharedTextStyleContainer",
            "objects": []
        },
        "pages": [
            {
                "_class": "MSJSONFileReference",
                "_ref_class": "MSImmutablePage",
                "_ref": "pages/" + pageId
            }
        ]
    };

    const metaJson = {
        "commit": "",
        "pagesAndArtboards": {},
        "version": 119,
        "fonts": [],
        "compatibilityVersion": 99,
        "app": "com.bohemiancoding.sketch3",
        "autosaved": 0,
        "variant": "NONAPPSTORE",
        "created": {
            "commit": "",
            "appVersion": "72.4",
            "build": 0,
            "app": "com.bohemiancoding.sketch3",
            "compatibilityVersion": 99,
            "version": 119,
            "variant": "NONAPPSTORE"
        },
        "saveHistory": [],
        "appVersion": "72.4",
        "build": 0
    };
    
    // 更新 meta.json 里的页面信息
    metaJson.pagesAndArtboards[pageId] = {
        "name": "Page 1",
        "artboards": {}
    };

    const userJson = {
        "document": {
            "pageListHeight": 100,
            "pageListCollapsed": 0
        }
    };

    // 3. 写入 ZIP
    zip.file('document.json', JSON.stringify(documentJson));
    zip.file('meta.json', JSON.stringify(metaJson));
    zip.file('user.json', JSON.stringify(userJson));
    const pagesFolder = zip.folder('pages');
    pagesFolder.file(pageId + '.json', JSON.stringify(pageJson));

    // 4. 生成文件
    zip.generateNodeStream({type:'nodebuffer',streamFiles:true})
       .pipe(fs.createWriteStream(path.join(__dirname, '../design.sketch')))
       .on('finish', function () {
           console.log("design.sketch 已生成！你可以使用 Lunacy (Windows) 或 Sketch (macOS) 打开它。");
       });

} catch (err) {
    console.error("生成失败:", err);
}
