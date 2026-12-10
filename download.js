'use strict';
const drama = new URLSearchParams(location.search).get('file') === 'drama';
const base = drama ? 'assets/drama/' : 'assets/downloads/mahjong/';
const manifestFile = drama ? 'download-manifest.json' : 'manifest.json';
// These hashes bind each downloadable release to its exact, ordered part list.
const manifestHash = drama ? 'a979fce5e8ed45250f0701f3061f629a11899e8d1ad5c37bccb54294994d92c2' :
  '0e1dff1dd3440ddb43b78516132d463ced8e0fb72c08b3008101298261ce171e';
const button = document.querySelector('#download');
const message = document.querySelector('#status');
const bar = document.querySelector('#progress');
let manifest;

document.querySelector('#title').textContent = drama ? '完整短剧 MP4' : '青竹麻将 · Windows 完整包';
document.querySelector('#intro').textContent = drama
  ? '完整保留约 11 分 22 秒的短剧，已转换为适合网页观看的 720p MP4。'
  : '这是包含运行环境和游戏资源的完整压缩包，解决只下载小 EXE 后无法启动的问题。';
document.querySelector('#instructions').textContent = drama
  ? '下载完成后可使用系统播放器或 VLC 打开。'
  : '下载完成后，请先“全部解压”，保持整个青竹麻将文件夹完整，再双击文件夹中的青竹麻将.exe。请勿直接在 ZIP 中运行，也不要只复制 EXE。';

async function digest(bytes) {
  if (window.crypto?.subtle) {
    const raw = await window.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(raw), b => b.toString(16).padStart(2, '0')).join('');
  }
  if (typeof window.sha256 !== 'function') throw Error('文件校验组件未能加载');
  return window.sha256(bytes);
}

async function loadManifest() {
  const res = await fetch(base + manifestFile, {redirect:'error'});
  if (!res.ok) throw Error('文件信息暂时不可用');
  const bytes = await res.arrayBuffer();
  if (await digest(bytes) !== manifestHash) throw Error('下载清单校验失败，请刷新页面重试');
  const record = JSON.parse(new TextDecoder().decode(bytes));
  const namePattern = drama ? /^[^\\/:*?"<>|]+\.mp4$/i : /^[^\\/:*?"<>|]+\.zip$/i;
  const partPattern = drama ? /^(?:init\.mp4|scene-\d+\.m4s)$/ : /^part-\d+\.bin$/;
  if (!namePattern.test(record.name) || !Array.isArray(record.parts) || !record.parts.length ||
      !record.parts.every(p => partPattern.test(p.file) && Number.isSafeInteger(p.size) && p.size > 0 && /^[\da-f]{64}$/.test(p.sha256)) ||
      record.parts.reduce((sum, p) => sum + p.size, 0) !== record.size) throw Error('下载清单格式有误');
  manifest = record;
  button.textContent = '下载完整文件 · ' + (record.size / 1048576).toFixed(1) + ' MB';
  message.textContent = '点击下载后会逐段校验并保存为一个完整文件。';
  button.disabled = false;
}

async function verifiedPart(part) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(base + part.file, {redirect:'error', cache:attempt === 1 ? 'default' : 'reload'});
      if (!res.ok) throw Error('分段请求失败');
      const data = await res.arrayBuffer();
      if (data.byteLength !== part.size || await digest(data) !== part.sha256) throw Error('文件分段校验失败');
      return data;
    } catch (error) {
      if (attempt === 3) throw error;
    }
  }
}

function saveBlob(parts) {
  const type = drama ? 'video/mp4' : 'application/zip';
  const url = URL.createObjectURL(new Blob(parts, {type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = manifest.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

button.onclick = async () => {
  if (button.disabled || !manifest) return;
  button.disabled = true;
  bar.value = 0;
  let writable;
  try {
    if (window.showSaveFilePicker) {
      const handle = await window.showSaveFilePicker({suggestedName:manifest.name});
      writable = await handle.createWritable();
    }
    let received = 0;
    const blobs = [];
    for (const [i, part] of manifest.parts.entries()) {
      message.textContent = '正在下载 ' + (i + 1) + ' / ' + manifest.parts.length + '，请保持此页面开启';
      const data = await verifiedPart(part);
      if (writable) await writable.write(data);
      else blobs.push(data);
      received += data.byteLength;
      bar.value = received / manifest.size;
    }
    if (writable) await writable.close();
    else saveBlob(blobs);
    button.textContent = '重新下载';
    message.textContent = (writable ? '完整文件已保存，共 ' : '已交给浏览器下载，共 ') + (received / 1048576).toFixed(1) + ' MB';
  } catch (error) {
    if (writable) await writable.abort().catch(() => {});
    message.textContent = error.name === 'AbortError' ? '已取消保存。' : '下载未完成：' + error.message + '。请重试。';
  } finally {
    button.disabled = false;
  }
};

loadManifest().catch(error => {
  button.disabled = true;
  message.textContent = error.message;
});
