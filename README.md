# html2sketch 浏览器扩展示例

这是一个基于 `html2sketch` 和 `jszip` 的 Chrome 浏览器扩展，允许你在任意网页点击扩展按钮，直接将目标元素（默认为 `body`）导出为 **Sketch 文件 (.sketch)**。

只需一键，无需任何后续处理，导出的文件可以直接用 Sketch 或 Lunacy 打开并进行二次编辑。

## 目录结构说明

- `manifest.json` — 浏览器扩展清单配置文件
- `package.json` — 配置文件和依赖列表
- `src/popup.html` / `src/popup.js` — 扩展弹出菜单 UI 及交互逻辑
- `src/content-script-src.js` — 内容脚本源文件，负责接收解析结果并使用 JSZip 生成 .sketch 文件
- `src/inject-src.js` — 注入脚本源文件，负责解析页面 DOM 并转换为 Sketch JSON 格式
- `dist/content-script.js` — 打包后的内容脚本
- `dist/inject.js` — 打包后的注入脚本
- `scripts/json2sketch.js` — 独立的 Node.js 脚本用于本地将 design.json 转换为 .sketch 格式

## 工作原理

本扩展通过以下流程实现从网页元素到 Sketch 文件的转换：

### 1. HTML 转 JSON (DOM -> Sketch JSON)

这一步主要由注入到页面的脚本 (`src/inject-src.js`) 完成，利用 [html2sketch](https://github.com/ant-design/html2sketch) 库核心逻辑：

1. **注入脚本**：当用户点击导出时，扩展会将打包好的 `dist/inject.js` 注入到当前页面，使其能访问页面的 DOM 和样式。
2. **元素解析**：根据用户提供的 CSS 选择器找到目标 DOM 元素。
3. **样式计算**：获取元素及其子元素的完整样式（包含位置、尺寸、颜色、字体等）。
4. **结构转换**：将 DOM 节点递归转换为 Sketch 的图层结构（Layer/Group）。
5. **通信**：通过 `window.postMessage` 将生成的 JSON 数据传递给 Content Script。

### 2. JSON 转 Sketch (.sketch 文件生成)

这一步由内容脚本 (`src/content-script-src.js`) 完成，利用 [JSZip](https://github.com/Stuk/jszip) 库构建 Sketch 文件结构：

1. **接收数据**：Content Script 监听消息，接收页面传来的 JSON 数据。
2. **构建文件结构**：Sketch 文件本质上是一个 ZIP 压缩包，脚本会构建标准结构文件（如 `meta.json`, `user.json`, `document.json`, `pages/{uuid}.json`）。
3. **打包下载**：使用 `JSZip` 将 JSON 文件打包压缩，并在浏览器中触发下载 `design.sketch` 的文件。

## 快速使用指南

### 1. 安装与构建

首先请确保本地安装了 Node.js 环境，然后执行以下命令安装依赖并打包文件：

```bash
npm install
npm run build
```

这会在 `dist/` 目录下生成用于扩展的脚本文件。

### 2. 加载浏览器扩展

1. 打开 Chrome（或 Edge、Brave 等 Chromium 浏览器）。
2. 在地址栏访问 `chrome://extensions/`。
3. 开启右上角的 **开发者模式**。
4. 点击 **加载已解压的扩展程序**，选择当前项目根目录 `html2sketch`。

### 3. 导出网页为 Sketch

1. 打开你需要导出的目标网页。
2. 点击浏览器右上角扩展栏的 `HTML → Sketch` 图标。
3. 点击“Export”按钮，浏览器会自动下载 `design.sketch` 文件。
4. 使用 Sketch 等设计软件打开该文件即可。

## 注意事项

- **样式加载**：导出依赖于页面的完整 CSS 样式和字体，请确保页面已完全加载完毕再执行导出操作。
- **跨域与资源限制**：个别受到跨域安全策略 (CORS) 限制的图片（如外部未配置跨域头的图片），可能无法在 Sketch 文件中正确显示。# html2sketch �������չʾ��

����һ������ `html2sketch` �� `jszip` �� Chrome �������չ����������������ҳ�����չ��ť��ֱ�ӽ�Ŀ��Ԫ�أ�Ĭ��Ϊ `body`������Ϊ **Sketch �ļ� (.sketch)**��

ֻ��һ���������κκ����������������ļ�����ֱ���� Sketch �� Lunacy �򿪲����ж��α༭��

## Ŀ¼�ṹ˵��

- `manifest.json`  �������չ�嵥�����ļ�
- `package.json`  �����ļ��������б�
- `src/popup.html` / `src/popup.js`  ��չ�����˵� UI �������߼�
- `src/content-script-src.js`  ���ݽű�Դ�ļ���������ս��������ʹ�� JSZip ���� .sketch �ļ�
- `src/inject-src.js`  ע��ű�Դ�ļ����������ҳ�� DOM ��ת��Ϊ Sketch JSON ��ʽ
- `dist/content-script.js`  ���������ݽű�
- `dist/inject.js`  ������ע��ű�
- `scripts/json2sketch.js`  ������ Node.js �ű����ڱ��ؽ� design.json ת��Ϊ .sketch ��ʽ

## ����ԭ��

����չͨ����������ʵ�ִ���ҳԪ�ص� Sketch �ļ���ת����

### 1. HTML ת JSON (DOM -> Sketch JSON)

��һ����Ҫ��ע�뵽ҳ��Ľű� (`src/inject-src.js`) ��ɣ����� [html2sketch](https://github.com/ant-design/html2sketch) ������߼���

1. **ע��ű�**�����û��������ʱ����չ�Ὣ����õ� `dist/inject.js` ע�뵽��ǰҳ�棬ʹ���ܷ���ҳ��� DOM ����ʽ��
2. **Ԫ�ؽ���**�������û��ṩ�� CSS ѡ�����ҵ�Ŀ�� DOM Ԫ�ء�
3. **��ʽ����**����ȡԪ�ؼ�����Ԫ�ص�������ʽ������λ�á��ߴ硢��ɫ������ȣ���
4. **�ṹת��**���� DOM �ڵ�ݹ�ת��Ϊ Sketch ��ͼ��ṹ��Layer/Group����
5. **ͨ��**��ͨ�� `window.postMessage` �����ɵ� JSON ���ݴ��ݸ� Content Script��

### 2. JSON ת Sketch (.sketch �ļ�����)

��һ�������ݽű� (`src/content-script-src.js`) ��ɣ����� [JSZip](https://github.com/Stuk/jszip) �⹹�� Sketch �ļ��ṹ��

1. **��������**��Content Script ������Ϣ������ҳ�洫���� JSON ���ݡ�
2. **�����ļ��ṹ**��Sketch �ļ���������һ�� ZIP ѹ�������ű��ṹ����׼�ṹ�ļ����� `meta.json`, `user.json`, `document.json`, `pages/{uuid}.json`����
3. **�������**��ʹ�� `JSZip` �� JSON �ļ����ѹ��������������д������� `design.sketch` ���ļ���

## ����ʹ��ָ��

### 1. ��װ�빹��

������ȷ�����ذ�װ�� Node.js ������Ȼ��ִ���������װ����������ļ���

```bash
npm install
npm run build
```

����� `dist/` Ŀ¼������������չ�Ľű��ļ���

### 2. �����������չ

1. �� Chrome���� Edge��Brave �� Chromium ���������
2. �ڵ�ַ������ `chrome://extensions/`��
3. �������Ͻǵ� **������ģʽ**��
4. ��� **�����ѽ�ѹ����չ����**��ѡ��ǰ��Ŀ��Ŀ¼ `html2sketch`��

### 3. ������ҳΪ Sketch

1. ������Ҫ������Ŀ����ҳ��
2. �����������Ͻ���չ���� `HTML  Sketch` ͼ�ꡣ
3. ���Export��ť����������Զ����� `design.sketch` �ļ���
4. ʹ�� Sketch ����������򿪸��ļ����ɡ�

## ע������

- **��ʽ����**������������ҳ������� CSS ��ʽ�����壬��ȷ��ҳ������ȫ���������ִ�е���������
- **��������Դ����**�������ܵ�����ȫ���� (CORS) ���Ƶ�ͼƬ�����ⲿδ���ÿ���ͷ��ͼƬ���������޷��� Sketch �ļ�����ȷ��ʾ��

