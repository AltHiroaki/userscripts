// ==UserScript==
// @name         Wakayama University Moodle Download Manager
// @namespace    https://github.com/nsubaru11/userscripts
// @version      1.1.0
// @description  和歌山大学の Moodle でファイルの一括ダウンロード（ZIP・フォルダ保存）とフォルダのZIP保存を追加します。
// @author       nsubaru11
// @license      MIT
// @homepageURL  https://github.com/nsubaru11/userscripts/tree/main
// @supportURL   https://github.com/nsubaru11/userscripts/issues
// @include      /^https:\/\/moodle.*\.wakayama-u\.ac\.jp\/.*$/
// @run-at       document-start
// @grant        none
// @noframes
// @require      https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js
// @updateURL    https://raw.githubusercontent.com/nsubaru11/userscripts/main/src/wakayama-u-moodle-download-manager.user.js
// @downloadURL  https://raw.githubusercontent.com/nsubaru11/userscripts/main/src/wakayama-u-moodle-download-manager.user.js
// ==/UserScript==

(function () {
	'use strict';

	// ==========================================
	// 1. CSSスタイル定義
	// ==========================================
	const style = document.createElement('style');
	style.innerHTML = `
        /* --------------------------------------
           ページ内チェックボックスのスタイル
           -------------------------------------- */
        /* アイコンとチェックボックスをまとめる新しいラッパー */
        .bd-icon-wrapper {
            display: flex !important;
            align-items: center !important;
            /* 元のアイコンが持っていたマージンや配置設定を引き継ぐため、
               ここでは最低限のスタイルのみ定義 */
        }

        /* チェックボックスのラッパー（微調整用） */
        .bd-checkbox-wrapper {
            display: inline-flex !important;
            align-items: center !important;
            margin-right: 8px !important; /* アイコンとの間隔 */
        }

        /* チェックボックス本体 */
        .batch-download-checkbox {
            width: 16px !important;
            height: 16px !important;
            cursor: pointer;
            margin: 0 !important;
            accent-color: #0f6cbf;
        }

        /* 以前のCSSで activity-icon に flex を当てていた記述は削除しました。
           これによりアイコンの変形（バグ）が解消されます。 */

        /* --------------------------------------
           サイドバー（右側パネル）のスタイル
           -------------------------------------- */
        /* トグルボタン */
        #bd-sidebar-toggle {
            position: fixed;
            top: 50%;
            right: 0;
            transform: translateY(-50%);
            width: 30px;
            height: 60px;
            background-color: #333;
            color: #fff;
            border-radius: 8px 0 0 8px;
            cursor: pointer;
            z-index: 10001;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            box-shadow: -2px 0 5px rgba(0,0,0,0.2);
            transition: right 0.3s ease;
        }
        #bd-sidebar-toggle:hover {
            background-color: #555;
        }

        /* サイドバー本体 */
        #bd-sidebar {
            position: fixed;
            top: 0;
            right: -320px;
            width: 300px;
            height: 100vh;
            background-color: #fff;
            box-shadow: -4px 0 15px rgba(0,0,0,0.1);
            z-index: 10000;
            transition: right 0.3s ease;
            display: flex;
            flex-direction: column;
            border-left: 1px solid #ddd;
        }

        #bd-sidebar.open {
            right: 0;
        }
        #bd-sidebar.open + #bd-sidebar-toggle {
            right: 300px;
        }

        /* サイドバー内コンテンツ */
        .bd-sidebar-header {
            padding: 15px;
            background-color: #f8f9fa;
            border-bottom: 1px solid #eee;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .bd-sidebar-header h3 {
            margin: 0;
            font-size: 1.1rem;
            color: #333;
        }

        .bd-sidebar-content {
            flex: 1;
            overflow-y: auto;
            padding: 10px;
        }

        .bd-sidebar-footer {
            padding: 15px;
            border-top: 1px solid #eee;
            background-color: #fff;
            text-align: center;
        }

        .bd-list-item {
            display: flex;
            align-items: center;
            padding: 8px;
            border-bottom: 1px solid #f0f0f0;
            font-size: 0.85rem;
        }
        .bd-list-item:hover {
            background-color: #f2f8ff;
        }
        .bd-list-item input {
            margin-right: 10px;
        }
        .bd-list-item span {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            color: #333;
        }

        .bd-btn {
            width: 100%;
            padding: 10px;
            margin-bottom: 10px;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-weight: bold;
        }
        .bd-btn-primary {
            background-color: #0f6cbf;
            color: white;
        }
        .bd-btn-primary:disabled {
            background-color: #ccc;
            cursor: not-allowed;
        }
        .bd-btn-secondary {
            background-color: #e9ecef;
            color: #333;
        }

        /* 保存方法の選択 */
        .bd-mode-label {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            margin-bottom: 10px;
            font-size: 0.85rem;
            color: #333;
        }
        .bd-mode-select {
            flex: 1;
            padding: 4px;
            border: 1px solid #ccc;
            border-radius: 4px;
            font-size: 0.85rem;
        }

        .bd-status {
            font-size: 0.8rem;
            color: #666;
            margin-top: 5px;
        }

        /* Moodleのフォルダページ用ZIPダウンロードパネル */
        #bd-folder-zip-panel {
            display: flex;
            align-items: center;
            gap: 12px;
            margin: 16px 0;
            padding: 14px;
            border: 1px solid #ddd;
            border-radius: 8px;
            background: #f8f9fa;
        }
        #bd-folder-zip-button {
            padding: 10px 16px;
            border: none;
            border-radius: 4px;
            background-color: #0f6cbf;
            color: #fff;
            cursor: pointer;
            font-weight: bold;
        }
        #bd-folder-zip-button:disabled {
            background-color: #ccc;
            cursor: not-allowed;
        }
        #bd-folder-zip-status {
            color: #555;
            font-size: 0.9rem;
        }
    `;
	document.head.appendChild(style);


	// ==========================================
	// 2. ロジック部
	// ==========================================

	// 状態管理
	let fileResources = [];
	let isDownloading = false;

	// 大学サーバーへの負荷を抑えるため、同時取得数は3件まで
	const FETCH_CONCURRENCY = 3;

	// 保存方法: zip（ZIPにまとめる）/ directory（フォルダに直接保存）/ individual（1件ずつ）
	const DOWNLOAD_MODE_KEY = 'bd-download-mode';
	const canSaveToDirectory = typeof window.showDirectoryPicker === 'function';

	const getDownloadMode = () => {
		let mode = null;
		try {
			mode = localStorage.getItem(DOWNLOAD_MODE_KEY);
		} catch {
			// localStorageが使えない環境では既定値を使う
		}
		if (mode === 'directory' && !canSaveToDirectory) return 'zip';
		return ['zip', 'directory', 'individual'].includes(mode) ? mode : 'zip';
	};

	const setDownloadMode = (mode) => {
		try {
			localStorage.setItem(DOWNLOAD_MODE_KEY, mode);
		} catch {
			// 保存できなくても動作には影響しない
		}
	};

	const withRedirect = (url) => url.includes('?') ? `${url}&redirect=1` : `${url}?redirect=1`;

	const decodeUrlPart = (value) => {
		try {
			return decodeURIComponent(value);
		} catch {
			return value;
		}
	};

	const sanitizeFileName = (value) =>
		value.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').trim();

	const getPageTitle = (fallback) =>
		sanitizeFileName(document.querySelector('h1')?.textContent?.trim() || '') || fallback;

	// 「name.ext」→「name_2.ext」のように連番を付ける
	const withNumberSuffix = (path, number) => {
		const slash = path.lastIndexOf('/');
		const directory = slash >= 0 ? path.slice(0, slash + 1) : '';
		const filename = slash >= 0 ? path.slice(slash + 1) : path;
		const dot = filename.lastIndexOf('.');
		const base = dot > 0 ? filename.slice(0, dot) : filename;
		const extension = dot > 0 ? filename.slice(dot) : '';
		return `${directory}${base}_${number}${extension}`;
	};

	const makeUniqueZipPath = (path, usedPaths) => {
		let candidate = path;
		let number = 2;

		while (usedPaths.has(candidate)) {
			candidate = withNumberSuffix(path, number);
			number++;
		}

		usedPaths.add(candidate);
		return candidate;
	};

	// レスポンスから保存用のファイル名を決める（Content-Disposition → URL末尾の順）
	const getFileNameFromResponse = (response) => {
		const disposition = response.headers.get('Content-Disposition') || '';
		const encoded = disposition.match(/filename\*\s*=\s*(?:UTF-8'')?"?([^";]+)"?/i);
		if (encoded) return sanitizeFileName(decodeUrlPart(encoded[1].trim()));

		const plain = disposition.match(/filename\s*=\s*"?([^";]+)"?/i);
		if (plain) return sanitizeFileName(plain[1].trim());

		const lastSegment = new URL(response.url).pathname.split('/').pop() || '';
		return sanitizeFileName(decodeUrlPart(lastSegment));
	};

	// ファイル本体を取得する。ログイン画面などファイル以外へ転送された場合は失敗扱い
	const fetchFileBlob = async (url) => {
		const response = await fetch(url, {credentials: 'same-origin'});

		if (!response.ok) {
			throw new Error(`HTTP ${response.status}`);
		}
		if (!response.url.includes('/pluginfile.php/')) {
			throw new Error('ファイル以外のページに転送されました');
		}

		return {
			blob: await response.blob(),
			fileName: getFileNameFromResponse(response)
		};
	};

	// 同時実行数を制限しながら全件を処理する
	const runWithConcurrency = async (items, task) => {
		let nextIndex = 0;
		const worker = async () => {
			while (nextIndex < items.length) {
				const index = nextIndex++;
				await task(items[index], index);
			}
		};

		await Promise.all(
			Array.from({length: Math.min(FETCH_CONCURRENCY, items.length)}, () => worker())
		);
	};

	const saveBlob = (blob, fileName) => {
		const downloadUrl = URL.createObjectURL(blob);
		const downloadLink = document.createElement('a');
		downloadLink.href = downloadUrl;
		downloadLink.download = fileName;
		document.body.appendChild(downloadLink);
		downloadLink.click();
		downloadLink.remove();
		setTimeout(() => URL.revokeObjectURL(downloadUrl), 60000);
	};

	/**
	 * 複数ファイルを取得し、1つのZIPとして保存する。
	 * items: { url, path?, name } の配列。path があればZIP内のパスとして優先する。
	 */
	const saveFilesAsZip = async (items, zipName, setStatus) => {
		const zip = new JSZip();
		const usedPaths = new Set();
		const failures = [];
		let completed = 0;

		await runWithConcurrency(items, async (item) => {
			try {
				const {blob, fileName} = await fetchFileBlob(item.url);
				const path = makeUniqueZipPath(item.path || fileName || item.name, usedPaths);
				zip.file(path, blob);
			} catch (error) {
				console.error('ファイル取得失敗:', item.url, error);
				failures.push(item.path || item.name);
			} finally {
				completed++;
				setStatus(`取得中: ${completed} / ${items.length}`);
			}
		});

		const succeeded = items.length - failures.length;
		if (succeeded === 0) {
			throw new Error('すべてのファイル取得に失敗しました。');
		}

		setStatus('ZIPを作成中...');
		const blob = await zip.generateAsync({
			type: 'blob',
			compression: 'STORE'
		});
		saveBlob(blob, zipName);

		return {succeeded, failures};
	};

	// 同名ファイルがあれば上書きせず「_2」などを付けた名前を予約する
	const reserveFileName = async (dirHandle, name, usedNames) => {
		let number = 1;

		while (true) {
			const candidate = number === 1 ? name : withNumberSuffix(name, number);
			number++;
			if (usedNames.has(candidate)) continue;

			// 並列処理中の他ワーカーと衝突しないよう、存在確認の前に予約する
			usedNames.add(candidate);
			try {
				await dirHandle.getFileHandle(candidate);
			} catch (error) {
				if (error.name === 'NotFoundError') return candidate;
				throw error;
			}
		}
	};

	// File System Access API で、選択したフォルダへ直接書き込む（Chrome / Edge）
	const saveFilesToDirectory = async (items, dirHandle, setStatus) => {
		const usedNames = new Set();
		const failures = [];
		let completed = 0;

		await runWithConcurrency(items, async (item) => {
			try {
				const {blob, fileName} = await fetchFileBlob(item.url);
				const name = await reserveFileName(dirHandle, fileName || item.name, usedNames);
				const fileHandle = await dirHandle.getFileHandle(name, {create: true});
				const writable = await fileHandle.createWritable();
				await writable.write(blob);
				await writable.close();
			} catch (error) {
				console.error('ファイル保存失敗:', item.url, error);
				failures.push(item.name);
			} finally {
				completed++;
				setStatus(`保存中: ${completed} / ${items.length}`);
			}
		});

		const succeeded = items.length - failures.length;
		if (succeeded === 0) {
			throw new Error('すべてのファイル保存に失敗しました。');
		}

		return {succeeded, failures};
	};

	const reportResult = ({succeeded, failures}, setStatus) => {
		setStatus(failures.length > 0
			? `完了（成功 ${succeeded} 件・失敗 ${failures.length} 件）`
			: `${succeeded} 件の保存が完了しました`);

		if (failures.length > 0) {
			alert(`次のファイルは取得できませんでした。\n\n${failures.join('\n')}`);
		}
	};

	// 1件ずつブラウザのダウンロードを起動する（従来の方式）
	const downloadFiles = (selectedFiles) => {
		if (selectedFiles.length === 0) return;

		if (!confirm(`${selectedFiles.length} 個のファイルをダウンロードします。\n\n※「ポップアップブロック」が表示された場合は許可してください。`)) {
			return;
		}

		let delay = 0;
		const statusEl = document.getElementById('bd-status-msg');

		selectedFiles.forEach((file, index) => {
			setTimeout(() => {
				const link = document.createElement('a');
				link.href = withRedirect(file.url);
				link.download = '';
				link.target = '_blank';
				link.style.display = 'none';
				document.body.appendChild(link);
				link.click();

				setTimeout(() => document.body.removeChild(link), 1000);

				if (statusEl) statusEl.textContent = `${index + 1} / ${selectedFiles.length} を処理中...`;

				if (index === selectedFiles.length - 1) {
					setTimeout(() => { if (statusEl) statusEl.textContent = '完了しました'; }, 1000);
				}
			}, delay);
			delay += 1000;
		});
	};

	// 選択中のファイルを、選ばれた保存方法でダウンロードする
	const downloadSelectedFiles = async (selectedFiles) => {
		if (selectedFiles.length === 0 || isDownloading) return;

		const mode = getDownloadMode();
		if (mode === 'individual') {
			downloadFiles(selectedFiles);
			return;
		}

		const statusEl = document.getElementById('bd-status-msg');
		const setStatus = (text) => { if (statusEl) statusEl.textContent = text; };

		let dirHandle = null;
		if (mode === 'directory') {
			// フォルダ選択はクリック直後に呼ぶ必要があるため、confirmは挟まない
			try {
				dirHandle = await window.showDirectoryPicker({id: 'moodle-download', mode: 'readwrite', startIn: 'downloads'});
			} catch (error) {
				if (error.name !== 'AbortError') {
					console.error('フォルダ選択失敗:', error);
					alert(`保存先フォルダを開けませんでした。\n${error.message}`);
				}
				return;
			}
		} else if (!confirm(`${selectedFiles.length} 個のファイルを1つのZIPにまとめて保存します。`)) {
			return;
		}

		const items = selectedFiles.map(file => ({
			url: withRedirect(file.url),
			name: sanitizeFileName(file.name) || 'file'
		}));

		isDownloading = true;
		updateUI();

		try {
			const result = mode === 'directory'
				? await saveFilesToDirectory(items, dirHandle, setStatus)
				: await saveFilesAsZip(items, `${getPageTitle('moodle-files')}.zip`, setStatus);
			reportResult(result, setStatus);
		} catch (error) {
			console.error('一括ダウンロード失敗:', error);
			setStatus('処理に失敗しました');
			alert(`一括ダウンロードに失敗しました。\n${error.message}`);
		} finally {
			isDownloading = false;
			updateUI();
		}
	};

	// Moodleのフォルダリソース内にあるファイルリンクを取得
	const getFolderFileLinks = () => {
		const links = [...document.querySelectorAll('a[href]')].filter((link) => {
			try {
				const url = new URL(link.href, location.href);
				return url.origin === location.origin
					&& url.pathname.includes('/pluginfile.php/')
					&& url.pathname.includes('/mod_folder/content/');
			} catch {
				return false;
			}
		});

		return [...new Map(links.map(link => [link.href, link])).values()];
	};

	// pluginfile.phpのURLから、サブフォルダを含むZIP内のパスを復元
	const getFolderZipPath = (link) => {
		const url = new URL(link.href, location.href);
		const remainder = url.pathname.split('/mod_folder/content/')[1] || '';
		const parts = remainder
			.split('/')
			.slice(1) // 通常は先頭にitemidの「0」が入るため除外
			.map(decodeUrlPart)
			.map(sanitizeFileName)
			.filter(part => part && part !== '.' && part !== '..');

		if (parts.length > 0) {
			return parts.join('/');
		}

		return sanitizeFileName(link.textContent.trim()) || 'file';
	};

	const downloadFolderAsZip = async (button, statusEl) => {
		const links = getFolderFileLinks();
		if (links.length === 0) {
			alert('ダウンロードできるファイルが見つかりませんでした。');
			return;
		}

		if (!confirm(`${links.length} 個のファイルをZIPにまとめて保存します。`)) {
			return;
		}

		const setStatus = (text) => { statusEl.textContent = text; };
		const items = links.map((link) => {
			const path = getFolderZipPath(link);
			return {url: link.href, path, name: path};
		});

		button.disabled = true;

		try {
			const result = await saveFilesAsZip(items, `${getPageTitle('moodle-folder')}.zip`, setStatus);
			reportResult(result, setStatus);
		} catch (error) {
			console.error('ZIP作成失敗:', error);
			setStatus('処理に失敗しました');
			alert(`一括ZIP保存に失敗しました。\n${error.message}`);
		} finally {
			button.disabled = false;
		}
	};

	const createFolderZipPanel = () => {
		if (!location.pathname.includes('/mod/folder/view.php')) return;
		if (document.getElementById('bd-folder-zip-panel')) return;

		const links = getFolderFileLinks();
		const panel = document.createElement('div');
		panel.id = 'bd-folder-zip-panel';

		const button = document.createElement('button');
		button.id = 'bd-folder-zip-button';
		button.type = 'button';
		button.textContent = 'フォルダ内を一括ZIP保存';

		const status = document.createElement('span');
		status.id = 'bd-folder-zip-status';
		status.textContent = `${links.length} 件のファイルを検出`;

		panel.append(button, status);
		button.addEventListener('click', () => downloadFolderAsZip(button, status));

		const folderTree = document.querySelector(
			'#folder_tree, .foldertree, [data-region="folder-tree"], .filemanager'
		);

		if (folderTree?.parentNode) {
			folderTree.parentNode.insertBefore(panel, folderTree);
		} else {
			(document.querySelector('h1') || document.querySelector('#region-main'))?.after(panel);
		}
	};

	// UI更新
	const updateUI = () => {
		const selectedCount = fileResources.filter(f => f.checked).length;
		const btn = document.getElementById('bd-btn-download');
		const countSpan = document.getElementById('bd-selected-count');

		if (btn) btn.disabled = selectedCount === 0 || isDownloading;
		if (countSpan) countSpan.textContent = `選択中: ${selectedCount}`;
	};

	// チェック状態の同期
	const toggleCheck = (index, isChecked) => {
		fileResources[index].checked = isChecked;

		if (fileResources[index].pageCheckbox) {
			fileResources[index].pageCheckbox.checked = isChecked;
		}
		if (fileResources[index].listCheckbox) {
			fileResources[index].listCheckbox.checked = isChecked;
		}
		updateUI();
	};

	// 全選択/解除
	const toggleAll = () => {
		const anyUnchecked = fileResources.some(f => !f.checked);
		const newState = anyUnchecked;

		fileResources.forEach((f, i) => {
			toggleCheck(i, newState);
		});
	};

	// ==========================================
	// 3. 描画・初期化処理
	// ==========================================

	const createSidebar = () => {
		if (document.getElementById('bd-sidebar')) return;

		const sidebar = document.createElement('div');
		sidebar.id = 'bd-sidebar';
		sidebar.innerHTML = `
            <div class="bd-sidebar-header">
                <h3>📥 ファイルリスト</h3>
                <button id="bd-btn-close" style="background:none;border:none;cursor:pointer;font-size:1.2rem;">×</button>
            </div>
            <div class="bd-sidebar-content" id="bd-file-list"></div>
            <div class="bd-sidebar-footer">
                <button id="bd-btn-select-all" class="bd-btn bd-btn-secondary">すべて選択 / 解除</button>
                <label class="bd-mode-label">
                    保存方法
                    <select id="bd-download-mode" class="bd-mode-select">
                        <option value="zip">ZIPにまとめる</option>
                        <option value="directory">フォルダを選んで保存</option>
                        <option value="individual">1件ずつダウンロード</option>
                    </select>
                </label>
                <button id="bd-btn-download" class="bd-btn bd-btn-primary" disabled>ダウンロード</button>
                <div id="bd-selected-count" class="bd-status">選択中: 0</div>
                <div id="bd-status-msg" class="bd-status" style="color:#0f6cbf;"></div>
            </div>
        `;
		document.body.appendChild(sidebar);

		const toggleBtn = document.createElement('div');
		toggleBtn.id = 'bd-sidebar-toggle';
		toggleBtn.innerHTML = '＜';
		sidebar.after(toggleBtn);

		const toggleSidebar = () => {
			sidebar.classList.toggle('open');
			toggleBtn.innerHTML = sidebar.classList.contains('open') ? '＞' : '＜';
		};

		toggleBtn.addEventListener('click', toggleSidebar);
		document.getElementById('bd-btn-close').addEventListener('click', toggleSidebar);

		// フォルダ保存に対応していないブラウザ（Firefoxなど）では選択肢から外す
		const modeSelect = document.getElementById('bd-download-mode');
		if (!canSaveToDirectory) {
			modeSelect.querySelector('option[value="directory"]').remove();
		}
		modeSelect.value = getDownloadMode();
		modeSelect.addEventListener('change', () => setDownloadMode(modeSelect.value));

		document.getElementById('bd-btn-select-all').addEventListener('click', toggleAll);
		document.getElementById('bd-btn-download').addEventListener('click', () => {
			const selected = fileResources.filter(f => f.checked);
			downloadSelectedFiles(selected);
		});
	};

	const scanAndInject = () => {
		const listContainer = document.getElementById('bd-file-list');
		if (!listContainer) return;

		listContainer.innerHTML = '';
		fileResources = [];

		// 対象：ファイルリソース
		const resources = document.querySelectorAll('li.modtype_resource');

		resources.forEach((activity, index) => {
			const link = activity.querySelector('a.aalink') || activity.querySelector('a');
			if (!link) return;

			const name = activity.querySelector('.instancename')?.textContent?.replace(' ファイル', '') || link.textContent;
			const url = link.href;

			// --- ページ内チェックボックスの作成 ---

			// 既にラッパーがある場合は一旦中身をリセットするか、再構築する
			// 既存のチェックボックスを削除
			const existingCb = activity.querySelector('.batch-download-checkbox');
			if (existingCb) {
				// ラッパーごと削除はせず、親が自分で作った bd-icon-wrapper ならそれも考慮するが、
				// DOM整合性を保つため、bd-icon-wrapperがあればアンラップ（元に戻す）してから再処理が理想だが、
				// 簡易的に、既存のチェックボックス要素だけ消して再作成する
				const wrapper = existingCb.closest('.bd-checkbox-wrapper');
				if (wrapper) wrapper.remove();
			}

			// 新しいチェックボックス作成
			const pageCheckbox = document.createElement('input');
			pageCheckbox.type = 'checkbox';
			pageCheckbox.className = 'batch-download-checkbox';

			const checkboxWrapper = document.createElement('div');
			checkboxWrapper.className = 'bd-checkbox-wrapper';
			checkboxWrapper.appendChild(pageCheckbox);
			checkboxWrapper.addEventListener('click', (e) => e.stopPropagation());

			// --- 挿入位置の修正（バグ修正版） ---
			// .activity-icon (アイコン要素) を探す
			const icon = activity.querySelector('.activity-icon');

			if (icon) {
				// すでに bd-icon-wrapper で包まれているか確認
				let container = icon.parentElement;
				if (!container.classList.contains('bd-icon-wrapper')) {
					// まだ包まれていない場合、新しいラッパーを作成
					container = document.createElement('div');
					container.className = 'bd-icon-wrapper';

					// アイコンの元の場所にラッパーを挿入
					icon.parentNode.insertBefore(container, icon);

					// アイコンをラッパーの中に移動
					container.appendChild(icon);

					// レイアウト崩れ防止：アイコンが持っていた align-self-start などのクラスがあれば
					// ラッパーにも適用して、上揃えなどを維持する
					if (icon.classList.contains('align-self-start')) {
						container.classList.add('align-self-start');
					}
				}

				// ラッパー内の先頭（アイコンの左）にチェックボックスを挿入
				// 重複防止のため、既存の .bd-checkbox-wrapper がないか確認
				if (!container.querySelector('.bd-checkbox-wrapper')) {
					container.insertBefore(checkboxWrapper, container.firstChild);
				} else {
					// すでにある場合は置き換える（イベントリスナー更新のため）
					container.querySelector('.bd-checkbox-wrapper').replaceWith(checkboxWrapper);
				}

			} else {
				// アイコンが見つからない場合（レアケース）はリンクの前に
				link.parentNode.insertBefore(checkboxWrapper, link);
			}

			// --- サイドバー内リストアイテム ---
			const listItem = document.createElement('div');
			listItem.className = 'bd-list-item';

			const listCheckbox = document.createElement('input');
			listCheckbox.type = 'checkbox';

			const label = document.createElement('span');
			label.textContent = name;
			label.title = name;

			listItem.appendChild(listCheckbox);
			listItem.appendChild(label);
			listContainer.appendChild(listItem);

			// --- データ登録 ---
			const resourceObj = {
				id: index,
				name: name,
				url: url,
				checked: false,
				pageCheckbox: pageCheckbox,
				listCheckbox: listCheckbox
			};

			pageCheckbox.addEventListener('change', (e) => toggleCheck(index, e.target.checked));
			listCheckbox.addEventListener('change', (e) => toggleCheck(index, e.target.checked));

			fileResources.push(resourceObj);
		});

		updateUI();
	};

	const init = () => {
		createSidebar();
		scanAndInject();
		createFolderZipPanel();
	};

	window.addEventListener('load', init);

	// Moodleの動的読み込み監視
	const observer = new MutationObserver((mutations) => {
		const shouldUpdate = mutations.some(m => m.target.classList && m.target.classList.contains('course-content'));
		if (shouldUpdate) {
			scanAndInject();
		}
	});

	const mainContent = document.getElementById('region-main') || document.body;
	observer.observe(mainContent, {childList: true, subtree: true});

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}

})();
